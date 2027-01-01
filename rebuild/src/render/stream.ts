// (RB27.1) INTERIOR STREAMING: the insides of shops (and later landmarks) are built as you come near and thrown away
// when you are well clear, so memory follows what is round you and not how big the city is.
//
// This is ONLY what this machine draws. What is in a shop (its loot, its staff, its hoists and amps, who has robbed it)
// is the host's simulation and never knows whether anybody's screen has the walls built: nothing here can reset it.
//
// Distances are from a shop's edge, in metres. Outwards: it is SEEN from INSIDE_REACH (world.ts, 34), so it starts
// loading LEAD before that and is let go only LEAD + SLACK beyond it. The gap between the two is what stops someone
// walking to and fro on the line from rebuilding it over and over.
import * as THREE from "three";
import { INSIDE_REACH, type Inside } from "./world.js";

export const STREAM = {
  /** start this far (m) before it can be seen. The fastest anyone moves is about 13 m/s (a belly slide off a sprint), so this is over two seconds */
  lead: 34,
  /** and let it go this much further out again (m) */
  slack: 24,
  /** how much of a frame (ms) building may take: far off, close to being seen, and about to be seen */
  budget: [2, 5, 9] as const,
  /** ... and the distances (m, to being seen) where that changes */
  hurry: [14, 5] as const,
};
type State = "out" | "building" | "sending" | "in";
interface Zone { of: Inside; state: State; job: Generator<void, THREE.BufferGeometry[]> | null; meshes: THREE.Mesh[]; sent: number; triangles: number; bytes: number; ms: number; worst: number; frames: number; since: number; jump: boolean }
/** what happened, for the benchmark and the tests: how long it took, its worst frame, and how far off (m) you still were when it was ready (below 0 = LATE) */
export interface StreamEvent { shop: string; what: "load" | "unload"; at: number; ms: number; worst: number; frames: number; spare: number; triangles: number; wall: number; /** you were put there (a jump across the city), so it was finished at once */ jump: boolean }

