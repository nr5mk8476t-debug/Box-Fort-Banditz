// The people (RB3: back to the original game's BEANS, Blake's pick). A bean is a fat bean of a body, a ball of a head
// with dot eyes, stubby sausage arms and legs, mitten hands, a hat: the proportions of the old game's people
// (client/src/game/npcRenderer.ts), built once per outfit as ONE skinned mesh with its thick ink outline in the same
// draw. Animation is posed in code from what the bean is doing.
// Content rule: nothing flat on the chest (no vests, panels, badges, aprons, ties, buttons). An outfit is the body's
// colour, the hat and what's on the face.
import { extension } from "./haymaker.js";
import { SLING } from "../sim/claw.js";
import * as THREE from "three";
import { trs, withInk, seal, inkLast } from "./geo.js";
import { BIT } from "../sim/gear.js";

export type Outfit = "bear" | "bandit" | "keeper" | "repair" | "attendant" | "posh" | "guard" | "cop" | "cop2" | "cop3" | "cop4" | "hatless" | "hatless2" | "hatless3" | "hatless4" | "chief" | "hiker" | "dealer" | "riot" | "hivis" | "rocker" | "cashier" | "manager" | "driver" | Walker | OddOne | "penny" | "steve" | "dave" | "barry";
/** (A3) ten more townspeople, so a group on the pavement is never the same person several times */
export type Walker = "w0" | "w1" | "w2" | "w3" | "w4" | "w5" | "w6" | "w7" | "w8" | "w9" | /** (RB43) ten more: hats too big and too small, packs, buns, a man from the council */ "w10" | "w11" | "w12" | "w13" | "w14" | "w15" | "w16" | "w17" | "w18" | "w19";
/** (RB43) the people the Trashington Oddities need (src/oddities.ts) */
export type OddOne = "skater" | "mover" | "tourist" | "tapeman" | "bride" | "groom" | "statue" | "magician" | "pizza" | "knight";
// (RB13: the face has bones of its own, so one mesh can look calm, scared, angry or dizzy: each eyebrow, the eyes,
//  the smile, and the round mouth of a gasp)
const B = { root: 0, body: 1, head: 2, armL: 3, armR: 4, legL: 5, legR: 6, browL: 7, browR: 8, eyes: 9, smile: 10, gasp: 11 } as const;
const PARENT = [-1, 0, 1, 1, 1, 0, 0, 2, 2, 2, 2, 2];
const FACE = { eyeX: 0.082, eyeY: 1.462, browY: 1.535, mouthY: 1.352, z: 0.186 };
const REST: [number, number, number][] = [[0, 0, 0], [0, 0.5, 0], [0, 1.25, 0], [0.33, 1.1, 0], [-0.33, 1.1, 0], [0.13, 0.5, 0], [-0.13, 0.5, 0],
  [FACE.eyeX, FACE.browY, FACE.z], [-FACE.eyeX, FACE.browY, FACE.z], [0, FACE.eyeY, FACE.z], [0, FACE.mouthY, FACE.z], [0, FACE.mouthY - 0.004, FACE.z]];
/** how a face looks (everyone but the players, who wear a mask and a grin) */
export type Mood = "calm" | "scared" | "angry" | "dizzy" | /** (RB37) */ "pleased" | "shifty";
/** the ink's width on people (m): thick, as in the original */
const INK = 0.028;

