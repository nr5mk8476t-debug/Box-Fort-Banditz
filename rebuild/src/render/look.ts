// THE LOOK (Blake, AS2): painted cardboard with rubber-hose people. This is the asset workshop's "card" shader
// (assets/viewer/src/looks.ts), brought into the game: the same three soft paint bands, grain mottling and cool
// shadows, plus what a game needs: skinning (the Bandits move), fog, the ink outline in the same draw, and signs.
// One program for everything; a material per player colour only (the hat and gloves take `uTeam`).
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
  vec3 g = vec3(0.5);
#else
  vec3 g = texture2D(uGrain, vUv * 1.3).rgb;
  base *= 0.84 + 0.30 * g.r;
  base *= 0.93 + 0.12 * g.b;
#endif
  float h = ndl * 0.5 + 0.5 + (g.r - 0.5) * 0.10;
  float d = smoothstep(0.36, 0.44, h) * 0.55 + smoothstep(0.68, 0.76, h) * 0.45;
  vec3 shade = mix(vec3(0.80, 0.84, 1.0), vec3(1.0), d);
  vec3 c = base * shade * (amb + uSunCol * d);
  c += base * glow * mix(0.5, 2.6, uNight);
  c = mix(c, uInk * mix(1.0, 0.45, uNight), step(0.5, vInk));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

export class Look {
  readonly uniforms = {
    uSun: { value: new THREE.Vector3(-0.5, 0.8, 0.45).normalize() }, uSunCol: { value: new THREE.Color() },
    uSky: { value: new THREE.Color() }, uGnd: { value: new THREE.Color() }, uInk: { value: new THREE.Color(0x2a1c18) },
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
  setTime(scene: THREE.Scene, night: boolean) {
    const u = this.uniforms;
    u.uNight.value = night ? 1 : 0;
    if (night) {
      u.uSunCol.value.setRGB(0.2, 0.27, 0.48); u.uSky.value.setRGB(0.1, 0.13, 0.27); u.uGnd.value.setRGB(0.05, 0.05, 0.1);
      this.sky.top.set("#0d1228"); this.sky.horizon.set("#3a2f4a");
    } else {
      u.uSunCol.value.setRGB(0.8, 0.74, 0.62); u.uSky.value.setRGB(0.5, 0.55, 0.66); u.uGnd.value.setRGB(0.42, 0.36, 0.3);
      this.sky.top.set("#6fb0d0"); this.sky.horizon.set("#f3e6c8");
    }
    const fog = new THREE.Fog(this.sky.horizon.getHex(), night ? 30 : 50, night ? 130 : 170);
    scene.fog = fog;
    scene.background = this.sky.horizon.clone();
    // (three sets a material's fog uniforms from scene.fog each frame; these are the shared objects it writes to)
    this.fog.fogColor.value.copy(fog.color); this.fog.fogNear.value = fog.near; this.fog.fogFar.value = fog.far;
  }
}

/** The two signs, hand-lettered on one small sheet (parody names only). Returns the texture and each sign's UVs. */
export function paintSigns(): { texture: THREE.CanvasTexture; rects: Record<string, [number, number, number, number]> } {
  const W = 1024, H = 512, cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d")!;
  let seed = 12345;
  const r = () => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed / 4294967296; };
  const FONT = "Impact, 'Arial Black', 'DejaVu Sans Condensed', sans-serif";
  const letters = (text: string, cx: number, cy: number, size: number, fill: string, edge: string | null, wob: number) => {
    g.font = `${size}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle";
    const widths = [...text].map((ch) => g.measureText(ch).width), total = widths.reduce((s, x) => s + x, 0);
    let x = cx - total / 2;
    [...text].forEach((ch, i) => {
      g.save(); g.translate(x + widths[i] / 2, cy + (r() - 0.5) * wob * size); g.rotate((r() - 0.5) * wob);
      if (edge) { g.strokeStyle = edge; g.lineWidth = size * 0.14; g.lineJoin = "round"; g.strokeText(ch, 0, 0); }
      g.fillStyle = fill; g.fillText(ch, 0, 0); g.restore();
      x += widths[i];
    });
  };
  const board = (y: number, h: number, col: string) => {
    g.fillStyle = col; g.fillRect(0, y, W, h);
    for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? "255,250,230" : "120,90,50"},${0.08 + r() * 0.12})`; g.lineWidth = 6 + r() * 16; g.lineCap = "round"; g.beginPath(); const yy = y + r() * h, x0 = r() * W; g.moveTo(x0, yy); g.lineTo(x0 + 80 + r() * 200, yy + (r() - 0.5) * 14); g.stroke(); }
  };
  board(0, 256, "#f1e2b6");
  letters("SELL", W * 0.5, 112, 190, "#c8351f", "#5a1a10", 0.16);
  letters("CASH 4 JUNK. NO QUESTIONS.", W * 0.5, 224, 38, "#4a3320", null, 0.05);
  board(256, 256, "#d9b27a");
  letters("KEEP OUT!", W * 0.5, 256 + 104, 140, "#2a2622", null, 0.2);
  letters("(please)", W * 0.5, 256 + 210, 58, "#7a2a1a", null, 0.1);
  const texture = new THREE.CanvasTexture(cv);
  texture.colorSpace = THREE.SRGBColorSpace; texture.flipY = false; texture.anisotropy = 4;
  return { texture, rects: { signSell: [0, 0, 1, 0.5], signKeepOut: [0, 0.5, 1, 1] } };
}