export class Streamer {
  readonly zones: Zone[];
  readonly log: StreamEvent[] = [];
  /** other places to keep loaded for (the menu's camera spots, so a cut never shows an empty shop): drawn x and z */
  holds: { x: number; z: number }[] = [];
  /** work done this frame (ms), and how many insides are loaded now */
  frameMs = 0;
  enabled = true;
  private readonly tiny = new THREE.WebGLRenderTarget(4, 4);
  private readonly sendScene = new THREE.Scene();
  private readonly sendCam = new THREE.PerspectiveCamera();
  private readonly plain = new THREE.MeshBasicMaterial();
  constructor(insides: Inside[], private readonly group: THREE.Group, private readonly material: THREE.Material, private readonly name: (room: number) => string, private readonly ready: (z: THREE.Mesh[], near: number) => void) {
    this.zones = insides.map((of) => ({ of, state: "out", job: null, meshes: [], sent: 0, triangles: 0, bytes: 0, ms: 0, worst: 0, frames: 0, since: 0, jump: false }));
    this.sendScene.matrixWorldAutoUpdate = false;
  }
  /** (RB30) build the one shader it sends things with now, not when the first shop is walked up to */
  shaders(r: THREE.WebGLRenderer) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.plain), old = r.getRenderTarget();
    m.geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(16), 4)); this.sendScene.add(m); r.setRenderTarget(this.tiny); r.compile(this.sendScene, this.sendCam); r.setRenderTarget(old); this.sendScene.remove(m); m.geometry.dispose();
  }
  get loaded() { return this.zones.filter((z) => z.state === "in").length; }
  get bytes() { return this.zones.reduce((n, z) => n + z.bytes, 0); }
  /** how far (m) someone at this spot is from being able to see this inside (0 or less = they can) */
  private away(z: Zone, x: number, y: number) { return Math.hypot(z.of.x - x, -z.of.z - y) - z.of.r - INSIDE_REACH; }

  /** Once a frame, before anything is drawn. `soft` = a camera flying about (the menu): never stop the picture to finish one. */
  update(renderer: THREE.WebGLRenderer, eye: THREE.Vector3, soft: boolean) {
    const t0 = performance.now(); this.frameMs = 0;
    let next: Zone | null = null, best = Infinity;
    for (const z of this.zones) {
      const here = this.away(z, eye.x, eye.z);
      let d = here; for (const h of this.holds) d = Math.min(d, this.away(z, h.x, h.z));
      if (!this.enabled) d = -1; // (everything, always: the way it was, for measuring against)
      if (z.state !== "out" && d > STREAM.lead + STREAM.slack) { this.drop(z, here); continue; }
      if (z.state === "out" && d < STREAM.lead) { z.state = "building"; z.job = z.of.steps(); z.ms = z.worst = z.frames = 0; z.since = t0; z.jump = false; }
      if (z.state !== "building" && z.state !== "sending") continue;
      if (d <= 0 && !soft) { z.jump = z.jump || !z.frames; this.work(renderer, z, Infinity, here); continue; } // (you are there already: a jump across the city. Finish it now, behind the cut.)
      if (d < best) { best = d; next = z; }
    }
    if (next) this.work(renderer, next, STREAM.budget[best < STREAM.hurry[1] ? 2 : best < STREAM.hurry[0] ? 1 : 0], this.away(next, eye.x, eye.z));
    this.frameMs = performance.now() - t0;
  }
  /** every inside that can be seen from here, at once (the start of a match, behind the menu) */
  settle(renderer: THREE.WebGLRenderer, eye: THREE.Vector3) { for (let i = 0; i < 2; i++) this.update(renderer, eye, false); }

  private work(renderer: THREE.WebGLRenderer, z: Zone, ms: number, spare: number) {
    const t0 = performance.now();
    while (z.job && performance.now() - t0 < ms) {
      const r = z.job.next();
      if (!r.done) continue;
      z.job = null; z.state = "sending"; z.sent = 0; z.triangles = z.bytes = 0;
      z.meshes = r.value.map((g) => {
        z.triangles += g.getAttribute("position").count / 3;
        for (const k of Object.keys(g.attributes)) if (k !== "ink") z.bytes += (g.getAttribute(k) as THREE.BufferAttribute).array.byteLength;
        const m = new THREE.Mesh(g, this.material); m.visible = false; m.name = `${this.name(z.of.room)} ${z.of.loft ? "loft" : "inside"}`; m.userData.inside = z.of; return m;
      });
    }
    // (to the graphics card piece by piece, inside the same time limit: a whole shop at once is the hitch this is here to avoid)
    if (z.state === "sending") do {
      const m = z.meshes[z.sent];
      if (m) this.send(renderer, m);
      if (++z.sent >= z.meshes.length) { z.state = "in"; for (const k of z.meshes) this.group.add(k); this.ready(z.meshes, spare); break; }
    } while (performance.now() - t0 < ms);
    const took = performance.now() - t0; z.ms += took; z.worst = Math.max(z.worst, took); z.frames++;
    if (z.state === "in") this.note(z, "load", spare);
  }
  /** Draw it once into a picture nobody sees: that is what makes three.js hand its numbers over (and then let go of them). */
  private send(renderer: THREE.WebGLRenderer, m: THREE.Mesh) {
    const was = renderer.getRenderTarget(), mat = m.material, info = renderer.info.autoReset;
    renderer.info.autoReset = false;
    m.material = this.plain; m.visible = true; m.frustumCulled = false;
    this.sendScene.add(m); renderer.setRenderTarget(this.tiny); renderer.render(this.sendScene, this.sendCam); renderer.setRenderTarget(was);
    this.sendScene.remove(m); m.material = mat; m.visible = false; m.frustumCulled = true;
    renderer.info.autoReset = info;
  }
  private drop(z: Zone, spare: number) {
    const t0 = performance.now(), was = z.state;
    for (const m of z.meshes) { this.group.remove(m); m.geometry.dispose(); } // (the paint is shared by the whole city: it stays)
    z.job = null; z.state = "out"; z.ms = z.worst = performance.now() - t0; z.frames = 1; z.since = t0;
    if (was === "in") this.note(z, "unload", spare);
    z.meshes = []; z.triangles = z.bytes = 0;
  }
  private note(z: Zone, what: "load" | "unload", spare: number) {
    this.log.push({ shop: `${this.name(z.of.room)}${z.of.loft ? " loft" : ""}`, what, at: performance.now(), ms: z.ms, worst: z.worst, frames: z.frames, spare, triangles: z.triangles, wall: performance.now() - z.since, jump: z.jump });
    if (this.log.length > 4000) this.log.splice(0, 2000);
  }
  /** let go of everything (the graphics card lost it all: it will be built again as it is needed) */
  clear() { for (const z of this.zones) if (z.state !== "out") this.drop(z, 0); }
}
