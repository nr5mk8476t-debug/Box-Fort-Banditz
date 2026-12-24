// THE INK (RB31.5): how the menus' illustrations are drawn. A scene is rendered at three times its size as flat colour in three tones, with what each pixel is
// (its object, which way it faces, how far off it is) kept beside it; then lines are drawn where those change: heavy round the outside, middling round each thing, thin
// on creases. That is what makes a picture of the game's own models look like a drawing of them. Only the art tool uses this: the game loads the finished pictures.
import * as THREE from "three";
const VERT = `in vec4 color; in float ink; out vec4 vC; out vec3 vN; out vec2 vU; out float vZ;
void main() { vC = color; vU = uv; vN = normalize(normalMatrix * normal); vec4 e = modelViewMatrix * vec4(position, 1.0); vZ = -e.z; gl_Position = projectionMatrix * e; if (ink > 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`;
const FRAG = `precision highp float; uniform float uId; uniform float uGlow; uniform sampler2D uMap; uniform float uUseMap; uniform vec3 uTeam; in vec4 vC; in vec3 vN; in vec2 vU; in float vZ; layout(location=0) out vec4 oC; layout(location=1) out vec4 oN;
void main() { vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 c = vC.rgb; float a = vC.a;
  if (uUseMap > 0.5) { vec4 t = texture(uMap, vU); c = pow(t.rgb, vec3(2.2)); a = 1.0; }
  if (abs(a - 0.5) < 0.01) c *= uTeam;
  if (a > 0.815 && a < 0.865) c = a < 0.825 ? vec3(0.16, 0.06, 0.03) : a < 0.835 ? vec3(0.13, 0.36, 0.52) : vec3(0.07, 0.16, 0.27);
  float l = dot(n, normalize(vec3(-0.5, 0.72, 0.62))), t = l > 0.86 ? 1.13 : l > 0.2 ? 1.0 : 0.62; if (a < 0.1 || uGlow > 0.5) t = 1.0;
  oC = vec4(pow(clamp(c * t, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0); oN = vec4(n.xy, vZ, uId); }`;
/** BIRO: the same lines, gone over twice by an unsteady hand, and hatching where the shade is. For ideas nobody has built yet */
const BIRO = `precision highp float; uniform sampler2D uC; uniform sampler2D uN; uniform vec2 uPx; uniform vec4 uR; uniform vec3 uInk; in vec2 vU; out vec4 o;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
vec3 nn(vec4 v) { return vec3(v.xy, sqrt(max(0.0, 1.0 - dot(v.xy, v.xy)))); }
float line(vec2 px, float k) { vec2 w = vec2(ns(px / 90.0 + k), ns(px / 90.0 + k + 40.0)) - 0.5, w2 = vec2(ns(px / 23.0 + k * 3.0), ns(px / 23.0 + k + 9.0)) - 0.5; vec2 q = (px + w * 26.0 + w2 * 6.0) * uPx; vec4 n = texture(uN, q); float ca = texture(uC, q).a, e = 0.0;
  for (int i = 0; i < 8; i++) { float a = float(i) * 0.785398; vec2 d = vec2(cos(a), sin(a)) * uR.x * uPx; vec4 m = texture(uN, q + d); float ma = texture(uC, q + d).a; if ((ca > 0.5) != (ma > 0.5) || (ca > 0.5 && fract(m.a) < 0.7 && fract(n.a) < 0.7 && m.a != n.a) || (ca > 0.5 && m.a == n.a && dot(nn(m), nn(n)) < 0.6)) e = 1.0; } return e; }
void main() { vec2 px = vU / uPx; float a = max(line(px, 3.0), line(px, 17.0) * 0.75); vec4 c = texture(uC, vU), n = texture(uN, vU);
  if (uR.y > 0.0 && c.a > 0.5 && dot(nn(n), normalize(vec3(-0.5, 0.72, 0.62))) < 0.25) { float g = px.x + px.y + ns(px / 60.0) * 22.0; if (mod(g, 27.0) < 4.2) a = max(a, 0.8); }
  a *= 0.72 + 0.28 * ns(px / 7.0); o = vec4(uInk * a, a); }`;
