// THE LOOK (Blake, RB3: "go back to the original Box Fort Banditz art style"): flat bold colour, cel-shaded in two
// hard bands, a thick dark ink outline on everything, bean people. (RB1-RB2 used the painted-cardboard look; Blake
// played it and preferred the original.) One program for everything: skinning (the beans move), instancing, fog, the
// ink outline in the same draw, and signs. Colour is in the vertices (alpha 0.5 = takes `uTeam`, 0 = glows at night).
import * as THREE from "three";
import { HAZE_GLSL, type Hour } from "./sky.js";
import type { SunShadows } from "./sun.js";

const VERT = /* glsl */ `
attribute vec4 color;
attribute float ink;
varying vec4 vCol; varying vec3 vN; varying vec3 vW; varying vec2 vUv; varying float vInk; varying float vBody;
#ifdef LOOT
// (RB22.3) a loot thing's rarity: its colour and its halo's width (m), and its rim strength (the fraction) plus its shimmer (the whole number)
attribute vec4 aRare; attribute float aFx; varying vec4 vRare; varying float vFx;
#endif
#include <common>
#include <skinning_pars_vertex>
#include <fog_pars_vertex>
void main() {
  vCol = color; vUv = uv; vInk = ink; vBody = 0.0;
#ifdef USE_SKINNING
  vBody = 1.0; // (a person: they get the light round their edge)
#endif
  #include <skinbase_vertex>
  vec3 objectNormal = normal;
  #include <skinnormal_vertex>
  vec3 transformed = position;
#ifdef LOOT
  vRare = aRare; vFx = aFx;
  if (ink > 1.5) transformed += normal * aRare.a; // (the halo's shell: out past the black outline by this instance's width)
#endif
  #include <skinning_vertex>
#ifdef USE_INSTANCING
  objectNormal = mat3(instanceMatrix) * objectNormal;
  transformed = (instanceMatrix * vec4(transformed, 1.0)).xyz;
#endif
#ifdef USE_INSTANCING_COLOR
  // (only the painted parts take an instance's colour: a car's glass, wheels and lamps are marked 0.5 or 0 and keep theirs)
  if (color.a > 0.75) vCol.rgb *= instanceColor;
#endif
  vN = normalize(mat3(modelMatrix) * objectNormal);
  vec4 w = modelMatrix * vec4(transformed, 1.0);
  vW = w.xyz;
  vec4 mvPosition = viewMatrix * w;
  gl_Position = projectionMatrix * mvPosition;
#ifdef LOOT
  if (ink > 1.5 && aRare.a < 0.0005) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // (no halo: off the screen)
#endif
  #include <fog_vertex>
}`;

