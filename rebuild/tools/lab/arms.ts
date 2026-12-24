// THE ARMS' WORKBENCH: only the gloves and the board, on a plain background, a frame at a time. `npx vite --port 4190` in rebuild/, then /tools/lab/arms.html
import * as THREE from "three";
import "@fontsource/bungee/latin-400.css";
import { BACK, Hands, type HandsState } from "../../src/render/hands.js";
import { ARM, HeldUp, type Prop } from "../../src/render/held.js";
const r = new THREE.WebGLRenderer({ canvas: document.getElementById("c") as HTMLCanvasElement, antialias: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(59, innerWidth / innerHeight, 0.08, 100);
r.setPixelRatio(devicePixelRatio); r.setSize(innerWidth, innerHeight, false); scene.background = new THREE.Color(0x86a9c0);
const cel = new THREE.ShaderMaterial({ vertexShader: `attribute vec4 color; attribute float ink; varying vec4 vC; varying float vI; varying vec3 vN; #include <common>\n#include <skinning_pars_vertex>\nvoid main(){ vC=color; vI=ink; vec3 objectNormal=normal; vec3 transformed=position; #include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <skinning_vertex>\n vN=normalize(normalMatrix*objectNormal); gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.0); }`.replace(/; #include/g, ";\n#include"),
  fragmentShader: `varying vec4 vC; varying float vI; varying vec3 vN; void main(){ if(vI>0.5){gl_FragColor=vec4(0.105,0.078,0.125,1.0);return;} vec3 c=vC.rgb; if(abs(vC.a-0.5)<0.01) c*=vec3(0.95,0.36,0.23); float l=dot(normalize(vN),normalize(vec3(-0.4,0.8,0.5))); c*= l>0.15?1.0:l>-0.25?0.88:0.74; gl_FragColor=vec4(sqrt(c),1.0);} ` });
const hands = new Hands(cel), held = new HeldUp(); cam.add(hands.mesh, held.node); scene.add(cam); await document.fonts.load("32px Bungee");
const st: HandsState = { speed: 0, phase: 0, sprint: false, carrying: false, charge: -1, sliding: false, dip: 0, k: 1, aspect: 1, reduced: false }; let want: Prop = "none";
const lab = { hands, held, st, cam, want: (w: Prop) => { want = w; }, step(ms: number, n = 1) { for (let i = 0; i < n; i++) { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); st.k = (Math.tan((cam.fov * Math.PI) / 360) / Math.tan((38 * Math.PI) / 180)) * 1.6; st.aspect = cam.aspect; st.phase += (st.speed * 3.8 * ms) / 1000; const up = held.update(ms / 1000, want, cam, st.reduced); st.board = up ? held.hold : null; hands.update(ms / 1000, st); const n = up ? 0.33 / ARM : st.carrying ? 1 : 0.3; hands.mesh.scale.multiplyScalar(n); hands.mesh.position.z = -BACK * n; } r.render(scene, cam); } };
(window as unknown as { lab: typeof lab }).lab = lab; lab.step(16, 60);
