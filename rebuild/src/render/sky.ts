// RB26.1, THE HOUR OF THE DAY and the sky (Blake: "better graphics in terms of shading, sunlight, better sky").
// One table of colours by hour; everything that is lit (render/look.ts), the haze and the sky dome read from it, so
// they always agree. The hour comes from the match's own clock, so every player sees the same sky with nothing sent.
import * as THREE from "three";
import { CLOCK, type TimeOfDay } from "../sim/clock.js";
import { goofTexture, moonTexture, EMBER, GOOFS, GOOF_COLS, GOOF_ROWS } from "./goofs.js";

type RGB = [number, number, number];
/** linear colours: the sun's (or moon's) light, the light from the sky and off the ground, the sky overhead and at the horizon, the glow round the sun; `night`: how far the windows and lamps are lit */
interface Key { h: number; sun: RGB; sky: RGB; gnd: RGB; top: string; hor: string; glow: RGB; cloud: string; under: string; night: number }
const KEYS: Key[] = [
  { h: 0,    sun: [0.17, 0.24, 0.46], sky: [0.13, 0.17, 0.35], gnd: [0.07, 0.07, 0.14], top: "#0b1130", hor: "#37335f", glow: [0.10, 0.13, 0.25], cloud: "#3d4270", under: "#20244a", night: 1 },
  { h: 5,    sun: [0.10, 0.13, 0.26], sky: [0.19, 0.20, 0.36], gnd: [0.12, 0.10, 0.17], top: "#1b2557", hor: "#8a5f7e", glow: [0.55, 0.26, 0.14], cloud: "#a77a92", under: "#453f72", night: 0.9 },
  { h: 6.5,  sun: [0.86, 0.50, 0.27], sky: [0.44, 0.45, 0.62], gnd: [0.36, 0.28, 0.28], top: "#3b74c4", hor: "#ffc48c", glow: [1.00, 0.55, 0.22], cloud: "#ffe0bd", under: "#c98f9c", night: 0.3 },
  { h: 8.5,  sun: [0.86, 0.70, 0.47], sky: [0.50, 0.56, 0.74], gnd: [0.43, 0.37, 0.34], top: "#2f86dc", hor: "#d9ecf2", glow: [0.60, 0.44, 0.24], cloud: "#fff6e4", under: "#b9c6dd", night: 0 },
  { h: 13,   sun: [0.86, 0.77, 0.58], sky: [0.51, 0.58, 0.76], gnd: [0.44, 0.40, 0.37], top: "#2380dd", hor: "#c4e6f7", glow: [0.42, 0.36, 0.22], cloud: "#fffaf0", under: "#b4c8e2", night: 0 },
  { h: 16.5, sun: [0.92, 0.70, 0.40], sky: [0.49, 0.52, 0.70], gnd: [0.45, 0.37, 0.32], top: "#2f7bcf", hor: "#fbe3b4", glow: [0.80, 0.50, 0.20], cloud: "#fff0d0", under: "#c3b4c6", night: 0 },
  { h: 18.3, sun: [1.02, 0.52, 0.22], sky: [0.44, 0.41, 0.60], gnd: [0.42, 0.29, 0.27], top: "#3a559f", hor: "#ffa95e", glow: [1.10, 0.48, 0.14], cloud: "#ffc48f", under: "#a8627f", night: 0.35 },
  { h: 19.4, sun: [0.50, 0.20, 0.14], sky: [0.34, 0.29, 0.50], gnd: [0.26, 0.17, 0.22], top: "#27316f", hor: "#e8706a", glow: [0.90, 0.28, 0.16], cloud: "#e58a86", under: "#5d3d75", night: 0.75 },
  { h: 20.6, sun: [0.12, 0.17, 0.34], sky: [0.17, 0.19, 0.38], gnd: [0.09, 0.08, 0.16], top: "#10173c", hor: "#513f70", glow: [0.22, 0.14, 0.26], cloud: "#584f80", under: "#2a2a55", night: 1 },
  { h: 24,   sun: [0.17, 0.24, 0.46], sky: [0.13, 0.17, 0.35], gnd: [0.07, 0.07, 0.14], top: "#0b1130", hor: "#37335f", glow: [0.10, 0.13, 0.25], cloud: "#3d4270", under: "#20244a", night: 1 },
];
const KC = KEYS.map((k) => ({ ...k, cTop: new THREE.Color(k.top), cHor: new THREE.Color(k.hor), cCloud: new THREE.Color(k.cloud), cUnder: new THREE.Color(k.under) }));
/** when the light changes hands: the sun has set, or not yet risen (its light is at its weakest at both) */
const SET = 19.8, RISE = 5.4;
/** which way the moonlight comes from: always the same, over the same rooftops */
const MOON = new THREE.Vector3(-0.42, 0.62, -0.5).normalize();