const FRAG = /* glsl */ `
uniform vec3 uSun, uSunCol, uSky, uGnd, uInk, uTeam;
uniform float uNight, uTime;
uniform sampler2D uGrain;
#ifdef LOOT
varying vec4 vRare; varying float vFx;
#endif
#ifdef SIGN
uniform sampler2D uSign;
#endif
varying vec4 vCol; varying vec3 vN; varying vec3 vW; varying vec2 vUv; varying float vInk; varying float vBody;
#include <common>
#include <fog_pars_fragment>
// ---- THE NEW LIGHT (RB26.1; uLit 0 = the flat look as it was): see render/sun.ts for the maps
#define LAMPS 8
uniform float uLit, uShadowOn, uInHalf, uIndoor; uniform vec3 uTop;
uniform vec3 uWet; /* (RB42) how wet the ground is, how much is falling on it, and whether to draw the rings */ uniform vec2 uCut; /* a part of town with no power (0 north, 1 east, 2 south, 3 west), and how far gone it is */
uniform mat4 uCityM, uMoveM; uniform vec4 uCityAt, uMoveAt;
uniform highp sampler2DShadow uCityMap; uniform highp sampler2DShadow uMoveMap; uniform sampler2D uHighMap; uniform sampler2D uInMap;
uniform vec4 uLamp[LAMPS]; uniform vec3 uLampCol[LAMPS];
${HAZE_GLSL}
float soft(highp sampler2DShadow m, vec3 p, float t) {
  float s = texture(m, p) * 2.0;
  s += texture(m, p + vec3(t, t * 0.4, 0.0)) + texture(m, p + vec3(-t, -t * 0.4, 0.0)) + texture(m, p + vec3(-t * 0.4, t, 0.0)) + texture(m, p + vec3(t * 0.4, -t, 0.0));
  return s / 6.0;
}
/** how much of the sun gets here: 0 = in shadow */
float sunAt(vec3 w, vec3 n) {
  if (uShadowOn < 0.5) return 1.0;
  float s = 1.0, slope = 1.0 - max(dot(n, uSun), 0.0);
  float a = max(abs(w.x - uCityAt.x), abs(w.z - uCityAt.y)) / uCityAt.z;
  if (a < 0.98) { vec3 p = (uCityM * vec4(w + n * (0.05 + 0.13 * slope) * (uCityAt.z / 96.0) + uSun * 0.03, 1.0)).xyz; s = mix(soft(uCityMap, p, uCityAt.w * 1.1), 1.0, smoothstep(0.82, 0.98, a)); }
  float b = max(abs(w.x - uMoveAt.x), abs(w.z - uMoveAt.y)) / uMoveAt.z;
  if (b < 0.98 && s > 0.01 && distance(w, cameraPosition) > 1.1) { // (not on your own gloves: your body would shade them)
    vec3 p = (uMoveM * vec4(w + n * (0.03 + 0.06 * slope) + uSun * 0.02, 1.0)).xyz; if (abs(p.x - 0.5) < 0.495 && abs(p.y - 0.5) < 0.495) s = min(s, mix(soft(uMoveMap, p, uMoveAt.w * 1.2), 1.0, smoothstep(0.8, 0.98, b))); }
  return s;
}
/** how open the sky is above here: 1 in the open, less at the foot of a wall, in an alley, under an awning */
float openSky(vec3 w, vec3 n) {
  if (uShadowOn < 0.5) return 1.0;
  vec2 at = (w.xz + n.xz * 0.35 - uCityAt.xy) / (2.0 * uCityAt.z); at.y = -at.y;
  if (max(abs(at.x), abs(at.y)) > 0.47) return 1.0;
  at += 0.5; float k = 0.5 / uCityAt.z, shut = 0.0;
  for (int i = 0; i < 8; i++) {
    float fi = float(i), an = fi * 2.3999 + 0.6, r = 0.5 + 0.62 * fi;
    float up = texture2D(uHighMap, at + vec2(cos(an), sin(an)) * r * k).r - w.y - 0.12;
    shut += clamp(up / (r * 1.1 + 0.5), 0.0, 1.0);
  }
  return 1.0 - 0.62 * smoothstep(0.0, 1.0, shut / 8.0);
}

// ---- PAINTED SURFACES (RB9): the original game's wall and ground textures, drawn by the shader as shading OVER each
// thing's own flat colour (as the old game's see-through canvas overlays were). Which pattern is in the colour's
// alpha: 1.0 = plain, 0.98 = pattern 1, 0.96 = pattern 2... (0.5 is still "the player's colour", 0 still "glows").
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
vec3 painted(vec3 base, float id, vec2 uv, vec3 w, float up) {
  vec3 c = base, soot = vec3(0.12, 0.09, 0.13);
  bool wall = up < 0.5;
  if (id > 20.5) { // (RB29) Victorian brick: small neat courses, most of a colour, the odd one burnt dark or pale, soot washed down from the top of each storey
    float row = floor(uv.y / 0.1); vec2 q = vec2(uv.x / 0.3 + 0.5 * mod(row, 2.0), uv.y / 0.1), cell = floor(q), f = fract(q); float r = h21(cell + 3.1);
    c *= 0.95 + 0.09 * r; c = mix(c, c * 0.66, step(0.95, r)); c = mix(c, c * 1.28, step(r, 0.045)); c *= 0.95 + 0.1 * vn(uv * 0.5);
    c = mix(c, c * 0.72, 0.6 * max(step(f.x, 0.05), step(f.y, 0.13)));
    c = mix(c, soot, 0.13 * smoothstep(0.6, 0.85, vn(vec2(uv.x * 1.3, uv.y * 0.16))));
  } else if (id > 19.5) { // (RB28) brick pavers underfoot: long bricks laid in pairs, turned square to each other (a basket weave), each baked a different red
    vec2 g = w.xz / 0.44, tile = floor(g), f = fract(g); float turn = mod(tile.x + tile.y, 2.0); if (turn > 0.5) f = f.yx;
    float half_ = floor(f.y * 2.0), r = h21(tile * 2.0 + half_ + 0.37); vec2 e = vec2(f.x, fract(f.y * 2.0));
    c *= 0.86 + 0.24 * r; c = mix(c, vec3(0.42, 0.2, 0.17), 0.5 * step(0.9, r)); c = mix(c, vec3(0.86, 0.5, 0.34), 0.35 * step(r, 0.12));
    c *= 0.92 + 0.14 * vn(w.xz * 0.35);                                                        // the whole floor worn unevenly
    c = mix(c, soot, 0.42 * max(max(step(e.x, 0.045), step(0.955, e.x)), max(step(e.y, 0.09), step(0.91, e.y))));
    c = mix(c, soot, 0.3 * smoothstep(0.72, 0.8, vn(w.xz * 0.8 + 5.0)));                       // trodden-in dirt
    c = mix(c, soot, 0.45 * step(abs(fract(vn(w.xz * 0.31 + 2.0) * 5.0) - 0.5), 0.012));       // a crack wandering across it
  } else if (id < 1.5) { // brick: courses and mortar, every brick a touch lighter or darker
    float row = floor(uv.y / 0.125); vec2 q = vec2(uv.x / 0.33 + 0.5 * mod(row, 2.0), uv.y / 0.125), cell = floor(q), f = fract(q);
    float r = h21(cell);
    if (r < 0.3) c *= 1.0 - (0.1 + 0.16 * h21(cell + 7.0)); else if (r > 0.78) c = mix(c, vec3(1.0, 0.9, 0.78), 0.1 + 0.1 * h21(cell + 3.0));
    c = mix(c, soot, 0.42 * max(step(f.x, 0.05), step(f.y, 0.13)));
  } else if (id < 2.5) { // whitewashed brick, the paint peeling off in patches
    float row = floor(uv.y / 0.125); vec2 q = vec2(uv.x / 0.33 + 0.5 * mod(row, 2.0), uv.y / 0.125), f = fract(q);
    float peel = smoothstep(0.74, 0.78, vn(uv * 1.1 + 3.0)) * step(w.y, 5.0);
    c = mix(mix(c, vec3(0.97, 0.95, 0.9), 0.78), c * 0.9, peel);
    c = mix(c, soot, mix(0.14, 0.4, peel) * max(step(f.x, 0.05), step(f.y, 0.13)));
  } else if (id < 3.5) { // cast concrete panels: joints, tie holes, a rust stain here and there
    vec2 f = fract(uv / 2.0);
    c *= 0.93 + 0.12 * vn(uv * 1.3);
    c = mix(c, soot, 0.4 * max(step(f.x, 0.014), step(f.y, 0.014)));
    vec2 hole = abs(fract(uv / 1.0) - 0.5); c = mix(c, soot, 0.5 * step(max(hole.x, hole.y), 0.03));
    c = mix(c, vec3(0.55, 0.3, 0.16), 0.35 * smoothstep(0.74, 0.8, vn(vec2(uv.x * 1.7, 5.0))) * smoothstep(1.0, 0.0, fract(uv.y / 2.0)));
  } else if (id < 4.5) { // small glazed tiles, dark grout, a shine on each
    vec2 q = uv / 0.25, cell = floor(q), f = fract(q); float r = h21(cell);
    if (r < 0.2) c *= 0.88; else if (r > 0.85) c = mix(c, vec3(1.0), 0.14);
    c = mix(c, vec3(1.0), 0.22 * step(0.16, f.x) * step(f.x, 0.5) * step(0.74, f.y) * step(f.y, 0.84));
    c = mix(c, soot, 0.45 * max(step(f.x, 0.07), step(f.y, 0.07)));
  } else if (id < 5.5) { // corrugated metal, rusting at the seams
    float t = abs(fract(uv.x / 0.125) - 0.5) * 2.0;
    c *= mix(1.16, 0.74, t);
    c = mix(c, soot, 0.4 * step(fract(uv.y / 1.0), 0.03));
    c = mix(c, vec3(0.6, 0.33, 0.18), 0.45 * smoothstep(0.62, 0.72, vn(uv * vec2(0.9, 0.5) + 11.0)));
  } else if (id < 6.5) { // painted clapboard: the shadow under each board, a few bare planks
    float b = uv.y / 0.164, f = fract(b);
    c *= 1.0 + 0.1 * smoothstep(0.75, 1.0, f) - 0.34 * smoothstep(0.22, 0.0, f);
    if (h21(vec2(floor(b), floor(uv.x / 1.7))) > 0.9) c = mix(c, vec3(0.62, 0.5, 0.36), 0.45);
  } else if (id < 7.5) { // dressed stone: big blocks with fine joints
    float row = floor(uv.y / 0.5); vec2 q = vec2(uv.x / 1.0 + 0.5 * mod(row, 2.0), uv.y / 0.5), cell = floor(q), f = fract(q);
    c *= 0.94 + 0.1 * h21(cell);
    c = mix(c, soot, 0.26 * max(step(f.x, 0.02), step(f.y, 0.04)));
  } else if (id < 8.5) { // render: patchy, with the odd damp patch
    c *= 0.94 + 0.1 * vn(uv * 1.4);
    c = mix(c, c * 0.84, smoothstep(0.66, 0.72, vn(uv * 0.33 + 9.0)));
  } else if (id < 9.5) { // grass: lighter and darker patches, tufts, the odd daisy
    vec2 g = w.xz;
    c *= 0.84 + 0.3 * vn(g * 0.3) ; c = mix(c, c * vec3(1.1, 1.06, 0.7), 0.5 * vn(g * 0.11 + 4.0));
    float tuft = h21(floor(g * 11.0)); c *= 1.0 - 0.08 * step(0.82, tuft);
    c = mix(c, vec3(1.0, 0.98, 0.85), 0.8 * step(0.9985, h21(floor(g * 12.0))));
  } else if (id < 10.5) { // paving slabs: staggered, each its own tone, a crack now and then
    vec2 g = w.xz; float row = floor(g.y / 1.2); vec2 q = vec2(g.x / 1.2 + 0.5 * mod(row, 2.0), g.y / 1.2), cell = floor(q), f = fract(q);
    c *= 0.93 + 0.11 * h21(cell);
    c = mix(c, soot, 0.3 * max(step(f.x, 0.025), step(f.y, 0.025)));
    c = mix(c, soot, 0.25 * step(0.9, h21(cell + 2.0)) * step(abs(f.x - f.y * 0.6 - 0.2), 0.012));
  } else if (id < 11.5) { // tarmac: gritty, with darker patches where it's been mended
    vec2 g = w.xz;
    c *= 0.9 + 0.18 * h21(floor(g * 9.0));
    c = mix(c, c * 0.8, smoothstep(0.68, 0.7, vn(g * 0.22 + 2.0)));
  } else if (id < 12.5) { // a tar and gravel roof: speckle, and the seams of the felt
    vec2 g = w.xz;
    c *= 0.9 + 0.2 * h21(floor(g * 8.0));
    vec2 f = fract(g / 3.0); c = mix(c, soot, 0.35 * max(step(f.x, 0.02), step(f.y, 0.02)));
  } else if (id < 13.5) { // trodden dirt: patches and pebbles
    vec2 g = w.xz;
    c *= 0.8 + 0.34 * vn(g * 0.7);
    c = mix(c, c * vec3(1.14, 1.1, 0.95), smoothstep(0.55, 0.75, vn(g * 0.23 + 7.0)));        // pale, dry patches
    c = mix(c, c * 0.72, smoothstep(0.7, 0.74, vn(g * 0.4 + 3.0)));                           // damp ones
    c = mix(c, c * 0.62, step(0.965, h21(floor(g * 7.0))));                                   // pebbles
    c = mix(c, c * 0.8, step(abs(fract(vn(g * 0.5) * 6.0) - 0.5), 0.04));                     // trodden tracks
    c = mix(c, vec3(0.42, 0.62, 0.3), step(0.992, h21(floor(g * 5.0))) * 0.8);                // a weed here and there
  } else if (id < 14.5) { // planks (stalls, fences, floors): boards with a seam and a little grain
    float b = uv.x / 0.22, f = fract(b);
    c *= 0.93 + 0.12 * h21(vec2(floor(b), 1.0));
    c = mix(c, soot, 0.3 * step(f, 0.06));
  }
  // soot and rain on every wall: dark at its foot, streaks running down
  if (wall && id < 8.5) {
    c = mix(c, soot, 0.42 * (1.0 - smoothstep(0.0, 0.75, w.y)) * (0.55 + 0.45 * vn(vec2(uv.x * 1.3, 2.0))));
    c = mix(c, soot, 0.14 * smoothstep(0.7, 0.78, vn(vec2(uv.x * 2.3, 7.0))) * (0.4 + 0.6 * vn(vec2(uv.x * 0.5, uv.y * 0.12))));
  }
  return c;
}

// ---- WINDOWS, DOORS, SHOP GLASS (RB10): the original game's, drawn on one flat piece each. For these the vertex
// colour is not a colour but DATA: r = this one's own random number, g = its style, b = how pale its frame is.
// uv runs 0..1 across the piece. Returns the colour in rgb and how much it glows in a.
vec4 glazed(float id, vec3 d, vec2 uv, float night) {
  vec3 ink = vec3(0.105, 0.078, 0.125), frame = mix(vec3(0.2, 0.17, 0.2), vec3(0.93, 0.9, 0.82), d.b);
  // (snapped: an interpolated value wobbles in its last bits, and the hashes below would turn that into speckle)
  float seed = floor(d.r * 200.0 + 0.5) / 200.0, style = floor(d.g * 8.0 + 0.5);
  float ex = min(uv.x, 1.0 - uv.x), ey = min(uv.y, 1.0 - uv.y), e = min(ex, ey);
  vec3 c; float glow = 0.0;
  if (id < 16.5) { // a window (15 = dark, 16 = lit)
    bool lit = id > 15.5;
    vec3 glass = lit ? mix(vec3(1.0, 0.72, 0.3), vec3(1.0, 0.86, 0.5), uv.y) : mix(vec3(0.16, 0.26, 0.42), vec3(0.32, 0.5, 0.7), uv.y);
    float streak = abs(fract((uv.x * 0.9 + uv.y * 0.8) + seed) - 0.5);
    glass = mix(glass, lit ? vec3(1.0, 0.95, 0.75) : vec3(0.62, 0.8, 0.95), step(streak, 0.07) * (lit ? 0.5 : 0.75));
    glass = mix(glass, lit ? vec3(1.0, 0.95, 0.75) : vec3(0.62, 0.8, 0.95), step(abs(streak - 0.16), 0.02) * 0.6);
    c = glass; glow = lit ? 1.0 : 0.0;
    float bars = max(step(abs(uv.x - 0.5), 0.035), step(abs(uv.y - 0.5), 0.03));
    if (style > 0.5 && style < 1.5) { // curtains drawn back to either side
      vec3 cloth = seed < 0.33 ? vec3(0.78, 0.2, 0.2) : seed < 0.66 ? vec3(0.92, 0.88, 0.74) : vec3(0.2, 0.5, 0.36);
      float drape = step(ex, 0.3 - 0.22 * uv.y) ; c = mix(c, cloth * (0.8 + 0.2 * step(0.5, fract(uv.x * 14.0))), drape * step(0.12, uv.y) + step(0.86, uv.y)); glow *= 0.8;
    } else if (style < 2.5 && style > 1.5) { // a blind, part way down
      float down = 0.35 + 0.4 * seed; if (uv.y > down) c = mix(vec3(0.9, 0.87, 0.78), vec3(0.72, 0.69, 0.6), step(0.6, fract(uv.y * 14.0))); glow *= 0.7;
    } else if (style > 2.5 && style < 3.5) { // painted shutters either side
      vec3 sh = seed < 0.25 ? vec3(0.16, 0.42, 0.3) : seed < 0.5 ? vec3(0.62, 0.16, 0.14) : seed < 0.75 ? vec3(0.15, 0.3, 0.55) : vec3(0.85, 0.62, 0.12);
      if (ex < 0.23) { c = sh * (0.78 + 0.22 * step(0.45, fract(uv.y * 11.0))); glow = 0.0; bars = step(abs(ex - 0.225), 0.012); }
    } else if (style > 3.5 && style < 4.5) { // boarded up
      float plank = floor(uv.y * 5.0); c = vec3(0.62, 0.45, 0.27) * (0.82 + 0.3 * fract(sin(plank * 12.9898 + seed * 40.0) * 43758.5453)); c = mix(c, ink, 0.6 * step(fract(uv.y * 5.0), 0.07));
      c = mix(c, ink, 0.5 * step(abs(fract(uv.x * 2.0 + plank * 0.37) - 0.5), 0.012)); glow = 0.0; bars = 0.0;
    } else if (style > 4.5 && style < 5.5) { // dark, with a pane out
      c = mix(vec3(0.1, 0.12, 0.18), glass, 0.45); glow = 0.0;
      vec2 q = uv - vec2(0.3 + 0.4 * seed, 0.62); c = mix(c, vec3(0.04, 0.04, 0.07), step(abs(q.x) + abs(q.y) * 0.8, 0.13));
    } else if (style > 5.5 && style < 6.5) { // tall, with an arched head
      vec2 q = vec2((uv.x - 0.5) * 2.0, (uv.y - 0.72) / 0.28); float out_ = step(1.0, q.x * q.x + q.y * q.y) * step(0.72, uv.y);
      bars = max(bars, step(abs(uv.y - 0.72), 0.02)); if (out_ > 0.5) { c = frame * 0.92; glow = 0.0; bars = 0.0; }
    } else if (style > 6.5) { // a glass curtain wall: big panes, a heavy grid
      bars = max(step(abs(fract(uv.x * 2.0) - 0.5), 0.47) , step(abs(fract(uv.y * 2.0) - 0.5), 0.47)); bars = 1.0 - bars; bars = max(step(fract(uv.x * 2.0), 0.06), step(fract(uv.y * 2.0), 0.05));
    }
    c = mix(c, frame, bars * step(0.1, e));
    c = mix(c, frame, step(e, 0.13));
    c = mix(c, ink, step(e, 0.045));
    if (bars > 0.5 || e < 0.13) glow = 0.0;
  } else if (id < 17.5) { // a shopfront's glass: three panes, the stock along the bottom, a sheen
    c = mix(vec3(0.62, 0.86, 0.95), vec3(0.8, 0.95, 1.0), uv.y);
    float streak = abs(fract(uv.x * 2.3 + uv.y * 0.55 + seed) - 0.5);
    c = mix(c, vec3(1.0), 0.55 * step(streak, 0.05) + 0.4 * step(abs(streak - 0.13), 0.018));
    float col = floor(uv.x * 16.0), hh = 0.12 + 0.2 * fract(sin(col * 91.7 + seed * 50.0) * 43758.5453), pick = fract(sin(col * 12.9898 + seed * 78.233) * 43758.5453);
    vec3 stock = pick < 0.2 ? vec3(0.88, 0.27, 0.18) : pick < 0.4 ? vec3(0.95, 0.74, 0.17) : pick < 0.6 ? vec3(0.18, 0.56, 0.82) : pick < 0.8 ? vec3(0.31, 0.68, 0.27) : vec3(0.66, 0.35, 0.56);
    if (uv.y < 0.1 + hh && uv.y > 0.1 && abs(fract(uv.x * 16.0) - 0.5) < 0.36) c = stock;
    if (uv.y < 0.1) c = frame * 0.8;
    c = mix(c, frame, max(step(abs(uv.x - 0.333), 0.008), step(abs(uv.x - 0.667), 0.008)));
    c = mix(c, frame, max(step(ey, 0.06), step(ex, 0.014)));
    c = mix(c, ink, max(step(ey, 0.022), step(ex, 0.006)));
    glow = 0.55 * step(0.1, uv.y) * step(0.014, ex);
  } else { // a door: panelled, a little window, a handle
    vec3 paint = seed < 0.2 ? vec3(0.55, 0.14, 0.13) : seed < 0.4 ? vec3(0.13, 0.36, 0.26) : seed < 0.6 ? vec3(0.14, 0.24, 0.42) : seed < 0.8 ? vec3(0.42, 0.26, 0.16) : vec3(0.2, 0.18, 0.22);
    c = paint;
    vec2 p1 = abs(uv - vec2(0.5, 0.3)) - vec2(0.27, 0.17), p2 = abs(uv - vec2(0.5, 0.72)) - vec2(0.27, 0.15);
    c = mix(c, paint * 0.72, step(max(p1.x, p1.y), 0.0) * step(-0.03, max(p1.x, p1.y)));
    if (max(p2.x, p2.y) < 0.0) { c = mix(vec3(0.3, 0.46, 0.64), vec3(0.6, 0.78, 0.92), step(abs(fract(uv.x + uv.y + seed) - 0.5), 0.08)); if (max(p2.x, p2.y) > -0.03) c = ink; }
    c = mix(c, vec3(0.95, 0.78, 0.25), step(length((uv - vec2(0.84, 0.5)) * vec2(1.0, 2.0)), 0.05));
    c = mix(c, frame, step(e, 0.09) * step(0.0, uv.y));
    c = mix(c, ink, max(step(ex, 0.04), step(1.0 - uv.y, 0.025)));
  }
  return vec4(c, glow * mix(0.25, 1.0, night));
}

void main() {
  vec3 n = normalize(vN);
  // alpha: 1 = painted, 0.5 = the player's colour (rgb is its shade), 0 = glows at night
  float team = step(0.25, vCol.a) * step(vCol.a, 0.75);
  float glow = step(vCol.a, 0.25);
  vec3 base = mix(vCol.rgb, vCol.rgb * uTeam, team);
  float lamp = 0.0; // (a lit window's own glow)
  float ndl = dot(n, uSun);
  vec3 amb = mix(uGnd, uSky, n.y * 0.5 + 0.5); float cut = 0.0; if (uCut.y > 0.0) { float az = abs(vW.z), ax = abs(vW.x), q = az > ax ? (vW.z < 0.0 ? 0.0 : 2.0) : (vW.x > 0.0 ? 1.0 : 3.0); cut = uCut.y * step(abs(q - uCut.x), 0.5) * smoothstep(34.0, 40.0, max(ax, az)); }
#ifdef SIGN
#ifdef ART
  { // (RB29) the architect's sheet: nothing there, lamplight, or paint (see archiart.ts)
    vec4 t = texture2D(uSign, vUv); if (t.a < 0.33) discard;
    base *= t.rgb; glow *= (1.0 - smoothstep(0.68, 0.84, t.a)) * mix(0.2, 0.62, uNight); } // (barely lit by day, warm after dark)
#else
  base *= texture2D(uSign, vUv).rgb;
#endif
#else
  // which painted surface (see above), fading to the plain colour far away so fine lines don't shimmer
  if (vCol.a > 0.75 && vCol.a < 0.995 && vInk < 0.5) {
    float far = 1.0 - smoothstep(28.0, 80.0, distance(cameraPosition, vW));
    float pid = floor((1.0 - vCol.a) / 0.01 + 0.5);
    if (pid > 14.5 && pid < 18.5) { vec4 gz = glazed(pid, vCol.rgb, vUv, uNight); base = gz.rgb; lamp = gz.a; }
    else if (pid > 18.5 && pid < 19.5) base = mix(base, vec3(0.97, 0.94, 0.86), step(0.5, fract(vUv.x * 5.0))) * (1.0 - 0.5 * step(vUv.y, 0.04)); // a striped awning
    else base = mix(base, painted(base, pid, vUv, vW, abs(n.y)), far);
  }
#endif
  if (cut > 0.0 && vInk < 0.5) base *= 1.0 - cut * 0.82 * max(step(0.3, lamp), glow); // (RB42: nobody is in, or they are sat in the dark)
  // cel shading, as in the original game: flat colour in two hard bands (lit, and a cooler shadow), nothing else
  float d = smoothstep(0.02, 0.07, ndl);
  vec3 c;
  if (uLit < 0.5) {
    vec3 shade = mix(vec3(0.74, 0.76, 0.92), vec3(1.0), d);
    c = base * shade * (amb + uSunCol * d);
  } else if (vInk > 0.5) c = base; // (the outline is one flat colour: nothing to light)
  else {
    vec3 view = normalize(cameraPosition - vW);
#ifndef SIGN
    // glass by day: the sky in it, more the more edge-on you look
    if (vCol.a > 0.75 && vCol.a < 0.995) { float pid = floor((1.0 - vCol.a) / 0.01 + 0.5);
      if (pid > 14.5 && pid < 17.5 && lamp < 0.9) { vec3 r = reflect(-view, n); float e = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)), f = pow(1.0 - max(dot(view, n), 0.0), 3.0);
        vec3 sky = mix(hazeToward(r), uTop, smoothstep(0.0, 0.6, r.y)); base = mix(base, sky, step(0.13, e) * (0.16 + 0.55 * f) * (1.0 - 0.75 * uNight)); } }
#endif
    // indoors: the shop's own lamps, and the sun only where it comes in
    float roof = texture2D(uInMap, vec2(vW.x + n.x * 0.3, -(vW.z + n.z * 0.3)) / (2.0 * uInHalf) + 0.5).r * 15.94;
    float inside = roof > 0.4 && vW.y + n.y * 0.3 < roof ? 1.0 : 0.0;
    if (vBody < 0.5) d = smoothstep(0.10, 0.25, ndl); // (a wall the sun only skims along fades out of it: a shadow that shallow smears)
    if (d > 0.0) d *= sunAt(vW, n);
    float open_ = mix(openSky(vW, n), 1.0, inside);
    // (RB42) WET GROUND: darker, a flat sheen of sky where you look along it, and the rings the drops make. Nothing is reflected: it only looks as if it might be
    if (uWet.x > 0.0 && inside < 0.5 && vBody < 0.5 && n.y > 0.7 && vW.y < 1.4) {
      float puddle = smoothstep(0.35, 0.65, texture2D(uGrain, vW.xz * 0.021).r + 0.12 * uWet.x), far2 = distance(cameraPosition, vW), f = pow(1.0 - max(dot(view, n), 0.0), 2.5); base *= 1.0 - uWet.x * (0.22 + 0.16 * puddle);
      base = mix(base, mix(uHor, uTop, 0.35) * 0.9, uWet.x * f * (0.22 + 0.4 * puddle));
      if (uWet.z > 0.5 && far2 < 13.0) { vec2 g = vW.xz * 1.35, id = floor(g); float h = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453), t = fract(uTime * (0.9 + h * 0.5) + h * 7.0); vec2 c0 = 0.3 + 0.4 * vec2(fract(h * 17.0), fract(h * 31.0)); float ring = length(fract(g) - c0) - t * 0.26; base += vec3(0.16, 0.18, 0.2) * step(abs(ring), 0.018) * (1.0 - t) * step(h, uWet.y * 0.8) * (1.0 - far2 / 13.0) * mix(1.0, 0.45, uNight); }
    }
    // three flat tones: shadow (cool, with a little warmth off the ground), sun, and full in the sun's face
    vec3 shadeTint = mix(vec3(0.90, 0.88, 1.03), vec3(0.92, 0.94, 1.02), uNight);
    vec3 lightIn = amb * mix(shadeTint * open_, vec3(1.0), d) + uSunCol * d * (1.0 + 0.16 * smoothstep(0.60, 0.66, ndl));
    float key = smoothstep(0.02, 0.07, dot(n, vec3(0.2425, 0.8729, 0.4235)));
    vec3 room = mix(vec3(0.50, 0.47, 0.47), vec3(1.10, 1.01, 0.86), key) * uIndoor + amb * (1.0 - uIndoor) * 0.8 + uSunCol * d * 0.55;
    room *= 1.0 - 0.6 * cut; lightIn = mix(lightIn, room, inside);
    // the street lamps nearest you, and the police's lights
    for (int i = 0; i < LAMPS; i++) {
      vec3 to = uLamp[i].xyz - vW; float far_ = length(to);
      if (far_ < uLamp[i].w) { float k = 1.0 - far_ / uLamp[i].w; lightIn += uLampCol[i] * k * k * (0.35 + 0.65 * max(dot(n, to / far_), 0.0)) * (1.0 - inside) * (1.0 - cut); }
    }
    c = base * lightIn;
    // people: a thin edge of light on the sun's side, so they stand out from the street
    if (vBody > 0.5) c += (uSunCol * 0.55 + amb * 0.25) * smoothstep(0.62, 0.70, 1.0 - max(dot(view, n), 0.0)) * smoothstep(-0.1, 0.4, dot(n, uSun)) * 0.35;
  }
  c += base * glow * mix(0.5, 2.6, max(uNight, uWet.y * 0.45)) * (1.0 - cut * 0.93);
  c += base * lamp * 1.5 * (1.0 - cut);
  c = mix(c, uInk * mix(1.0, 0.55, uNight), step(0.5, vInk));
#ifdef LOOT
  { // rarity: a rim of its colour where the surface turns away, a slow band of light across the best things, and the halo shell in flat colour
    float shim = floor(vFx + 0.001), rimK = fract(vFx + 0.001);
    float pulse = 0.5 + 0.5 * sin(uTime * 3.2 + vW.x * 2.0);
    if (vInk < 0.5) {
      float rim = pow(1.0 - max(dot(n, normalize(cameraPosition - vW)), 0.0), 2.0);
      c += vRare.rgb * rim * rimK * 1.6;
      float band = smoothstep(0.9, 1.0, sin((vW.x + vW.z) * 4.0 + vW.y * 7.0 - uTime * 2.2));
      c += mix(vRare.rgb, vec3(1.0), 0.5) * band * 0.4 * shim;
    } else if (vInk > 1.5) c = vRare.rgb * (1.0 + 0.22 * pulse * shim);
  }
#endif
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
#ifdef USE_FOG
  if (uLit < 0.5) gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth));
  else { // the haze takes the sky's own colour in that direction, so the city melts into the sunset
    vec3 to = vW - cameraPosition, hz = sRGBTransferOETF(vec4(hazeToward(normalize(to)), 1.0)).rgb;
    gl_FragColor.rgb = mix(gl_FragColor.rgb, hz, smoothstep(fogNear, fogFar, vFogDepth));
  }
#endif
}`;

