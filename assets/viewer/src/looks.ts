// The three art options. Each look is one shader (a #define picks the branch) plus an outline rule.
import * as THREE from "three";

export type Look = "toy" | "card" | "comic";

export const LOOKS: Record<Look, { name: string; blurb: string; outline: { width: number; color: number; all: boolean } | null;
  bg: [string, string]; bgNight: [string, string]; ground: [number, number, number] }> = {
  toy: {
    name: "A: TOY TOWN", blurb: "smooth, glossy, clean colours, no outlines", outline: null,
    bg: ["#8fd3ff", "#e8f7ff"], bgNight: ["#0b1030", "#27305c"], ground: [0x7ccf5a, 0x8fdc68, 0xe9d9a8],
  },
  card: {
    name: "B: PAINTED CARDBOARD + RUBBER HOSE", blurb: "wonky, taped, painted; outline on people and loot only",
    outline: { width: 0.011, color: 0x2a1c18, all: false },
    bg: ["#9cc7d8", "#f3e6c8"], bgNight: ["#0d1228", "#3a2f4a"], ground: [0x6f9a4a, 0x86a955, 0xa98a5c],
  },
  comic: {
    name: "C: COMIC BOOK", blurb: "angular, hard shadows, halftone dots, thick ink on everything",
    outline: { width: 0.022, color: 0x0c0a10, all: true },
    bg: ["#ffd23f", "#ff9f1c"], bgNight: ["#1b0f3a", "#3d1d6b"], ground: [0x55c46a, 0x55c46a, 0xf2c14e],
  },
};

const VERT = /* glsl */ `
attribute vec4 color;
varying vec4 vCol; varying vec3 vN; varying vec3 vW; varying vec2 vUv;
void main() {
  vCol = color; vUv = uv;
  vN = normalize(mat3(modelMatrix) * normal);
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */ `
uniform vec3 uSun, uSunCol, uSky, uGnd, uLamp, uLampCol;
uniform float uNight;
uniform vec3 uTeam;
uniform sampler2D uGrain;
varying vec4 vCol; varying vec3 vN; varying vec3 vW; varying vec2 vUv;
void main() {
#ifdef GROUND
  if (length(vW.xz) > 5.6) discard;
#endif
  vec3 n = normalize(vN);
  vec3 V = normalize(cameraPosition - vW);
  // alpha: 1 = painted, 0.5 = the player's colour (rgb is its shade), 0 = glows at night
  float team = step(0.25, vCol.a) * step(vCol.a, 0.75);
  float glow = step(vCol.a, 0.25);
  vec3 base = mix(vCol.rgb, vCol.rgb * uTeam, team);
  float ndl = dot(n, uSun);
  vec3 amb = mix(uGnd, uSky, n.y * 0.5 + 0.5);
  vec3 Ld = uLamp - vW; float ld = length(Ld);
  vec3 lamp = uLampCol * uNight * max(dot(n, Ld / ld) * 0.6 + 0.4, 0.0) / (1.0 + ld * ld * 0.55);
  vec3 c;
#if LOOK == 0
  // toy: a soft wrap light, a glossy highlight, a little rim
  float d = smoothstep(-0.35, 0.9, ndl);
  c = base * (amb + uSunCol * d + lamp);
  float sp = pow(max(dot(n, normalize(uSun + V)), 0.0), 48.0) * step(0.0, ndl);
  c += uSunCol * sp * 0.30;
  c += uSky * pow(1.0 - max(dot(n, V), 0.0), 3.0) * 0.25;
#elif LOOK == 1
  // painted: three soft bands, brush mottling and fibres from the grain sheet, cool shadows
  vec3 g = texture2D(uGrain, vUv * 1.3).rgb;
  base *= 0.84 + 0.30 * g.r;
  base *= 0.93 + 0.12 * g.b;
  float h = ndl * 0.5 + 0.5 + (g.r - 0.5) * 0.10;
  float d = smoothstep(0.36, 0.44, h) * 0.55 + smoothstep(0.68, 0.76, h) * 0.45;
  vec3 shade = mix(vec3(0.80, 0.84, 1.0), vec3(1.0), d);
  c = base * shade * (amb + uSunCol * d + lamp);
#else
  // comic: one hard shadow edge, halftone dots in the shadow, a hard highlight
  float lit = step(0.08, ndl);
  vec2 p = mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy / 7.0;
  float dotR = length(fract(p) - 0.5);
  float deep = clamp(0.30 - ndl * 0.9, 0.0, 0.62);
  float ink = (1.0 - lit) * step(dotR, deep);
  c = base * (amb * 1.15 + uSunCol * lit + lamp);
  c *= mix(1.0, 0.55, ink);
  c += uSunCol * step(0.965, dot(n, normalize(uSun + V))) * lit * 0.45;
#endif
  c += base * glow * mix(0.5, 2.6, uNight);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

export function makeUniforms(grain: THREE.Texture) {
  return {
    uSun: { value: new THREE.Vector3(0.45, 0.8, 0.5).normalize() }, uSunCol: { value: new THREE.Color() },
    uSky: { value: new THREE.Color() }, uGnd: { value: new THREE.Color() },
    uLamp: { value: new THREE.Vector3() }, uLampCol: { value: new THREE.Color(2.4, 1.5, 0.6) },
    uNight: { value: 0 }, uGrain: { value: grain }, uTeam: { value: new THREE.Color("#2fb6ff") },
  };
}
export type Uniforms = ReturnType<typeof makeUniforms>;

export function setTime(u: Uniforms, night: boolean) {
  u.uNight.value = night ? 1 : 0;
  if (night) {
    u.uSunCol.value.setRGB(0.20, 0.27, 0.48); u.uSky.value.setRGB(0.10, 0.13, 0.27); u.uGnd.value.setRGB(0.05, 0.05, 0.10);
  } else {
    u.uSunCol.value.setRGB(0.80, 0.74, 0.62); u.uSky.value.setRGB(0.50, 0.55, 0.66); u.uGnd.value.setRGB(0.42, 0.36, 0.30);
  }
}

/** The four player colours (shared/src/constants.ts PLAYER_COLORS). */
export const TEAM = ["#ff5a3c", "#2fb6ff", "#ffd23c", "#9b5cff"];

export function lookMaterial(look: Look, u: Uniforms, ground = false) {
  const defines: Record<string, string | number> = { LOOK: look === "toy" ? 0 : look === "card" ? 1 : 2 };
  if (ground) defines.GROUND = 1;
  return new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, defines });
}

/** An inverted hull: the back faces, pushed out along smoothed normals, in one flat colour. */
export function outlineMaterial(width: number, color: number) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uW: { value: width }, uC: { value: new THREE.Color(color) } },
    vertexShader: `uniform float uW; void main(){ vec4 w = modelMatrix * vec4(position + normal * uW, 1.0); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uC; void main(){ gl_FragColor = vec4(uC, 1.0); \n#include <colorspace_fragment>\n }`,
  });
}
