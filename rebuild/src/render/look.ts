// THE LOOK (Blake, RB3: "go back to the original Box Fort Banditz art style"): flat bold colour, cel-shaded in two
// hard bands, a thick dark ink outline on everything, bean people. (RB1-RB2 used the painted-cardboard look; Blake
// played it and preferred the original.) One program for everything: skinning (the beans move), instancing, fog, the
// ink outline in the same draw, and signs. Colour is in the vertices (alpha 0.5 = takes `uTeam`, 0 = glows at night).
import * as THREE from "three";

const VERT = /* glsl */ `
attribute vec4 color;
attribute float ink;
varying vec4 vCol; varying vec3 vN; varying vec3 vW; varying vec2 vUv; varying float vInk;
#include <common>
#include <skinning_pars_vertex>
#include <fog_pars_vertex>
void main() {
  vCol = color; vUv = uv; vInk = ink;
  #include <skinbase_vertex>
  vec3 objectNormal = normal;
  #include <skinnormal_vertex>
  vec3 transformed = position;
  #include <skinning_vertex>
#ifdef USE_INSTANCING
  objectNormal = mat3(instanceMatrix) * objectNormal;
  transformed = (instanceMatrix * vec4(transformed, 1.0)).xyz;
#endif
#ifdef USE_INSTANCING_COLOR
  vCol.rgb *= instanceColor;
#endif
  vN = normalize(mat3(modelMatrix) * objectNormal);
  vec4 w = modelMatrix * vec4(transformed, 1.0);
  vW = w.xyz;
  vec4 mvPosition = viewMatrix * w;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAG = /* glsl */ `
uniform vec3 uSun, uSunCol, uSky, uGnd, uInk, uTeam;
uniform float uNight;
uniform sampler2D uGrain;
#ifdef SIGN
uniform sampler2D uSign;
#endif
varying vec4 vCol; varying vec3 vN; varying vec3 vW; varying vec2 vUv; varying float vInk;
#include <common>
#include <fog_pars_fragment>
void main() {
  vec3 n = normalize(vN);
  // alpha: 1 = painted, 0.5 = the player's colour (rgb is its shade), 0 = glows at night
  float team = step(0.25, vCol.a) * step(vCol.a, 0.75);
  float glow = step(vCol.a, 0.25);
  vec3 base = mix(vCol.rgb, vCol.rgb * uTeam, team);
  float ndl = dot(n, uSun);
  vec3 amb = mix(uGnd, uSky, n.y * 0.5 + 0.5);
#ifdef SIGN
  base *= texture2D(uSign, vUv).rgb;
#endif
  // cel shading, as in the original game: flat colour in two hard bands (lit, and a cooler shadow), nothing else
  float d = smoothstep(0.02, 0.07, ndl);
  vec3 shade = mix(vec3(0.74, 0.76, 0.92), vec3(1.0), d);
  vec3 c = base * shade * (amb + uSunCol * d);
  c += base * glow * mix(0.5, 2.6, uNight);
  c = mix(c, uInk * mix(1.0, 0.55, uNight), step(0.5, vInk));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

export class Look {
  readonly uniforms = {
    uSun: { value: new THREE.Vector3(-0.5, 0.8, 0.45).normalize() }, uSunCol: { value: new THREE.Color() },
    uSky: { value: new THREE.Color() }, uGnd: { value: new THREE.Color() }, uInk: { value: new THREE.Color(0x1b1420) }, // (the original game's outline colour)
    uNight: { value: 0 }, uGrain: { value: null as THREE.Texture | null }, uSign: { value: null as THREE.Texture | null },
  };
  private fog = THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
  private byTeam = new Map<string, THREE.ShaderMaterial>();
  sky = { top: new THREE.Color(), horizon: new THREE.Color() };

  constructor(grain: THREE.Texture, sign: THREE.Texture) {
    grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
    grain.colorSpace = THREE.NoColorSpace;
    this.uniforms.uGrain.value = grain;
    this.uniforms.uSign.value = sign;
  }

  /** The material for things in this player colour (white = no tint: the yard, loot). */
  material(team = "#ffffff", sign = false): THREE.ShaderMaterial {
    const key = team + (sign ? "/sign" : "");
    let m = this.byTeam.get(key);
    if (!m) {
      m = new THREE.ShaderMaterial({
        uniforms: { ...this.uniforms, ...this.fog, uTeam: { value: new THREE.Color(team) } },
        vertexShader: VERT, fragmentShader: FRAG, fog: true, defines: sign ? { SIGN: 1 } : {},
      });
      this.byTeam.set(key, m);
    }
    return m;
  }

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
  setTime(scene: THREE.Scene, night: boolean) {
    const u = this.uniforms;
    u.uNight.value = night ? 1 : 0;
    if (night) {
      u.uSunCol.value.setRGB(0.2, 0.27, 0.48); u.uSky.value.setRGB(0.1, 0.13, 0.27); u.uGnd.value.setRGB(0.05, 0.05, 0.1);
      this.sky.top.set("#0d1228"); this.sky.horizon.set("#3a2f4a");
    } else {
      u.uSunCol.value.setRGB(0.62, 0.6, 0.55); u.uSky.value.setRGB(0.62, 0.64, 0.7); u.uGnd.value.setRGB(0.5, 0.47, 0.46);
      this.sky.top.set("#4aa8e8"); this.sky.horizon.set("#cfeaf7");
    }
    const fog = new THREE.Fog(this.sky.horizon.getHex(), night ? 30 : 50, night ? 130 : 170);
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
export function paintSigns(specs: SignSpec[]): { texture: THREE.CanvasTexture; rects: Map<string, [number, number, number, number]> } {
  const W = 2048, H = 2048, ROW = 80, cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d")!;
  let seed = 12345;
  const r = () => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed / 4294967296; };
  const FONT = "Impact, 'Arial Black', 'DejaVu Sans Condensed', sans-serif";
  const rects = new Map<string, [number, number, number, number]>();
  let x = 0, y = 0;
  for (const s of specs) {
    const key = signKey(s);
    if (rects.has(key)) continue;
    const w = Math.min(W, Math.max(60, Math.round(ROW * s.aspect)));
    if (x + w > W) { x = 0; y += ROW + 4; }
    if (y + ROW > H) { console.warn("the sign sheet is full"); break; }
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
    x += w + 4;
  }
  const texture = new THREE.CanvasTexture(cv);
  texture.colorSpace = THREE.SRGBColorSpace; texture.flipY = false; texture.anisotropy = 4;
  return { texture, rects };
}