const EDGE = `precision highp float; uniform sampler2D uC; uniform sampler2D uN; uniform vec2 uPx; uniform vec4 uR; uniform vec3 uInk; uniform float uCrease; in vec2 vU; out vec4 o;
vec4 N(vec2 p) { return texture(uN, vU + p * uPx); }
vec3 nn(vec4 v) { return vec3(v.xy, sqrt(max(0.0, 1.0 - dot(v.xy, v.xy)))); }
void main() { vec4 c = texture(uC, vU), n = N(vec2(0.0)); float ink = 0.0;
  for (int i = 0; i < 24; i++) { float a = float(i) * 0.2617994; vec2 d = vec2(cos(a), sin(a));
    if (c.a < 0.5) { for (int k = 1; k <= 4; k++) if (texture(uC, vU + d * uR.x * float(k) * 0.25 * uPx).a > 0.5) ink = 1.0; continue; }
    vec4 m = N(d * uR.y); bool fine = fract(m.a) > 0.2 || fract(n.a) > 0.2;               // (a thing in front draws its line on what is behind it)
    if (!fine && m.a > 0.5 && m.a != n.a && n.z > m.z) ink = 1.0; m = N(d * uR.w * 1.25); if (m.a > 0.5 && m.a != n.a && n.z > m.z && fract(m.a) < 0.7) ink = 1.0;
    if (i < 12) { vec4 p = N(d * uR.z), q = N(-d * uR.z); if (p.a == n.a && q.a == n.a) { float far = max(p.z, q.z), bend = 1.0 / p.z + 1.0 / q.z - 2.0 / n.z; if (bend * n.z > uCrease && n.z > min(p.z, q.z)) ink = 1.0; }
      p = N(d * uR.w); if (p.a == n.a && dot(nn(p), nn(n)) < 0.72) ink = 1.0; } }
  o = c.a < 0.5 ? vec4(uInk * ink, ink) : vec4(mix(c.rgb, uInk, ink), 1.0); }`;
export interface Pen { /** line widths in finished pixels: outside, round a thing, a step in depth, a crease */ out: number; thing: number; step: number; crease: number; /** a sketch, not a drawing */ biro?: number }
const S = 3;
export class Studio {
  readonly scene = new THREE.Scene(); private id = 1;
  constructor(readonly r: THREE.WebGLRenderer) {}
  /** put something in the picture; `own`: it gets a line round it of its own */
  add(geo: THREE.BufferGeometry, o: { map?: THREE.Texture; id?: number; team?: number; at?: THREE.Matrix4 } = {}) {
    const n = geo.getAttribute("position").count; if (!geo.getAttribute("color")) geo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 4).fill(1), 4)); if (!geo.getAttribute("ink")) geo.setAttribute("ink", new THREE.Float32BufferAttribute(new Float32Array(n), 1)); if (!geo.getAttribute("uv")) geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { uId: { value: o.id ?? this.next() }, uGlow: { value: 0 }, uMap: { value: o.map ?? null }, uUseMap: { value: o.map ? 1 : 0 }, uTeam: { value: new THREE.Color(o.team ?? 0x3f8fe0) } } }));
    m.frustumCulled = false; if (o.at) { m.applyMatrix4(o.at); } this.scene.add(m); return m;
  }
  /** 0 = a line of its own; 0.5 = a thin one (a small part lying on something bigger); 0.75 = none (a mark) */
  next(line = 0) { return ++this.id + line; }
  /** the finished picture, on a clear ground */
  async shoot(cam: THREE.PerspectiveCamera | THREE.OrthographicCamera, w: number, h: number, pen: Pen, crease = 0.012): Promise<HTMLCanvasElement> {
    const W = w * S, H = h * S, r = this.r, rt = new THREE.WebGLRenderTarget(W, H, { count: 2, type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    r.setClearColor(0, 0); r.setRenderTarget(rt); r.clear(); cam.updateMatrixWorld(); r.render(this.scene, cam);
    const out = new THREE.WebGLRenderTarget(W, H), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: "out vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: pen.biro !== undefined ? BIRO : EDGE, depthTest: false, uniforms: { uC: { value: rt.textures[0] }, uN: { value: rt.textures[1] }, uPx: { value: new THREE.Vector2(1 / W, 1 / H) }, uR: { value: new THREE.Vector4(pen.out, pen.thing, pen.step, pen.crease).multiplyScalar(S) }, uInk: { value: new THREE.Color(pen.biro ?? 0x211a16).convertLinearToSRGB() }, uCrease: { value: crease } } })), s2 = new THREE.Scene(); s2.add(q);
    r.setRenderTarget(out); r.clear(); r.render(s2, new THREE.Camera()); const px = new Uint8Array(W * H * 4); r.readRenderTargetPixels(out, 0, 0, W, H, px); r.setRenderTarget(null); rt.dispose(); out.dispose();
    const big = document.createElement("canvas"); big.width = W; big.height = H; const g = big.getContext("2d")!, im = g.createImageData(W, H); for (let y = 0; y < H; y++) im.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); g.putImageData(im, 0, 0);
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const c = cv.getContext("2d")!; c.imageSmoothingQuality = "high"; c.drawImage(big, 0, 0, w, h);
    // (the clear margin is cut off: a page places the drawing, not the air round it)
    const a = c.getImageData(0, 0, w, h).data; let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[(y * w + x) * 4 + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const t = document.createElement("canvas"); t.width = x1 - x0 + 5; t.height = y1 - y0 + 5; t.getContext("2d")!.drawImage(cv, 2 - x0, 2 - y0); return t;
  }
}