/** (RB40) the police's own colours: a royal blue nobody else in the city wears, navy under and round it, gold on it, a white collar */
const PB = 0x2456c4, PN = 0x16244f, PG = 0xf6bf2e, PW = 0xf6f3ea;
/** is somebody dressed like this in the police (render/view.ts: they stand and fidget like it)? */
export const isPolice = (o: string): boolean => /^(cop|hatless|chief|riot)/.test(o);
/** (RB41) the rookie's cap: everybody else's, a fifth bigger and down over his ears */
const HAT = new THREE.Matrix4().makeTranslation(0, 1.545, 0).multiply(new THREE.Matrix4().makeRotationZ(0.09)).multiply(new THREE.Matrix4().makeScale(1.2, 1.16, 1.2)).multiply(new THREE.Matrix4().makeTranslation(0, -1.6, 0));
function bigHat(...a: Parameters<typeof trs>): THREE.Matrix4 { return trs(...a).premultiply(HAT); }
/** (RB41) does somebody dressed like this carry a newspaper? */
export const hasPaper = (o: Outfit): boolean => STYLE[o]?.hold === "paper";
interface Style { /** (RB43) THE AMAZING TAPE MAN only (Blake asked for it): cardboard round his middle, with a roll of tape on it */ armour?: boolean; /** (RB41) which of the four on the beat: a sergeant's stripes, a traffic officer's white cap and gloves, a veteran's coffee, a rookie's hat, two sizes too big. Looks only: they all police alike */ rank?: "sergeant" | "traffic" | "veteran" | "rookie"; /** (RB41) what a pedestrian has with them: in the left hand, or round the neck. A few boxes, on bones they have already */ hold?: "paper" | "case" | "bags" | "coffee" | "camera" | "sandwich"; scarf?: number; /** glasses the size of saucers */ specs?: boolean; /** (RB40) a police uniform: shoulders, a collar and tie, pockets, a radio, a proper belt, stripes down the trousers */ police?: boolean; /** (RB40) how wide they are round the middle (1 = everybody) */ wide?: number; /** (RB40) what is under their nose, and its colour */ lip?: "walrus" | "handlebar" | "brush"; lipCol?: number; /** (RB40) a big square chin; eyebrows this many times as thick; dark glasses with gold rims */ jaw?: boolean; brow?: number; aviators?: boolean; body: number; legs: number; skin: number; shoes: number; hat: "beanie" | "flatcap" | "cap" | "tophat" | "police" | "riot" | "mullet" | "bowler" | "wild" | "hardhat" | /** (RB43) a top hat for a mouse; a bobble hat for a horse; a bucket hat; hair in a bun; a cap on backwards */ "tiny" | "huge" | "bucket" | "bun" | "back" | "none"; /** (RB43) a school bag in this colour; a pack as big as they are */ pack?: number; hugepack?: boolean; /** nothing up there but a shine and four hairs */ bald?: boolean; glasses?: boolean; goggles?: boolean; gloves?: number; toolbelt?: boolean; bigpack?: boolean; /** (RB16) riot gear: a clear shield on the left arm, pads on the shoulders */ shield?: boolean; /** (RB22.5) a handsaw in the right hand */ saw?: boolean; hatCol: number; teamBody: boolean; mask: boolean; shades?: boolean; tash?: boolean; monocle?: boolean; /** a gold shield on the chest (the police ONLY: Blake's exception to the no-chest-plates rule, RB14) */ badge?: boolean; /** a long coat: the body's colour down to the knees (round, not a plate) */ coat?: boolean; /** a dark duty belt round the middle (round, not a plate on the front) */ belt?: boolean; /** gold braid on the hat's peak (the chief) */ braid?: boolean }
const STYLE: Record<Outfit, Style> = {
  // (RB28) THE MERCHANTS (nothing on their chests: it is all hats, faces, hair and backs)
  penny: { body: 0x5d2f78, legs: 0x2c2638, skin: 0xf0c4a0, shoes: 0x1c1410, hat: "bowler", hatCol: 0x7a3f9a, teamBody: false, mask: false, tash: true, glasses: true },
  steve: { body: 0xe4dac6, legs: 0x274a6a, skin: 0xe9b48a, shoes: 0x3a2a20, hat: "wild", hatCol: 0xc9c6cc, teamBody: false, mask: false, goggles: true, gloves: 0x8a5a34, belt: true, coat: true },
  dave: { body: 0x3b6cc0, legs: 0x2c4a8a, skin: 0xe0a47c, shoes: 0x6b4a2a, hat: "hardhat", hatCol: 0xf2b52a, teamBody: false, mask: false, tash: true, gloves: 0xe08a2e, toolbelt: true },
  barry: { body: 0x3f7a4a, legs: 0x6a5232, skin: 0xf2c39a, shoes: 0x5a3a24, hat: "wild", hatCol: 0xc2521f, teamBody: false, mask: false, goggles: true, bigpack: true },
  w0: { hold: "bags", body: 0xc8503c, legs: 0x2c3550, skin: 0xf2c39a, shoes: 0x2a2018, hat: "beanie", hatCol: 0x2a5aa8, teamBody: false, mask: false },
  w1: { hold: "coffee", body: 0x3f6fb5, legs: 0x4a3a2a, skin: 0x8d5a3c, shoes: 0xf4f1ea, hat: "none", hatCol: 0, teamBody: false, mask: false },
  w2: { scarf: 0x2a8a8a, body: 0x7a3f8a, legs: 0x2a2a30, skin: 0xe9b48a, shoes: 0x14100c, hat: "cap", hatCol: 0xd9a22e, teamBody: false, mask: false, shades: true },
  w3: { hold: "sandwich", wide: 1.12, body: 0xd9a22e, legs: 0x34333b, skin: 0xc98a5a, shoes: 0x5a3a24, hat: "mullet", hatCol: 0x1b1420, teamBody: false, mask: false },
  w4: { hold: "paper", specs: true, body: 0x2a8a8a, legs: 0x5a4a7a, skin: 0xf2c39a, shoes: 0x2a2028, hat: "flatcap", hatCol: 0x3a3028, teamBody: false, mask: false, tash: true },
  w5: { hold: "case", body: 0x8a2f3a, legs: 0x1b2040, skin: 0xb07a52, shoes: 0x14100c, hat: "none", hatCol: 0, teamBody: false, mask: false, tash: true },
  w6: { scarf: 0xd9a22e, body: 0x55606e, legs: 0x7a5a3a, skin: 0xe8c0a0, shoes: 0x8e1f2e, hat: "beanie", hatCol: 0xc8503c, teamBody: false, mask: false },
  w7: { hold: "camera", body: 0xe07a2f, legs: 0x2a3a5a, skin: 0x6e4630, shoes: 0xf4f1ea, hat: "cap", hatCol: 0x1f5a45, teamBody: false, mask: false },
  w8: { body: 0x4a7a3a, legs: 0x3a3340, skin: 0xeab892, shoes: 0x3a2a20, hat: "mullet", hatCol: 0xb5651d, teamBody: false, mask: false, shades: true },
  w9: { hold: "paper", wide: 1.1, body: 0x9a8ad0, legs: 0x4a3a2a, skin: 0xd9a07a, shoes: 0x2a2018, hat: "tophat", hatCol: 0x3a2a44, teamBody: false, mask: false },
  w10: { hold: "case", body: 0x2c4a8a, legs: 0x2c4a8a, skin: 0xe9b48a, shoes: 0x14100c, hat: "tiny", hatCol: 0x1b1420, teamBody: false, mask: false, lip: "handlebar", lipCol: 0x3a2418 }, // a serious man in a very small hat
  w11: { pack: 0xe8452f, body: 0xe0a92e, legs: 0x3a5a8a, skin: 0x8d5a3c, shoes: 0xf4f1ea, hat: "huge", hatCol: 0x7a3f8a, teamBody: false, mask: false }, // somebody under an enormous bobble hat
  w12: { hold: "camera", body: 0xf08a5a, legs: 0x8a7a5a, skin: 0xf0bfa2, shoes: 0x8a5a34, hat: "bucket", hatCol: 0xd9c48a, teamBody: false, mask: false, specs: true, pack: 0x2f8f8a }, // a tourist, dressed for it
  w13: { body: 0x4f7a3a, legs: 0x5a4630, skin: 0xd9a07a, shoes: 0x3a2a20, hat: "beanie", hatCol: 0xd9582e, teamBody: false, mask: false, lip: "walrus", lipCol: 0x8a4a22, hugepack: true }, // a hiker, on the way to a hill there isn't one of
  w14: { hold: "bags", scarf: 0xe86a9a, body: 0x6a4a8a, legs: 0x2a2a38, skin: 0xe8c0a0, shoes: 0x5a2438, hat: "bun", hatCol: 0xc9c6cc, teamBody: false, mask: false, glasses: true }, // somebody's grandmother, and nobody's fool
  w15: { body: 0x3a8a6a, legs: 0x2c3550, skin: 0x6e4630, shoes: 0xe8452f, hat: "back", hatCol: 0xe8452f, teamBody: false, mask: false, pack: 0x2c3550 }, // a cap on backwards
  w16: { hold: "coffee", body: 0x9a3a4a, legs: 0x23212b, skin: 0xf2c39a, shoes: 0x14100c, hat: "bun", hatCol: 0x5a2418, teamBody: false, mask: false, specs: true, scarf: 0x2a5a6a }, // late, and has coffee
  w17: { body: 0xe07a1f, legs: 0xe07a1f, skin: 0xc98a5a, shoes: 0x5a3a24, hat: "hardhat", hatCol: 0xf2b52a, teamBody: false, mask: false, lip: "brush", lipCol: 0x1b1420, gloves: 0xd9a22e, toolbelt: true }, // from the council, about the hole
  w18: { wide: 1.18, body: 0x5a86b8, legs: 0x3a3340, skin: 0xe9b48a, shoes: 0x2a2018, hat: "bucket", hatCol: 0x5a6a3a, teamBody: false, mask: false, lip: "walrus", lipCol: 0xd9d2c4, hold: "sandwich" }, // at lunch since ten
  w19: { scarf: 0x1f3f5a, body: 0xc25a8a, legs: 0x3a3a5a, skin: 0xb07a52, shoes: 0xf4f1ea, hat: "huge", hatCol: 0x2a8a8a, teamBody: false, mask: false, hold: "paper" }, // the same hat shop
  // (RB43) the oddities
  skater: { body: 0xe0702a, legs: 0x35507a, skin: 0xe9b48a, shoes: 0xf0e4c4, hat: "back", hatCol: 0x2f8f5a, teamBody: false, mask: false, pack: 0x5a2f78 },
  mover: { body: 0x3f6f9a, legs: 0x2a3a55, skin: 0xe0a47c, shoes: 0x6b4a2a, hat: "flatcap", hatCol: 0x8a5a34, teamBody: false, mask: false, tash: true, gloves: 0xd9a04a, belt: true, wide: 1.12 },
  tourist: { body: 0xd9486a, legs: 0xc2a070, skin: 0xf2b79a, shoes: 0xf0e4c4, hat: "bucket", hatCol: 0x4f9a8a, teamBody: false, mask: false, hugepack: true, glasses: true },
  tapeman: { body: 0x5a2a8a, legs: 0xf2bd2c, skin: 0xf0c4a0, shoes: 0x5a2a8a, hat: "none", hatCol: 0x5a2a8a, teamBody: false, mask: false, goggles: true, gloves: 0xf2bd2c, armour: true, jaw: true, brow: 1.7, toolbelt: true },
  bride: { body: 0xf3e9e4, legs: 0xf3e9e4, skin: 0xe9b48a, shoes: 0xe0567a, hat: "bun", hatCol: 0x6a3420, teamBody: false, mask: false },
  groom: { body: 0x23212b, legs: 0x23212b, skin: 0xf2c39a, shoes: 0x1b1420, hat: "tophat", hatCol: 0x23212b, teamBody: false, mask: false, tash: true, scarf: 0xe0567a },
  statue: { body: 0x9aa3ab, legs: 0x8a939b, skin: 0xaab3bb, shoes: 0x7a838b, hat: "bowler", hatCol: 0x8a939b, teamBody: false, mask: false, gloves: 0xaab3bb, coat: true },
  magician: { body: 0x3a1f5a, legs: 0x1b1420, skin: 0xf0c4a0, shoes: 0x1b1420, hat: "none", hatCol: 0x1b1420, teamBody: false, mask: false, tash: true, gloves: 0xf3efe6, coat: true, monocle: true, bald: true },
  pizza: { body: 0xc8351f, legs: 0x2c2a3a, skin: 0xd99a6c, shoes: 0xf0e4c4, hat: "cap", hatCol: 0xc8351f, teamBody: false, mask: false, pack: 0xc8351f },
  knight: { body: 0xb98a55, legs: 0x8a8f98, skin: 0xf2c39a, shoes: 0xa87f4e, hat: "bucket", hatCol: 0xc39a66, teamBody: false, mask: false, tash: true, belt: true, gloves: 0xaab2bb },
  // a player: the whole bean in their colour (it reads from across the street), a bandit's mask, a bobble hat
  bandit: { body: 0xffffff, legs: 0x2c2a3a, skin: 0xf2c39a, shoes: 0x3a2a20, hat: "beanie", hatCol: 0xffffff, teamBody: true, mask: true },
  bear: {body:0xc54035,legs:0x683e28,skin:0x9c5c31,shoes:0x492d20,hat:"none",hatCol:0,teamBody:false,mask:false},
  keeper: { body: 0x2f8f4e, legs: 0x4a3a2a, skin: 0xe9b48a, shoes: 0x2a2018, hat: "flatcap", hatCol: 0x7a6a4a, teamBody: false, mask: false, tash: true },
  repair: { body: 0xd9822b, legs: 0x3a4a6a, skin: 0xc98a5a, shoes: 0x2a2018, hat: "cap", hatCol: 0x2a5aa8, teamBody: false, mask: false },
  attendant: { body: 0xe86a9a, legs: 0x5a4a7a, skin: 0xf2c39a, shoes: 0xf4f1ea, hat: "none", hatCol: 0, teamBody: false, mask: false },
  posh: { body: 0x1f5a45, legs: 0x1b1420, skin: 0xe8c0a0, shoes: 0x8e1f2e, hat: "tophat", hatCol: 0x1b1420, teamBody: false, mask: false, monocle: true },
  // (RB13, Blake: "make the cops look like a real cop, with a badge and a police hat": a peaked cap with a chequered
  //  band and a gold badge ON THE HAT, a navy uniform, a duty belt. RB14: and a badge on the chest, his exception to the rule, for the police only.)
  // (RB40, Blake: "when I look around Trashington, I want to recognise a policeman immediately". Four of them on the beat, one uniform: SGT. BRISTLE, all moustache; a dark-glasses one who has seen every film; a wide old one near his pension; a keen thin one.)
  cop: { rank: "sergeant", body: PB, legs: PN, skin: 0xe8b890, shoes: 0x14100c, hat: "police", hatCol: PB, teamBody: false, mask: false, police: true, badge: true, lip: "walrus", lipCol: 0x5a3320, brow: 1.9, jaw: true },
  cop2: { rank: "traffic", gloves: PW, body: PB, legs: PN, skin: 0x8d5a3c, shoes: 0x14100c, hat: "police", hatCol: PW, teamBody: false, mask: false, police: true, badge: true, aviators: true, brow: 1.4, jaw: true },
  cop3: { rank: "veteran", hold: "coffee", body: PB, legs: PN, skin: 0xf0bfa2, shoes: 0x14100c, hat: "police", hatCol: PB, teamBody: false, mask: false, police: true, badge: true, lip: "handlebar", lipCol: 0xd9d2c4, brow: 2.2, wide: 1.16 },
  cop4: { rank: "rookie", body: PB, legs: PN, skin: 0xd9a07a, shoes: 0x14100c, hat: "police", hatCol: PB, teamBody: false, mask: false, police: true, badge: true, glasses: true, brow: 1.2, lip: "brush", lipCol: 0xb5651d, wide: 0.92 },
  /** (RB39.5) a policeman whose hat is somewhere else at the moment (the same four, bareheaded: see below) */
  hatless: null as never, hatless2: null as never, hatless3: null as never, hatless4: null as never,
  chief: { body: 0x1b2c66, legs: PN, skin: 0xd9a07a, shoes: 0x14100c, hat: "police", hatCol: 0x1b2c66, teamBody: false, mask: false, police: true, badge: true, braid: true, lip: "walrus", lipCol: 0xe6e0d4, brow: 2.4, wide: 1.2 },
  // RITA, who runs the BUY stall (RB15): a cheery outdoors type in a bobble hat
  hiker: { body: 0xe8822b, legs: 0x4a6a3a, skin: 0xe9b48a, shoes: 0x5a3a24, hat: "beanie", hatCol: 0x2f8f4e, teamBody: false, mask: false },
  // the man at DIRTY TRICKS (RB15): a long dark coat, a flat cap pulled down, shades, a moustache
  // (RB16, Blake: "make them look like they are in riot gear": a dark helmet with a clear visor, shoulder pads, a
  //  see-through shield on one ARM (not the chest), and the police badge.)
  riot: { body: 0x1d3f98, legs: 0x10141f, skin: 0xe8b890, shoes: 0x0c0c14, hat: "riot", hatCol: PN, teamBody: false, mask: false, belt: true, badge: true, shield: true },
  dealer: { body: 0x3a3028, legs: 0x1b1420, skin: 0xd9a07a, shoes: 0x14100c, hat: "flatcap", hatCol: 0x2a2622, teamBody: false, mask: false, shades: true, tash: true, coat: true },
  guard: { body: 0x22305a, legs: 0x1b2040, skin: 0xb07a52, shoes: 0x14100c, hat: "cap", hatCol: 0x1b2040, teamBody: false, mask: false, shades: true },
  // (RB18) RIVET HARDWARE's yard hand: hi-vis from neck to knee, an orange hard hat (the colour IS the outfit: nothing on the chest)
  // (RB20) BASS & DISORDER's one bored rocker: all in black, shades, a moustache, a mullet (nothing on the chest)
  rocker: { body: 0x1d1c22, legs: 0x2a3a5a, skin: 0xe9b48a, shoes: 0x14100c, hat: "mullet", hatCol: 0x3a2418, teamBody: false, mask: false, shades: true, tash: true },
  // (RB22.5) RIVET's till and its manager: DOREEN (a pink cardigan, a lilac rinse) and MR. GRIMSHAW (a brown
  //  warehouse coat, bald, a moustache, and the handsaw he never puts down). Nothing on the chest.
  cashier: { body: 0xd4608c, legs: 0x3a3340, skin: 0xeab892, shoes: 0x2a2028, hat: "mullet", hatCol: 0xb9a6d9, teamBody: false, mask: false },
  manager: { body: 0x8a6238, legs: 0x2a2a30, skin: 0xe0a47c, shoes: 0x1c1410, hat: "none", hatCol: 0x000000, teamBody: false, mask: false, tash: true, coat: true, saw: true },
  // (RB22.6) KEV on the forklift: hi-vis, an orange hard hat's worth of cap
  driver: { body: 0xd4e22a, legs: 0x34333b, skin: 0xd9a07a, shoes: 0x2a2018, hat: "cap", hatCol: 0xf28a1c, teamBody: false, mask: false },
  hivis: { body: 0xd4e22a, legs: 0x2a3a5a, skin: 0xd9a07a, shoes: 0x3a2a20, hat: "cap", hatCol: 0xf28a1c, teamBody: false, mask: false, tash: true },
};

for (const [to, from] of [["hatless", "cop"], ["hatless2", "cop2"], ["hatless3", "cop3"], ["hatless4", "cop4"]] as const) STYLE[to] = { ...STYLE[from], hat: "none", bald: true };
/** the police on the beat: one uniform, four faces */
export const BEAT: Outfit[] = ["cop", "cop2", "cop3", "cop4"], BARE: Outfit[] = ["hatless", "hatless2", "hatless3", "hatless4"];

/** A tiny skinned-mesh writer: coloured parts, each tied to one bone. */
class Parts {
  pos: number[] = []; nrm: number[] = []; col: number[] = []; uv: number[] = []; si: number[] = []; sw: number[] = [];
  private v = new THREE.Vector3(); private n = new THREE.Vector3(); private nm = new THREE.Matrix3();
  add(src: THREE.BufferGeometry, m: THREE.Matrix4, hex: number, bone: number, alpha = 1, shade = 1) {
    const g = src.index ? src.toNonIndexed() : src, P = g.getAttribute("position"), N = g.getAttribute("normal"), c = new THREE.Color(hex).multiplyScalar(shade);
    this.nm.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) {
      this.v.fromBufferAttribute(P, i).applyMatrix4(m); this.n.fromBufferAttribute(N, i).applyMatrix3(this.nm).normalize();
      this.pos.push(this.v.x, this.v.y, this.v.z); this.nrm.push(this.n.x, this.n.y, this.n.z);
      this.col.push(c.r, c.g, c.b, alpha); this.uv.push(0, 0); this.si.push(bone, 0, 0, 0); this.sw.push(1, 0, 0, 0);
    }
    if (g !== src) g.dispose();
  }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 4));
    g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(this.si, 4));
    g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(this.sw, 4));
    return g;
  }
}

const cache = new Map<string, THREE.BufferGeometry>();
/**
 * The mesh for one outfit (built once; players share "bandit" and are tinted by the material's team colour).
 * `gear` (RB15, Blake: "Show gear on your character"): what they've bought at the BUY stall (sim/gear.ts bits) is on
 * them, in the same mesh: a backpack or a sack on the back, a belt, and what's on their feet. Never on the chest.
 */
