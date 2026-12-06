// The asset viewer: the same small scene (a fort, the golden duck, a Bandit) in each art option.
// URL: ?scene=loot [&item=<id>]  or  ?look=toy|card|comic  &night=1  &team=0..3  &view=wide|bandit|duck|fort  &shot=1 (no buttons, for screenshots)
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { LOOKS, TEAM, type Look, lookMaterial, makeUniforms, outlineMaterial, setTime } from "./looks";

const q = new URLSearchParams(location.search);
let look = (q.get("look") as Look) || "card";
let night = q.get("night") === "1";
const shot = q.get("shot") === "1";
const sceneName = q.get("scene") || "options"; // options | loot
const oneItem = q.get("item"); // loot scene: show just this item, close up
if (sceneName === "loot") look = "card";
if (shot) document.body.classList.add("shot");
if (shot && oneItem) document.body.classList.add("bare");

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
VIEWS.loot = [new THREE.Vector3(3.6, 3.4, 8.2), new THREE.Vector3(0.1, 0.3, 0.6)];
setView(q.get("view") || (sceneName === "loot" ? "loot" : "wide"));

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
async function geo(key: string) {
  if (!cache.has(key)) {
    const g = await loader.loadAsync(`./models/${key}.glb`);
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

type Place = { key: string; pos: [number, number, number]; rot: number; shadow: [number, number]; loot: boolean; lamp?: boolean; label?: string };
type LootDef = { name: string; tier: string; scrap: Record<string, number>; tris: number };
const SCRAP_COL: Record<string, string> = { wood: "#b07a45", metal: "#aab6be", electronic: "#4fd17a", rubber: "#8a8a99", luxury: "#f6c12c" };
const labels = document.createElement("div");
document.body.appendChild(labels);
let labelled: { el: HTMLElement; at: THREE.Vector3 }[] = [];

async function places(): Promise<Place[]> {
  if (sceneName !== "loot") {
    return Object.entries(PLACES).map(([name, pl]) => ({ key: `options/${look}/${name}`, ...pl, lamp: name === "fort" }));
  }
  const table: Record<string, LootDef> = await fetch("./models/loot/loot.json").then((r) => r.json()).catch(() => ({}));
  const out: Place[] = [];
  const html = (d: LootDef) => `<b>${d.name}</b><br>${Object.entries(d.scrap).map(([m, n]) =>
    `<span style="color:${SCRAP_COL[m]}">\u25CF</span>${n} ${m}`).join(" ")}`;
  if (oneItem) {
    const d = table[oneItem] ?? { name: oneItem, tier: "?", scrap: {}, tris: 0 };
    return [{ key: `loot/${oneItem}`, pos: [0, 0, 0], rot: 0.95 + Number(q.get("turn") || 0) * 2.5, shadow: [0.1, 0.1], loot: true, label: `${html(d)}<br>${d.tier}, ${d.tris} triangles` }];
  }
  const rows: Record<string, { z: number; gap: number }> = { pocket: { z: 2.6, gap: 0.62 }, hands: { z: 1.5, gap: 0.95 }, heave: { z: -0.1, gap: 1.45 }, drag: { z: -1.9, gap: 1 } };
  for (const [tier, row] of Object.entries(rows)) {
    const ids = Object.keys(table).filter((k) => table[k].tier === tier);
    ids.forEach((id, i) => out.push({ key: `loot/${id}`, pos: [(i - (ids.length - 1) / 2) * row.gap + 0.4, 0, row.z], rot: 0.6,
      shadow: [0.1, 0.1], loot: true, label: "" }));
  }
  out.push({ key: "options/card/bandit", pos: [-3.1, 0, 1.2], rot: 0.5, shadow: [0.9, 0.9], loot: true });
  return out;
}

let tris = 0;
async function build() {
  const L = LOOKS[look];
  const made: THREE.Object3D[] = [ground(look)];
  tris = 0;
  labels.innerHTML = "";
  labelled = [];
  for (const pl of await places()) {
    const g = await geo(pl.key);
    tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
    const m = new THREE.Mesh(g, lookMaterial(look, uniforms));
    m.position.set(...pl.pos); m.rotation.y = pl.rot;
    made.push(m);
    g.computeBoundingBox();
    const bb = g.boundingBox!;
    if (L.outline && (L.outline.all || pl.loot)) {
      const hull = g.clone();
      for (const k of Object.keys(hull.attributes)) if (k !== "position") hull.deleteAttribute(k);
      const welded = mergeVertices(hull, 1e-4);
      welded.computeVertexNormals();
      // small things get a thinner line
      const w = L.outline.width * Math.min(1, Math.max(0.45, (bb.max.y - bb.min.y) / 0.6));
      const o = new THREE.Mesh(welded, outlineMaterial(w, L.outline.color));
      o.position.copy(m.position); o.rotation.copy(m.rotation);
      made.push(o);
    }
    const sw = pl.label !== undefined ? [(bb.max.x - bb.min.x) * 1.5 + 0.1, (bb.max.z - bb.min.z) * 1.5 + 0.1] : pl.shadow;
    const s = new THREE.Mesh(new THREE.PlaneGeometry(sw[0], sw[1]).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
    s.position.set(pl.pos[0], 0.012, pl.pos[2]); s.rotation.y = pl.rot;
    made.push(s);
    if (pl.label !== undefined && !pl.label) pl.shadow = sw as [number, number];
    if (pl.label) {
      const el = document.createElement("div");
      el.className = "tag"; el.innerHTML = pl.label;
      labels.appendChild(el);
      labelled.push({ el, at: new THREE.Vector3(pl.pos[0], bb.max.y * 1.12 + 0.01, pl.pos[2]) });
      if (oneItem) { // frame the one item
        const dx = bb.max.x - bb.min.x, dz = bb.max.z - bb.min.z;
        // long things are shown side on, so they fill the picture
        const side = dz > dx * 1.5 ? Math.PI / 2 - 0.3 : dx > dz * 1.5 ? -0.3 : 0.95;
        m.rotation.y = side + Number(q.get("turn") || 0) * 2.5;
        for (const o of made.slice(-2)) o.rotation.y = m.rotation.y;
        const h = bb.max.y, r = Math.max(h, 0.75 * Math.max(dx, dz), Math.min(dx, dz));
        camera.position.set(r * 1.6, h * 0.8 + r * 0.6, r * 2.3);
        controls.target.set(0, h * 0.62, 0);
        controls.update();
      }
    }
    if (pl.lamp) {
      m.updateMatrixWorld();
      uniforms.uLamp.value.copy(LAMP_LOCAL).applyMatrix4(m.matrixWorld);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      pool.position.set(uniforms.uLamp.value.x + 0.3, 0.02, uniforms.uLamp.value.z + 0.3);
      pool.name = "pool";
      made.push(pool);
    }
  }
  if (sceneName === "loot") uniforms.uLamp.value.set(0, 2.2, 1.5);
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
  document.getElementById("label")!.textContent = `${sceneName === "loot" ? "THE LOOT" : L.name}${night ? " (night)" : ""}`;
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
if (sceneName === "loot") button("\u2190 art options", "s", () => { location.search = ""; });
else button("loot \u2192", "s", () => { location.search = "?scene=loot"; });
if (sceneName !== "loot") (Object.keys(LOOKS) as Look[]).forEach((l, i) => button(`${i + 1}  ${LOOKS[l].name}`, l, () => { look = l; void build(); }));
if (sceneName === "loot") {
  void fetch("./models/loot/loot.json").then((r) => r.json()).then((t: Record<string, { name: string }>) => {
    const sel = document.createElement("select");
    sel.innerHTML = `<option value="">all the loot</option>` + Object.entries(t).map(([id, d]) =>
      `<option value="${id}"${id === oneItem ? " selected" : ""}>${d.name}</option>`).join("");
    sel.onchange = () => { location.search = `?scene=loot${sel.value ? "&item=" + sel.value : ""}`; };
    ui.appendChild(sel);
  });
}
button("N  night", "night", () => { night = !night; apply(); });
TEAM.forEach((c, i) => {
  button("\u25CF", "team" + i, () => uniforms.uTeam.value.set(c));
  (ui.lastChild as HTMLElement).style.color = c;
});
for (const v of Object.keys(VIEWS)) button(v, "view-" + v, () => setView(v));
addEventListener("keydown", (e) => {
  const l = (["toy", "card", "comic"] as Look[])[Number(e.key) - 1];
  if (l && sceneName !== "loot") { look = l; void build(); }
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
  for (const l of labelled) {
    const p = l.at.clone().project(camera);
    l.el.style.transform = `translate(-50%, -100%) translate(${(p.x * 0.5 + 0.5) * innerWidth}px, ${(-p.y * 0.5 + 0.5) * innerHeight}px)`;
    l.el.style.display = p.z < 1 ? "" : "none";
  }
  if (frames++ % 10 === 0) {
    const i = renderer.info.render;
    stats.textContent = `${LOOKS[look].blurb}\nassets: ${Math.round(tris).toLocaleString()} triangles   frame: ${i.calls} draws, ${i.triangles.toLocaleString()} triangles`;
  }
});
build().then(() => { (window as unknown as { __ready: boolean }).__ready = true; });
