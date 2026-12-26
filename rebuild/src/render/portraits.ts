// (RB30) PICTURES OF THINGS for the menus: every loot model and the six forts, photographed ONCE, while the game loads, onto two sheets. A menu full
// of loot is then a page of small pictures cut from one image: nothing 3D is drawn for it, and it costs the game nothing while you play.
import * as THREE from "three";
import { LOOT } from "../sim/loot.js";
import { icon } from "../ui/icons.js";

const VERT = `attribute float ink; attribute vec4 color; varying vec4 vC; varying vec3 vN; varying float vI;
void main() { vC = color; vI = ink; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); if (ink > 1.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`;
const FRAG = `varying vec4 vC; varying vec3 vN; varying float vI;
void main() {
  vec3 c = vC.rgb; float a = vC.a; // (what the alpha means: render/look.ts)
  if (a > 0.815 && a < 0.855) c = a < 0.825 ? vec3(0.13, 0.05, 0.02) : a < 0.835 ? vec3(0.10, 0.30, 0.45) : vec3(0.06, 0.13, 0.22);
  float l = dot(normalize(vN), normalize(vec3(-0.45, 0.75, 0.6))), t = l > 0.72 ? 1.16 : l > 0.12 ? 1.0 : 0.66;
  if (a < 0.1) t = 1.25;
  c = vI > 0.5 ? vec3(0.011, 0.007, 0.014) : c * t;
  gl_FragColor = vec4(pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}`;
export const PIC = { size: 128, cols: 16 }, FORT_PIC = { w: 640, h: 480, cols: 3 };
export const material = () => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG });

/** draw into a picture nobody sees, and give back the address of what came out */
async function sheet(r: THREE.WebGLRenderer, w: number, h: number, draw: (tile: (x: number, y: number, tw: number, th: number, scene: THREE.Scene, cam: THREE.Camera) => void) => void) {
  const rt = new THREE.WebGLRenderTarget(w, h, { samples: 4 }), was = r.getRenderTarget(), colour = r.getClearColor(new THREE.Color()), alpha = r.getClearAlpha(), auto = r.autoClear, info = r.info.autoReset;
  r.info.autoReset = false; r.setClearColor(0, 0); r.setRenderTarget(rt); r.clear(); r.autoClear = false;
  draw((x, y, tw, th, scene, cam) => { rt.viewport.set(x, h - y - th, tw, th); rt.scissor.copy(rt.viewport); rt.scissorTest = true; r.setRenderTarget(rt); r.render(scene, cam); });
  r.setRenderTarget(was); r.setClearColor(colour, alpha); r.autoClear = auto; r.info.autoReset = info;
  const px = new Uint8Array(w * h * 4); await r.readRenderTargetPixelsAsync(rt, 0, 0, w, h, px); rt.dispose();
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const g = cv.getContext("2d")!, im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  g.putImageData(im, 0, 0);
  const blob = await new Promise<Blob | null>((ok) => cv.toBlob(ok)); return blob ? URL.createObjectURL(blob) : "";
}

/** every loot model, three quarters on, filling its square */
const css = (name: string, url: string) => { if (url) document.documentElement.style.setProperty(name, `url(${url})`); };
type Tile = (x: number, y: number, tw: number, th: number, scene: THREE.Scene, cam: THREE.Camera) => void;
export async function photographLoot(r: THREE.WebGLRenderer, models: (THREE.BufferGeometry | null)[]) {
  studio = { r, models, mat: material(), made: new Map(), busy: new Set() };
  const S = PIC.size, rows = Math.ceil(models.length / PIC.cols);
  css("--pics", await sheet(r, S * PIC.cols, S * rows, (tile) => models.forEach((g, i) => { if (g) pose(g, tile, (i % PIC.cols) * S, Math.floor(i / PIC.cols) * S, S); })));
  document.documentElement.style.setProperty("--pics-n", String(rows));
}
/**
 * (RB31) THE BIG PICTURE of one thing, for the folder's inspection card. Taken the first time somebody looks at that thing and kept (the last forty):
 * two hundred at this size, all at once, would be a hundred megabytes. Until it is ready (a frame or two) the small one stands in for it.
 */