const lin = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));
/** The hour the sky shows at this moment of the match: sunrise as the day opens, a long middle of the day, a golden end. */
export function hourOf(tod: TimeOfDay): number {
  const len = Math.max(0.001, tod.into + tod.left), k = tod.into / len;
  if (tod.phase === "ready") return 7.6;
  if (tod.phase === "over" || tod.phase === "sudden") return 0;
  if (tod.phase === "prep") return lin(4, 7.4, k);
  if (tod.phase === "day") return k < 0.08 ? lin(7.6, 9, k / 0.08) : k < 0.8 ? lin(9, 16.2, (k - 0.08) / 0.72) : lin(16.2, 18.9, (k - 0.8) / 0.2);
  // the night: a quick dusk, then dark; with no preparation after it, dawn comes at its very end
  if (k < 0.16) return lin(18.9, 20.8, k / 0.16);
  return CLOCK.prep > 0 ? lin(20.8, 28, (k - 0.16) / 0.84) % 24 : k < 0.86 ? lin(20.8, 28, (k - 0.16) / 0.7) % 24 : lin(4, 7.4, (k - 0.86) / 0.14);
}

/** The light at one hour. (Drawn coordinates: x east, y up, z SOUTH.) */
export class Hour {
  hour = 11; night = 0;
  readonly dir = new THREE.Vector3(0, 1, 0);
  readonly sunDir = new THREE.Vector3(); readonly moonDir = MOON;
  readonly sun = new THREE.Color(); readonly sky = new THREE.Color(); readonly gnd = new THREE.Color();
  readonly top = new THREE.Color(); readonly hor = new THREE.Color(); readonly glow = new THREE.Color(); readonly cloud = new THREE.Color(); readonly under = new THREE.Color();
  set(hour: number) {
    const h = ((hour % 24) + 24) % 24; this.hour = h;
    let i = 0; while (i < KC.length - 2 && KC[i + 1].h <= h) i++;
    const a = KC[i], b = KC[i + 1], t = (h - a.h) / (b.h - a.h), mix = (o: THREE.Color, x: RGB, y: RGB) => o.setRGB(lin(x[0], y[0], t), lin(x[1], y[1], t), lin(x[2], y[2], t), THREE.LinearSRGBColorSpace);
    mix(this.sun, a.sun, b.sun); mix(this.sky, a.sky, b.sky); mix(this.gnd, a.gnd, b.gnd); mix(this.glow, a.glow, b.glow);
    this.top.lerpColors(a.cTop, b.cTop, t); this.hor.lerpColors(a.cHor, b.cHor, t); this.cloud.lerpColors(a.cCloud, b.cCloud, t); this.under.lerpColors(a.cUnder, b.cUnder, t);
    this.night = lin(a.night, b.night, t);
    // the sun climbs in the east, stands over the south at midday and goes down in the west
    const p = Math.PI * (h - 5.6) / 14.2;
    this.sunDir.set(Math.cos(p) * 0.94, Math.sin(p) * 0.82, 0.5).normalize();
    const up = h > RISE && h < SET;
    this.dir.copy(up ? this.sunDir : MOON);
    if (this.dir.y < 0.17) { this.dir.y = 0.17; this.dir.normalize(); } // (never so low that one kerb shades the whole street)
    // its light dips to almost nothing as it changes hands, so the shadows never jump
    const near = Math.min(Math.abs(h - SET), Math.abs(h - RISE)); this.sun.multiplyScalar(Math.min(1, 0.02 + near / 0.45));
  }
}

/** what the haze and the horizon look like in a direction: the horizon's colour, warmer toward the sun. Shared by the sky and everything seen through the haze. */
export const HAZE_GLSL = /* glsl */ `
uniform vec3 uHor, uGlow, uDisc;
vec3 hazeToward(vec3 d) { float s = max(dot(normalize(vec3(d.x, 0.0, d.z) + 1e-5), normalize(vec3(uDisc.x, 0.0, uDisc.z) + 1e-5)), 0.0); return uHor + uGlow * 0.42 * pow(s, 5.0); }
`;

