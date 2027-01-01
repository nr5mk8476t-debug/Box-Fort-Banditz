// RB43.1: BUCK BOXLEY, TNN's lead presenter: mid forties, a jaw like a cash register, hair that has never been wrong, and a navy suit. "He believes he is one of the most respected journalists in America. He spends his career reporting on stolen rubber ducks."
// He is a real little model, lit in bands and inked like everything else in the city (a flat drawing of him looked like somebody else's game), on a small canvas of his own. Drawn a dozen and a half times a second while he is on and NEVER otherwise. His mouth goes by the
// recording (buck/voice.ts `mouthNow`: shut when nothing is coming out of it); his eyebrows go by the news.
import * as THREE from "three";
export type Mood = "smug" | "shock" | "suspicious" | "panic" | "sad" | "thrilled" | /** professional; leaning in; can't stop smiling */ "news" | "chase" | "money";
interface Face { /** eyebrows: up, tipped in (+ = cross, - = worried), the two of them different by */ brow: number; tip: number; odd: number; /** eyelids 0 shut to 1.5 staring; pupils; where he looks */ lid: number; pupil: number; look: number; /** mouth at rest: how wide, open, curved (+ = up), and whether those teeth are out */ wide: number; open: number; curve: number; teeth: number; /** head: tilt, bob, shake; how near the camera he leans; turned away */ tilt: number; bob: number; shake: number; lean: number; turn: number }
const F = (o: Partial<Face>): Face => ({ brow: 0, tip: 0.1, odd: 0, lid: 0.8, pupil: 1, look: 0, wide: 1, open: 0, curve: 0.5, teeth: 0, tilt: 0, bob: 0.8, shake: 0, lean: 0, turn: 0, ...o });
const FACES: Record<Mood, Face> = {
  news: F({ odd: 0.3, curve: 0.5, teeth: 0.4, tilt: -0.02 }),
  smug: F({ odd: 1, lid: 0.55, look: 0.35, curve: 0.9, teeth: 1, tilt: -0.07, turn: 0.16 }),
  chase: F({ brow: -0.3, tip: 0.3, lid: 1, curve: 0, wide: 0.95, tilt: 0.03, bob: 1.8, lean: 1 }),
  shock: F({ brow: 1.5, tip: -0.12, lid: 1.45, pupil: 0.6, wide: 0.55, open: 0.75, curve: 0, bob: 0.4, lean: -0.6 }),
  suspicious: F({ brow: -0.3, tip: 0.3, odd: -0.9, lid: 0.42, look: -0.9, wide: 0.72, curve: -0.2, tilt: 0.09, bob: 0.5, turn: -0.2 }),
  panic: F({ brow: 1, tip: -0.42, lid: 1.35, pupil: 0.55, wide: 1.05, open: 0.45, curve: -0.5, bob: 2.2, shake: 1 }),
  sad: F({ brow: 0.2, tip: -0.42, lid: 0.65, pupil: 1.05, look: 0.1, wide: 0.78, curve: -0.8, tilt: 0.06, bob: 0.4 }),
  thrilled: F({ brow: 0.9, tip: -0.04, lid: 1.15, pupil: 1.15, wide: 1.15, open: 0.35, curve: 1, teeth: 1, tilt: -0.03, bob: 2.6, lean: 0.4 }),
  money: F({ brow: 0.5, tip: 0.04, odd: 0.4, lid: 0.95, pupil: 1.2, wide: 1.2, open: 0.25, curve: 1.2, teeth: 1, tilt: -0.05, bob: 1.6, lean: 0.5 }),
};
export const MOODS_OF_BUCK = Object.keys(FACES) as Mood[];
/** where his face is at `t` (s): a beat of professional calm, then the reaction. Pure, so a test can hold him to it */
export function pose(mood: Mood, t: number, mouth: number, still = false): { face: Face; mouth: number; blink: number; nod: number; round: boolean } {
  const f = FACES[mood], base = FACES.news, k = still ? 1 : Math.max(0, Math.min(1, (t - 0.18) / 0.16)), over = still ? 0 : k * Math.max(0, 1 - (t - 0.34) / 0.35) * 0.3, m = k + over, face = {} as Face;
  for (const q of Object.keys(f) as (keyof Face)[]) face[q] = base[q] + (f[q] - base[q]) * m;
  return { face, mouth, blink: !still && ((t + 0.9) % 3.1) < 0.12 ? 0.05 : 1, nod: still ? 0 : mouth * Math.sin(t * 9) * 0.03, round: Math.sin(t * 5.3) > 0.55 }; // (now and then a word comes out round: an O rather than an AH)
}