interface Studio { r: THREE.WebGLRenderer; models: (THREE.BufferGeometry | null)[]; mat: THREE.ShaderMaterial; made: Map<number, string>; busy: Set<number> }
let studio: Studio | null = null;
const BIG = { size: 448, keep: 40 };
/** how many have been taken so far (a test watches that looking twice doesn't take it twice) */
export const portraits = { taken: 0, /** (RB31.3) not before this moment: never while the folder is unfolding */ after: 0, kept: () => studio?.made.size ?? 0 };
export function bigPic(kind: number, ready: (url: string) => void): string {
  const st = studio, g = st?.models[kind], had = st?.made.get(kind); if (!st || !g) return ""; if (had) { st.made.delete(kind); st.made.set(kind, had); return had; }
  if (!st.busy.has(kind)) { st.busy.add(kind); portraits.taken++;
    const wait = portraits.after - performance.now(); void (wait > 0 ? new Promise<void>((r) => setTimeout(r, wait)) : Promise.resolve()).then(() => sheet(st.r, BIG.size, BIG.size, (tile) => pose(g, tile, 0, 0, BIG.size))).then((url) => { st.busy.delete(kind); if (!url) return; st.made.set(kind, url); if (st.made.size > BIG.keep) { const [old, u] = st.made.entries().next().value!; st.made.delete(old); URL.revokeObjectURL(u); } ready(url); }, () => st.busy.delete(kind)); }
  return "";
}
/** one model, three quarters on, filling its square */
function pose(g: THREE.BufferGeometry, tile: Tile, x: number, y: number, size: number) {
  const mat = studio!.mat, scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 60), box = new THREE.Box3(), c = new THREE.Vector3(), p = new THREE.Vector3(), m = new THREE.Mesh(g, mat);
  m.frustumCulled = false; scene.add(m); if (!g.boundingBox) g.computeBoundingBox(); box.copy(g.boundingBox!); box.getCenter(c);
  cam.position.set(c.x + 6, c.y + 4.6, c.z + 8); cam.lookAt(c); cam.updateMatrixWorld();
  // (the smallest square its eight corners fit in, as the camera sees them)
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let k = 0; k < 8; k++) { p.set(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).applyMatrix4(cam.matrixWorldInverse); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
  const half = Math.max(x1 - x0, y1 - y0) * 0.52, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; cam.left = cx - half; cam.right = cx + half; cam.bottom = cy - half; cam.top = cy + half; cam.updateProjectionMatrix();
  tile(x, y, size, size, scene, cam); scene.remove(m);
}
/** the six forts, three to a row. `eye` and `at`: where to stand for each and what to look at (drawn coordinates) */
export async function photographForts(r: THREE.WebGLRenderer, forts: { geo: THREE.BufferGeometry; signs: THREE.BufferGeometry; eye: THREE.Vector3; at: THREE.Vector3; fov: number }[], signMat: THREE.Material, name = "--fort-pics") {
  const { w, h, cols } = FORT_PIC, mat = material();
  css(name, await sheet(r, w * cols, h * Math.ceil(forts.length / cols), (tile) => forts.forEach((f, i) => {
    const scene = new THREE.Scene(); scene.add(new THREE.Mesh(f.geo, mat), new THREE.Mesh(f.signs, signMat)); for (const o of scene.children) o.frustumCulled = false;
    const cam = new THREE.PerspectiveCamera(f.fov, w / h, 0.5, 200); cam.position.copy(f.eye); cam.lookAt(f.at); cam.updateMatrixWorld(); tile(w * (i % cols), h * Math.floor(i / cols), w, h, scene, cam);
  })));
  mat.dispose(); for (const f of forts) { f.geo.dispose(); f.signs.dispose(); }
}
/** a loot kind's picture, cut from the sheet */
export const pic = (kind: number, rows: number, cls = ""): string => `<i class="pic ${cls}" style="background-position:${(100 * (kind % PIC.cols)) / (PIC.cols - 1)}% ${rows > 1 ? (100 * Math.floor(kind / PIC.cols)) / (rows - 1) : 0}%"></i>`;
/** (RB31) things with no model yet (the police station's, the dirty tricks): a drawn icon, never a blank */
const DRAWN: Record<string, string> = { trick_peel: "peel", trick_marbles: "marbles", trick_chicken: "chicken", trick_horn: "horn", megaphone: "horn", police_hat: "police", riot_shield: "police", handcuffs: "cuffs", golden_handcuffs: "cuffs", chief_trophy: "trophy", confiscated_gear: "backpack", bowling_shoes: "shoes" };
const modelled = (kind: number) => !studio || !!studio.models[kind];
export const lootPic = (kind: number, cls = "") => (modelled(kind) ? pic(kind, Math.ceil(LOOT.length / PIC.cols), cls) : `<i class="pic drawn ${cls}">${icon(DRAWN[LOOT[kind].id] ?? "crate")}</i>`);
export const fortPic = (level: number, cls = ""): string => `<i class="fortpic ${cls}" style="background-position:${50 * ((level - 1) % 3)}% ${level > 3 ? 100 : 0}%"></i>`;