export function beanGeometry(outfit: Outfit, gear = 0, far = false): THREE.BufferGeometry {
  const cacheKey = outfit + ":" + gear + (far ? ":far" : ""), hit = cache.get(cacheKey);
  if (hit) return hit;
  const s = STYLE[outfit], p = new Parts(), f = new Parts(); // (f: the face's small parts, which get NO ink outline: at 3 cm it would swamp them)
  // (RB22.1) `far`: the same bean in a quarter of the triangles, for anyone too far away to tell (the same bones, so it swaps in mid-step)
  const dot = far ? new THREE.SphereGeometry(1, 5, 3) : new THREE.SphereGeometry(1, 8, 5), ball = far ? new THREE.SphereGeometry(1, 8, 5) : new THREE.SphereGeometry(1, 14, 10), cap = far ? new THREE.CapsuleGeometry(1, 1, 2, 6) : new THREE.CapsuleGeometry(1, 1, 4, 10), box = new THREE.BoxGeometry(1, 1, 1), cyl = far ? new THREE.CylinderGeometry(1, 1, 1, 7) : new THREE.CylinderGeometry(1, 1, 1, 14), half = far ? new THREE.SphereGeometry(1, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2) : new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2);
  const T = s.teamBody ? 0.5 : 1; // alpha 0.5 = takes the player's colour
  const INKC = 0x1b1420;
  // legs and shoes
  for (const sx of [1, -1]) {
    const bone = sx > 0 ? B.legL : B.legR;
    p.add(cap, trs(0.13 * sx, 0.27, 0, 0, 0, 0, 0.085, 0.3, 0.085), s.legs, bone);
    if (!s.police) p.add(ball, trs(0.135 * sx, 0.065, 0.05, 0, 0, 0, 0.115, 0.075, 0.175), s.shoes, bone);
    else { p.add(ball, trs(0.14 * sx, 0.07, 0.06, 0, 0, 0, 0.13, 0.085, 0.2), s.shoes, bone); f.add(box, trs(0.217 * sx, 0.3, 0, 0, 0, 0, 0.012, 0.3, 0.035), PG, bone); }
  }
  // the bean
  const wide = s.wide ?? 1; p.add(ball, trs(0, 0.87, 0, 0, 0, 0, 0.31 * wide, 0.44, 0.275 * wide), s.body, B.body, T);
  if (s.police) {
    // THE UNIFORM (RB40). `on`: how far out the front (or, `back`, the back) of the bean is at a place on it, so that things lie on it whatever size he is
    const on = (x: number, y: number) => 0.275 * wide * Math.sqrt(Math.max(0.02, 1 - (x / (0.31 * wide)) ** 2 - ((y - 0.87) / 0.44) ** 2)), lie = (x: number, y: number) => [Math.atan2((y - 0.87) / 0.1936, on(x, y) / 0.0756) * -0.8, Math.atan2(x / 0.0961, on(x, y) / 0.0756) * 0.8] as const;
    p.add(far ? dot : ball, trs(0, 1.1, -0.005, 0, 0, 0, 0.35, 0.135, 0.215), s.body, B.body); // shoulders: broad ones
    for (const sx of [1, -1]) { p.add(box, trs(0.235 * sx, 1.215, 0, 0, 0, -0.2 * sx, 0.17, 0.035, 0.12), PN, B.body); f.add(box, trs(0.305 * sx, 1.21, 0, 0, 0, -0.2 * sx, 0.028, 0.045, 0.125), PG, B.body); }
    p.add(cyl, trs(0, 1.225, 0.005, 0, 0, 0, 0.165, 0.07, 0.16), PW, B.body); for (const sx of [1, -1]) f.add(box, trs(0.052 * sx, 1.185, 0.175, -0.5, 0, 0.55 * sx, 0.1, 0.055, 0.016), PW, B.body); // the collar, and its two points
    { const y = 0.99, z = Math.max(on(0, 1.08), 0.2); p.add(box, trs(0, y + 0.02, z + 0.028, -0.18, 0, 0, 0.078, 0.29, 0.02), PN, B.body); f.add(box, trs(0, 1.02, z + 0.044, -0.18, 0, 0, 0.1, 0.02, 0.012), PG, B.body); } // the tie, and the clip on it
    // two pockets with a flap and a brass button; and the badge, over the one on his left
    if (!far) for (const sx of [1, -1]) { const x = 0.155 * sx * wide, y = 0.9, [rx, ry] = lie(x, y); f.add(box, trs(x, y, on(x, y) + 0.004, rx, ry, 0, 0.125, 0.042, 0.02), PN, B.body); f.add(dot, trs(x, y - 0.012, on(x, y) + 0.02, 0, 0, 0, 0.013, 0.013, 0.01), PG, B.body); }
    { const x = 0.155 * wide, y = 1.02, z = Math.max(on(x, y), 0.17) + 0.012, m = (w: number, h: number, d: number, dz: number, c: number, dy = 0, tip = false) => f.add(box, trs(x, y + dy, z + dz, -0.3, 0.5, tip ? Math.PI / 4 : 0, w, h, d), c, B.body); m(0.125, 0.1, 0.02, 0, INKC, 0.016); m(0.093, 0.093, 0.018, 0.001, INKC, -0.036, true); m(0.105, 0.08, 0.022, 0.006, PG, 0.018); m(0.077, 0.077, 0.02, 0.006, PG, -0.026, true); m(0.05, 0.05, 0.02, 0.014, PN, 0.004); m(0.024, 0.032, 0.02, 0.02, PG, 0.0); }
    // the radio's microphone on the other shoulder, its lead going round under the arm; the radio itself on the belt
    if (!far) { p.add(box, trs(-0.19, 1.115, 0.165, -0.35, -0.4, 0.15, 0.07, 0.1, 0.05), 0x23212b, B.body); f.add(box, trs(-0.2, 1.125, 0.2, -0.35, -0.4, 0.15, 0.035, 0.03, 0.012), 0x8a8f98, B.body); f.add(box, trs(-0.262 * wide, 0.94, 0.135, 0, 0, 0.32, 0.016, 0.3, 0.016), 0x23212b, B.body); }
    // THE BELT: wide and black with a brass buckle, two pouches, the radio, a truncheon, and a doughnut for later
    p.add(cyl, trs(0, 0.645, 0, 0, 0, 0, 0.292 * wide, 0.095, 0.262 * wide), 0x17131a, B.body); f.add(box, trs(0, 0.645, 0.262 * wide + 0.008, 0, 0, 0, 0.115, 0.085, 0.022), PG, B.body); f.add(box, trs(0, 0.645, 0.262 * wide + 0.018, 0, 0, 0, 0.06, 0.036, 0.014), 0x17131a, B.body);
    const hip = (a: number, w: number, h: number, d: number, y: number, c: number, r = 0) => p.add(box, trs(Math.sin(a) * 0.292 * wide, y, Math.cos(a) * 0.262 * wide, 0, a, r, w, h, d), c, B.body); hip(0.62, 0.1, 0.11, 0.07, 0.62, 0x3a2a20); if (!far) hip(-0.6, 0.1, 0.11, 0.07, 0.62, 0x3a2a20);
    if (!far) hip(-1.5, 0.085, 0.19, 0.075, 0.66, 0x23212b); if (!far) p.add(box, trs(-0.3 * wide, 0.81, 0.02, 0, 0, 0, 0.022, 0.14, 0.022), 0x23212b, B.body); hip(1.72, 0.05, 0.34, 0.05, 0.54, 0x4a2f1c, 0.12); if (!far) p.add(new THREE.TorusGeometry(0.052, 0.027, 6, 10), trs(Math.sin(2.55) * 0.3 * wide, 0.59, Math.cos(2.55) * 0.28 * wide, 0, 2.55, 0), 0xf08fb0, B.body);
  } else if (s.badge) { // a gold shield with a blue middle, on the left of the chest
    f.add(dot, trs(0.13, 0.99, 0.238, -0.1, 0.42, 0, 0.058, 0.07, 0.022), 0x1b1420, B.body);
    f.add(dot, trs(0.131, 0.99, 0.246, -0.1, 0.42, 0, 0.047, 0.059, 0.02), 0xf2bd2c, B.body);
    f.add(dot, trs(0.133, 0.994, 0.256, -0.1, 0.42, 0, 0.02, 0.024, 0.012), 0x1f3f8a, B.body);
  }
  if (gear) {
    const strap = 0x3a2a20;
    if (gear & SLING) {
      p.add(box,trs(0,.94,.24,0,0,-.62,.104,.68,.075),0x2dbab5,B.body);
      p.add(box,trs(-.16,.76,.27,0,0,-.2,.32,.22,.135),0xc83e51,B.body);
      p.add(box,trs(-.16,.8,.34,0,0,-.2,.22,.052,.02),0xffbe39,B.body);
    }
    if (gear & BIT.backpack) { p.add(box, trs(0, 0.95, -0.3, 0.08, 0, 0, 0.36, 0.44, 0.2), 0x2f8f4e, B.body); p.add(box, trs(0, 1.12, -0.42, 0.08, 0, 0, 0.26, 0.14, 0.06), 0x256f3e, B.body); }
    if (gear & BIT.sack) { p.add(ball, trs(-0.1, 0.92, -0.33, 0, 0, 0.2, 0.24, 0.3, 0.2), 0xc9a86a, B.body); p.add(cyl, trs(-0.02, 1.2, -0.3, 0.5, 0, 0.3, 0.035, 0.16, 0.035), strap, B.body); }
    if (gear & BIT.belt) p.add(cyl, trs(0, 0.64, 0, 0, 0, 0, 0.292, 0.12, 0.262), 0x8a5a3c, B.body);
    for (const sx of [1, -1]) {
      const bone = sx > 0 ? B.legL : B.legR;
      if (gear & BIT.shoes) p.add(ball, trs(0.135 * sx, 0.075, 0.06, 0, 0, 0, 0.125, 0.085, 0.19), 0xff5a8a, bone);
      if (gear & BIT.springs) { p.add(cyl, trs(0.135 * sx, 0.02, 0.04, 0, 0, 0, 0.1, 0.04, 0.1), 0xb9c2ca, bone); p.add(cyl, trs(0.135 * sx, -0.03, 0.04, 0, 0, 0, 0.07, 0.04, 0.07), 0x8a8f98, bone); p.add(ball, trs(0.135 * sx, 0.075, 0.05, 0, 0, 0, 0.12, 0.08, 0.18), 0xf2bd2c, bone); }
      if (gear & BIT.pads) p.add(ball, trs(0.13 * sx, 0.34, 0.07, 0, 0, 0, 0.075, 0.085, 0.06), 0x1b1420, bone);
      if (gear & BIT.skates) { p.add(box, trs(0.135 * sx, 0.07, 0.05, 0, 0, 0, 0.17, 0.12, 0.32), 0x2fb6ff, bone); for (const dz of [-0.06, 0.16]) p.add(cyl, trs(0.135 * sx, -0.01, dz, 0, 0, Math.PI / 2, 0.06, 0.16, 0.06), 0xf2bd2c, bone); }
    }
  }
  if (s.armour) { p.add(cyl, trs(0, 0.9, 0.0, 0, 0, 0, 0.315, 0.36, 0.285), 0xc39a66, B.body); f.add(cyl, trs(0, 1.05, 0, 0, 0, 0, 0.322, 0.03, 0.292), 0xa87f4e, B.body); p.add(cyl, trs(0, 0.91, 0.27, Math.PI / 2, 0, 0, 0.165, 0.07, 0.165), 0xb9bec6, B.body); f.add(cyl, trs(0, 0.91, 0.307, Math.PI / 2, 0, 0, 0.075, 0.012, 0.075), 0x5a2a8a, B.body); for (const sx of [1, -1]) p.add(box, trs(0.32 * sx, 1.12, 0, 0, 0, -0.3 * sx, 0.24, 0.07, 0.26), 0xc39a66, B.body); }
  if (s.coat) p.add(cyl, trs(0, 0.5, 0, 0, 0, 0, 0.3, 0.42, 0.27), s.body, B.body, 1, 0.9);
  if (s.belt) p.add(cyl, trs(0, 0.66, 0, 0, 0, 0, 0.285, 0.07, 0.255), 0x0c0c14, B.body);
  // arms (stubby sausages) and mitten hands
  for (const sx of [1, -1]) {
    const bone = sx > 0 ? B.armL : B.armR;
    p.add(cap, trs(0.345 * sx, 0.885, 0, 0, 0, 0.1 * sx, 0.075, 0.215, 0.075), s.body, bone, T, 0.86);
    p.add(ball, trs(0.37 * sx, 0.6, 0.01, 0, 0, 0, 0.092, 0.1, 0.092), s.teamBody ? 0xf4f1ea : s.gloves ?? s.skin, bone);
  }
  if (s.police) for (const sx of [1, -1]) { const bone = sx > 0 ? B.armL : B.armR; // a patch on each sleeve, a white cuff
    f.add(dot, trs(0.424 * sx, 1.0, 0.012, 0, 0, 0.1 * sx, 0.014, 0.058, 0.052), PG, bone); f.add(dot, trs(0.432 * sx, 1.002, 0.012, 0, 0, 0.1 * sx, 0.012, 0.034, 0.03), PN, bone); p.add(cyl, trs(0.367 * sx, 0.685, 0.004, 0, 0, 0.1 * sx, 0.084, 0.045, 0.084), PN, bone); if (!far) f.add(cyl, trs(0.364 * sx, 0.712, 0.004, 0, 0, 0.1 * sx, 0.086, 0.014, 0.086), PG, bone); }
  if (s.rank === "sergeant") for (const sx of [1, -1]) for (let k = 0; k < 3; k++) for (const q of [1, -1]) f.add(box, trs(0.43 * sx, 0.915 - k * 0.042, q * 0.026 + 0.012, q * 0.6, 0, 0.1 * sx, 0.014, 0.02, 0.066), PG, sx > 0 ? B.armL : B.armR); // three stripes on each sleeve
  if (s.rank === "traffic") for (const sx of [1, -1]) p.add(cyl, trs(0.366 * sx, 0.7, 0.005, 0, 0, 0.1 * sx, 0.09, 0.12, 0.09), PW, sx > 0 ? B.armL : B.armR); // white gauntlets, to be seen waving
  if (s.hold) { const X = 0.37, Y = 0.58, at = (w: number, h: number, d: number, x: number, y: number, z: number, c: number, rz = 0) => p.add(box, trs(x, y, z, 0, 0, rz, w, h, d), c, B.armL);
    if (s.hold === "paper") { p.add(box, trs(X - 0.1, Y - 0.03, 0.1, 0, 0, 0, 0.42, 0.022, 0.32), 0xf1ead6, B.armL); f.add(box, trs(X - 0.1, Y - 0.045, 0.2, 0, 0, 0, 0.36, 0.006, 0.05), INKC, B.armL); for (let k = 0; k < 3; k++) f.add(box, trs(X - 0.1, Y - 0.045, 0.12 - k * 0.05, 0, 0, 0, 0.34, 0.006, 0.014), 0x8a8478, B.armL); }
    else if (s.hold === "case") { at(0.1, 0.27, 0.4, X, Y - 0.23, 0.02, 0x5a3420); f.add(box, trs(X + 0.054, Y - 0.18, 0.02, 0, 0, 0, 0.01, 0.03, 0.12), 0xd6a23c, B.armL); at(0.03, 0.05, 0.13, X, Y - 0.08, 0.02, 0x3a2214); }
    else if (s.hold === "bags") { at(0.17, 0.3, 0.24, X + 0.02, Y - 0.24, 0.02, 0xc79a62); at(0.05, 0.16, 0.05, X + 0.04, Y - 0.04, 0.05, 0x5f9a3a, 0.25); at(0.045, 0.2, 0.045, X - 0.01, Y - 0.03, -0.04, 0xe0b36a, -0.15); }
    else if (s.hold === "coffee") { p.add(cyl, trs(X, Y - 0.02, 0.1, 0, 0, 0, 0.05, 0.14, 0.05), 0xf4efe2, B.armL); f.add(cyl, trs(X, Y - 0.02, 0.1, 0, 0, 0, 0.053, 0.05, 0.053), 0x8a4a2a, B.armL); f.add(cyl, trs(X, Y + 0.055, 0.1, 0, 0, 0, 0.055, 0.02, 0.055), INKC, B.armL); }
    else if (s.hold === "sandwich") { at(0.16, 0.07, 0.12, X - 0.02, Y - 0.01, 0.1, 0xd9a860); f.add(box, trs(X - 0.02, Y - 0.01, 0.1, 0, 0, 0, 0.175, 0.024, 0.135), 0x5f9a3a, B.armL); }
    else { at(0.2, 0.13, 0.1, X - 0.02, Y - 0.04, 0.1, 0x23212b); p.add(cyl, trs(X - 0.02, Y - 0.04, 0.17, Math.PI / 2, 0, 0, 0.05, 0.08, 0.05), 0x5a6068, B.armL); f.add(box, trs(X - 0.08, Y + 0.035, 0.1, 0, 0, 0, 0.05, 0.03, 0.05), 0xf4efe2, B.armL); } } // (a camera: in the hand, never on the chest)
  if (s.scarf) { p.add(cyl, trs(0, 1.235, 0.01, 0, 0, 0, 0.19, 0.085, 0.18), s.scarf, B.body); p.add(box, trs(0.09, 1.07, 0.245, -0.25, 0, 0.12, 0.085, 0.27, 0.03), s.scarf, B.body, 1, 0.9); }
  if (s.toolbelt) { p.add(cyl, trs(0, 0.62, 0, 0, 0, 0, 0.3, 0.1, 0.27), 0x6b4a2a, B.body); for (const sx of [1, -1]) { p.add(box, trs(0.27 * sx, 0.54, 0.06, 0, 0, 0, 0.1, 0.18, 0.16), 0x7d5630, B.body); p.add(box, trs(0.28 * sx, 0.68, 0.06, 0.2, 0, 0, 0.03, 0.2, 0.04), sx > 0 ? 0xc8351f : 0xb9c2ca, B.body); } }
  if (s.pack) { p.add(box, trs(0, 0.95, -0.31, 0.06, 0, 0, 0.36, 0.42, 0.18), s.pack, B.body); p.add(box, trs(0, 0.85, -0.42, 0.06, 0, 0, 0.25, 0.17, 0.07), s.pack, B.body, 1, 0.78); f.add(box, trs(0, 0.93, -0.46, 0.06, 0, 0, 0.2, 0.014, 0.01), 0xf2e6b8, B.body); }
  if (s.hugepack) { p.add(box, trs(0, 1.12, -0.44, 0.07, 0, 0, 0.56, 0.9, 0.36), 0xc2482e, B.body); p.add(box, trs(0, 0.84, -0.66, 0.07, 0, 0, 0.42, 0.32, 0.12), 0x8a2f22, B.body); p.add(cyl, trs(0, 1.68, -0.42, 0, 0, Math.PI / 2, 0.13, 0.78, 0.13), 0x3a6a8a, B.body); for (const sx of [1, -1]) f.add(cyl, trs(0.2 * sx, 1.68, -0.42, 0, 0, Math.PI / 2, 0.136, 0.04, 0.136), 0xf2e6b8, B.body); p.add(cyl, trs(0.34, 1.1, -0.42, 0, 0, 0, 0.055, 0.3, 0.055), 0xaab2bd, B.body); p.add(box, trs(-0.1, 1.9, -0.42, 0, 0.3, 0.12, 0.26, 0.16, 0.2), 0xd9a22e, B.body); }
  if (s.bigpack) { // BARRY's: taller than he is, with a rolled mat, pans, a lamp and another backpack on it
    p.add(box, trs(0, 1.12, -0.46, 0.05, 0, 0, 0.72, 0.98, 0.42), 0x4f7a3a, B.body); p.add(box, trs(0, 0.86, -0.7, 0.05, 0, 0, 0.5, 0.4, 0.14), 0x3f6430, B.body); p.add(box, trs(0, 1.62, -0.46, 0.05, 0, 0, 0.78, 0.16, 0.48), 0x3f6430, B.body);
    p.add(cyl, trs(0, 1.82, -0.44, 0, 0, Math.PI / 2, 0.15, 0.96, 0.15), 0xc8351f, B.body); for (const sx of [1, -1]) { p.add(cyl, trs(0.26 * sx, 1.82, -0.44, 0, 0, Math.PI / 2, 0.158, 0.05, 0.158), INKC, B.body); p.add(box, trs(0.45 * sx, 1.02, -0.44, 0, 0, 0, 0.16, 0.46, 0.28), sx > 0 ? 0xe07a1f : 0x2b4fa8, B.body); }
    p.add(cyl, trs(0.5, 1.46, -0.3, 0, 0, Math.PI / 2, 0.14, 0.05, 0.14), 0xaab2bd, B.body); p.add(ball, trs(-0.46, 1.4, -0.3, 0, 0, 0, 0.09, 0.12, 0.09), 0xffd23a, B.body); p.add(box, trs(0, 2.06, -0.44, 0.1, 0.2, 0, 0.34, 0.32, 0.24), 0x7a3f9a, B.body); }
  if (s.saw) { // the handsaw, gripped in the right hand, blade forward: it swings with the arm
    p.add(box, trs(-0.375, 0.585, 0.07, 0, 0, 0, 0.05, 0.13, 0.13), 0xb5733a, B.armR);
    p.add(box, trs(-0.375, 0.6, 0.45, 0, 0, 0, 0.014, 0.15, 0.64), 0xc9ced6, B.armR);
    p.add(box, trs(-0.375, 0.675, 0.45, 0, 0, 0, 0.02, 0.022, 0.64), 0x6d737d, B.armR);
  }
  if (s.shield) {
    for (const sx of [1, -1]) p.add(ball, trs(0.33 * sx, 1.02, 0, 0, 0, 0, 0.13, 0.085, 0.13), PN, sx > 0 ? B.armL : B.armR); // shoulder pads
    // the shield: a tall clear panel with a dark rim, carried on the left arm, out to the side and a little ahead
    p.add(box, trs(0.47, 0.82, 0.2, 0, -0.35, 0, 0.5, 0.86, 0.03), 0x9fd4ee, B.armL);
    p.add(box, trs(0.47, 1.25, 0.2, 0, -0.35, 0, 0.52, 0.04, 0.045), 0x10141f, B.armL);
    p.add(box, trs(0.47, 0.39, 0.2, 0, -0.35, 0, 0.52, 0.04, 0.045), 0x10141f, B.armL);
    f.add(box, trs(0.475, 0.95, 0.222, 0, -0.35, 0, 0.3, 0.09, 0.012), 0xf7f2e6, B.armL); // a white stripe across it, where a word would be
  }
  // the head: a ball, dot eyes
  p.add(ball, trs(0, 1.43, 0, 0, 0, 0, 0.21, 0.205, 0.2), s.skin, B.head);
  if (outfit==="bear") {
    for(const side of [-1,1]) {
      p.add(ball,trs(.17*side,1.59,0,0,0,0,.09,.09,.07),s.skin,B.head);
      p.add(ball,trs(.17*side,1.59,.05,0,0,0,.05,.05,.03),0xffb677,B.head);
      p.add(box,trs(.085*side,1.51,.196,0,0,.38*side,.11,.028,.026),INKC,B.head);
    }
    p.add(ball,trs(0,1.37,.2,0,0,0,.12,.078,.07),0xffce84,B.head);
    p.add(ball,trs(0,1.4,.26,0,0,0,.05,.035,.025),INKC,B.head);
  }
  if (s.mask) p.add(ball, trs(0, 1.455, 0.035, 0, 0, 0, 0.214, 0.062, 0.185), INKC, B.head); // the bandit mask, right round
  if (s.mask) {
    for (const sx of [1, -1]) { p.add(ball, trs(0.078 * sx, 1.457, 0.183, 0, 0, 0, 0.046, 0.05, 0.03), 0xffffff, B.head); p.add(ball, trs(0.078 * sx, 1.455, 0.2, 0, 0, 0, 0.026, 0.032, 0.022), INKC, B.head); }
    p.add(box, trs(0, 1.345, 0.185, 0, 0, 0, 0.12, 0.025, 0.03), 0xffffff, B.head); // a toothy grin
  } else {
    // (RB13, Blake: "make the pedestrians a little less creepy... add some expressions": big friendly cartoon eyes,
    //  eyebrows, a proper smile, rosy cheeks. The brows, eyes and mouth hang on their own bones.)
    for (const sx of [1, -1]) {
      if (!s.shades) {
        f.add(dot, trs(FACE.eyeX * sx, FACE.eyeY, FACE.z - 0.02, 0, 0, 0, 0.06, 0.07, 0.03), INKC, B.eyes); // (its own thin dark rim)
        f.add(dot, trs(FACE.eyeX * sx, FACE.eyeY, FACE.z - 0.012, 0, 0, 0, 0.052, 0.062, 0.03), 0xffffff, B.eyes);
        f.add(dot, trs(FACE.eyeX * sx - 0.006 * sx, FACE.eyeY - 0.004, FACE.z + 0.012, 0, 0, 0, 0.024, 0.03, 0.014), INKC, B.eyes);
        f.add(dot, trs(FACE.eyeX * sx - 0.014 * sx + 0.008, FACE.eyeY + 0.012, FACE.z + 0.022, 0, 0, 0, 0.009, 0.01, 0.006), 0xffffff, B.eyes); // a glint
      }
      f.add(box, trs(FACE.eyeX * sx, FACE.browY + (s.shades ? 0.02 : 0), FACE.z + 0.012, 0, 0, 0, 0.082 * (s.brow ? 1.18 : 1), 0.022 * (s.brow ?? 1), 0.024 * (s.brow ? 1.3 : 1)), s.brow && s.lipCol ? s.lipCol : INKC, sx > 0 ? B.browL : B.browR);
      f.add(dot, trs(0.138 * sx, 1.385, 0.138, 0, 0, 0, 0.036, 0.026, 0.02), 0xf08a8a, B.head); // a rosy cheek
    }
    // (RB43, Blake: "black rectangular features around their eyes that look strange". They were: sunglasses made of one black bar, ear to ear. Two round lenses now, a bridge, arms, and a glint on each)
    if (s.shades) { for (const sx of [1, -1]) { p.add(dot, trs(0.08 * sx, 1.457, 0.176, 0, 0.18 * sx, -0.08 * sx, 0.07, 0.058, 0.032), 0x1d1a26, B.head); f.add(dot, trs(0.064 * sx, 1.474, 0.204, 0, 0, 0.5, 0.019, 0.009, 0.008), 0xbfd6e6, B.head); f.add(box, trs(0.175 * sx, 1.466, 0.1, 0, -0.32 * sx, 0, 0.014, 0.018, 0.15), 0x1d1a26, B.head); } f.add(box, trs(0, 1.468, 0.196, 0, 0, 0, 0.05, 0.016, 0.018), 0x1d1a26, B.head); }
    if (s.bald) { p.add(half, trs(0, 1.5, 0, 0, 0, 0, 0.2, 0.15, 0.2), s.skin, B.head); for (const a of [-0.06, -0.02, 0.02, 0.06]) p.add(box, trs(a, 1.67, 0.0, 0, 0, a * 6, 0.012, 0.1, 0.012), 0x3a2a1a, B.head); }
    if (s.jaw) p.add(dot, trs(0, 1.315, 0.045, 0, 0, 0, 0.165, 0.095, 0.15), s.skin, B.head);
    if (s.lip) { const c = s.lipCol!, y = 1.388; // the pride of the force
      if (s.lip === "walrus") for (const sx of [1, -1]) { p.add(dot, trs(0.058 * sx, y - 0.004, 0.196, 0, 0, -0.42 * sx, 0.082, 0.042, 0.04), c, B.head); p.add(dot, trs(0.115 * sx, y - 0.038, 0.176, 0, 0, -0.9 * sx, 0.045, 0.028, 0.03), c, B.head); }
      else if (s.lip === "handlebar") for (const sx of [1, -1]) { p.add(dot, trs(0.055 * sx, y, 0.2, 0, 0, -0.1 * sx, 0.075, 0.03, 0.034), c, B.head); p.add(dot, trs(0.142 * sx, y + 0.02, 0.172, 0, 0, 0.75 * sx, 0.045, 0.02, 0.022), c, B.head); }
      else p.add(box, trs(0, y + 0.004, 0.2, 0, 0, 0, 0.13, 0.03, 0.035), c, B.head); }
    if (s.aviators) { for (const sx of [1, -1]) { p.add(dot, trs(0.078 * sx, 1.45, 0.188, 0, 0, -0.12 * sx, 0.075, 0.062, 0.03), PG, B.head); f.add(dot, trs(0.078 * sx, 1.45, 0.199, 0, 0, -0.12 * sx, 0.062, 0.05, 0.028), 0x1b1420, B.head); f.add(box, trs(0.062 * sx, 1.468, 0.226, 0, 0, 0.5, 0.045, 0.011, 0.006), 0xffffff, B.head); } f.add(box, trs(0, 1.468, 0.212, 0, 0, 0, 0.05, 0.014, 0.014), PG, B.head); }
    if (s.tash) p.add(box, trs(0, 1.385, 0.2, 0, 0, 0, 0.17, 0.036, 0.04), 0x4a3320, B.head);
    /* (RB43: no ink round a pair of glasses: it made two black holes of them) */ if (s.specs) { for (const sx of [1, -1]) f.add(new THREE.TorusGeometry(1, 0.13, 5, 14), trs(0.1 * sx, FACE.eyeY, FACE.z + 0.02, 0, -0.25 * sx, 0, 0.1, 0.105, 0.05), 0x2a2028, B.head); }
    if (s.glasses) { for (const sx of [1, -1]) f.add(new THREE.TorusGeometry(1, 0.16, 6, 14), trs(FACE.eyeX * sx, FACE.eyeY, FACE.z + 0.03, 0, 0, 0, 0.07, 0.076, 0.05), 0xd9a542, B.head); p.add(box, trs(0, FACE.eyeY + 0.01, FACE.z + 0.035, 0, 0, 0, 0.04, 0.014, 0.014), 0xd9a542, B.head); }
    if (s.goggles) { p.add(cyl, trs(0, 1.575, 0, 0.1, 0, 0, 0.217, 0.045, 0.21), 0x4a3320, B.head); for (const sx of [1, -1]) { p.add(cyl, trs(0.075 * sx, 1.585, 0.195, Math.PI / 2 - 0.25, 0, 0, 0.066, 0.06, 0.066), 0xd9a542, B.head); p.add(cyl, trs(0.075 * sx, 1.592, 0.222, Math.PI / 2 - 0.25, 0, 0, 0.048, 0.03, 0.048), 0x7dd0e8, B.head); } }
    if (s.monocle) { p.add(new THREE.TorusGeometry(1, 0.2, 6, 14), trs(FACE.eyeX, FACE.eyeY, FACE.z + 0.02, 0, 0, 0, 0.062, 0.07, 0.05), 0xc9a227, B.head); }
    // the smile: the bottom half of a ring (turned over, it's a frown); and the round mouth of a gasp, shut to nothing until wanted
    f.add(new THREE.TorusGeometry(1, 0.2, 5, 10, Math.PI), trs(0, FACE.mouthY + 0.026, FACE.z + 0.006, 0, 0, Math.PI, 0.062, 0.046, 0.05), INKC, B.smile);
    f.add(dot, trs(0, FACE.mouthY - 0.004, FACE.z + 0.004, 0, 0, 0, 0.046, 0.056, 0.02), INKC, B.gasp);
    f.add(dot, trs(0, FACE.mouthY - 0.008, FACE.z + 0.012, 0, 0, 0, 0.034, 0.042, 0.016), 0x8e2a2a, B.gasp);
  }
  // the hat
  if (s.hat === "beanie") {
    p.add(half, trs(0, 1.5, -0.005, -0.12, 0, 0, 0.222, 0.2, 0.215), s.hatCol, B.head, 0.5);
    p.add(cyl, trs(0, 1.515, -0.005, -0.12, 0, 0, 0.228, 0.06, 0.222), s.hatCol, B.head, 0.5, 0.8);
    p.add(ball, trs(0, 1.72, -0.03, 0, 0, 0, 0.06, 0.06, 0.06), 0xf4f1ea, B.head);
  } else if (s.hat === "mullet") { // short on top, long down the back
    p.add(half, trs(0, 1.5, -0.01, -0.1, 0, 0, 0.222, 0.17, 0.218), s.hatCol, B.head);
    p.add(box, trs(0, 1.36, -0.2, 0.12, 0, 0, 0.3, 0.36, 0.09), s.hatCol, B.head, 1, 0.85);
  } else if (s.hat === "flatcap") {
    p.add(ball, trs(0, 1.6, -0.01, 0, 0, 0, 0.215, 0.07, 0.235), s.hatCol, B.head);
    p.add(box, trs(0, 1.575, 0.21, 0.2, 0, 0, 0.3, 0.03, 0.14), s.hatCol, B.head, 1, 0.85);
  } else if (s.hat === "bowler") {
    p.add(half, trs(0, 1.55, 0, 0, 0, 0, 0.215, 0.23, 0.21), s.hatCol, B.head); p.add(cyl, trs(0, 1.56, 0, 0, 0, 0, 0.29, 0.03, 0.28), s.hatCol, B.head, 1, 0.8); p.add(cyl, trs(0, 1.6, 0, 0, 0, 0, 0.219, 0.05, 0.214), 0xf2cb67, B.head);
  } else if (s.hat === "wild") { // hair going every way it can
    for (const [x, y, z, r] of [[0, 1.66, -0.04, 0.13], [0.16, 1.6, -0.03, 0.12], [-0.16, 1.6, -0.03, 0.12], [0.22, 1.47, -0.07, 0.1], [-0.22, 1.47, -0.07, 0.1], [0.08, 1.6, -0.17, 0.13], [-0.09, 1.58, -0.17, 0.13], [0, 1.42, -0.2, 0.12]]) p.add(ball, trs(x, y, z, 0, 0, x * 3, r, r * 1.15, r), s.hatCol, B.head);
  } else if (s.hat === "tiny") { // (RB43) a top hat for a mouse, worn with complete seriousness
    p.add(cyl, trs(0.05, 1.635, 0.02, 0.05, 0, -0.14, 0.088, 0.016, 0.088), s.hatCol, B.head); p.add(cyl, trs(0.063, 1.7, 0.024, 0.05, 0, -0.14, 0.054, 0.12, 0.054), s.hatCol, B.head); f.add(cyl, trs(0.056, 1.66, 0.021, 0.05, 0, -0.14, 0.057, 0.024, 0.057), 0xc8351f, B.head);
    for (const sx of [1, -1]) p.add(dot, trs(0.15 * sx, 1.5, -0.05, 0, 0, 0, 0.075, 0.09, 0.14), 0x3a2418, B.head);
  } else if (s.hat === "huge") { // a bobble hat knitted for a horse
    p.add(half, trs(0, 1.5, -0.02, -0.1, 0, 0.05, 0.27, 0.42, 0.28), s.hatCol, B.head); p.add(cyl, trs(0, 1.525, 0, -0.08, 0, 0.05, 0.262, 0.1, 0.268), s.hatCol, B.head, 1, 0.78); p.add(ball, trs(-0.03, 1.97, -0.06, 0, 0, 0, 0.13, 0.12, 0.13), 0xf2ecd8, B.head); for (const y of [1.66, 1.76]) f.add(cyl, trs(-0.01, y, -0.03, -0.1, 0, 0.05, 0.262 - (y - 1.66) * 0.35, 0.026, 0.27 - (y - 1.66) * 0.35), 0xf2ecd8, B.head);
  } else if (s.hat === "bucket") {
    p.add(cyl, trs(0, 1.61, -0.01, 0, 0, 0, 0.18, 0.13, 0.18), s.hatCol, B.head); p.add(new THREE.CylinderGeometry(0.19, 0.3, 0.09, far ? 8 : 14), trs(0, 1.55, 0, 0.06, 0, 0), s.hatCol, B.head, 1, 0.9); f.add(cyl, trs(0, 1.585, -0.005, 0, 0, 0, 0.186, 0.03, 0.186), 0x6a4a2a, B.head);
  } else if (s.hat === "bun") {
    p.add(half, trs(0, 1.47, -0.025, -0.12, 0, 0, 0.222, 0.19, 0.215), s.hatCol, B.head); p.add(ball, trs(0, 1.43, -0.06, 0, 0, 0, 0.212, 0.17, 0.17), s.hatCol, B.head); p.add(ball, trs(0, 1.72, -0.06, 0, 0, 0, 0.1, 0.088, 0.1), s.hatCol, B.head); f.add(box, trs(0.02, 1.72, -0.06, 0, 0, 0.7, 0.3, 0.016, 0.016), 0xd6a23c, B.head);
  } else if (s.hat === "back") { // a cap, on the wrong way round
    p.add(half, trs(0, 1.5, 0, 0, 0, 0, 0.222, 0.18, 0.225), s.hatCol, B.head); p.add(box, trs(0, 1.51, -0.27, 0.12, 0, 0, 0.26, 0.03, 0.18), s.hatCol, B.head, 1, 0.8);
  } else if (s.hat === "hardhat") { // on crooked; a pencil behind the ear
    p.add(half, trs(0.02, 1.53, -0.01, -0.06, 0, -0.16, 0.236, 0.2, 0.24), s.hatCol, B.head); p.add(cyl, trs(0.02, 1.535, 0.03, -0.06, 0, -0.16, 0.262, 0.03, 0.29), s.hatCol, B.head, 1, 0.9); p.add(box, trs(0.05, 1.71, -0.01, -0.06, 0, -0.16, 0.05, 0.05, 0.36), s.hatCol, B.head, 1, 0.9); p.add(cyl, trs(-0.215, 1.47, 0.05, 1.3, 0, 0, 0.014, 0.2, 0.014), 0xffd23a, B.head);
  } else if (s.hat === "cap") {
    p.add(half, trs(0, 1.52, 0, 0, 0, 0, 0.215, 0.17, 0.21), s.hatCol, B.head);
    p.add(box, trs(0, 1.535, 0.25, 0.05, 0, 0, 0.28, 0.03, 0.2), s.hatCol, B.head, 1, 0.85);
  } else if (s.hat === "police") { const fit = s.rank === "rookie" ? bigHat : trs;
    // THE CAP (RB40: half as big again, so it is a policeman from the far end of the street): a chequered band, a wide crown standing up at the front like a sail, gold piping, a long shiny peak, and the badge
    p.add(cyl, fit(0, 1.650, 0, 0, 0, 0, 0.222, 0.12, 0.216), PN, B.head);
    p.add(new THREE.CylinderGeometry(1, 0.7, 1, far ? 8 : 16), fit(0, 1.780, -0.005, 0.2, 0, 0, 0.345, 0.15, 0.325), s.hatCol, B.head); p.add(half, fit(0, 1.845, -0.018, 0.2, 0, 0, 0.325, 0.055, 0.305), s.hatCol, B.head);
    f.add(new THREE.CylinderGeometry(1, 1, 1, far ? 8 : 16), fit(0, 1.838, 0.008, 0.2, 0, 0, 0.356, 0.024, 0.336), PG, B.head);
    p.add(cyl, fit(0, 1.612, 0.135, 0.27, 0, 0, 0.235, 0.026, 0.215), 0x0c0c14, B.head); f.add(box, fit(0, 1.614, 0.322, 0.27, 0, 0, 0.2, 0.008, 0.02), 0x8a8f98, B.head);
    if (!far) for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; f.add(box, fit(Math.sin(a) * 0.223, 1.657 + (i % 2) * 0.034 - 0.017, Math.cos(a) * 0.217, 0, a, 0, 0.1, 0.032, 0.012), PW, B.head); }
    { const m = (w: number, h: number, dz: number, c: number, dy = 0, tip = false) => f.add(box, fit(0, 1.765 + dy, 0.285 + dz, 0.2 - 0.32, 0, tip ? Math.PI / 4 : 0, w, h, 0.03), c, B.head); m(0.165, 0.13, 0, INKC, 0.02); m(0.123, 0.123, 0, INKC, -0.046, true); m(0.138, 0.104, 0.008, PG, 0.022); m(0.102, 0.102, 0.008, PG, -0.032, true); m(0.07, 0.07, 0.017, PN, 0.006); m(0.034, 0.044, 0.024, PG, 0.0); }
    if (s.braid) { f.add(cyl, fit(0, 1.619, 0.137, 0.27, 0, 0, 0.215, 0.026, 0.195), PG, B.head); f.add(cyl, fit(0, 1.622, 0.137, 0.27, 0, 0, 0.18, 0.027, 0.16), 0x0c0c14, B.head); }
  } else if (s.hat === "riot") {
    // a round helmet down over the ears, a neck guard, a clear visor tipped up a little so the face shows
    p.add(half, trs(0, 1.47, -0.01, 0, 0, 0, 0.24, 0.24, 0.235), s.hatCol, B.head);
    p.add(cyl, trs(0, 1.44, -0.03, 0, 0, 0, 0.243, 0.1, 0.236), s.hatCol, B.head, 1, 0.9);
    p.add(box, trs(0, 1.35, -0.19, -0.25, 0, 0, 0.3, 0.14, 0.05), s.hatCol, B.head);
    p.add(box, trs(0, 1.56, 0.235, -0.5, 0, 0, 0.36, 0.15, 0.02), 0x9fd4ee, B.head);
    f.add(cyl, trs(0, 1.64, 0.2, Math.PI / 2 - 0.3, 0, 0, 0.045, 0.02, 0.052), 0xf2bd2c, B.head); // the badge on the helmet
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; f.add(box, trs(Math.sin(a) * 0.245, 1.49, -0.03 + Math.cos(a) * 0.238, 0, a, 0, 0.062, 0.04, 0.012), i % 2 ? 0xf7f2e6 : 0x0c0c14, B.head); } // the chequered band
  } else if (s.hat === "tophat") {
    p.add(cyl, trs(0, 1.61, 0, 0, 0, 0, 0.24, 0.03, 0.24), s.hatCol, B.head);
    p.add(cyl, trs(0, 1.83, 0, 0, 0, 0, 0.155, 0.42, 0.155), s.hatCol, B.head);
    p.add(cyl, trs(0, 1.65, 0, 0, 0, 0, 0.16, 0.05, 0.16), 0xc9a227, B.head);
  } else p.add(ball, trs(0, 1.56, -0.05, 0, 0, 0, 0.225, 0.14, 0.2), 0x5a3a24, B.head); // no hat: a mop of hair
  for (const g of [dot, ball, cap, box, cyl, half]) g.dispose();
  // the inked body, then the face's parts added as they are (ink = 0: drawn as surface, no outline shell)
  const inked = withInk(p.build(), INK), fg = f.build(), nf = fg.getAttribute("position").count;
  const out = new THREE.BufferGeometry();
  for (const name of Object.keys(inked.attributes)) {
    const A = inked.getAttribute(name), Fa = name === "ink" ? null : fg.getAttribute(name), size = A.itemSize;
    const arr = new (name === "skinIndex" ? Uint16Array : Float32Array)((A.count + nf) * size);
    arr.set(A.array as ArrayLike<number>);
    if (Fa) arr.set(Fa.array as ArrayLike<number>, A.count * size);
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  inked.dispose(); fg.dispose();
  out.computeBoundingSphere(); out.computeBoundingBox();
  out.userData.triangles = out.getAttribute("position").count / 3;
  makers.set(cacheKey, again(cacheKey, outfit, gear, far));
  cache.set(cacheKey, seal(far ? inkLast(out) : out));
  return out;
}
/** (RB28) further off still, where its outline is under half a pixel: the far bean's own numbers, drawn without the outline */
export function beanSpeck(outfit: Outfit, gear = 0): THREE.BufferGeometry {
  const key = outfit + ":" + gear + ":speck", hit = cache.get(key); if (hit) return hit;
  const from = beanGeometry(outfit, gear, true), g = new THREE.BufferGeometry(); for (const k of Object.keys(from.attributes)) g.setAttribute(k, from.getAttribute(k));
  g.boundingSphere = from.boundingSphere; g.boundingBox = from.boundingBox; g.userData.triangles = from.userData.body / 3; g.setDrawRange(0, from.userData.body);
  makers.set(key, () => { cache.delete(key); return beanSpeck(outfit, gear); }); cache.set(key, g); return g;
}
/** (RB40: made out here on purpose. Written inside beanGeometry it kept that whole function's workings alive with it, every corner of every character as loose numbers: 100 MB, from the day something else in there needed them too) */
const again = (key: string, outfit: Outfit, gear: number, far: boolean) => () => { cache.delete(key); return beanGeometry(outfit, gear, far); };
const makers = new Map<string, () => THREE.BufferGeometry>();
/** (RB27.1) the graphics card lost everything: every bean's mesh again, in place */
export function remakeBeans() { for (const [key, old] of [...cache]) { const fresh = makers.get(key)!(); for (const k of Object.keys(fresh.attributes)) old.setAttribute(k, fresh.getAttribute(k)); cache.set(key, old); } }