// ---- the kit: everything about him is a rounded block, pushed about a bit
type V = [number, number, number];
/** a rounded block this big: `p` 2 = an egg, 4 = a brick with soft corners. `push` moves each point (in the block's own -1..1) */
function block(w: number, h: number, d: number, p = 3, push?: (v: THREE.Vector3) => void, rings = 14, round = 20): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, round, rings), a = g.getAttribute("position"), v = new THREE.Vector3(), e = 2 / p, pw = (x: number) => Math.sign(x) * Math.abs(x) ** e;
  for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); const l = Math.hypot(v.x, v.z) || 1e-6, c = pw(l), s = pw(v.y); v.set(pw(v.x / l) * c, s, pw(v.z / l) * c); push?.(v); a.setXYZ(i, v.x * w / 2, v.y * h / 2, v.z * d / 2); } g.deleteAttribute("uv"); g.computeVertexNormals(); return g;
}
const paint = (g: THREE.BufferGeometry, hex: number, at: V = [0, 0, 0], turn: V = [0, 0, 0]): THREE.BufferGeometry => { const c = new THREE.Color(hex), n = g.getAttribute("position").count, l = new Float32Array(n * 3); for (let i = 0; i < n; i++) l.set([c.r, c.g, c.b], i * 3); g.setAttribute("color", new THREE.BufferAttribute(l, 3)); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(1, 1, 1))); return g; };
/** a flat shape of this thickness (the lapels, the tie) */
const cut = (pts: [number, number][], thick: number): THREE.BufferGeometry => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }); g.deleteAttribute("uv"); return g; };
function join(list: THREE.BufferGeometry[]): THREE.BufferGeometry { const pos: number[] = [], nor: number[] = [], col: number[] = []; for (const h of list) { const g = h.index ? h.toNonIndexed() : h; for (const [n, l] of [["position", pos], ["normal", nor], ["color", col]] as const) { const a = g.getAttribute(n).array; for (let i = 0; i < a.length; i++) l.push(a[i]); } } const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); return o; }
const LIT = new THREE.ShaderMaterial({ vertexColors: true, vertexShader: "varying vec3 n; varying vec3 c; void main(){ n = normalize(normalMatrix * normal); c = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec3 n; varying vec3 c; void main(){ float l = dot(normalize(n), normalize(vec3(-0.45, 0.62, 0.65))); vec3 k = l > 0.34 ? vec3(1.0) : l > -0.12 ? vec3(0.79, 0.74, 0.78) : vec3(0.58, 0.52, 0.62); gl_FragColor = vec4(c * k, 1.0);\n#include <colorspace_fragment>\n }" });
const inkMat = (w: number) => new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: `void main(){ vec3 p = position + normalize(normal) * ${w.toFixed(3)}; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`, fragmentShader: "void main(){ gl_FragColor = vec4(0.02, 0.012, 0.022, 1.0);\n#include <colorspace_fragment>\n }" });
const INK = inkMat(0.05), THIN = inkMat(0.032), FLAT = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
const SKIN = 0xe9a56c, HAIR = 0x452412, NAVY = 0x1b2c66, LAPEL = 0x2a4196;
function put(into: THREE.Object3D, g: THREE.BufferGeometry, ink: THREE.Material | null = INK): THREE.Object3D { const o = new THREE.Group(); o.add(new THREE.Mesh(g, LIT)); if (ink) o.add(new THREE.Mesh(g, ink)); into.add(o); return o; }

