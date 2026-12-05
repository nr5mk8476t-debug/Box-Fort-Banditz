// The asset viewer: the same small scene (a fort, the golden duck, a Bandit) in each art option.
// URL: ?look=toy|card|comic  &night=1  &team=0..3  &view=wide|bandit|duck|fort  &shot=1 (no buttons, for screenshots)
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { LOOKS, TEAM, type Look, lookMaterial, makeUniforms, outlineMaterial, setTime } from "./looks";

const q = new URLSearchParams(location.search);
let look = (q.get("look") as Look) || "card";
let night = q.get("night") === "1";
const shot = q.get("shot") === "1";
if (shot) document.body.classList.add("shot");

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.49;

const VIEWS: Record<string, [THREE.Vector3, THREE.Vector3]> = {
  wide: [new THREE.Vector3(4.6, 2.3, 6.4), new THREE.Vector3(0.1, 0.95, 0)],
  bandit: [new THREE.Vector3(2.5, 1.2, 4.6), new THREE.Vector3(1.0, 0.8, 1.7)],
  duck: [new THREE.Vector3(4.6, 1.1, 2.5), new THREE.Vector3(2.3, 0.55, -0.1)],
  fort: [new THREE.Vector3(2.6, 2.0, 4.6), new THREE.Vector3(-1.3, 1.2, -1.0)],
};
function setView(name: string) {
  const v = VIEWS[name] ?? VIEWS.wide;
  camera.position.copy(v[0]);
  controls.target.copy(v[1]);
  controls.update();
}
setView(q.get("view") || "wide");

const grain = new THREE.TextureLoader().load("./tex/grain.png");
grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
const uniforms = makeUniforms(grain);
uniforms.uTeam.value.set(TEAM[Number(q.get("team") ?? 1) % TEAM.length]);

const PLACES: Record<string, { pos: [number, number, number]; rot: number; shadow: [number, number]; loot: boolean }> = {
  fort: { pos: [-1.6, 0, -0.9], rot: 0.55, shadow: [3.3, 2.8], loot: false },
  duck: { pos: [2.3, 0, -0.1], rot: 0.5, shadow: [1.5, 1.2], loot: true },
  bandit: { pos: [1.0, 0, 1.7], rot: 0.45, shadow: [0.9, 0.9], loot: true },
};
const LAMP_LOCAL = new THREE.Vector3(-0.86, 1.03, 1.22); // the fort's lantern, in the fort's own frame

const group = new THREE.Group();
scene.add(group);
const loader = new GLTFLoader();
const cache = new Map<string, THREE.BufferGeometry>();
async function geo(l: Look, name: string) {
  const key = `${l}/${name}`;
  if (!cache.has(key)) {
    const g = await loader.loadAsync(`./models/options/${key}.glb`);
    let found: THREE.BufferGeometry | null = null;
    g.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) found = (o as THREE.Mesh).geometry; });
    cache.set(key, found!);
  }
  return cache.get(key)!;
}

function blob(inner: string, outer: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, inner); g.addColorStop(0.55, inner); g.addColorStop(1, outer);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
const shadowTex = blob("rgba(0,0,0,0.42)", "rgba(0,0,0,0)");
const poolTex = blob("rgba(255,170,70,0.30)", "rgba(255,150,50,0)");

function ground(l: Look) {
  const g = new THREE.PlaneGeometry(12, 12, 30, 30).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 4);
  const uv = new Float32Array(p.count * 2);
  const [a, b, path] = LOOKS[l].ground.map((h) => new THREE.Color(h));
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const n = Math.sin(x * 1.7 + 1) * Math.cos(z * 1.3 - 2) * 0.5 + 0.5;
    c.copy(a).lerp(b, l === "comic" ? 0 : n);
    // a worn track from the fort's door towards the camera
    const off = Math.abs(x + 0.75 - z * 0.62);
    const soft = Math.max(0, 1 - off / 1.2) * Math.min(1, Math.max(0, z + 0.9));
    c.lerp(path, Math.min(1, soft * 1.3) * 0.9);
    col.set([c.r, c.g, c.b, 1], i * 4);
    uv.set([x, z], i * 2);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 4));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return new THREE.Mesh(g, lookMaterial(l, uniforms, true));
}