export interface Pose { speed: number; grounded: boolean; crouching: boolean; sliding: boolean; knocked: boolean; mantling: boolean; carrying: boolean; pitch: number; /** the face (calm if left out; knocked flat = dizzy) */ mood?: Mood; /** (RB41) looking that way (radians from straight ahead, as `aside` in world.ts gives them); sat down; reading the paper */ glance?: number; sit?: boolean; read?: boolean; /** (RB42) holding an umbrella up */ brolly?: boolean; /** (RB43) both arms just so, whatever the legs are doing: [left forward/up (- = up), left out, right forward/up, right out]; the body tipped forwards (+) or back; rolled over sideways */ arms?: [number, number, number, number]; lean?: number; roll?: number; /** (RB38.1) hauling something: which way it is from the way they face (`aside`) */ toward?: number }
/** each mood as: brows up (m), brows tilted (inner end up +), eyes wide, the smile (1 = smile, -1 = frown, 0 = gone), the gasp */
const MOODS: Record<Mood, [number, number, number, number, number]> = { calm: [0, 0, 1, 1, 0], scared: [0.034, 0.42, 1.28, 0, 1], angry: [-0.024, -0.5, 0.82, -1, 0], dizzy: [0.012, 0.3, 0.3, 0, 0.7], pleased: [0.026, 0.12, 1.12, 1.35, 0], shifty: [-0.012, -0.28, 0.5, 0.35, 0] };