class Model {
  readonly scene = new THREE.Scene(); readonly camera = new THREE.PerspectiveCamera(24, 232 / 208, 1, 40); private body = new THREE.Group(); private head = new THREE.Group(); private jaw: THREE.Object3D; private brows: THREE.Object3D[] = []; private pupils: THREE.Object3D[] = []; private lids: THREE.Object3D[] = []; private low: THREE.Object3D[] = []; private lips: THREE.Mesh; private drops: THREE.Object3D[] = [];
  constructor() {
    const s = this.scene, H = this.head, B = this.body; s.background = new THREE.Color(0x1d3f97); this.camera.position.set(0, 0.1, 11.4); this.camera.lookAt(0, 0.06, 0);
    // the studio: the city at night, through a green and gold iron window
    const back: THREE.BufferGeometry[] = []; for (const [x, w, h] of [[-3.1, 0.9, 1.6], [-2.2, 0.8, 2.7], [-1.3, 1, 1.5], [1.25, 0.9, 1.9], [2.1, 0.8, 2.9], [3, 1, 2.1]]) { back.push(paint(new THREE.BoxGeometry(w, h + 2, 0.2).deleteAttribute("uv") as THREE.BufferGeometry, 0x16307a, [x, h / 2 - 2.6, -3])); for (let k = 0; k < 4; k++) if ((k * 7 + Math.round(x * 10)) % 3) back.push(paint(new THREE.BoxGeometry(0.13, 0.19, 0.1).deleteAttribute("uv") as THREE.BufferGeometry, 0xf0c64a, [x - 0.18 + (k % 2) * 0.36, h - 2.1 - k * 0.42, -2.85])); } s.add(new THREE.Mesh(join(back), FLAT));
    const iron = new THREE.Group(); for (const e of [-1, 1]) { put(iron, paint(block(0.34, 6, 0.3, 6), 0x1d5f49, [e * 2.62, 0, 0.4])); put(iron, paint(block(0.1, 6, 0.1, 6), 0xe3b341, [e * 2.62, 0, 0.62]), null); put(iron, paint(block(0.5, 0.34, 0.4, 5), 0xe3b341, [e * 2.6, 1.72, 0.45]), THIN); } put(iron, paint(block(6, 0.36, 0.3, 6), 0x1d5f49, [0, 2.28, 0.4])); put(iron, paint(block(6, 0.09, 0.1, 6), 0xe3b341, [0, 2.2, 0.62]), null); iron.position.z = -1.4; s.add(iron);
    // a suit like a wardrobe
    put(B, paint(block(4.5, 2.5, 1.7, 3.4, (v) => { if (v.y > 0) { v.x *= 1 - v.y * 0.34; v.z *= 1 - v.y * 0.25; } }), NAVY, [0, -2.72, -0.2])); put(B, paint(cut([[-0.62, 0], [0.62, 0], [0.1, -1.5], [-0.1, -1.5]], 0.16), 0xfaf5ea, [0, -1.46, 0.6]), null);
    for (const e of [-1, 1]) { const q = ([x, y]: [number, number]): [number, number] => [x * e, y]; put(B, paint(cut((e > 0 ? (l: [number, number][]) => l : (l: [number, number][]) => [...l].reverse())([[0.5, 0.05], [1.02, -0.18], [1.12, -0.62], [0.86, -0.66], [1, -0.8], [0.06, -1.8], [0.02, -1.5]].map((p) => q(p as [number, number]))), 0.14), LAPEL, [0, -1.44, 0.66]), THIN); put(B, paint(block(0.5, 0.34, 0.26, 4), 0xfaf5ea, [e * 0.36, -1.46, 0.62], [0, 0, e * 0.62]), THIN); }
    put(B, paint(block(0.36, 0.3, 0.26, 3.4), 0xd3261c, [0, -1.62, 0.8]), THIN); put(B, paint(cut([[-0.13, 0], [0.13, 0], [0.24, -0.9], [-0.24, -0.9]], 0.12), 0xd3261c, [0, -1.74, 0.72]), THIN);
    put(B, paint(block(0.36, 0.19, 0.12, 5), 0xf5c83c, [-1.12, -1.96, 0.86]), THIN); s.add(B);
    // the mug
    { const m = new THREE.Group(); put(m, paint(block(0.72, 0.86, 0.72, 5), 0xf4e4bc)); put(m, paint(new THREE.TorusGeometry(0.22, 0.075, 8, 16).deleteAttribute("uv") as THREE.BufferGeometry, 0xf4e4bc, [0.44, 0, 0]), THIN); put(m, paint(block(0.56, 0.1, 0.56, 5), 0x3a2418, [0, 0.42, 0]), null); const cv = document.createElement("canvas"); cv.width = 128; cv.height = 128; const g = cv.getContext("2d")!; g.fillStyle = "#f4e4bc"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#c4221a"; g.textAlign = "center"; g.font = '900 30px "Arial Black", sans-serif'; g.fillText("WORLD'S", 64, 36, 120); g.fillText("BEST", 64, 74, 120); g.fillText("JOURNALIST", 64, 112, 122); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const l = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.56), new THREE.MeshBasicMaterial({ map: t })); l.position.set(0, -0.06, 0.365); m.add(l); m.position.set(1.72, -1.78, 1.2); s.add(m); }
    // THE HEAD. It gets wider as it goes down
    put(B, paint(block(1.2, 1, 1, 3), 0xc98349, [0, -1.3, 0])); H.position.set(0, 0.05, 0.1);
    put(H, paint(block(2.1, 2.5, 1.9, 3.1, (v) => { v.x *= 1 + Math.max(0, -v.y) * 0.1; if (v.y < -0.1 && v.z > 0.3) v.z += 0.05; }), SKIN, [0, 0.22, 0]));
    this.jaw = put(H, paint(block(2.62, 1.16, 1.98, 3.6, (v) => { v.x *= 1 - Math.max(0, -v.y) * 0.16; if (v.z > 0.4) v.z += 0.1 - Math.abs(v.x) * 0.08; const c = Math.exp(-((v.x * 7) ** 2)); if (v.z > 0.5 && v.y < 0) v.z -= c * 0.13; }, 16, 32), SKIN)); // (the cleft in the chin)
    for (const e of [-1, 1]) put(H, paint(block(0.36, 0.62, 0.3, 2.3), SKIN, [e * 1.16, 0.22, -0.1], [0, 0, e * -0.2]));
    put(H, paint(block(0.42, 0.66, 0.52, 3, (v) => { v.x *= 0.78 - v.y * 0.24; v.z *= 0.8 - v.y * 0.4; }), SKIN, [0, 0.12, 1.06]), THIN);
    // the hair: swept back from a wave you could surf
    const hair = [paint(block(2.3, 1.15, 1.95, 2.8, (v) => { v.x *= 1 + Math.max(0, v.y) * 0.02; }), HAIR, [0, 1.32, -0.22]), paint(block(2.28, 1.5, 1.1, 2.7), HAIR, [0, 0.8, -0.72])]; for (const g of hair) put(H, g);
    put(H, paint(block(1.5, 0.66, 0.9, 2.3, (v) => { v.y += v.x * 0.24; }), HAIR, [0.22, 1.6, 0.7], [-0.3, -0.24, 0.14])); put(H, paint(block(1.1, 0.5, 0.8, 2.3, (v) => { v.y -= v.x * 0.1; }), HAIR, [-0.62, 1.45, 0.7], [-0.2, 0.3, 0.34])); put(H, paint(block(0.85, 0.13, 0.5, 2.2), 0x8a5028, [0.28, 1.9, 0.84], [-0.2, -0.24, 0.24]), null); put(H, paint(block(0.6, 0.1, 0.4, 2.2), 0x8a5028, [-0.64, 1.67, 0.96], [-0.2, 0.3, 0.42]), null);
    for (const e of [-1, 1]) put(H, paint(block(0.2, 0.62, 0.5, 4), HAIR, [e * 1.07, 0.5, 0.32]), THIN);
    for (const e of [-1, 1]) { const x = e * 0.43; put(H, paint(block(0.56, 0.5, 0.3, 2.2), 0xfffdf6, [x, 0.5, 0.94]), THIN); const p = new THREE.Group(); p.add(new THREE.Mesh(paint(block(0.27, 0.27, 0.1, 2), 0x3b76b8), FLAT)); const q = new THREE.Mesh(paint(block(0.15, 0.15, 0.1, 2), 0x120b12, [0, 0, 0.03]), FLAT), w = new THREE.Mesh(paint(block(0.06, 0.06, 0.05, 2), 0xffffff, [0.05, 0.05, 0.09]), FLAT); p.add(q, w); H.add(p); this.pupils.push(p);
      this.lids.push(put(H, paint(block(0.66, 0.5, 0.4, 2.3), SKIN), THIN)); this.low.push(put(H, paint(block(0.58, 0.3, 0.34, 2.3), SKIN), THIN)); this.brows.push(put(H, paint(block(0.76, 0.24, 0.3, 3.2, (v) => { v.y *= 1 - v.x * e * 0.3; v.y -= v.x * v.x * 0.3; }), 0x5e3219), THIN)); }
    for (const e of [-1, 1]) { const d = put(H, paint(block(0.16, 0.26, 0.14, 2, (v) => { if (v.y > 0) v.x *= 1 - v.y * 0.9; }), 0x9ad8f2), THIN); this.drops.push(d); void e; }
    // the mouth is made again each time: top lip, bottom lip, the dark between, those teeth, a tongue
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(N * 30 * 3 * 2), 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(N * 30 * 3 * 2), 3)); this.lips = new THREE.Mesh(g, FLAT); this.lips.frustumCulled = false; H.add(this.lips); s.add(H);
  }
  private tri = 0;
  private quad(a: V, b: V, c: V, d: V, hex: THREE.Color) { const p = this.lips.geometry.getAttribute("position") as THREE.BufferAttribute, k = this.lips.geometry.getAttribute("color") as THREE.BufferAttribute; for (const v of [a, b, c, a, c, d]) { p.setXYZ(this.tri, ...v); k.setXYZ(this.tri++, hex.r, hex.g, hex.b); } }
  set(mood: Mood, t: number, talk: number, still: boolean) {
    const { face: f, mouth, blink, nod, round } = pose(mood, t, talk, still), H = this.head, B = this.body, sway = still ? 0 : 1;
    H.position.set(Math.sin(t * 47) * f.shake * 0.03 * sway, 0.05 + Math.sin(t * 2.4) * f.bob * 0.02 * sway + nod, 0.1 + f.lean * 0.5); H.rotation.set(f.lean * 0.05 + mouth * 0.03, f.turn + Math.sin(t * 0.9) * 0.05 * sway, -f.tilt + Math.sin(t * 1.25) * 0.012 * sway); B.position.z = f.lean * 0.25; B.rotation.z = -f.tilt * 0.2;
    const open = f.open * (1 - mouth * 0.5) + mouth * (round ? 0.8 : 1), drop = open * 0.3; this.jaw.position.set(0, -0.84 - drop, 0.02); this.jaw.scale.y = 1 + open * 0.06;
    for (let i = 0; i < 2; i++) { const e = i ? 1 : -1, x = e * 0.43, lid = Math.max(0, Math.min(1.5, f.lid * blink)); this.brows[i].position.set(x * 1.04, 0.95 + f.brow * 0.1 + (e > 0 ? f.odd * 0.13 : -f.odd * 0.03) + mouth * 0.05, 1.05); this.brows[i].rotation.z = e * f.tip;
      this.pupils[i].position.set(x + f.look * 0.11, 0.49, 1.09); this.pupils[i].visible = lid > 0.25; this.pupils[i].scale.setScalar(0.75 + f.pupil * 0.25); this.lids[i].position.set(x, 0.98 - (1 - Math.min(1, lid)) * 0.46 + Math.max(0, lid - 1) * 0.12, 0.99); this.low[i].position.set(x, 0.07 + (1 - Math.min(1, lid)) * 0.1 - Math.max(0, lid - 1) * 0.1, 0.97); this.drops[i].visible = mood === "panic"; const d = (t * 1.1 + i * 0.5) % 1; this.drops[i].position.set(e * 1.28, 1.3 - d * 1, 0.7); }
    // (on the front of his face, which is curved)
    const w = 0.62 * f.wide * (round && mouth > 0.25 ? 0.6 : 1 - mouth * 0.04), c = f.curve * 0.17, y0 = -0.47, Z = (x: number, y: number) => 1.13 - x * x * 0.2 + Math.max(0, y0 - y) * 0.02, show = Math.max(f.teeth * 0.11 * (f.curve > 0 ? 1 : 0), 0), top: V[] = [], bot: V[] = [], tooth: V[] = [], tong: V[] = []; this.tri = 0;
    for (let i = 0; i <= N; i++) { const u = (i / N) * 2 - 1, x = u * w, a = 1 - u * u, ty = y0 + c * (u * u) * 1.1 - c * 0.3 + (round ? a * mouth * 0.06 : 0), depth = Math.sqrt(Math.max(0, a)) * (open * 0.58) + show * a * 1.5, by = ty - depth - 0.001; top.push([x, ty, Z(x, ty)]); bot.push([x, by, Z(x, by)]); const th = Math.min(depth * 0.96, show > 0.04 && open < 0.12 ? 9 : 0.13 + open * 0.06); tooth.push([x, ty - th, Z(x, ty) + 0.004]); tong.push([x, by + Math.max(0, depth - 0.27) * a * 0.75, Z(x, by) + 0.003]); }
    const n = this.tri; void n; for (let i = 0; i < N; i++) { this.quad(top[i], top[i + 1], bot[i + 1], bot[i], DARK); this.quad([tong[i][0], tong[i][1], tong[i][2]], tong[i + 1], [bot[i + 1][0], bot[i + 1][1], bot[i + 1][2] + 0.003], [bot[i][0], bot[i][1], bot[i][2] + 0.003], TONGUE); const q = (v: V): V => [v[0], v[1], v[2] + 0.005]; this.quad(q(top[i]), q(top[i + 1]), tooth[i + 1], tooth[i], TEETH); }
    // (the line round it, as thick as the rest of his ink; only a line when it is shut)
    const edge = (l: V[], k: number) => { for (let i = 0; i < N; i++) { const a = l[i], b = l[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, ox = (-dy / m) * k, oy = (dx / m) * k; this.quad([a[0] + ox, a[1] + oy, a[2] + 0.012], [b[0] + ox, b[1] + oy, b[2] + 0.012], [b[0] - ox, b[1] - oy, b[2] + 0.012], [a[0] - ox, a[1] - oy, a[2] + 0.012], BLACK); } }; edge(top, 0.036); edge(bot, 0.036);
    for (const e of [0, N]) { const p = top[e], s = e ? 1 : -1, h = c >= 0 ? 0.07 : -0.07; this.quad([p[0] - 0.03, p[1] - 0.04, p[2] + 0.012], [p[0] + s * 0.06, p[1] + h, p[2]], [p[0] + s * 0.11, p[1] + h * 0.6, p[2] - 0.02], [p[0] + 0.03, p[1] - 0.05, p[2] + 0.012], BLACK); }
    const g = this.lips.geometry; g.setDrawRange(0, this.tri); g.getAttribute("position").needsUpdate = g.getAttribute("color").needsUpdate = true;
  }
}
const N = 16, DARK = new THREE.Color(0x4a1018), TEETH = new THREE.Color(0xffffff), TONGUE = new THREE.Color(0xd4595a), BLACK = new THREE.Color(0x1a1118);
let model: Model | null = null, gl: THREE.WebGLRenderer | null = null; const SIZE = [464, 416] as const;
/** one of him, one canvas, whoever is showing it. Made the first time he is wanted (or `warm`ed behind the menu) */
function studio(): { gl: THREE.WebGLRenderer; model: Model } | null { if (gl && model) return { gl, model }; try { const cv = document.createElement("canvas"); gl = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: true }); gl.setPixelRatio(1); gl.setSize(SIZE[0], SIZE[1], false); model = new Model(); return { gl, model }; } catch { return null; } }
export class Buck {
  /** his picture (the same canvas for everybody who shows him: the last to ask has it) */
  readonly cv: HTMLCanvasElement; private since = 0; private frame = -1; mood: Mood = "news"; on = false; /** how often he has been painted (a test watches that he rests) */ static paints = 0; still = false;
  /** `mouth`: how wide his mouth is just now: whoever is playing the recording says */
  constructor(private readonly mouth: () => number = () => 0) { this.cv = studio()?.gl.domElement ?? document.createElement("canvas"); this.cv.classList.add("buck"); this.cv.setAttribute("aria-hidden", "true"); }
  start(mood: Mood, now: number) { this.mood = mood; this.since = now; this.frame = -1; this.on = true; }
  stop() { this.on = false; }
  step(now: number) { if (!this.on) return; const t = (now - this.since) / 1000, m = this.mouth(), n = this.still ? Math.round(m * 4) : Math.floor(t * (m > 0 ? 18 : 12)) * 10 + Math.round(m * 4); if (n === this.frame) return; this.frame = n; this.paint(this.still ? 1 : t, m); }
  paint(t: number, m: number) { const s = studio(); if (!s) return; Buck.paints++; s.model.set(this.mood, t, m, this.still); s.gl.render(s.model.scene, s.model.camera); }
}
