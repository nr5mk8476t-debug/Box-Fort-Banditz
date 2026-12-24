// Browser hosting (RB1): the creator's browser runs the match and friends connect straight to it over WebRTC.
// The Colyseus server only introduces them (its existing "signal" room passes the offer, answer and addresses), then
// it's out of the picture. This file turns that into the game's `Link`s; nothing else in the game knows about WebRTC.
import { Client, type Room } from "@colyseus/sdk";
import type { Link, Wire } from "./transport.js";

const SIGNAL_ROOM = "signal"; // (server/src/SignalRoom.ts)
const PUBLIC_SERVER = "https://box-fort-banditz-server.onrender.com";

export function signalUrl(): string {
  const q = new URLSearchParams(location.search).get("server");
  if (q) return q;
  const env = import.meta.env.VITE_SERVER_URL as string | undefined;
  if (env) return env;
  if (/\.(pages|workers)\.dev$/.test(location.hostname)) return PUBLIC_SERVER;
  return `${location.protocol}//${location.hostname}:2567`;
}

/**
 * (RB30.1) THE INVITE SERVER SLEEPS. It is on a free plan and dozes off after a quarter of an hour alone; while it wakes (up to a minute) the browser
 * is told "Failed to fetch". Making a room used to ask once and give up. Now anything that sounds like "nobody home" is asked again until `patience`
 * runs out; a real answer ("no such room") still comes straight back.
 */
/** (it also turns away anyone who knocks too often, so each wait is longer than the last: 3, 5, 7... up to 15 seconds) */
export const WAKE = { patience: 120_000, gap: 3000, more: 2000, most: 15_000 };
const asleep = (e: unknown) => { const x = e as { message?: string; code?: number; status?: number }, n = Number(x?.status ?? x?.code ?? 0); return e instanceof TypeError || n === 429 || (n >= 502 && n <= 504) || /failed to fetch|networkerror|load failed|bad gateway|unavailable|gateway time/i.test(String(x?.message ?? e)); };
export async function whenAwake<T>(ask: () => Promise<T>, w = WAKE): Promise<T> {
  const t0 = Date.now(); let gap = w.gap;
  for (;;) {
    try { return await ask(); }
    catch (e) {
      if (!asleep(e)) throw e;
      if (Date.now() - t0 > w.patience) throw new Error("The invite server won't wake up. Try again in a few minutes. PLAY SOLO works without it.");
      await new Promise((r) => setTimeout(r, gap)); gap = Math.min(w.most, gap + w.more);
    }
  }
}
/** the menu is up: knock on the server's door now, so it is awake by the time anybody makes a room */
export function wakeServer() { void fetch(signalUrl().replace(/^ws/, "http").replace(/\/$/, "") + "/health", { mode: "no-cors", cache: "no-store" }).catch(() => {}); }

function iceServers(): RTCIceServer[] {
  const env = import.meta.env as Record<string, string | undefined>;
  // public STUN servers only tell each browser its internet address; no game data goes through them
  const list: RTCIceServer[] = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }, { urls: "stun:stun.cloudflare.com:3478" }];
  if (env.VITE_TURN_URL) list.push({ urls: env.VITE_TURN_URL.split(","), username: env.VITE_TURN_USER ?? "", credential: env.VITE_TURN_PASS ?? "" });
  return list;
}

type SignalData = { sdp?: RTCSessionDescriptionInit; ice?: RTCIceCandidateInit | null };

/** One peer connection and its data channel, as a Link. `lagMs` (tests) delays everything this end sends. */
class RtcLink implements Link {
  readonly pc = new RTCPeerConnection({ iceServers: iceServers() });
  private dc: RTCDataChannel | null = null;
  private closed = false;
  private haveRemote = false;
  private pendingIce: RTCIceCandidateInit[] = [];
  onMessage: (d: Wire) => void = () => {};
  onClose: () => void = () => {};
  onOpen: () => void = () => {};

  constructor(private sendSignal: (d: SignalData) => void, initiator: boolean, private lagMs: number) {
    this.pc.onicecandidate = (e) => this.sendSignal({ ice: e.candidate ? e.candidate.toJSON() : null });
    this.pc.onconnectionstatechange = () => { const s = this.pc.connectionState; if (s === "failed" || s === "closed") this.close(); };
    if (initiator) {
      this.attach(this.pc.createDataChannel("game", { ordered: true }));
      void (async () => {
        try { await this.pc.setLocalDescription(await this.pc.createOffer()); this.sendSignal({ sdp: this.pc.localDescription!.toJSON() }); }
        catch (e) { console.warn("offer failed", e); this.close(); }
      })();
    } else this.pc.ondatachannel = (e) => this.attach(e.channel);
  }

  async signal(d: SignalData) {
    if (this.closed || !d) return;
    try {
      if (d.sdp) {
        await this.pc.setRemoteDescription(d.sdp);
        this.haveRemote = true;
        for (const c of this.pendingIce.splice(0)) await this.pc.addIceCandidate(c).catch(() => {});
        if (d.sdp.type === "offer") { await this.pc.setLocalDescription(await this.pc.createAnswer()); this.sendSignal({ sdp: this.pc.localDescription!.toJSON() }); }
      } else if (d.ice) {
        if (this.haveRemote) await this.pc.addIceCandidate(d.ice).catch(() => {}); else this.pendingIce.push(d.ice);
      }
    } catch (e) { console.warn("signal failed", e); }
  }