/** (RB38.1) how many ways there are to be knocked down; how long getting up looks unsteady; how long the stars hang about after it */
export const FALLS = 5; const RISE = 1.15, DIZZY = 1.8;
export class Bean {
  readonly mesh: THREE.SkinnedMesh;
  /** (RB22.1) is it wearing its far-away (low-detail) mesh? */
  far = false;
  private bones: THREE.Bone[] = [];
  private phase = Math.random() * 6;
  private t = Math.random() * 10;
  private down = 0; private belly = 0; private carry = 0; private air = 0; private squat = 0;
  /** one-off moves (seconds since each began; a big number = not happening): set by `cue` */
  private heavy = false;
  private heavyHit = false;
  private punchT = 9; private throwT = 9; private hitT = 9; private bonkT = 9; private slideT = 9; private upT = 9;
  /** (RB37) a bit of character: nobody's head sits quite straight; and somebody standing about looks over a shoulder, scratches, or puts their hands on their hips, once in a while and each in their own time */
  private cheerT = 9; private readonly crook = (Math.random() - 0.5) * 0.17; private still = 0; private fidget = -1; private fidgetT = 9; private nextFidget = 3 + Math.random() * 6;
  /** (RB38.1) KNOCKED FLYING: which way this one goes (FALLS), how long since it went, and how long since they started getting up */
  private fall = 0; private fell = 0; private fallNext = -1; private downFor = 9; private riseT = 9; private wasDown = false;
  /** how dizzy they still look (1 on the floor, fading to 0 as they come round): the stars go round their head for as long as that */
  get dizzy(): number { return this.wasDown ? Math.min(1, this.downFor * 3) : Math.max(0, 1 - this.riseT / DIZZY); }
  /** (RB40) on the force: chest out, and a policeman's idea of standing about (a word on the radio, a note in the book, a straightened cap, a hitched belt) */
  police = false;
  /** (RB41) wearing a cap that has to be held on */ capped = false; private ran = 0; private puffT = 9;
  private look = 0; private paper = 0; private seat = 0; private brolly = 0;
  private fist = 1; private wasSliding = false;
  private face = [0, 0, 1, 1, 0];

