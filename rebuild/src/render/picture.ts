// (RB36) A PLACE'S OWN PICTURE, that only takes room on the graphics card while you are near it.
//
// Bowl Movement and Bearly Legal each painted one big picture at load (signs, posters, box fronts) and the card kept both all match: 32 MB.
// Two can. Fifteen can't. From across the city the card only ever looks at a shrunken copy anyway, so that copy is what is always there, a
// quarter as wide and as tall (a sixteenth of the room). The full one is kept as a small file, unpacked away from the game's own thread as you
// come near, and handed to the card a slice a frame.
//
// Only what is DRAWN. Use it for every new place that must have a picture of its own (docs/rebuild/city-growth-plan.md).
import * as THREE from "three";

export const PICTURE = {
  /** full size from this near (m, to the middle of the place), and let go of again from here: the gap stops it coming and going on the line.
   *  A sign here has about 90 dots a metre, so at 1440p the quarter-size copy has enough of them from about 58 m */
  near: 72, far: 92,
  /** how many rows of it go to the card in one frame */
  rows: 256,
  /** the copy that is always there: one part in this many, each way */
  small: 4,
};
type State = "small" | "fetching" | "sending" | "full";

export class Picture {
  /** every one there is, for the count of what the card holds */
  static readonly all: Picture[] = [];
  readonly small: THREE.CanvasTexture;
  state: State = "small"; loads = 0; worst = 0;
  private full: THREE.DataTexture | null = null; private file: Blob | null = null; private bits: ImageBitmap | null = null; private from: THREE.Texture | null = null; private row = 0;
  private readonly w: number; private readonly h: number;
  /** goes up whenever it is let go of: an unpacking that ends after that is thrown away */
  private turn = 0;
  constructor(canvas: HTMLCanvasElement, private readonly mat: THREE.MeshBasicMaterial, readonly x: number, readonly z: number, private readonly anisotropy = 4) {
    this.w = canvas.width; this.h = canvas.height;
    const c = document.createElement("canvas"); c.width = this.w / PICTURE.small; c.height = this.h / PICTURE.small;
    const g = c.getContext("2d")!; g.imageSmoothingQuality = "high"; g.drawImage(canvas, 0, 0, c.width, c.height);
    this.small = new THREE.CanvasTexture(c); this.small.colorSpace = THREE.SRGBColorSpace; this.small.anisotropy = anisotropy; mat.map = this.small;
    canvas.toBlob((b) => { this.file = b; canvas.width = canvas.height = 0; }, "image/png"); // (and the big canvas is let go of)
    Picture.all.push(this);
  }
  /** what the card holds for it now */
  get bytes() { const one = Math.round(this.w * this.h * 4 * 4 / 3); return Math.round(one / PICTURE.small ** 2) + (this.full ? one : 0); }
  static get bytes() { return Picture.all.reduce((n, p) => n + p.bytes, 0); }

  /** once a frame. `eye` is where the camera is, in drawn metres */
  update(r: THREE.WebGLRenderer, eye: THREE.Vector3) {
    const d = Math.hypot(eye.x - this.x, eye.z - this.z);
    if (this.state !== "small" && d > PICTURE.far) return this.drop();
    if (this.state === "small" && d < PICTURE.near && this.file) { this.state = "fetching"; void this.fetch(++this.turn); }
    if (this.state === "sending") this.send(r);
  }
  private async fetch(turn: number) {
    const b = await createImageBitmap(this.file!, { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" }).catch(() => null);
    if (turn !== this.turn || !b) { b?.close(); if (turn === this.turn) this.file = null; return; } // (a browser that can't unpack it keeps the small one, and isn't asked again)
    this.bits = b; this.row = 0; this.state = "sending";
  }
  /** a slice at a time; the shrunken levels are worked out once, with the last */
  private send(r: THREE.WebGLRenderer) {
    const t0 = performance.now();
    if (!this.full) {
      const t = this.full = new THREE.DataTexture(null, this.w, this.h); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = this.anisotropy;
      t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.source.dataReady = false; t.needsUpdate = true; r.initTexture(t);
      this.from = new THREE.Texture(this.bits!); this.worst = Math.max(this.worst, performance.now() - t0); return; // (room is made for it in a frame of its own)
    }
    const h = Math.min(PICTURE.rows, this.h - this.row); this.full.generateMipmaps = this.row + h >= this.h;
    r.copyTextureToTexture(this.from!, this.full, new THREE.Box2(new THREE.Vector2(0, this.row), new THREE.Vector2(this.w, this.row + h)), new THREE.Vector2(0, this.row));
    this.row += h;
    if (this.row >= this.h) { this.mat.map = this.full; this.state = "full"; this.loads++; this.empty(); }
    this.worst = Math.max(this.worst, performance.now() - t0);
  }
  private empty() { this.bits?.close(); this.bits = null; this.from?.dispose(); this.from = null; }
  /** back to the small one (you are well clear; or the graphics card lost everything and it must be sent again) */
  drop() { this.turn++; this.mat.map = this.small; this.full?.dispose(); this.full = null; this.empty(); this.state = "small"; }
}