const OVER = new THREE.Color(), OVER2 = new THREE.Color(), OVER3 = new THREE.Color();
export class Look {
  readonly uniforms = {
    uSun: { value: new THREE.Vector3(-0.5, 0.8, 0.45).normalize() }, uSunCol: { value: new THREE.Color() },
    uSky: { value: new THREE.Color() }, uGnd: { value: new THREE.Color() }, uInk: { value: new THREE.Color(0x1b1420) }, // (the original game's outline colour)
    uNight: { value: 0 }, uTime: { value: 0 }, uGrain: { value: null as THREE.Texture | null }, uSign: { value: null as THREE.Texture | null },
    // (RB26.1) the new light: 1 = on; how lit the shops' insides are; the sky's colours; the eight lamps nearest you
    uLit: { value: 1 }, uIndoor: { value: 1 }, uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uCloud: { value: new THREE.Color() }, uUnder: { value: new THREE.Color() },
    uWet: { value: new THREE.Vector3(0, 0, 0) }, uCut: { value: new THREE.Vector2(0, 0) },
    uDisc: { value: new THREE.Vector3(0, 1, 0) }, uMoon: { value: new THREE.Vector3(0, 1, 0) },
    uLamp: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -99, 0, 0)) }, uLampCol: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) },
  };
  private fog = THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
  private byTeam = new Map<string, THREE.ShaderMaterial>();
  sky = { top: new THREE.Color(), horizon: new THREE.Color() };

  constructor(grain: THREE.Texture, sign: THREE.Texture, private sun: SunShadows) {
    grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
    grain.colorSpace = THREE.NoColorSpace;
    this.uniforms.uGrain.value = grain;
    this.uniforms.uSign.value = sign;
  }

  /** The material for things in this player colour (white = no tint: the yard, loot). */
  material(team = "#ffffff", sign = false, loot = false): THREE.ShaderMaterial {
    const key = team + (sign ? "/sign" : "") + (loot ? "/loot" : "");
    let m = this.byTeam.get(key);
    if (!m) {
      m = new THREE.ShaderMaterial({
        uniforms: { ...this.uniforms, ...this.sun.uniforms, ...this.fog, uTeam: { value: new THREE.Color(team) } },
        vertexShader: VERT, fragmentShader: FRAG, fog: true, defines: sign ? { SIGN: 1 } : loot ? { LOOT: 1 } : {},
      });
      this.byTeam.set(key, m);
    }
    return m;
  }

  /** (RB28) the same light on somebody else's painted sheet (the clock tower's, TNN's screens) */
  sheet(texture: THREE.Texture): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({ uniforms: { ...this.uniforms, ...this.sun.uniforms, ...this.fog, uTeam: { value: new THREE.Color(1, 1, 1) }, uSign: { value: texture } }, vertexShader: VERT, fragmentShader: FRAG, fog: true, defines: { SIGN: 1 } });
  }

  /** (RB29) the architect's sheet: a picture you can see through in places */
  art(texture: THREE.Texture): THREE.ShaderMaterial { const m = this.sheet(texture); m.defines = { SIGN: 1, ART: 1 }; return m; }

  /** Day or night: the workshop's light colours, and the game's sky and fog. */
  private hazeK = 1; private fogBase = { near: 50, far: 170 };
  /** How far the street's haze reaches: 1 = as set for walking about; more for a camera high above. */
  haze(scene: THREE.Scene, k: number) {
    if (k === this.hazeK || !scene.fog) return;
    this.hazeK = k;
    const f = scene.fog as THREE.Fog;
    f.near = this.fogBase.near * k; f.far = this.fogBase.far * k;
    this.fog.fogNear.value = f.near; this.fog.fogFar.value = f.far;
  }
  /** has the hour been set since the sky was last clouded over? and how to set it again */
  private fresh = false; private again: () => void = () => {};
  /** (RB26.1) everything lit takes this hour's light (in place: nothing is rebuilt, so it can change every frame) */
  setHour(scene: THREE.Scene, h: Hour) {
    this.fresh = true; this.again = () => this.setHour(scene, h); const u = this.uniforms, n = h.night;
    u.uNight.value = n; u.uSun.value.copy(h.dir); u.uSunCol.value.copy(h.sun); u.uSky.value.copy(h.sky); u.uGnd.value.copy(h.gnd);
    u.uTop.value.copy(h.top); u.uHor.value.copy(h.hor); u.uGlow.value.copy(h.glow); u.uCloud.value.copy(h.cloud); u.uUnder.value.copy(h.under); u.uDisc.value.copy(h.sunDir); u.uMoon.value.copy(h.moonDir);
    this.sky.top.copy(h.top); this.sky.horizon.copy(h.hor);
    if (!scene.fog) scene.fog = new THREE.Fog(0xffffff, 50, 170);
    const f = scene.fog as THREE.Fog; f.color.copy(h.hor); this.fogBase.near = 50 - 18 * n; this.fogBase.far = 170 - 38 * n;
    f.near = this.fogBase.near * this.hazeK; f.far = this.fogBase.far * this.hazeK;
    if (scene.background instanceof THREE.Color) scene.background.copy(h.hor); else scene.background = h.hor.clone();
  }
  /** (RB42) the same hour under a cloud: call it after `setHour`, every time. `k`: how grey, `rain`: how much of the distance it hides */
  overcast(scene: THREE.Scene, k: number, rain: number) {
    // (RB43.1: and if nobody has set the hour since the last time, it is set again here first. It took a quarter off the distance every FRAME: in the music shop with its lights off, in the rain, or at any hour that stands still, the whole street went white within a second)
    if (!this.fresh) this.again(); if (k <= 0.001) return; this.fresh = false; const u = this.uniforms, n = u.uNight.value, l = 0.62 * (1 - n) + 0.05 * n, grey = OVER.setRGB(l * 0.86, l * 0.95, l * 1.06), low = OVER2.setRGB(l * 1.12, l * 1.17, l * 1.2);
    u.uSunCol.value.multiplyScalar(1 - 0.7 * k); u.uSky.value.lerp(OVER3.setRGB(l * 0.98, l * 1.02, l * 1.12), 0.55 * k * (1 - n)); u.uTop.value.lerp(grey, 0.85 * k); u.uHor.value.lerp(low, 0.8 * k); u.uGlow.value.multiplyScalar(1 - 0.9 * k); u.uCloud.value.lerp(low, 0.7 * k); u.uUnder.value.lerp(grey, 0.75 * k);
    this.sky.top.copy(u.uTop.value); this.sky.horizon.copy(u.uHor.value); const f = scene.fog as THREE.Fog | null; if (f) { f.color.copy(u.uHor.value); f.near *= 1 - 0.25 * rain; f.far *= 1 - 0.2 * rain; } if (scene.background instanceof THREE.Color) scene.background.copy(u.uHor.value);
  }
  /** `dusk` (A3, the menu's sunset): a low orange sun, long warm light, the windows and lamps coming on */
  setTime(scene: THREE.Scene, night: boolean, dusk = false) {
    this.fresh = true; this.again = () => this.setTime(scene, night, dusk);
    const u = this.uniforms;
    u.uNight.value = night ? 1 : dusk ? 0.6 : 0;
    u.uSun.value.set(-0.5, 0.8, 0.45).normalize();
    if (dusk) {
      u.uSun.value.set(-0.78, 0.34, 0.5).normalize();
      u.uSunCol.value.setRGB(0.78, 0.44, 0.26); u.uSky.value.setRGB(0.42, 0.36, 0.52); u.uGnd.value.setRGB(0.3, 0.22, 0.26);
      this.sky.top.set("#2f3f86"); this.sky.horizon.set("#ff9d5c");
    } else if (night) {
      u.uSunCol.value.setRGB(0.2, 0.27, 0.48); u.uSky.value.setRGB(0.1, 0.13, 0.27); u.uGnd.value.setRGB(0.05, 0.05, 0.1);
      this.sky.top.set("#0d1228"); this.sky.horizon.set("#3a2f4a");
    } else {
      u.uSunCol.value.setRGB(0.62, 0.6, 0.55); u.uSky.value.setRGB(0.62, 0.64, 0.7); u.uGnd.value.setRGB(0.5, 0.47, 0.46);
      this.sky.top.set("#4aa8e8"); this.sky.horizon.set("#cfeaf7");
    }
    const fog = new THREE.Fog(dusk ? 0xd98a6a : this.sky.horizon.getHex(), night ? 30 : dusk ? 42 : 50, night ? 130 : dusk ? 150 : 170);
    scene.fog = fog;
    this.fogBase = { near: fog.near, far: fog.far }; this.hazeK = 1;
    scene.background = this.sky.horizon.clone();
    // (three sets a material's fog uniforms from scene.fog each frame; these are the shared objects it writes to)
    this.fog.fogColor.value.copy(fog.color); this.fog.fogNear.value = fog.near; this.fog.fogFar.value = fog.far;
  }
}

