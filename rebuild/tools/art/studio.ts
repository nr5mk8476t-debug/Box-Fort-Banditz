// THE ILLUSTRATION STUDIO (RB31.5). `node tools/art/bake.mjs [name...]` opens this page, takes each picture and writes it to src/art. Change a scene, bake it, look at it.
import * as THREE from "three";
import { Studio } from "./ink.js";
import { SCENES } from "./scenes.js";
const r = new THREE.WebGLRenderer({ antialias: false }); r.outputColorSpace = THREE.LinearSRGBColorSpace;
(window as unknown as { studio: unknown }).studio = { names: Object.keys(SCENES), async take(name: string, q = 0.9) { const st = new Studio(r), cv = await SCENES[name](st); st.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); document.body.replaceChildren(cv); return cv.toDataURL("image/webp", q); } };