  /** Start a one-off move: a punch (fists alternate), a throw, taking a hit, a bonk off a wall. */
  cue(what: "punch" | "throw" | "hit" | "bonk" | "cheer" | "fall", heavy = false, which = 0) {
    if (what === "fall") { if (this.wasDown && this.downFor < 0.25) this.fall = which % FALLS; else this.fallNext = which % FALLS; return; }
    if (what === "punch" || what === "throw") this.riseT = 9; // (back in the fight: no more stars)
    if (what === "cheer") { this.cheerT = 0; return; }
    if (what === "punch") { this.heavy = heavy; this.punchT = 0; this.fist = -this.fist; }
    else if (what === "throw") this.throwT = 0;
    else if (what === "hit") { this.hitT = 0; this.heavyHit = heavy; }
    else this.bonkT = 0;
  }

  /** the bone the head hangs on (a crown goes on it) */
  get head(): THREE.Object3D { return this.bones[B.head]; }
  constructor(geometry: THREE.BufferGeometry, material: THREE.Material) {
    for (let i = 0; i < REST.length; i++) {
      const b = new THREE.Bone(), p = PARENT[i];
      if (p < 0) b.position.set(...REST[i]); else { b.position.set(REST[i][0] - REST[p][0], REST[i][1] - REST[p][1], REST[i][2] - REST[p][2]); this.bones[p].add(b); }
      this.bones.push(b);
    }
    this.mesh = new THREE.SkinnedMesh(geometry, material);
    this.mesh.add(this.bones[0]);
    this.mesh.bind(new THREE.Skeleton(this.bones));
    this.mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 2);
  }

  /** (RB38.1) KNOCKED FLYING: five ways to go down, one way to get up (worse for wear). Everything here is a sum of "how long ago", so it costs nothing and looks the same on every screen that was told the same number */
  private tumble(s: Pose) {
    const b = this.bones, d = this.down, p = this.downFor, t = this.t, go = Math.min(1, p / 0.62), e = 1 - (1 - go) ** 3, hop = Math.sin(go * Math.PI), smack = p > 0.5 && p < 0.86 ? Math.sin(((p - 0.5) / 0.36) * Math.PI) : 0;
    if (d > 0.01) {
      // where the middle of them is, and which way up: `a` back (-) or forwards (+), `h` how high, `z` how far they've been knocked
      let a = -Math.PI / 2 * d, h = 0.75 - 0.48 * d, z = -0.25 * d; const legs = [B.legL, B.legR], arms = [B.armL, B.armR];
      if (s.knocked && go < 1) h += hop * (this.fall === 1 ? 0.75 : 0.3);
      if (this.fall === 1) { if (s.knocked) a = -(Math.PI / 2 + Math.PI * 2) * e; z = -0.25 * d - 0.35 * hop; if (go < 1) for (let i = 0; i < 2; i++) { b[legs[i]].rotation.x = -1.5 * hop; b[arms[i]].rotation.z = (i ? -1 : 1) * 0.4; } } // heels over head, twice as far as anybody needed to go
      else if (this.fall === 2) { a = Math.PI / 2 * d; z = 0.3 * d; h -= 0.08 * d; b[B.head].rotation.y = 0.9 * d; for (let i = 0; i < 2; i++) b[arms[i]].rotation.z = (i ? -1 : 1) * (2.1 + 0.05 * Math.sin(t * 5)) * d; } // flat on their face
      else if (this.fall === 3) { // legs out from under them and down on their backside, where they sit and watch the birdies
        a = (-0.22 + 0.06 * Math.sin(t * 2.2)) * d; h = 0.75 - 0.36 * d + (s.knocked ? hop * 0.45 : 0); z = -0.12 * d;
        for (let i = 0; i < 2; i++) { b[legs[i]].rotation.x = -(1.42 + 0.7 * hop * (s.knocked ? 1 : 0)) * d; b[legs[i]].rotation.z = (i ? -1 : 1) * 0.32 * d; b[arms[i]].rotation.z = (i ? -1 : 1) * 0.55 * d; b[arms[i]].rotation.x = 0.35 * d; }
        b[B.head].rotation.x = 0.16 * Math.sin(t * 2.6) * d; b[B.head].rotation.z = 0.3 * Math.sin(t * 2.6 + 1.6) * d;
      } else if (this.fall === 4) { b[B.root].rotation.y = s.knocked ? (1 - e) * -Math.PI * 4 : 0; if (s.knocked) { const late = Math.max(0, Math.min(1, (p - 0.32) / 0.3)); a = -Math.PI / 2 * late * late; h = 0.75 - 0.48 * late * late; z = -0.25 * late; for (let i = 0; i < 2; i++) b[arms[i]].rotation.z = (i ? -1 : 1) * 1.55 * d; } } // spun like a top, and then over
      else if (go < 1) for (let i = 0; i < 2; i++) b[legs[i]].rotation.x = -1.35 * hop; // feet first, and the rest of them after
      b[B.root].rotation.x = a; b[B.root].position.y = h - 0.75 * Math.cos(a); b[B.root].position.z = z - 0.75 * Math.sin(a);
      b[B.root].scale.set(1, 1, 1); if (smack) { if (this.fall === 3) b[B.root].scale.set(1 + 0.2 * smack, 1 - 0.22 * smack, 1 + 0.2 * smack); else b[B.root].scale.set(1 + 0.16 * smack, 1 + 0.1 * smack, 1 - 0.26 * smack); }
      b[B.head].scale.set(1 + 0.16 * smack, 1 - 0.42 * smack, 1 + 0.16 * smack); // the box folds in on itself, and pops back
      if (this.fall !== 2) b[B.head].rotation.y = 0.75 * Math.min(1, p * 2) * d; // and it's on sideways
    }
    // up again: knees like jelly, and both hands to put that head on straight
    if (this.riseT < RISE) { const u = this.riseT / RISE, fade = 1 - u, fix = Math.max(0, Math.min(1, (u - 0.3) / 0.12)) * Math.max(0, Math.min(1, (0.85 - u) / 0.12)), on = u < 0.62 ? 1 : Math.max(0, 1 - (u - 0.62) / 0.05), sg = this.fall === 2 ? 0.9 : 0.75;
      for (const [leg, k] of [[B.legL, 1], [B.legR, -1]] as const) { b[leg].rotation.z += k * 0.34 * Math.sin(this.riseT * 19) * fade; b[leg].scale.y *= 1 - 0.14 * fade * Math.abs(Math.sin(this.riseT * 13 + k)); }
      b[B.body].rotation.z += 0.16 * Math.sin(this.riseT * 8.5) * fade; b[B.body].position.y -= 0.05 * fade * Math.abs(Math.sin(this.riseT * 13));
      b[B.head].rotation.y = sg * on - (on < 1 ? 0.22 * Math.sin(Math.min(1, (u - 0.62) / 0.2) * Math.PI) : 0);
      if (!s.carrying && this.punchT > 0.5 && this.throwT > 0.5) for (const [arm, k] of [[B.armL, 1], [B.armR, -1]] as const) { b[arm].rotation.x += (-2.35 - b[arm].rotation.x) * fix; b[arm].rotation.z += (-k * 0.35 - b[arm].rotation.z) * fix; } }
  }

  /** Pose the bones for this frame: a waddle, a bounce, squash and stretch. */
  update(dt: number, s: Pose) {
    const b = this.bones, ease = (cur: number, to: number, rate: number) => cur + (to - cur) * Math.min(1, dt * rate);
    this.t += dt;
    const move = Math.min(1, s.speed / 6), run = Math.max(0, Math.min(1, (s.speed - 7.5) / 3));
    if (s.speed > 0.3) this.phase += dt * (6 + s.speed * 1.35);
    this.down = ease(this.down, s.knocked ? 1 : 0, s.knocked ? 14 : 7);
    this.belly = ease(this.belly, s.sliding ? 1 : 0, 12);
    this.carry = ease(this.carry, s.carrying ? 1 : 0, 10);
    this.air = ease(this.air, s.grounded || s.knocked ? 0 : 1, 10);
    this.squat = ease(this.squat, s.crouching && !s.sliding ? 1 : 0, 12);
    this.punchT += dt; this.throwT += dt; this.hitT += dt; this.bonkT += dt; this.slideT += dt; this.upT += dt;
    if (s.sliding && !this.wasSliding) this.slideT = 0;
    if (!s.sliding && this.wasSliding) this.upT = 0;
    this.wasSliding = s.sliding;
    this.downFor += dt; this.riseT += dt;
    if (s.knocked && !this.wasDown) { this.downFor = 0; this.fall = this.fallNext >= 0 ? this.fallNext : (this.fall + 1 + (this.fell++ % 3)) % FALLS; this.fallNext = -1; }
    if (!s.knocked && this.wasDown) this.riseT = 0;
    this.wasDown = !!s.knocked;
    const ph = this.phase, sw = Math.sin(ph) * (0.85 + 0.45 * run) * move, k = 1 - this.down, t = this.t;
    for (let i = 0; i < b.length; i++) { b[i].rotation.set(0, 0, 0); b[i].scale.set(1, 1, 1); }
    { // the face: eased towards its mood; a blink now and then
      const want = MOODS[s.knocked ? "dizzy" : s.mood ?? "calm"], f = this.face;
      for (let i = 0; i < 5; i++) f[i] = ease(f[i], want[i], 11);
      const blink = (t * 0.37 + this.phase * 0.01) % 1 < 0.035 && f[2] < 1.1 ? 0.12 : 1;
      for (const [brow, sgn] of [[B.browL, 1], [B.browR, -1]] as const) { b[brow].position.y = FACE.browY - REST[B.head][1] + f[0]; b[brow].rotation.z = -sgn * f[1]; }
      b[B.eyes].scale.set(0.94 + f[2] * 0.06, f[2] * blink, 1);
      const sm = Math.abs(f[3]);
      b[B.smile].scale.set(0.3 + sm * 0.7, Math.max(0.001, sm), Math.max(0.001, sm)); b[B.smile].rotation.z = f[3] < 0 ? Math.PI : 0;
      b[B.gasp].scale.set(Math.max(0.001, f[4]), Math.max(0.001, f[4] * (1 + Math.sin(t * 14) * 0.06)), Math.max(0.001, f[4]));
    }
    b[B.body].position.z = 0;
    const bounce = Math.abs(Math.sin(ph)) * 0.08 * move * k, breathe = Math.sin(t * 2.3) * 0.02, drop = this.squat * 0.2;
    // the bean: bounces, waddles side to side, leans into a run and back under a load, squashes as it lands each step
    b[B.body].position.y = 0.5 + bounce - drop;
    b[B.body].rotation.x = (0.1 * move + 0.2 * run - 0.2 * this.carry) * k + this.squat * 0.3;
    b[B.body].rotation.z = Math.sin(ph) * 0.11 * move * (1 + this.carry) * k;
    b[B.body].scale.set(1 - breathe + this.squat * 0.08, 1 + breathe - Math.sin(ph * 2) * 0.06 * move + this.air * 0.1 - this.squat * 0.12, 1 - breathe);
    b[B.head].rotation.x = -(0.08 * move + 0.18 * run) * k - s.pitch * 0.5 * k + this.down * 0.2 + 0.12 * this.carry;
    b[B.head].rotation.z = Math.sin(ph + 0.6) * 0.08 * move + Math.sin(t * 1.3) * 0.04;
    for (const [leg, sgn] of [[B.legL, 1], [B.legR, -1]] as const) {
      b[leg].position.y = 0.5 + bounce * 0.3 - drop * 0.5;
      b[leg].rotation.x = -sw * sgn * 0.95 - this.air * (0.5 + 0.35 * Math.sin(t * 10 + sgn)) + this.squat * 0.15;
      b[leg].rotation.z = sgn * (this.down * (0.35 + 0.15 * Math.sin(t * 17 + sgn)) + this.belly * 0.2);
      b[leg].scale.y = 1 - this.squat * 0.4;
    }
    if (s.toward !== undefined && k > 0.5) { const tw = Math.abs(s.toward) > 1.7 ? Math.sign(s.toward) * 0.9 : s.toward; b[B.body].rotation.y += tw * 0.8 * this.carry; b[B.body].rotation.x += (Math.abs(s.toward) > 1.7 ? 0.35 : 0.12) * this.carry; b[B.head].rotation.y -= tw * 0.6 * this.carry; } // (RB38.1) hauling: turned to the thing, looking where they're going
    const free = 1 - Math.max(this.carry, this.down, this.belly);
    for (const [arm, sgn] of [[B.armL, 1], [B.armR, -1]] as const) {
      b[arm].rotation.order = "XYZ";
      b[arm].rotation.x = sw * sgn * 1.1 * free - 1.35 * this.carry - 2.7 * this.belly + (s.mantling ? -2.8 : 0) + Math.sin(t * 23) * 0.03 * this.carry;
      b[arm].rotation.z = sgn * (0.12 * free + 2.3 * this.air * free * (0.8 + 0.2 * Math.sin(t * 12 + sgn)) + this.down * (1.5 + 0.2 * Math.sin(t * 19 + sgn)) - 0.25 * this.carry + Math.sin(t * 1.7 + sgn) * 0.04);
    }
    // (RB37) STANDING ABOUT, near enough to be seen
    this.cheerT += dt; this.fidgetT += dt; const idle = s.speed < 0.25 && !s.crouching && !s.carrying && s.grounded && free > 0.95 && !this.far; this.still = idle ? this.still + dt : 0;
    if (this.still > this.nextFidget) { this.still = 0; this.nextFidget = 5 + Math.random() * 8; this.fidget = this.police ? [0, 3, 4, 5, 6, 0, 2][Math.floor(Math.random() * 7)] : Math.floor(Math.random() * 3); this.fidgetT = 0; }
    if (this.police && free > 0.5) { const beat = move * (1 - run) * free, cross = s.mood === "angry" ? 1 : 0; b[B.body].rotation.x -= (0.13 * beat - 0.12 * cross * (1 - move)) * k; b[B.head].rotation.x += 0.05 * beat - 0.05 * cross; for (const [arm, sgn] of [[B.armL, 1], [B.armR, -1]] as const) { b[arm].rotation.x *= 1 + 0.35 * beat; b[arm].rotation.z += sgn * (0.13 + 0.3 * cross * (1 - move)); } } // (the strut; and, when he has seen something, leaning in with his arms out)
    // (RB41) THE POLICE RUN: flat out, a hand on the cap, the other arm going like a piston; and when it is over, a stamp of the foot, or hands on knees until they get their breath
    if (this.police) { const pel = Math.max(0, Math.min(1, (s.speed - 4.6) / 1)); this.puffT += dt; if (pel > 0.5) this.ran = Math.min(12, this.ran + dt); else if (s.speed < 0.4) { if (this.ran > 1.6 && k > 0.9) this.puffT = 0; this.ran = 0; } else this.ran = Math.max(0, this.ran - dt * 0.5);
      const go = pel * free * k; if (go > 0.05) { for (const [leg, sgn] of [[B.legL, 1], [B.legR, -1]] as const) b[leg].rotation.x -= sw * sgn * 0.32 * go; b[B.body].rotation.x += 0.1 * go; b[B.armL].rotation.x *= 1 + 0.45 * go; if (this.capped) { b[B.armR].rotation.x += (-2.62 + Math.sin(ph * 2) * 0.05 - b[B.armR].rotation.x) * go; b[B.armR].rotation.z += (0.2 - b[B.armR].rotation.z) * go; } }
      if (this.puffT < 2.6 && s.speed < 0.6 && free > 0.95) { const p = this.puffT, e = Math.min(1, p * 5) * Math.min(1, (2.6 - p) * 3); if (s.mood === "angry" && !this.capped) { const st = Math.max(0, Math.sin(p * 9)); b[B.legL].rotation.x = -0.75 * st * e; b[B.body].position.y += 0.03 * st * e; } else { b[B.body].rotation.x += (0.62 + Math.sin(p * 9) * 0.05) * e; b[B.head].rotation.x -= 0.3 * e; for (const [arm, sgn] of [[B.armL, 1], [B.armR, -1]] as const) { b[arm].rotation.x += (-0.95 - b[arm].rotation.x) * e; b[arm].rotation.z += (sgn * 0.06 - b[arm].rotation.z) * e; } } } }
    b[B.head].rotation.z += this.crook * k * (1 - 0.6 * run);
    if (idle && this.fidgetT < 2.4) { const p = this.fidgetT / 2.4, e = Math.sin(Math.min(1, p * 5) * Math.PI / 2) * Math.sin(Math.min(1, (1 - p) * 5) * Math.PI / 2);
      if (this.fidget === 0) { b[B.head].rotation.y += (p < 0.5 ? 1 : -1) * 0.85 * Math.min(1, Math.abs(p - 0.5) * 8) * e; b[B.body].rotation.y += b[B.head].rotation.y * 0.25; } // both ways, like somebody with something to hide
      else if (this.fidget === 1) { b[B.armR].rotation.x = -2.5 * e; b[B.armR].rotation.z = (-0.55 + Math.sin(this.fidgetT * 22) * 0.12) * e; b[B.head].rotation.z += 0.16 * e; } // a scratch
      else if (this.fidget === 3) { b[B.armR].rotation.x = -2.15 * e; b[B.armR].rotation.z = 0.62 * e; b[B.armR].scale.y = 1 - 0.12 * e; b[B.head].rotation.z += 0.24 * e; b[B.head].rotation.y -= 0.35 * e; b[B.head].rotation.x += 0.1 * e + Math.sin(this.fidgetT * 11) * 0.035 * e; } // a word into the radio on his shoulder
      else if (this.fidget === 4) { b[B.armL].rotation.x = -1.35 * e; b[B.armL].rotation.z = -0.5 * e; b[B.armR].rotation.x = (-1.45 + Math.sin(this.fidgetT * 26) * 0.05) * e; b[B.armR].rotation.z = (0.42 + Math.sin(this.fidgetT * 13) * 0.07) * e; b[B.head].rotation.x += 0.34 * e; } // writing it down
      else if (this.fidget === 5) { b[B.armR].rotation.x = -2.62 * e; b[B.armR].rotation.z = 0.2 * e; b[B.head].rotation.x -= 0.1 * e; b[B.head].rotation.z += Math.sin(this.fidgetT * 15) * 0.07 * e; } // the cap, a shade straighter
      else if (this.fidget === 6) { for (const [arm, sgn] of [[B.armL, 1], [B.armR, -1]] as const) { b[arm].rotation.z += sgn * 0.42 * e; b[arm].rotation.x -= 0.3 * e; } const up = Math.max(0, Math.sin(this.fidgetT * 7.5)) * e; b[B.body].position.y += 0.035 * up; b[B.body].scale.y *= 1 + 0.05 * up; b[B.body].rotation.x -= 0.1 * e; } // the belt, up
      else { for (const [arm, sgn] of [[B.armL, 1], [B.armR, -1]] as const) { b[arm].rotation.z += sgn * 0.75 * e; b[arm].rotation.x += 0.35 * e; } b[B.body].rotation.x -= 0.1 * e; b[B.head].rotation.x -= 0.12 * e; } } // hands on hips: very pleased with this fort
    // (RB41) turned to look; the paper held up; sat on a bench with their feet swinging
    this.look = ease(this.look, s.glance ?? 0, 7); if (Math.abs(this.look) > 0.01) { b[B.head].rotation.y += this.look * 0.85 * k; b[B.body].rotation.y += this.look * 0.18 * k; }
    this.paper = ease(this.paper, s.read ? 1 : 0, 6); if (this.paper > 0.01) { for (const [arm, sgn] of [[B.armL, 1], [B.armR, -1]] as const) { b[arm].rotation.x += (-1.42 - b[arm].rotation.x) * this.paper; b[arm].rotation.z += (-sgn * 0.42 - b[arm].rotation.z) * this.paper; } b[B.head].rotation.x += (0.2 + 0.05 * Math.sin(t * 0.9)) * this.paper; b[B.head].rotation.y += Math.sin(t * 0.7) * 0.16 * this.paper; }
    this.seat = ease(this.seat, s.sit ? 1 : 0, 8); this.brolly = ease(this.brolly, s.brolly ? 1 : 0, 6); if (this.brolly > 0.01) { b[B.armR].rotation.x += (-1.75 - b[B.armR].rotation.x) * this.brolly; b[B.armR].rotation.z += (0.12 - b[B.armR].rotation.z) * this.brolly; }
    // under something heavy: it is winning
    if (this.carry > 0.5 && move > 0.1) { b[B.body].rotation.z += Math.sin(ph * 0.5) * 0.07 * this.carry; b[B.head].rotation.y += Math.sin(t * 9) * 0.05 * this.carry; }
    // built it, bought it, picked it: both arms up and a hop
    if (this.cheerT < 1.1 && this.down < 0.3) { const p = this.cheerT / 1.1, e = Math.sin(Math.min(1, p * 4) * Math.PI / 2) * Math.min(1, (1 - p) * 5); if (!s.carrying) for (const [arm, sgn] of [[B.armL, 1], [B.armR, -1]] as const) { b[arm].rotation.x = -2.75 * e; b[arm].rotation.z = sgn * (0.35 + Math.sin(t * 20) * 0.15) * e; } b[B.body].position.y += Math.abs(Math.sin(p * Math.PI * 3)) * 0.16 * e; b[B.head].rotation.x -= 0.2 * e; }
    if (s.arms && k > 0.5) { b[B.armL].rotation.set(s.arms[0], 0, s.arms[1]); b[B.armR].rotation.set(s.arms[2], 0, -s.arms[3]); } if (s.lean) b[B.body].rotation.x += s.lean * k; if (s.roll) b[B.body].rotation.z += s.roll * k;
    const land = Math.sin(Math.min(1, this.down) * Math.PI) * 0.28;
    b[B.root].rotation.x = -this.down * (Math.PI / 2) + this.belly * 1.42;
    b[B.root].position.y = this.down * 0.27 + this.belly * 0.2 + this.seat * 0.02; if (this.seat > 0.01) for (const [leg, sgn] of [[B.legL, 1], [B.legR, -1]] as const) { b[leg].rotation.x = -1.35 * this.seat + Math.sin(t * 1.9 + sgn) * 0.12 * this.seat; b[leg].rotation.z = sgn * 0.12 * this.seat; }
    b[B.root].position.z = this.down * 0.5 - this.belly * 0.4;
    b[B.root].scale.set(1 + land, 1 - land, 1 + land);
    if (this.down > 0.01 || this.riseT < RISE) this.tumble(s);

    // ---- THE BELLY SLIDE: a launch (up and over, arms out like a diver), a SPLAT, then a wobble along the floor
    if (this.belly > 0.01) {
      const d = this.slideT, hop = d < 0.22 ? Math.sin((d / 0.22) * Math.PI) : 0;
      const splat = d >= 0.22 && d < 0.46 ? Math.sin(((d - 0.22) / 0.24) * Math.PI) : 0;
      const bl = this.belly;
      b[B.root].position.y += hop * 0.34 * bl;
      b[B.root].rotation.x += (-hop * 0.35 + splat * 0.1) * bl;
      b[B.root].scale.set(1 + splat * 0.28 * bl, 1 + splat * 0.28 * bl, 1 - splat * 0.3 * bl + hop * 0.12 * bl); // (lying down: z is "tall")
      b[B.body].rotation.z += Math.sin(t * 21) * 0.05 * bl;
      b[B.head].rotation.x -= 0.75 * bl; // chin up: looking where it's going
      for (const [leg, sgn] of [[B.legL, 1], [B.legR, -1]] as const) {
        b[leg].rotation.x = (0.25 + 0.5 * Math.max(0, Math.sin(t * 13 + sgn * 1.6))) * bl + b[leg].rotation.x * (1 - bl); // heels kicking up behind
        b[leg].rotation.z += sgn * 0.22 * bl;
      }
      for (const [arm, sgn] of [[B.armL, 1], [B.armR, -1]] as const) b[arm].rotation.z += sgn * (0.35 - hop * 0.3 + Math.sin(t * 17 + sgn) * 0.06) * bl;
    }
    // back on your feet: a little bounce
    if (this.upT < 0.3) { const u = Math.sin((this.upT / 0.3) * Math.PI); b[B.body].scale.y *= 1 + u * 0.12; b[B.body].position.y += u * 0.06; }

    // ---- A PUNCH: the fist pulls back (0.1 s: everyone can see it coming), snaps out with the whole bean behind it, and comes home
    if (this.punchT < (0.5) && this.down < 0.3) {
      const p = this.punchT, arm = this.fist > 0 ? B.armL : B.armR, other = this.fist > 0 ? B.armR : B.armL, sg = this.fist;
      const wind = !this.heavy && p < 0.1 ? p / 0.1 : 0, out = p < 0.1 ? 0 : p < 0.16 ? (p - 0.1) / 0.06 : Math.max(0, 1 - (p - 0.16) / 0.3);
      const o = this.heavy ? extension(p) : out * out * (3 - 2 * out);
      b[arm].rotation.x = 0.9 * wind - 1.65 * o;
      b[arm].rotation.z = sg * (0.25 * wind - 0.2 * o);
      b[arm].scale.y = 1 + (this.heavy ? 0.85 : 0.45) * o; // the arm stretches into it
      b[other].rotation.x = -0.5 * o + 0.3 * wind;
      b[B.body].rotation.y = sg * (this.heavy ? 1.55 : 1) * (0.35 * wind - 0.55 * o);
      b[B.body].rotation.x += -0.12 * wind + 0.3 * o;
      b[B.body].position.z = -0.06 * wind + 0.16 * o;
      b[B.head].rotation.y = -sg * (0.3 * wind - 0.4 * o);
    }
    // ---- A THROW: one arm comes over the top
    if (this.throwT < 0.45 && this.down < 0.3) {
      const p = this.throwT, o = p < 0.12 ? p / 0.12 : Math.max(0, 1 - (p - 0.12) / 0.33);
      b[B.armR].rotation.x = -3.3 + 2.2 * (p < 0.12 ? o : 1) + (p >= 0.12 ? (1 - o) * 1.1 : 0);
      b[B.armR].rotation.z = -0.2;
      b[B.armL].rotation.x = 0.5 * o;
      b[B.body].rotation.x += 0.35 * o;
      b[B.body].rotation.y = -0.4 * o;
    }
    // ---- TAKING A HIT: squashed flat for a moment, rocked back, arms up
    if (this.hitT < 0.4 && this.down < 0.3) {
      const h = Math.sin((this.hitT / 0.4) * Math.PI), w = Math.sin(this.hitT * 40) * (1 - this.hitT / 0.4);
      b[B.body].scale.set(1 + h * 0.3, 1 - h * 0.28, 1 + h * 0.3);
      b[B.body].rotation.x -= h * 0.45;
      if (this.heavyHit) {
        // Accordion squash on impact, then a little double take.
        const squash = Math.sin(this.hitT * 36) * Math.exp(-this.hitT * 10);
        b[B.body].scale.y -= 0.39 * squash;
        b[B.head].scale.set(1 + 0.28 * squash, 1 - 0.32 * squash, 1 + 0.16 * squash);
        b[B.head].rotation.y += 0.62 * w;
      }
      b[B.head].rotation.z += w * 0.5;
      b[B.head].rotation.x -= h * 0.4;
      for (const [arm, sgn] of [[B.armL, 1], [B.armR, -1]] as const) { b[arm].rotation.z = sgn * (1.3 * h + 0.12); b[arm].rotation.x = -0.3 * h; }
    }
    // ---- BONK (belly-first into a wall): flattened against it, then reeling with the head going round
    if (this.bonkT < 0.6) {
      const q = this.bonkT, flat = q < 0.12 ? Math.sin((q / 0.12) * Math.PI) : 0, reel = q < 0.12 ? 0 : 1 - (q - 0.12) / 0.48;
      b[B.root].scale.set(1 + flat * 0.4, 1 + flat * 0.1, 1 - flat * 0.5);
      b[B.body].rotation.x -= reel * 0.45;
      b[B.body].rotation.z += Math.sin(q * 16) * 0.2 * reel;
      b[B.head].rotation.y = Math.sin(q * 22) * 0.9 * reel;
      for (const [arm, sgn] of [[B.armL, 1], [B.armR, -1]] as const) b[arm].rotation.z = sgn * (0.9 + Math.sin(q * 19 + sgn) * 0.5) * reel + b[arm].rotation.z * (1 - reel);
    }
  }
}
