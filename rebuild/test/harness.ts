// A whole match in memory: one host, any number of players, each on a link with its own (exact) latency.
import { HostSession } from "../src/net/host.ts";
import { ClientSession, type RawInput } from "../src/net/client.ts";
import { memoryPair, VClock, type Link } from "../src/net/transport.ts";

export const TICK_MS = 1000 / 60;
export const idle = (yaw = 0): RawInput => ({ mx: 0, mz: 0, yaw, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false });
export const walk = (yaw: number, sprint = false): RawInput => ({ ...idle(yaw), mz: 1, sprint });
/** the yaw that faces from (x,z) to (tx,tz): yaw 0 looks along +z */
export const yawTo = (x: number, z: number, tx: number, tz: number) => Math.atan2(tx - x, tz - z);

export class Match {
  clock = new VClock();
  host: HostSession;
  clients: ClientSession[] = [];
  links: Link[] = [];
  /** what each player does every tick (default: stand still) */
  brains: ((c: ClientSession, m: Match) => RawInput)[] = [];
  problems: string[] = [];

  constructor(seed = 1, seatHoldS = 120, stock = false, match?: { rounds: number; prep?: number; start?: number; day?: number; night?: number }) { this.host = new HostSession({ seed, seatHoldS, stock, match }); }

  join(name: string, oneWayMs: number | (() => number) = 0, token?: string): ClientSession {
    const [a, b] = memoryPair(this.clock, oneWayMs);
    this.host.accept(b);
    const c = new ClientSession(a, this.host.sim.arena, { name, token }, () => this.clock.now);
    this.clients.push(c); this.links.push(a);
    this.brains.push((cl) => idle(cl.me.yaw));
    return c;
  }

  /** Run n ticks: messages arrive, the host steps, each player steps. The sim's rules are checked every tick. */
  run(n: number) {
    for (let i = 0; i < n; i++) {
      this.clock.advance(TICK_MS);
      this.host.tick();
      this.clients.forEach((c, j) => { if (c.status === "live") c.input(this.brains[j](c, this)); });
      const bad = this.host.sim.check();
      if (bad.length) this.problems.push(`tick ${this.host.sim.tick}: ${bad.join("; ")}`);
    }
  }
  seconds(s: number) { this.run(Math.round(s * 60)); }

  /** Walk a player to a spot (straight line), then stand. */
  goTo(i: number, x: number, z: number, stopAt = 0.25) {
    this.brains[i] = (c) => {
      const d = Math.hypot(x - c.me.x, z - c.me.z);
      return d > stopAt ? walk(yawTo(c.me.x, c.me.z, x, z)) : idle(c.me.yaw);
    };
  }
}
