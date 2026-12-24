// (RB30) PICTURES OF THINGS for the menus: every loot model and the six forts, photographed ONCE, while the game loads, onto two sheets. A menu full
// of loot is then a page of small pictures cut from one image: nothing 3D is drawn for it, and it costs the game nothing while you play.
import * as THREE from "three";

const VERT = `attribute float ink; attribute vec4 color; varying vec4 vC; varying vec3 vN; varying float vI;
void main() { vC = color; vI = ink; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); if (ink > 1.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`;
const FRAG = `varying vec4 vC; varying vec3 vN; varying float vI;
void main() {
  vec3 c = vC.rgb; float a = vC.a; // (what the alpha means: render/look.ts)
  if (a > 0.815 && a < 0.865) c = a < 0.825 ? vec3(0.13, 0.05, 0.02) : a < 0.835 ? vec3(0.10, 0.30, 0.45) : vec3(0.06, 0.13, 0.22);
  float l = dot(normalize(vN), normalize(vec3(-0.45, 0.75, 0.6))), t = l > 0.72 ? 1.16 : l > 0.12 ? 1.0 : 0.66;
  if (a < 0.1) t = 1.25;
  c = vI > 0.5 ? vec3(0.011, 0.007, 0.014) : c * t;
  gl_FragColor = vec4(pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}`;
export const PIC = { size: 96, cols: 16 }, FORT_PIC = { w: 360, h: 270 };
const material = () => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG });

async function sheet(r: THREE.WebGLRenderer, w: number, h: number, name: string, draw: (tile: (x: number, y: number, tw: number, th: number, scene: THREE.Scene, cam: THREE.Camera) => void) => void) {
  const rt = new THREE.WebGLRenderTarget(w, h, { samples: 4 }), was = r.getRenderTarget(), colour = r.getClearColor(new THREE.Color()), alpha = r.getClearAlpha(), auto = r.autoClear, info = r.info.autoReset;
  r.info.autoReset = false; r.setClearColor(0, 0); r.setRenderTarget(rt); r.clear(); r.autoClear = false;
  draw((x, y, tw, th, scene, cam) => { rt.viewport.set(x, h - y - th, tw, th); rt.scissor.copy(rt.viewport); rt.scissorTest = true; r.setRenderTarget(rt); r.render(scene, cam); });
  r.setRenderTarget(was); r.setClearColor(colour, alpha); r.autoClear = auto; r.info.autoReset = info;
  const px = new Uint8Array(w * h * 4); await r.readRenderTargetPixelsAsync(rt, 0, 0, w, h, px); rt.dispose();
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const g = cv.getContext("2d")!, im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  g.putImageData(im, 0, 0);
  const blob = await new Promise<Blob | null>((ok) => cv.toBlob(ok)); if (blob) document.documentElement.style.setProperty(name, `url(${URL.createObjectURL(blob)})`);
}

/** every loot model, three quarters on, filling its square */
export async function photographLoot(r: THREE.WebGLRenderer, models: (THREE.BufferGeometry | null)[]) {
  const S = PIC.size, rows = Math.ceil(models.length / PIC.cols), mat = material(), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 60), box = new THREE.Box3(), c = new THREE.Vector3(), p = new THREE.Vector3();
  await sheet(r, S * PIC.cols, S * rows, "--pics", (tile) => models.forEach((g, i) => {
    if (!g) return; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; scene.add(m);
    if (!g.boundingBox) g.computeBoundingBox(); box.copy(g.boundingBox!); box.getCenter(c);
    cam.position.set(c.x + 6, c.y + 4.6, c.z + 8); cam.lookAt(c); cam.updateMatrixWorld();
    // (the smallest square its eight corners fit in, as the camera sees them)
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let k = 0; k < 8; k++) { p.set(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).applyMatrix4(cam.matrixWorldInverse); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    const half = Math.max(x1 - x0, y1 - y0) * 0.52, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; cam.left = cx - half; cam.right = cx + half; cam.bottom = cy - half; cam.top = cy + half; cam.updateProjectionMatrix();
    tile((i % PIC.cols) * S, Math.floor(i / PIC.cols) * S, S, S, scene, cam); scene.remove(m);
  }));
  document.documentElement.style.setProperty("--pics-n", String(rows)); mat.dispose();
}
/** the six forts, side by side. `eye` and `at`: where to stand for each and what to look at (drawn coordinates) */
export async function photographForts(r: THREE.WebGLRenderer, forts: { geo: THREE.BufferGeometry; signs: THREE.BufferGeometry; eye: THREE.Vector3; at: THREE.Vector3; fov: number }[], signMat: THREE.Material) {
  const { w, h } = FORT_PIC, mat = material();
  await sheet(r, w * forts.length, h, "--fort-pics", (tile) => forts.forEach((f, i) => {
    const scene = new THREE.Scene(); scene.add(new THREE.Mesh(f.geo, mat), new THREE.Mesh(f.signs, signMat)); for (const o of scene.children) o.frustumCulled = false;
    const cam = new THREE.PerspectiveCamera(f.fov, w / h, 0.5, 200); cam.position.copy(f.eye); cam.lookAt(f.at); cam.updateMatrixWorld(); tile(w * i, 0, w, h, scene, cam);
  }));
  mat.dispose(); for (const f of forts) { f.geo.dispose(); f.signs.dispose(); }
}
/** a loot kind's picture, cut from the sheet */
export const pic = (kind: number, rows: number, cls = ""): string => `<i class="pic ${cls}" style="background-position:${(100 * (kind % PIC.cols)) / (PIC.cols - 1)}% ${rows > 1 ? (100 * Math.floor(kind / PIC.cols)) / (rows - 1) : 0}%"></i>`;
export const fortPic = (level: number, cls = ""): string => `<i class="fortpic ${cls}" style="background-position:${20 * (level - 1)}% 0"></i>`;
