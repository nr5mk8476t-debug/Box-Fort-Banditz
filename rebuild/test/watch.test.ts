import { test } from "node:test"; import assert from "node:assert/strict"; import * as THREE from "three"; import { Watchman } from "../src/render/watch.ts";
test("(RB41) a camera that is nowhere goes back to where it was, and it is noted once", () => {
  const w = new Watchman(), c = new THREE.PerspectiveCamera(74, 1, 0.1, 100), was = console.warn; let said = 0; console.warn = () => { said++; };
  c.position.set(3, 4, 5); w.before(c); c.position.x = NaN; w.before(c); assert.deepEqual(c.position.toArray(), [3, 4, 5]); c.quaternion.w = NaN; w.before(c); assert.ok(Number.isFinite(c.quaternion.w)); c.fov = NaN; w.before(c); assert.equal(c.fov, 74);
  assert.equal(said, 1); assert.equal(w.seen[0].times, 3); for (let i = 0; i < 119; i++) w.after(0, 9); assert.equal(w.seen.length, 1); w.after(50, 9); for (let i = 0; i < 120; i++) w.after(0, 9); assert.equal(w.seen.length, 2); console.warn = was;
});
