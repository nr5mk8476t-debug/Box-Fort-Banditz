// RB42: WHAT RAIN LOOKS LIKE. A box of streaks that goes about with the camera (one draw, moved by its shader, nothing on the processor), which knows from the city's map of roofs what is under one: no rain falls indoors. The wet streets are three lines in render/look.ts. Umbrellas: one mesh, one for each
// pedestrian who had the sense to bring one. It costs nothing at all when it is dry.
import * as THREE from "three";
/** how many streaks, by how much rain the player's machine has been asked to draw: none, a little, usual, all of it. It never changes the GAME: only the picture */
export const RAINS = [0, 400, 1000, 1800], RAIN_NAMES = ["Off", "Low", "Medium", "High"];
const SIDE = 26, TALL = 15;
const VERT = `attribute vec4 at; uniform float uT, uRain, uInHalf, uFar; uniform vec3 uEye; uniform sampler2D uInMap; varying float vA; varying float vY;
void main() {
  float fall = 15.0 + at.w * 5.0; vec3 p = vec3(at.x, at.y - uT * fall / ${TALL.toFixed(1)}, at.z); vec3 cell = vec3(${SIDE.toFixed(1)}, ${TALL.toFixed(1)}, ${SIDE.toFixed(1)});
  vec3 w = p * cell; w.x += uT * -1.3; w = uEye + (fract((w - uEye) / cell + 0.5) - 0.5) * cell; // (always round the eye, and always the same drop in the same street)
  vec2 over = texture2D(uInMap, vec2(w.x, -w.z) / (2.0 * uInHalf) + 0.5).rg * 15.94; float out_ = (step(over.r, 0.4) + step(over.r, w.y)) * (step(over.g, 1.1) + step(over.g, w.y)); /* (RB43.1: and no rain under an awning) */ float on = step(at.w, uRain) * min(1.0, out_) * step(0.0, w.y);
  vec3 to = uEye - w; vec3 side = normalize(vec3(to.z, 0.0, -to.x)); float d = length(to.xz); vA = on * smoothstep(0.7, 2.4, d) * (1.0 - smoothstep(9.0, 13.0, d)); vY = position.y;
  vec3 q = w + side * position.x * (0.011 + 0.0016 * d) + vec3(0.04 * position.y, position.y * (0.34 + 0.2 * at.w), 0.0); gl_Position = on > 0.5 ? projectionMatrix * viewMatrix * vec4(q, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`;
const FRAG = `uniform vec3 uCol; varying float vA; varying float vY; void main() { gl_FragColor = vec4(uCol, vA * (0.62 - 0.35 * vY)); }`;
export class Rain {
  readonly mesh: THREE.Mesh; private readonly u; private readonly g: THREE.InstancedBufferGeometry; level = 2;
  constructor(inMap: { value: THREE.Texture | null }, inHalf: { value: number }) {
    const g = (this.g = new THREE.InstancedBufferGeometry()); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -0.5, 0, 1, -0.5, 0, 1, 0.5, 0, -1, 0.5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const n = RAINS[3], a = new Float32Array(n * 4); let s = 7; const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); for (let i = 0; i < n; i++) { a[i * 4] = r(); a[i * 4 + 1] = r(); a[i * 4 + 2] = r(); a[i * 4 + 3] = (i % 100) / 100; } g.setAttribute("at", new THREE.InstancedBufferAttribute(a, 4));
    this.u = { uT: { value: 0 }, uRain: { value: 0 }, uEye: { value: new THREE.Vector3() }, uInMap: inMap, uInHalf: inHalf, uCol: { value: new THREE.Color(0.78, 0.86, 0.95) }, uFar: { value: 1 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide })); this.mesh.name = "rain"; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 5;
  }
  /** `t`: seconds; `rain`: 0 to 1; `night`: 0 to 1 (paler by day, so it shows against a dark street as well as a bright sky) */
  step(t: number, rain: number, eye: THREE.Vector3, night: number) { const n = RAINS[this.level] ?? 0; this.mesh.visible = rain > 0.01 && n > 0; if (!this.mesh.visible) return; this.g.instanceCount = n; this.u.uT.value = t % 600; this.u.uRain.value = rain; this.u.uEye.value.copy(eye); this.u.uCol.value.setRGB(0.8 - 0.36 * night, 0.88 - 0.36 * night, 0.98 - 0.3 * night); }
}
