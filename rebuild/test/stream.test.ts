// RB27.1: interior streaming's rules that need no browser (city only). What each shop's inside costs against its allowance; that building one a
// bit at a time gives the same triangles as all at once; that nothing of a shop's inside is left out or drawn twice; the sealed meshes.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { MAP, PLACED } from "../src/sim/scene.ts";
import { ALL_PARTS, buildYard, type Inside } from "../src/render/world.ts";
import { packSigns, signKey } from "../src/render/look.js";
import { Geo, TILE, finish, pack, trs, withInk } from "../src/render/geo.ts";
import { ALLOW, allowanceOf } from "../src/budget.ts";
import { STREAM } from "../src/render/stream.ts";

const skip = MAP !== "city" ? "city only" : false, rect = (): [number, number, number, number] => [0, 0, 1, 1];
const parts = ALL_PARTS.filter((p) => !p.smash), yard = skip ? null : buildYard(rect, parts), whole = skip ? null : buildYard(rect, parts, true);
const tris = (g: THREE.BufferGeometry) => g.getAttribute("position").count / 3, bytes = (g: THREE.BufferGeometry) => Object.keys(g.attributes).reduce((n, k) => n + (g.getAttribute(k) as THREE.BufferAttribute).array.byteLength, 0);

test("streamed or whole, the city is the same triangles: nothing missing, nothing twice", { skip }, () => {
  const streamed = yard!.chunks.reduce((n, g) => n + tris(g), 0) + yard!.insides.reduce((n, z) => n + finish(z.steps()).reduce((m, g) => m + tris(g), 0), 0);
  assert.equal(streamed, whole!.chunks.reduce((n, g) => n + tris(g), 0));
  for (const k of ["signs", "far"] as const) assert.equal(tris(yard![k]), tris(whole![k]), k);
  const roofs = (l: THREE.BufferGeometry[]) => l.reduce((n, g) => n + tris(g), 0); assert.equal(roofs(yard!.roof), roofs(whole!.roof));
});

test("every open shop has an inside that streams, in pieces small enough to send in one frame, inside its allowance", { skip }, () => {
  const by = new Map<number, Inside[]>(); for (const z of yard!.insides) by.set(z.room, [...(by.get(z.room) ?? []), z]);
  PLACED.forEach((s, room) => {
    const zs = by.get(room); assert.ok(zs?.length, `${s.plan.id} has no inside`);
    const pieces = zs!.flatMap((z) => finish(z.steps())), n = pieces.reduce((a, g) => a + tris(g), 0), mb = pieces.reduce((a, g) => a + bytes(g), 0) / 1048576, most = allowanceOf(s.plan.id);
    for (const g of pieces) assert.ok(tris(g) <= TILE, "a piece is too big");
    assert.ok(n <= most.triangles, `${s.plan.id}: ${n} triangles inside, allowed ${most.triangles}`);
    assert.ok(mb <= most.mb, `${s.plan.id}: ${mb.toFixed(1)} MB inside, allowed ${most.mb}`);
  });
});

test("the finished city's allowances add up to less than the budget, with the four dearest neighbours loaded at once", () => {
  const near = ALLOW.landmark.mb + 3 * ALLOW.high.mb;
  assert.ok(ALLOW.always.mb + near <= ALLOW.meshesMB, `${ALLOW.always.mb + near} of ${ALLOW.meshesMB} MB`);
});

test("it lets go of a shop well after the line where it starts loading it", () => { assert.ok(STREAM.slack >= 15 && STREAM.lead >= 26, "someone sprinting (13 m/s) gets two seconds, and the line is not a knife edge"); });

test("packing a mesh keeps every number to within what the eye could see", () => {
  const g = new Geo(), ball = new THREE.SphereGeometry(0.5, 10, 6); g.add(ball, trs(3, 1, -2, 0.3, 0.4, 0.5), { color: new THREE.Color(0.91, 0.02, 1.02), alpha: 0.87 });
  const a = withInk(g.build(), 0.05), b = pack(a.clone());
  for (let i = 0; i < a.getAttribute("position").count; i++) {
    for (const f of ["getX", "getY", "getZ"] as const) assert.ok(Math.abs(a.getAttribute("normal")[f](i) - b.getAttribute("normal")[f](i)) < 0.006);
    for (const f of ["getX", "getY", "getZ", "getW"] as const) assert.ok(Math.abs(a.getAttribute("color")[f](i) - b.getAttribute("color")[f](i)) < 0.001, "a colour (and the pattern number in its fourth part)");
  }
  assert.ok(bytes(b) < bytes(a) * 0.72);
});
// (RB43) a board whose words have no place on the sheet is drawn as a bright red blank: the alleys' name boards were, and nothing said so but a line in the browser's log
test("every sign in the city has its words on the painted sheet, in letters big enough to read", { skip }, () => {
  const specs = ALL_PARTS.filter((p) => p.shape === "sign").map((p) => ({ text: p.text ?? "", board: p.board ?? "#f1e2b6", ink: p.ink ?? "#2a2622", aspect: p.w / p.h }));
  for (const extra of [0, 120]) { // (as it is, and with a good few more shops' worth)
    const all = [...specs, ...Array.from({ length: extra }, (_, i) => ({ text: `ANOTHER SHOP ${i}`, board: "#111111", ink: "#eeeeee", aspect: 8 }))], { row, spot } = packSigns(all);
    for (const s of all) assert.ok(spot.has(signKey(s)), `nowhere to paint "${s.text}"`);
    assert.ok(row >= (extra ? 48 : 58), `the lettering is down to ${row} pixels`);
  }
});