  private attach(dc: RTCDataChannel) {
    this.dc = dc;
    dc.binaryType = "arraybuffer";
    dc.onopen = () => this.onOpen();
    dc.onclose = () => this.close();
    dc.onmessage = (e) => this.onMessage(e.data as Wire);
  }

  get open() { return !this.closed && this.dc?.readyState === "open"; }
  send(d: Wire) {
    if (!this.open) return;
    if (this.lagMs > 0) { setTimeout(() => this.sendNow(d), this.lagMs); return; } // the same delay for every message: order is kept
    this.sendNow(d);
  }
  private sendNow(d: Wire) {
    if (!this.open) return;
    try { this.dc!.send(d as string); } catch (e) { console.warn("send failed", e); this.close(); }
  }
  close() {
    if (this.closed) return;
    this.closed = true;
    try { this.dc?.close(); } catch { /* already gone */ }
    try { this.pc.close(); } catch { /* already gone */ }
    this.onClose();
  }
}

export interface Listening { code: string; close(): void }

/** Host: open a room code and hand every friend who connects to `onLink`. Re-opens the code if the server restarts. */
export async function hostListen(onLink: (l: Link) => void, lagMs = 0): Promise<Listening> {
  const client = new Client(signalUrl());
  const peers = new Map<string, RtcLink>();
  const state = { code: "", closed: false, sig: null as Room | null };
  const register = async () => {
    const sig = await whenAwake(() => client.create(SIGNAL_ROOM, { code: state.code || undefined }));
    state.sig = sig; state.code = sig.roomId;
    for (const t of ["role", "peer", "closed", "gone"]) sig.onMessage(t, () => {});
    sig.onMessage("sig", (m: { from: string; data: SignalData }) => {
      let link = peers.get(m.from);
      if (!link) {
        if (m.data?.sdp?.type !== "offer") return;
        const from = m.from;
        link = new RtcLink((d) => { try { state.sig?.send("sig", { to: from, data: d }); } catch { /* signal gone */ } }, false, lagMs);
        peers.set(from, link);
        const l = link;
        l.onOpen = () => onLink(l);
        const prevClose = () => { if (peers.get(from) === l) peers.delete(from); };
        l.onClose = prevClose; // (the HostSession replaces onClose when it accepts the link; the map entry is replaced by the next offer anyway)
      }
      void link.signal(m.data);
    });
    sig.onLeave(() => {
      if (state.closed || state.sig !== sig) return;
      state.sig = null;
      const retry = async () => { if (state.closed || state.sig) return; try { await register(); } catch { setTimeout(retry, 5000); } };
      setTimeout(retry, 1000);
    });
  };
  await register();
  return {
    get code() { return state.code; },
    close() { state.closed = true; try { void state.sig?.leave(); } catch { /* gone */ } for (const l of peers.values()) l.close(); },
  };
}

/** (RB28) Ask for a place in the room. The server keeps one for fifteen seconds, and a page still loading the city on a slow PC can miss that: it
 *  used to leave them waiting for ever. So: ask again, up to four times, unless there is no such room. */
async function knock(client: Client, code: string): Promise<Room> {
  for (let tries = 1; ; tries++) {
    let late = false; const ask = client.joinById(code); ask.then((r) => { if (late) void r.leave(); }, () => {});
    try { return await Promise.race([ask, new Promise<never>((_, no) => setTimeout(() => no(new Error("The invite server didn't answer.")), 12000))]); }
    catch (e) { late = true; if (tries >= 4 || asleep(e) || /not found|invalid|no rooms/i.test(String((e as Error)?.message ?? e))) throw e; await new Promise((r) => setTimeout(r, 400)); }
  }
}

/** Friend: connect to the host of this room code. Resolves once the direct connection is open. */
export async function joinHost(code: string, lagMs = 0, timeoutMs = 20000): Promise<Link> {
  const client = new Client(signalUrl());
  const sig = await whenAwake(() => knock(client, code.trim().toUpperCase()));
  return new Promise<Link>((resolve, reject) => {
    let done = false;
    const link = new RtcLink((d) => { try { sig.send("sig", { data: d }); } catch { /* signal gone */ } }, true, lagMs);
    const finish = (err?: Error) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try { void sig.leave(); } catch { /* gone */ }
      if (err) { link.close(); reject(err); } else resolve(link);
    };
    const timer = setTimeout(() => finish(new Error("Couldn't reach the host (timed out).")), timeoutMs);
    for (const t of ["role", "peer", "gone"]) sig.onMessage(t, () => {});
    sig.onMessage("closed", () => finish(new Error("The host closed the game.")));
    sig.onMessage("sig", (m: { data: SignalData }) => void link.signal(m.data));
    link.onOpen = () => finish();
    link.onClose = () => finish(new Error("The connection to the host failed."));
  });
}