export interface SignSpec { text: string; board: string; ink: string; aspect: number }
export const signKey = (s: { text?: string; board?: string; ink?: string }) => `${s.text}|${s.board}|${s.ink}`;

/** Every sign in the map, hand-lettered on one sheet (parody names only). Returns the texture and each sign's UVs. */
const SHEET = 4096;
/** Where each different sign goes on the sheet, and how tall the lettering is. (RB43) The widest first, each on the first row with room for it: in the order they came, one row in eight was wasted. If they still don't all fit at 64 pixels tall they ALL get a
 *  little smaller, a step at a time: it used to leave out the ones it came to last, and a board with no place on the sheet is a bright red blank (the alleys' name boards were) */
export function packSigns(specs: SignSpec[]) {
  const seen = new Set<string>(), each = specs.filter((s) => { const k = signKey(s); if (seen.has(k)) return false; seen.add(k); return true; });
  for (let row = 64; ; row -= 2) {
    const rows: number[] = [], spot = new Map<string, [number, number]>(), list = each.map((s) => ({ s, w: Math.min(SHEET, Math.max(Math.round(row * 0.94), Math.round(row * s.aspect))) })), most = Math.floor(SHEET / (row + 4)); let fits = true;
    for (const { s, w } of [...list].sort((m, n) => n.w - m.w)) { let r = rows.findIndex((u) => u + w <= SHEET); if (r < 0) { if (rows.length >= most) { fits = false; break; } r = rows.push(0) - 1; } spot.set(signKey(s), [rows[r], r * (row + 4)]); rows[r] += w + 4; }
    if (fits || row <= 24) { if (!fits) console.warn("the sign sheet is full"); return { row, rows: rows.length, spot, list }; }
  }
}
export function paintSigns(specs: SignSpec[]): { texture: THREE.CanvasTexture; height: number; rects: Map<string, [number, number, number, number]> } {
  // (RB27.1: only as tall as the words need: it was always 4096 x 4096, 85 MB on the graphics card)
  const W = SHEET, cv = document.createElement("canvas"), { row: ROW, rows, spot, list } = packSigns(specs);
  const H = Math.min(4096, Math.ceil((Math.max(1, rows) * (ROW + 4)) / 64) * 64);
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d")!;
  let seed = 12345;
  const r = () => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed / 4294967296; };
  // (the chunky lettering the menus use, as the original game's shop signs had; it falls back if the font hasn't loaded)
  const FONT = "Bungee, Impact, 'Arial Black', 'DejaVu Sans Condensed', sans-serif";
  const rects = new Map<string, [number, number, number, number]>();
  for (const { s, w } of list) {
    const key = signKey(s), at = spot.get(key); if (!at) continue; const [x, y] = at;
    g.save(); g.beginPath(); g.rect(x, y, w, ROW); g.clip();
    g.fillStyle = s.board; g.fillRect(x, y, w, ROW);
    for (let i = 0; i < Math.ceil(w / 40); i++) { // a few dry brush marks
      g.strokeStyle = `rgba(${r() < 0.5 ? "255,250,230" : "90,70,50"},${0.06 + r() * 0.1})`; g.lineWidth = 5 + r() * 12; g.lineCap = "round";
      g.beginPath(); const yy = y + r() * ROW, x0 = x + r() * w; g.moveTo(x0, yy); g.lineTo(x0 + 40 + r() * 120, yy + (r() - 0.5) * 10); g.stroke();
    }
    // the words, fitted to the board, each letter a little off true
    let size = ROW * 0.72;
    g.font = `${size}px ${FONT}`;
    const fit = (w - 16) / g.measureText(s.text).width;
    if (fit < 1) size *= fit;
    g.font = `${size}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = s.ink;
    const widths = [...s.text].map((ch) => g.measureText(ch).width), total = widths.reduce((a, b) => a + b, 0);
    let cx = x + w / 2 - total / 2;
    [...s.text].forEach((ch, i) => {
      g.save(); g.translate(cx + widths[i] / 2, y + ROW / 2 + (r() - 0.5) * 0.08 * size); g.rotate((r() - 0.5) * 0.09);
      g.fillText(ch, 0, 0); g.restore();
      cx += widths[i];
    });
    g.restore();
    rects.set(key, [(x + 1) / W, (y + 1) / H, (x + w - 1) / W, (y + ROW - 1) / H]);
  }
  const texture = new THREE.CanvasTexture(cv);
  texture.colorSpace = THREE.SRGBColorSpace; texture.flipY = false; texture.anisotropy = 4;
  texture.onUpdate = () => { cv.width = cv.height = 1; }; // (RB27.1: the card has it: the painting itself, as big again in ordinary memory, can go)
  return { texture, rects, height: H };
}