const VERT = /* glsl */ `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(cameraPosition + position, 1.0); gl_Position = p.xyww; }`;
const FRAG = /* glsl */ `
varying vec3 vD;
uniform vec3 uTop, uCloud, uUnder, uMoon; uniform float uNight, uTime; uniform sampler2D uGoofs, uDuck; uniform vec2 uEmber;
${HAZE_GLSL}
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
// CLOUDS: fat cartoon ones, each a heap of balls with a flat bottom, in rows round the sky. Returns how far inside one
// we are (over 0 = in it) and which way that ball's face points, so the sun can light it.
vec4 heap(vec2 sky, float cols, float size, float seed) {
  float col = floor(sky.x * cols), best = -1.0; vec2 face = vec2(0.0);
  for (float o = -1.0; o < 1.5; o += 1.0) {
    float id = mod(col + o, cols), r0 = h21(vec2(id, seed)); if (r0 < 0.28) continue; // (a gap)
    float big = size * (0.65 + 0.6 * h21(vec2(id, seed + 1.0)));
    vec2 q = vec2((sky.x - (col + o + 0.5 + 0.55 * (h21(vec2(id, seed + 2.0)) - 0.5)) / cols) * 6.2832, sky.y - (h21(vec2(id, seed + 3.0)) - 0.5) * 0.16) / big;
    if (abs(q.x) > 1.5 || q.y < -0.02 || q.y > 1.1) continue;
    for (float i = 0.0; i < 7.0; i += 1.0) {
      float u = (i - 3.0) / 3.0, w = h21(vec2(id * 7.0 + i, seed + 5.0));
      float r = mix(0.42, 0.17, abs(u)) * (0.8 + 0.45 * w); vec2 c = vec2(u * 0.98, r * 0.42 + (1.0 - u * u) * 0.24 * w);
      float in_ = r - length(q - c); if (in_ > best) { best = in_; face = (q - c) / r; }
    }
  }
  return vec4(best, face, 0.0);
}
void main() {
  vec3 d = normalize(vD);
  float up = max(d.y, 0.0);
  vec3 c = mix(hazeToward(d), uTop, smoothstep(0.0, 0.62, pow(up, 0.72)));
  float s = dot(d, uDisc), day = 1.0 - smoothstep(0.55, 0.95, uNight);
  // the sun: a wide glow, then a hard cartoon disc with a paler ring
  c += uGlow * (0.55 * pow(max(s, 0.0), 14.0) + 0.5 * pow(max(s, 0.0), 90.0));
  float sunUp = smoothstep(-0.06, 0.02, uDisc.y);
  c = mix(c, mix(vec3(1.0, 0.86, 0.5), uGlow + 0.35, 0.3), 0.55 * smoothstep(0.9962, 0.9966, s) * sunUp);
  c = mix(c, vec3(1.0, 0.95, 0.76), smoothstep(0.9977, 0.9980, s) * sunUp);
  // stars, twinkling, and the moon with its craters
  if (uNight > 0.4) {
    vec2 g = vec2(atan(d.x, d.z) * 38.0, d.y * 60.0), id = floor(g); float r = h21(id);
    vec2 f = fract(g) - 0.5 - 0.6 * (vec2(h21(id + 3.0), h21(id + 9.0)) - 0.5);
    c += vec3(1.0, 0.95, 0.82) * step(0.90, r) * smoothstep(0.13, 0.05, length(f)) * (0.55 + 0.45 * sin(uTime * (1.0 + 3.0 * h21(id + 5.0)) + r * 90.0)) * smoothstep(0.4, 1.0, uNight) * smoothstep(0.03, 0.25, d.y);
    float m = dot(d, uMoon); vec3 mx = normalize(cross(uMoon, vec3(0.0, 1.0, 0.0))), my = cross(mx, uMoon); vec2 q = vec2(dot(d, mx), dot(d, my)) / 0.062;
    float on = smoothstep(0.5, 0.95, uNight);
    c += vec3(0.30, 0.34, 0.5) * 0.7 * pow(max(m, 0.0), 60.0) * on;
    // THE MOON IS A DUCK (render/goofs.ts), and he is not hurrying
    if (m > 0.8 && on > 0.0) {
      vec2 v = q * 0.062 / 0.20; // (his picture's own square)
      for (float i = 0.0; i < 6.5; i += 1.0) { // his smoke: puffs that swell, wander and thin out
        float t = fract(uTime * 0.085 + i / 7.0), w = h21(vec2(i, 3.0)); vec2 p = uEmber + vec2(0.10 * t + 0.10 * sin(t * 7.0 + w * 6.0) * t, 0.06 + 0.95 * t);
        float r = 0.035 + 0.13 * t, l = length(v - p), k_ = smoothstep(r, r - 0.012, l) * (1.0 - t) * 0.75 * on;
        c = mix(c, mix(vec3(0.42, 0.44, 0.62), vec3(0.74, 0.76, 0.88), step(0.0, dot((v - p) / r, vec2(-0.5, 0.8)))), k_);
      }
      if (max(abs(v.x), abs(v.y)) < 0.995) { vec4 k_ = textureLod(uDuck, v * 0.5 + 0.5, 0.0); c = mix(c, k_.rgb, k_.a * on); }
      c += vec3(1.0, 0.34, 0.08) * on * (0.5 + 0.35 * sin(uTime * 1.9) + 0.15 * sin(uTime * 7.3)) * 0.9 * smoothstep(0.17, 0.0, length(v - uEmber));
    }
  }
  // two rows of them, the far one low and small, drifting at their own speeds
  if (d.y > 0.0 && d.y < 0.95) {
    float az = atan(d.x, d.z) / 6.2832 + 0.5, el = asin(d.y);
    vec3 L = uNight > 0.8 ? uMoon : uDisc, right = normalize(vec3(d.z, 0.0, -d.x) + 1e-5), upw = cross(d, right);
    vec2 toward = normalize(vec2(dot(L, right), dot(L, upw)) + vec2(0.0, 0.45));
    for (float k = 0.0; k < 2.5; k += 2.0) { // (the middle row is the silly ones, below)
      vec4 h = heap(vec2(fract(az + uTime * (0.00022 + 0.0002 * k) + 0.13 * k), el - (0.13 + 0.25 * k + 0.05 * k * k)), 13.0 - 3.0 * k, 0.15 + 0.10 * k, 17.0 + 31.0 * k);
      float on = smoothstep(0.0, 0.012, h.x); if (on <= 0.0) continue;
      float lit = smoothstep(-0.16, -0.10, dot(h.yz, toward));
      vec3 cl = mix(uUnder, uCloud, lit); cl = mix(cl, uCloud * 1.12, 0.6 * smoothstep(0.52, 0.58, dot(h.yz, toward)));
      cl += uGlow * 0.4 * pow(max(dot(d, L), 0.0), 7.0) * day;
      c = mix(c, mix(cl, hazeToward(d), 0.45 - 0.2 * k), on * (0.94 - 0.3 * uNight) * (1.0 - smoothstep(0.90, 0.955, dot(d, uMoon)) * smoothstep(0.5, 0.9, uNight)));
    }
    // the silly ones: one of each, evenly round the sky, drifting with the rest and rocking a little
    for (float k = 0.0; k < GOOFS_N - 0.5; k += 1.0) {
      float ga = (k / GOOFS_N + uTime * 0.00034 + 0.035) * 6.2832, ge = 0.47 + 0.09 * sin(k * 2.4); vec3 gd = vec3(sin(ga) * cos(ge), sin(ge), cos(ga) * cos(ge));
      if (dot(d, gd) < 0.955) continue;
      vec3 gr = normalize(cross(gd, vec3(0.0, 1.0, 0.0))), gu = cross(gr, gd); float turn = 0.05 * sin(uTime * 0.22 + k * 2.0); vec2 v = vec2(dot(d, gr), dot(d, gu)) / 0.235;
      v = vec2(v.x * cos(turn) - v.y * sin(turn), v.x * sin(turn) + v.y * cos(turn)); if (max(abs(v.x), abs(v.y)) > 1.08) continue;
      vec2 cell = vec2(mod(k, GOOF_COLS), floor(k / GOOF_COLS)); vec4 g = textureLod(uGoofs, (cell + v / 2.2 + 0.5) / vec2(GOOF_COLS, GOOF_ROWS), 0.0);
      float on = smoothstep(0.5, 0.535, g.r); if (on <= 0.0) continue;
      if (uNight > 0.5) on *= 1.0 - smoothstep(0.86, 0.93, dot(gd, uMoon)) * smoothstep(0.5, 0.9, uNight); // (nobody floats in front of the duck)
      vec2 face = g.gb * 2.0 - 1.0, tw = normalize(vec2(dot(L, gr), dot(L, gu)) + vec2(0.0, 0.45)); float f = dot(face, tw), lit = smoothstep(-0.30, -0.22, f);
      vec3 cl = mix(uUnder, uCloud, lit); cl = mix(cl, uCloud * 1.12, 0.6 * smoothstep(0.52, 0.60, f)); cl = mix(cl, uUnder * 0.42, smoothstep(0.42, 0.60, g.a));
      cl += uGlow * 0.4 * pow(max(dot(d, L), 0.0), 7.0) * day;
      c = mix(c, mix(cl, hazeToward(d), 0.1), on * (0.97 - 0.25 * uNight));
    }
  }
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

/** The dome: drawn after everything solid, so only the sky you can actually see is worked out. */
export function buildDome(u: Record<string, THREE.IUniform>): THREE.Mesh {
  const defines = { GOOFS_N: GOOFS.length.toFixed(1), GOOF_COLS: GOOF_COLS.toFixed(1), GOOF_ROWS: GOOF_ROWS.toFixed(1) };
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, depthWrite: false, defines,
    uniforms: { uGoofs: { value: goofTexture() }, uDuck: { value: moonTexture() }, uEmber: { value: new THREE.Vector2(...EMBER) }, uHor: u.uHor, uGlow: u.uGlow, uDisc: u.uDisc, uTop: u.uTop, uCloud: u.uCloud, uUnder: u.uUnder, uMoon: u.uMoon, uNight: u.uNight, uTime: u.uTime } }));
  m.frustumCulled = false; m.renderOrder = 1; m.name = "sky";
  return m;
}