let tris = 0;
async function build() {
  const L = LOOKS[look];
  const made: THREE.Object3D[] = [ground(look)];
  tris = 0;
  for (const [name, pl] of Object.entries(PLACES)) {
    const g = await geo(look, name);
    tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
    const m = new THREE.Mesh(g, lookMaterial(look, uniforms));
    m.position.set(...pl.pos); m.rotation.y = pl.rot;
    made.push(m);
    if (L.outline && (L.outline.all || pl.loot)) {
      const hull = g.clone();
      for (const k of Object.keys(hull.attributes)) if (k !== "position") hull.deleteAttribute(k);
      const welded = mergeVertices(hull, 1e-4);
      welded.computeVertexNormals();
      const o = new THREE.Mesh(welded, outlineMaterial(L.outline.width, L.outline.color));
      o.position.copy(m.position); o.rotation.copy(m.rotation);
      made.push(o);
    }
    const s = new THREE.Mesh(new THREE.PlaneGeometry(pl.shadow[0], pl.shadow[1]).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
    s.position.set(pl.pos[0], 0.012, pl.pos[2]); s.rotation.y = pl.rot;
    made.push(s);
    if (name === "fort") {
      m.updateMatrixWorld();
      uniforms.uLamp.value.copy(LAMP_LOCAL).applyMatrix4(m.matrixWorld);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      pool.position.set(uniforms.uLamp.value.x + 0.3, 0.02, uniforms.uLamp.value.z + 0.3);
      pool.name = "pool";
      made.push(pool);
    }
  }
  group.clear();
  group.add(...made);
  apply();
}

function apply() {
  const L = LOOKS[look];
  setTime(uniforms, night);
  const bg = night ? L.bgNight : L.bg;
  document.body.style.background = `linear-gradient(${bg[0]}, ${bg[1]})`;
  const pool = group.getObjectByName("pool");
  if (pool) pool.visible = night;
  document.getElementById("label")!.textContent = `${L.name}${night ? " (night)" : ""}`;
  for (const b of document.querySelectorAll<HTMLButtonElement>("#ui button")) {
    b.classList.toggle("on", b.dataset.k === look || (b.dataset.k === "night" && night));
  }
}

const ui = document.getElementById("ui")!;
function button(label: string, k: string, fn: () => void) {
  const b = document.createElement("button");
  b.textContent = label; b.dataset.k = k; b.onclick = fn;
  ui.appendChild(b);
}
(Object.keys(LOOKS) as Look[]).forEach((l, i) => button(`${i + 1}  ${LOOKS[l].name}`, l, () => { look = l; void build(); }));
button("N  night", "night", () => { night = !night; apply(); });
TEAM.forEach((c, i) => {
  button("\u25CF", "team" + i, () => uniforms.uTeam.value.set(c));
  (ui.lastChild as HTMLElement).style.color = c;
});
for (const v of Object.keys(VIEWS)) button(v, "view-" + v, () => setView(v));
addEventListener("keydown", (e) => {
  const l = (["toy", "card", "comic"] as Look[])[Number(e.key) - 1];
  if (l) { look = l; void build(); }
  if (e.key.toLowerCase() === "n") { night = !night; apply(); }
});

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();

const stats = document.getElementById("stats")!;
let frames = 0;
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
  if (frames++ % 10 === 0) {
    const i = renderer.info.render;
    stats.textContent = `${LOOKS[look].blurb}\nassets: ${Math.round(tris).toLocaleString()} triangles   frame: ${i.calls} draws, ${i.triangles.toLocaleString()} triangles`;
  }
});
build().then(() => { (window as unknown as { __ready: boolean }).__ready = true; });
