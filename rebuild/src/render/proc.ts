// Things built in code that the asset workshop hasn't modelled yet (RB19, the mechanic's): a handful of loot, and the
// car that sits on a hoist. Same rules as a workshop model: one mesh, metres, the base at y = 0, facing +Z, vertex
// colours (alpha 0.5 = "keeps its own colour" on a tinted instance; alpha 0 glows).
import * as THREE from "three";
import { Geo, trs } from "./geo.js";

const C = (hex: number) => new THREE.Color(hex);
class Kit {
  g = new Geo();
  /** small marks that must NOT get the ink outline (lettering): joined on after the outline is made */
  fine = new Geo(); marks = 0;
  mark(w: number, h: number, d: number, x: number, y: number, z: number, hex: number) { const b = new THREE.BoxGeometry(w, h, d); this.fine.add(b, trs(x, y, z, 0, 0, 0), { color: C(hex), alpha: 1, flat: true }); b.dispose(); this.marks++; return this; }
  box(w: number, h: number, d: number, x: number, y: number, z: number, hex: number, alpha = 1, rx = 0, ry = 0, rz = 0) { const b = new THREE.BoxGeometry(w, h, d); this.g.add(b, trs(x, y, z, rx, ry, rz), { color: C(hex), alpha, flat: true }); b.dispose(); return this; }
  /** a cylinder: `axis` x lies across, z lengthways, y stands up */
  cyl(r: number, len: number, x: number, y: number, z: number, hex: number, axis: "x" | "y" | "z" = "y", alpha = 1, seg = 12, r2 = r) { const c = new THREE.CylinderGeometry(r2, r, len, seg); this.g.add(c, trs(x, y, z, axis === "z" ? Math.PI / 2 : 0, 0, axis === "x" ? Math.PI / 2 : 0), { color: C(hex), alpha, flat: true }); c.dispose(); return this; }
}
const TYRE = 0x1d1c22, STEEL = 0xc4c8cf, DARK = 0x2a2c33;
/** a wheel standing on its tread, its axle across (x): a fat tyre, a five-spoke alloy, a hub cap */
function wheel(k: Kit, r: number, w: number, alloy: boolean, a = 1) {
  k.cyl(r, w, 0, r, 0, TYRE, "x", a, 14);
  if (!alloy) { k.cyl(r * 0.58, w + 0.012, 0, r, 0, 0x34333b, "x", a, 12); return; }
  k.cyl(r * 0.66, w + 0.02, 0, r, 0, STEEL, "x", a, 12);
  for (let i = 0; i < 5; i++) { const t = (i / 5) * Math.PI * 2; for (const s of [-1, 1]) k.box(0.02, r * 0.5, r * 0.16, s * (w / 2 + 0.012), r + Math.cos(t) * r * 0.36, Math.sin(t) * r * 0.36, 0x8a8f98, a, t); }
  for (const s of [-1, 1]) k.cyl(r * 0.16, 0.03, s * (w / 2 + 0.014), r, 0, 0xf2bd2c, "x", a, 8);
}
function tenpin(h:number,body:number) {
  const k=new Kit(),r=h*.16;
  const profile=[.7,.98,1,.85,.47,.43,.44,.46,.47,.68,.6,.34,.06];
  for(let i=0;i<12;i++)k.cyl(r*profile[i],h/12,0,(i+.5)*h/12,0,i===5||i===7?0xc9254a:body,"y",h>1?0:1,10,r*profile[i+1]);
  return k;
}
function plush(scale:number,king=false) {
  const kit=new Kit(), fur=king?0xffaf32:0xe58163,cream=0xffe1a6;
  const piece=(w:number,h:number,d:number,x:number,y:number,z:number,c:number)=>kit.box(w*scale,h*scale,d*scale,x*scale,y*scale,z*scale,c);
  piece(.31,.24,.24,0,.155,0,fur);piece(.38,.24,.3,0,.36,0,fur);
  piece(.19,.14,.04,0,.15,.12,cream);piece(.17,.09,.06,0,.32,.16,cream);
  piece(.06,.04,.035,0,.35,.195,DARK);
  for(const side of [-1,1]){
    piece(.1,.11,.1,.147*side,.48,0,fur);piece(.038,.05,.025,.1*side,.394,.152,DARK);
    piece(.09,.15,.18,.19*side,.18,0,fur);piece(.13,.09,.18,.1*side,.05,.075,cream);
    piece(.095,.055,.05,.04*side,.25,.14,0xe12449);
  }
  if(king)for(let i=-1;i<=1;i++) piece(.06,.12,.12,.065*i,.52,0,0xffec52);
  return kit;
}
function goose(gold:boolean){
  const k=new Kit(),body=gold?0xffbf0b:0xfff6de,feet=0xff7418;
  k.box(.44,.29,.35,0,.25,0,body).box(.14,.38,.14,0,.5,.085,body)
    .box(.28,.19,.23,0,.7,.08,body).box(.2,.065,.13,0,.66,.24,feet);
  for(const s of [-1,1]){
    k.box(.125,.06,.23,s*.11,.032,.07,feet).box(.09,.18,.27,s*.232,.28,0,0xff9f13)
      .box(.085,.064,.04,s*.066,.74,.202,DARK);
  }
  if(gold)k.box(.22,.16,.045,0,.24,.19,0x252440).box(.04,.05,.03,0,.26,.22,0xffcc20);
  else k.box(.23,.04,.2,0,.802,.08,0xe52f42).box(.06,.05,.06,0,.84,.08,0x408dff);
  return k;
}
const LOOT: Record<string, () => Kit> = {
  tax_goose:()=>goose(true),sir_honks:()=>goose(false),
  squeak_bean:()=>new Kit().box(.2,.24,.16,0,.12,0,0xff7291).box(.08,.1,.02,0,.09,.085,DARK)
    .box(.025,.04,.02,-.06,.19,.085,DARK).box(.025,.04,.02,.06,.19,.085,DARK),
  turbo_toast:()=>{
    const k=new Kit().box(.29,.22,.15,0,.17,0,0xb96123).box(.24,.18,.02,0,.17,.08,0xffdf84).box(.09,.075,.02,.02,.19,.095,0xfff452);
    for(const s of [-1,1])for(const t of [-1,1])k.cyl(.064,.074,.129*s,.065,.109*t,DARK,"z");
    return k;
  },
  disco_frog:()=>{
    const k=new Kit().box(.31,.24,.24,0,.17,0,0x7ac537).box(.4,.15,.28,0,.32,0,0x8bed54).box(.2,.03,.02,0,.3,.15,0x9e1848);
    for(const s of [-1,1]) k.box(.115,.13,.12,s*.125,.42,.073,0xfffee8).box(.085,.07,.03,s*.125,.42,.143,0xc039db).box(.15,.07,.29,s*.15,.04,.02,0x408935);
    return k;
  },
  panic_button:()=>new Kit().box(.18,.056,.18,0,.03,0,DARK).cyl(.07,.058,0,.086,0,0xff3030),
  spy_bug:()=>new Kit().box(.18,.09,.16,0,.06,0,0xe21d43).box(.02,.095,.16,0,.065,0,DARK).box(.16,.05,.04,0,.08,.08,DARK),
  mystery_egg:()=>new Kit().cyl(.08,.12,0,.06,0,0x38e9d8,"y",1,9,.055).cyl(.026,.09,0,.165,0,0xff78b9,"y",1,9,.08),
  tiny_trophy:()=>new Kit().box(.15,.05,.15,0,.025,0,DARK).cyl(.026,.09,0,.09,0,0xffbf20).cyl(.094,.11,0,.18,0,0xffd13a,"y",1,9,.035),
  windup_buddy:()=>{
    const k=new Kit().box(.34,.28,.25,0,.26,0,0x347ba9).box(.44,.27,.31,0,.51,0,0x54b6cd).box(.23,.11,.04,0,.28,.14,0xfcc138);
    for(const a of [-1,1]) k.box(.09,.22,.15,.22*a,.27,0,0xb92437).box(.13,.13,.21,.1*a,.07,0,DARK).box(.08,.075,.045,.1*a,.53,.16,0xffec8a);
    return k.box(.04,.12,.04,0,.68,0,DARK).box(.09,.07,.09,0,.75,0,0xf53332);
  },
  cuddle_cub:()=>plush(1), king_cub:()=>plush(2.5,true),
  bowling_pin:()=>tenpin(.38,0xfff8df),
  the_golden_pin:()=>tenpin(1.6,0xffc424),
  bowling_ball:()=>{
    const k=new Kit(),b=new THREE.SphereGeometry(.13,14,10);
    k.g.add(b,trs(0,.13,0),{color:C(0x36b9fa),alpha:1});b.dispose();
    for(const [x,y] of [[-.039,.16],[.037,.16],[0,.099]])k.cyl(.015,.016,x,y,.12,0x151126,"z");
    return k;
  },
  arcade_cabinet:()=>new Kit().box(.69,1.68,.73,0,.84,0,0x622674).box(.6,.46,.04,0,1.13,.38,0x132432)
    .box(.66,.11,.18,0,.83,.34,0xff3b93).box(.64,.15,.06,0,1.55,.37,0xffc333,0)
    .box(.28,.1,.012,0,1.16,.406,0x45e9ef,0).cyl(.037,.15,-.16,.956,.37,0xf34735),
  alloy_wheel: () => { const k = new Kit(); wheel(k, 0.36, 0.28, true); return k; },
  car_tyre: () => { const k = new Kit(); wheel(k, 0.33, 0.24, false); return k; },
  crated_engine: () => { // an engine block strapped to a pallet: the block, the heads, a manifold, a pulley, the straps
    const k = new Kit();
    for (const z of [-0.45, 0, 0.45]) k.box(0.95, 0.09, 0.14, 0, 0.045, z, 0xb5733a);
    for (const x of [-0.4, -0.13, 0.13, 0.4]) k.box(0.16, 0.035, 1.15, x, 0.11, 0, 0xcfa468);
    k.box(0.56, 0.42, 0.8, 0, 0.36, 0, 0x5b6068).box(0.26, 0.2, 0.74, -0.2, 0.66, 0, 0x8a8f98, 1, 0, 0, 0.5).box(0.26, 0.2, 0.74, 0.2, 0.66, 0, 0x8a8f98, 1, 0, 0, -0.5);
    k.box(0.3, 0.1, 0.7, -0.24, 0.8, 0, 0xc8261e, 1, 0, 0, 0.5).box(0.3, 0.1, 0.7, 0.24, 0.8, 0, 0xc8261e, 1, 0, 0, -0.5);
    k.box(0.2, 0.16, 0.5, 0, 0.84, 0.02, 0x2a2c33).cyl(0.1, 0.18, 0, 1.0, 0.1, 0xf2bd2c);
    k.cyl(0.17, 0.06, 0, 0.36, 0.44, 0x2a2c33, "z").cyl(0.09, 0.07, 0.18, 0.5, 0.44, 0x8a8f98, "z").cyl(0.2, 0.1, 0, 0.36, -0.45, 0x34333b, "z");
    for (const z of [-0.22, 0.22]) { k.box(0.6, 0.02, 0.05, 0, 0.94, z, 0x16284d); for (const s of [-1, 1]) k.box(0.02, 0.8, 0.05, s * 0.31, 0.54, z, 0x16284d); }
    return k;
  },
  jerry_can: () => new Kit().box(0.18, 0.36, 0.34, 0, 0.18, 0, 0xc8261e).box(0.14, 0.05, 0.2, 0, 0.4, -0.02, 0xa01f18).cyl(0.035, 0.08, 0, 0.42, 0.12, 0x1d1c22).box(0.19, 0.04, 0.3, 0, 0.2, 0, 0xa01f18),
  car_battery: () => new Kit().box(0.2, 0.18, 0.3, 0, 0.09, 0, 0x22242b).box(0.21, 0.035, 0.31, 0, 0.19, 0, 0xc8261e).cyl(0.02, 0.04, 0.05, 0.225, 0.09, 0xc4c8cf).cyl(0.02, 0.04, -0.05, 0.225, -0.09, 0xc4c8cf).box(0.205, 0.07, 0.16, 0, 0.1, 0, 0xf2bd2c),
  car_bonnet: () => new Kit().box(1.3, 0.06, 1.1, 0, 0.07, 0, 0x2f7d3b).box(1.1, 0.03, 0.9, 0, 0.03, 0, 0x1f5a2a).box(0.34, 0.05, 0.7, 0, 0.12, -0.05, 0x256b31).box(0.08, 0.02, 1.0, -0.4, 0.105, 0, 0xf4efe2).box(0.08, 0.02, 1.0, 0.4, 0.105, 0, 0xf4efe2),
  motor_oil: () => new Kit().box(0.2, 0.24, 0.12, 0, 0.12, 0, 0xf2bd2c).box(0.1, 0.06, 0.1, -0.04, 0.27, 0, 0xf2bd2c).cyl(0.03, 0.04, -0.04, 0.31, 0, 0x1d1c22).box(0.205, 0.1, 0.125, 0, 0.12, 0, 0x16284d),
  spanner_set: () => { const k = new Kit().box(0.36, 0.025, 0.2, 0, 0.0125, 0, 0xc8261e); for (let i = 0; i < 5; i++) k.box(0.035, 0.02, 0.1 + i * 0.016, -0.13 + i * 0.065, 0.036, 0, 0xc4c8cf); return k; },
  spark_plugs: () => new Kit().box(0.2, 0.1, 0.14, 0, 0.05, 0, 0xf4efe2).box(0.205, 0.04, 0.145, 0, 0.05, 0, 0x1f6fa8).cyl(0.015, 0.05, 0.05, 0.125, 0, 0xc4c8cf),
  impact_wrench: () => new Kit().box(0.09, 0.1, 0.26, 0, 0.19, 0, 0xc8261e).box(0.07, 0.16, 0.08, 0, 0.08, -0.06, 0x22242b).cyl(0.025, 0.07, 0, 0.19, 0.16, 0xc4c8cf, "z").box(0.095, 0.05, 0.1, 0, 0.19, -0.02, 0x22242b),
  // (RB22.3b) RIVET HARDWARE's departments: stand-ins built in code until the workshop models them
  copper_pipe: () => new Kit().cyl(0.035, 1.2, -0.035, 0.035, 0, 0xc87f4a, "z", 1, 8).cyl(0.035, 1.2, 0.035, 0.035, 0, 0xc87f4a, "z", 1, 8).cyl(0.035, 1.2, 0, 0.095, 0, 0xd9935a, "z", 1, 8).box(0.13, 0.02, 0.05, 0, 0.07, 0.35, 0x1f6fa8).box(0.13, 0.02, 0.05, 0, 0.07, -0.35, 0x1f6fa8),
  brass_fittings: () => new Kit().box(0.2, 0.1, 0.16, 0, 0.05, 0, 0xd9c7a0).box(0.205, 0.04, 0.165, 0, 0.05, 0, 0x1f6fa8).cyl(0.035, 0.06, -0.04, 0.13, 0, 0xe8b23a, "y", 1, 6).cyl(0.03, 0.07, 0.05, 0.12, 0.02, 0xe8b23a, "x", 1, 6),
  gold_tap: () => new Kit().cyl(0.07, 0.03, 0, 0.015, 0, 0xe8b23a, "y", 1, 10).cyl(0.03, 0.2, 0, 0.12, 0, 0xf2cf5a, "y", 1, 8).cyl(0.024, 0.16, 0, 0.21, 0.07, 0xf2cf5a, "z", 1, 8).cyl(0.02, 0.05, 0, 0.185, 0.14, 0xe8b23a, "y", 1, 6).box(0.16, 0.025, 0.03, 0, 0.25, -0.01, 0xe8b23a).cyl(0.025, 0.03, -0.08, 0.25, -0.01, 0xfff0a8, "y", 1, 6).cyl(0.025, 0.03, 0.08, 0.25, -0.01, 0xfff0a8, "y", 1, 6),
  golden_toilet: () => new Kit().cyl(0.17, 0.3, 0, 0.15, 0.06, 0xd9a22e, "y", 1, 12, 0.2).cyl(0.2, 0.2, 0, 0.36, 0.1, 0xf2cf5a, "y", 1, 14, 0.27).cyl(0.27, 0.05, 0, 0.47, 0.1, 0xfff0a8, "y", 1, 14).cyl(0.17, 0.02, 0, 0.5, 0.1, 0x8a6a1c, "y", 1, 12).box(0.46, 0.36, 0.17, 0, 0.62, -0.25, 0xe8b23a).box(0.5, 0.05, 0.21, 0, 0.82, -0.25, 0xfff0a8).cyl(0.02, 0.1, 0.25, 0.72, -0.25, 0xfff0a8, "x", 1, 8),
  golden_plunger: () => new Kit().cyl(0.11, 0.1, 0, 0.05, 0, 0xe8b23a, "y", 1, 12, 0.07).cyl(0.07, 0.03, 0, 0.11, 0, 0xf2cf5a, "y", 1, 10).cyl(0.02, 0.46, 0, 0.35, 0, 0xfff0a8, "y", 1, 8).cyl(0.03, 0.04, 0, 0.6, 0, 0xe8b23a, "y", 1, 8).cyl(0.115, 0.012, 0, 0.006, 0, 0xc8961e, "y", 1, 12),
  extension_lead: () => new Kit().cyl(0.12, 0.05, 0, 0.025, 0, 0xe8792a, "y", 1, 10).cyl(0.07, 0.06, 0, 0.03, 0, 0x1d1c22, "y", 1, 8).box(0.1, 0.035, 0.05, 0.02, 0.075, 0, 0xf4efe2).box(0.03, 0.03, 0.02, -0.06, 0.075, 0.03, 0x1d1c22),
  cable_reel: () => new Kit().cyl(0.18, 0.02, -0.11, 0.18, 0, 0xb5733a, "x", 1, 12).cyl(0.18, 0.02, 0.11, 0.18, 0, 0xb5733a, "x", 1, 12).cyl(0.13, 0.2, 0, 0.18, 0, 0x1d1c22, "x", 1, 12).cyl(0.04, 0.26, 0, 0.18, 0, 0x8a8f98, "x", 1, 6),
  box_of_batteries: () => new Kit().box(0.18, 0.1, 0.12, 0, 0.05, 0, 0x1d1c22).box(0.185, 0.035, 0.125, 0, 0.065, 0, 0xe8b23a).cyl(0.012, 0.02, -0.05, 0.11, 0, 0xc4c8cf, "y", 1, 6).cyl(0.012, 0.02, 0, 0.11, 0, 0xc4c8cf, "y", 1, 6).cyl(0.012, 0.02, 0.05, 0.11, 0, 0xc4c8cf, "y", 1, 6),
  impact_driver: () => new Kit().box(0.07, 0.08, 0.2, 0, 0.2, 0.01, 0xf2bd2c).box(0.055, 0.15, 0.06, 0, 0.1, -0.05, 0x22242b).box(0.085, 0.045, 0.12, 0, 0.022, -0.04, 0xf2bd2c).cyl(0.022, 0.05, 0, 0.2, 0.13, 0x22242b, "z", 1, 6).box(0.075, 0.03, 0.06, 0, 0.2, -0.04, 0x22242b),
  battery_pack: () => new Kit().box(0.12, 0.06, 0.16, 0, 0.03, 0, 0x22242b).box(0.1, 0.02, 0.1, 0, 0.07, -0.01, 0xf2bd2c).box(0.03, 0.012, 0.03, 0.03, 0.066, 0.06, 0x9fe86a),
  generator: () => { const k = new Kit(); k.box(0.6, 0.04, 0.8, 0, 0.1, 0, 0x22242b).box(0.42, 0.3, 0.5, 0, 0.27, -0.05, 0xc8261e).box(0.36, 0.14, 0.4, 0, 0.5, -0.05, 0x22242b).cyl(0.035, 0.05, 0.1, 0.595, 0.05, 0x8a8f98).box(0.3, 0.2, 0.14, 0, 0.26, 0.29, 0xc4c8cf);
    for (const x of [-0.29, 0.29]) { k.box(0.03, 0.56, 0.03, x, 0.3, 0.37, 0x22242b).box(0.03, 0.56, 0.03, x, 0.3, -0.37, 0x22242b).box(0.03, 0.03, 0.77, x, 0.58, 0, 0x22242b); k.cyl(0.08, 0.05, x, 0.08, -0.28, 0x1d1c22, "x", 1, 8); }
    return k.box(0.12, 0.06, 0.02, 0.06, 0.26, 0.365, 0xf2bd2c).box(0.04, 0.04, 0.02, -0.09, 0.3, 0.365, 0x9fe86a); },
  arc_welder: () => new Kit().box(0.36, 0.34, 0.56, 0, 0.21, 0, 0x1f6fa8).box(0.365, 0.1, 0.565, 0, 0.16, 0, 0x16284d).box(0.2, 0.03, 0.03, 0, 0.42, 0, 0x22242b).box(0.03, 0.06, 0.03, -0.09, 0.4, 0, 0x22242b).box(0.03, 0.06, 0.03, 0.09, 0.4, 0, 0x22242b).cyl(0.035, 0.02, -0.08, 0.26, 0.285, 0xc8261e, "z", 1, 8).cyl(0.035, 0.02, 0.08, 0.26, 0.285, 0x22242b, "z", 1, 8).box(0.36, 0.04, 0.04, 0, 0.02, 0.2, 0x22242b).box(0.36, 0.04, 0.04, 0, 0.02, -0.2, 0x22242b),
  claw_hammer: () => new Kit().box(0.03, 0.03, 0.3, 0, 0.02, -0.02, 0xb5733a).box(0.12, 0.04, 0.045, 0, 0.022, 0.13, 0x8a8f98).box(0.035, 0.03, 0.1, 0, 0.02, -0.1, 0x22242b),
  screwdriver_set: () => { const k = new Kit().box(0.3, 0.025, 0.2, 0, 0.0125, 0, 0x22242b); for (let i = 0; i < 6; i++) k.box(0.022, 0.022, 0.08, -0.115 + i * 0.046, 0.036, -0.04, [0xc8261e, 0xf2bd2c, 0x1f6fa8][i % 3]).box(0.01, 0.01, 0.08, -0.115 + i * 0.046, 0.034, 0.04, 0xc4c8cf); return k; },
  box_of_screws: () => new Kit().box(0.14, 0.08, 0.1, 0, 0.04, 0, 0xd9c7a0).box(0.145, 0.03, 0.105, 0, 0.045, 0, 0xc8261e).box(0.06, 0.004, 0.05, 0, 0.082, 0, 0xc4c8cf),
  bag_of_bolts: () => new Kit().box(0.16, 0.1, 0.13, 0, 0.05, 0, 0x8a8f98).box(0.165, 0.035, 0.135, 0, 0.06, 0, 0x1f6fa8).box(0.16, 0.025, 0.02, 0, 0.11, 0, 0xc4c8cf),
  metal_brackets: () => new Kit().box(0.2, 0.08, 0.14, 0, 0.04, 0, 0xd9c7a0).box(0.205, 0.03, 0.145, 0, 0.045, 0, 0x2f8f4e).box(0.08, 0.02, 0.02, -0.03, 0.09, 0, 0xc4c8cf).box(0.02, 0.06, 0.02, -0.06, 0.11, 0, 0xc4c8cf),
  paint_sprayer: () => new Kit().cyl(0.1, 0.18, 0, 0.09, -0.04, 0xc4c8cf, "y", 1, 10).box(0.09, 0.1, 0.26, 0, 0.24, 0.02, 0x1f6fa8).box(0.06, 0.14, 0.06, 0, 0.16, -0.12, 0x22242b).cyl(0.03, 0.08, 0, 0.25, 0.19, 0x22242b, "z", 1, 8).cyl(0.02, 0.04, 0, 0.25, 0.25, 0xe8792a, "z", 1, 6).box(0.1, 0.03, 0.12, 0, 0.31, -0.02, 0x16284d),
  sprinkler: () => new Kit().box(0.2, 0.025, 0.07, 0, 0.0125, 0.06, 0x2f8f4e).box(0.2, 0.025, 0.07, 0, 0.0125, -0.06, 0x2f8f4e).cyl(0.02, 0.08, 0, 0.065, 0, 0xc4c8cf, "y", 1, 6).box(0.16, 0.02, 0.025, 0, 0.11, 0, 0xf2bd2c).cyl(0.025, 0.04, 0.11, 0.03, 0, 0xe8792a, "x", 1, 6),
  rubber_boots: () => { const k = new Kit(); for (const x of [-0.08, 0.08]) k.box(0.11, 0.07, 0.26, x, 0.035, 0.02, 0x2f8f4e).cyl(0.055, 0.3, x, 0.22, -0.06, 0x2f8f4e, "y", 1, 8).cyl(0.058, 0.03, x, 0.365, -0.06, 0xf2bd2c, "y", 1, 8).box(0.115, 0.02, 0.27, x, 0.01, 0.02, 0x1d1c22); return k; },
  leaf_blower: () => new Kit().box(0.2, 0.22, 0.26, 0, 0.15, -0.18, 0xe8792a).cyl(0.045, 0.46, 0, 0.12, 0.16, 0x22242b, "z", 1, 8, 0.06).box(0.04, 0.05, 0.16, 0, 0.29, -0.16, 0x22242b).box(0.21, 0.08, 0.1, 0, 0.12, -0.2, 0x22242b).cyl(0.06, 0.03, 0.105, 0.16, -0.2, 0x22242b, "x", 1, 8),
  metal_chain: () => { const k = new Kit().cyl(0.17, 0.05, 0, 0.025, 0, 0x8a8f98, "y", 1, 12).cyl(0.14, 0.05, 0, 0.075, 0, 0x7d838c, "y", 1, 12).cyl(0.11, 0.05, 0, 0.125, 0, 0x8a8f98, "y", 1, 10).cyl(0.06, 0.16, 0, 0.08, 0, 0x34333b, "y", 1, 8); for (let i = 0; i < 3; i++) k.box(0.045, 0.02, 0.07, 0.15 + i * 0.04, 0.03, 0.1 - i * 0.02, 0xc4c8cf); return k; },
  rope_coil: () => new Kit().cyl(0.17, 0.06, 0, 0.03, 0, 0xc9a86a, "y", 1, 12).cyl(0.15, 0.06, 0, 0.09, 0, 0xd9b87a, "y", 1, 12).cyl(0.07, 0.15, 0, 0.075, 0, 0x8a6a42, "y", 1, 8).box(0.36, 0.03, 0.05, 0, 0.07, 0, 0xc8261e),
  rubber_straps: () => new Kit().box(0.16, 0.05, 0.2, 0, 0.025, 0, 0xe8792a).box(0.165, 0.052, 0.05, 0, 0.026, 0, 0x22242b).box(0.07, 0.04, 0.06, 0, 0.07, 0.04, 0xc4c8cf).box(0.03, 0.02, 0.07, 0.05, 0.06, -0.04, 0x8a8f98),
  hardwood_board: () => new Kit().box(0.3, 0.07, 2.0, 0, 0.035, 0, 0x7a3a22).box(0.305, 0.072, 0.03, 0, 0.035, 0.99, 0x9a5a3c).box(0.305, 0.072, 0.03, 0, 0.035, -0.99, 0x9a5a3c).box(0.06, 0.072, 0.4, 0.07, 0.036, 0.3, 0x5a2a18).box(0.31, 0.02, 0.08, 0, 0.08, 0.5, 0xe8b23a).box(0.31, 0.02, 0.08, 0, 0.08, -0.5, 0xe8b23a),
  golden_spanner: () => new Kit().box(0.07, 0.04, 0.56, 0, 0.03, 0, 0xe8b23a).cyl(0.11, 0.045, 0, 0.03, 0.34, 0xf2cf5a, "y", 1, 10).box(0.08, 0.05, 0.1, 0, 0.03, 0.42, 0x8a5a1c).cyl(0.085, 0.045, 0, 0.03, -0.33, 0xf2cf5a, "y", 1, 10).cyl(0.04, 0.05, 0, 0.03, -0.33, 0x8a5a1c, "y", 1, 6).box(0.03, 0.012, 0.3, 0, 0.056, 0, 0xfff0a8).box(0.075, 0.045, 0.04, 0, 0.03, 0.1, 0xc8261e),
  silver_spanner: () => new Kit().box(0.07, 0.04, 0.56, 0, 0.03, 0, 0xb9bec6).cyl(0.11, 0.045, 0, 0.03, 0.34, 0xd5d9df, "y", 1, 10).box(0.08, 0.05, 0.1, 0, 0.03, 0.42, 0x5d626b).cyl(0.085, 0.045, 0, 0.03, -0.33, 0xd5d9df, "y", 1, 10).cyl(0.04, 0.05, 0, 0.03, -0.33, 0x5d626b, "y", 1, 6).box(0.03, 0.012, 0.3, 0, 0.056, 0, 0xf4f6f8).box(0.075, 0.045, 0.04, 0, 0.03, 0.1, 0x1f4fa8),
  platinum_spanner: () => new Kit().box(0.07, 0.04, 0.56, 0, 0.03, 0, 0xd9dde2).cyl(0.11, 0.045, 0, 0.03, 0.34, 0xeef1f4, "y", 1, 10).box(0.08, 0.05, 0.1, 0, 0.03, 0.42, 0x7d838c).cyl(0.085, 0.045, 0, 0.03, -0.33, 0xeef1f4, "y", 1, 10).cyl(0.04, 0.05, 0, 0.03, -0.33, 0x7d838c, "y", 1, 6).box(0.03, 0.012, 0.3, 0, 0.056, 0, 0xffffff).box(0.075, 0.045, 0.04, 0, 0.03, 0.1, 0x6a3fa0).box(0.075, 0.045, 0.04, 0, 0.03, -0.1, 0x6a3fa0),
  diamond_spanner: () => new Kit().box(0.07, 0.04, 0.56, 0, 0.03, 0, 0xe8b23a).cyl(0.11, 0.045, 0, 0.03, 0.34, 0xf2cf5a, "y", 1, 10).box(0.08, 0.05, 0.1, 0, 0.03, 0.42, 0x8a5a1c).cyl(0.085, 0.045, 0, 0.03, -0.33, 0xf2cf5a, "y", 1, 10).cyl(0.04, 0.05, 0, 0.03, -0.33, 0x8a5a1c, "y", 1, 6).box(0.03, 0.012, 0.3, 0, 0.056, 0, 0xfff0a8).box(0.045, 0.03, 0.045, 0, 0.065, 0.34, 0x9fe8ff, 1, 0, 0.78).box(0.035, 0.025, 0.035, 0, 0.062, -0.33, 0x9fe8ff, 1, 0, 0.78).box(0.03, 0.02, 0.03, 0, 0.066, 0.12, 0xdff6ff, 1, 0, 0.78).box(0.03, 0.02, 0.03, 0, 0.066, 0, 0x9fe8ff, 1, 0, 0.78).box(0.03, 0.02, 0.03, 0, 0.066, -0.12, 0xdff6ff, 1, 0, 0.78),
  // (RB22.4b) the rare and epic stock every department can now roll
  shower_set: () => new Kit().box(0.2, 0.03, 0.16, 0, 0.015, 0, 0x34333b).cyl(0.018, 0.46, -0.06, 0.26, 0, 0xf2cf5a, "y", 1, 8).cyl(0.016, 0.16, 0.01, 0.48, 0, 0xf2cf5a, "x", 1, 8).cyl(0.085, 0.03, 0.09, 0.465, 0, 0xe8b23a, "y", 1, 10).cyl(0.07, 0.012, 0.09, 0.447, 0, 0xfff0a8, "y", 1, 10).box(0.07, 0.05, 0.06, -0.06, 0.16, 0.02, 0xe8b23a).cyl(0.02, 0.05, -0.06, 0.16, 0.07, 0xfff0a8, "z", 1, 6),
  circuit_tester: () => new Kit().box(0.09, 0.04, 0.18, 0, 0.02, 0, 0xf2bd2c).box(0.065, 0.012, 0.06, 0, 0.044, 0.04, 0x9fe86a).cyl(0.024, 0.014, 0, 0.045, -0.04, 0x22242b, "y", 1, 8).box(0.014, 0.014, 0.05, -0.025, 0.02, 0.11, 0xc8261e).box(0.014, 0.014, 0.05, 0.025, 0.02, 0.11, 0x22242b),
  power_station: () => new Kit().box(0.34, 0.24, 0.24, 0, 0.12, 0, 0x22242b).box(0.345, 0.07, 0.245, 0, 0.12, 0, 0xf2bd2c).box(0.24, 0.035, 0.05, 0, 0.275, 0, 0x34333b).box(0.03, 0.05, 0.05, -0.105, 0.265, 0, 0x34333b).box(0.03, 0.05, 0.05, 0.105, 0.265, 0, 0x34333b).box(0.1, 0.05, 0.012, -0.08, 0.2, 0.123, 0x9fe86a).cyl(0.022, 0.014, 0.05, 0.2, 0.123, 0xc4c8cf, "z", 1, 8).cyl(0.022, 0.014, 0.12, 0.2, 0.123, 0xc4c8cf, "z", 1, 8),
  combo_kit: () => new Kit().box(0.5, 0.17, 0.34, 0, 0.085, 0, 0x22242b).box(0.505, 0.04, 0.345, 0, 0.1, 0, 0xf2bd2c).box(0.16, 0.035, 0.04, 0, 0.185, 0, 0x34333b).box(0.05, 0.03, 0.02, -0.17, 0.11, 0.172, 0xc4c8cf).box(0.05, 0.03, 0.02, 0.17, 0.11, 0.172, 0xc4c8cf).box(0.2, 0.06, 0.012, 0, 0.045, 0.172, 0xf4efe2),
  laser_level: () => new Kit().box(0.07, 0.06, 0.38, 0, 0.03, 0, 0xf2bd2c).box(0.074, 0.03, 0.06, 0, 0.035, 0, 0xbfe86a).box(0.074, 0.03, 0.04, 0, 0.035, 0.13, 0xbfe86a).box(0.03, 0.03, 0.02, 0, 0.035, 0.195, 0xc8261e).box(0.072, 0.062, 0.03, 0, 0.03, -0.18, 0x22242b),
  tool_set: () => new Kit().box(0.5, 0.11, 0.34, 0, 0.055, 0, 0xc8261e).box(0.505, 0.025, 0.345, 0, 0.07, 0, 0x22242b).box(0.18, 0.03, 0.04, 0, 0.125, 0, 0x22242b).box(0.05, 0.03, 0.02, -0.16, 0.07, 0.172, 0xc4c8cf).box(0.05, 0.03, 0.02, 0.16, 0.07, 0.172, 0xc4c8cf).box(0.22, 0.012, 0.1, 0, 0.116, 0.09, 0xc4c8cf),
  drill_bits: () => { const k = new Kit().box(0.2, 0.025, 0.12, 0, 0.0125, 0, 0x1f4fa8); for (let i = 0; i < 5; i++) k.cyl(0.006 + i * 0.002, 0.09, -0.07 + i * 0.035, 0.032, 0, 0xc4c8cf, "z", 1, 6); return k.box(0.2, 0.012, 0.02, 0, 0.031, -0.05, 0xf2bd2c); },
  anchor_kit: () => { const k = new Kit().box(0.22, 0.05, 0.16, 0, 0.025, 0, 0x34333b); for (const x of [-0.07, 0, 0.07]) for (const z of [-0.04, 0.04]) k.cyl(0.02, 0.03, x, 0.062, z, 0xd5d9df, "y", 1, 6); return k.box(0.225, 0.02, 0.03, 0, 0.03, 0.067, 0xe8792a); },
  titanium_fasteners: () => { const k = new Kit().box(0.26, 0.06, 0.18, 0, 0.03, 0, 0x16284d).box(0.265, 0.014, 0.185, 0, 0.046, 0, 0xe8b23a); for (const x of [-0.085, -0.03, 0.03, 0.085]) for (const z of [-0.045, 0.045]) k.cyl(0.018, 0.028, x, 0.074, z, 0xb7c7d9, "y", 1, 6); return k; },
  roller_kit: () => new Kit().box(0.3, 0.04, 0.2, 0, 0.02, 0, 0x22242b).box(0.26, 0.012, 0.11, 0, 0.044, 0.035, 0x34333b).cyl(0.03, 0.2, 0, 0.066, 0.03, 0xf4efe2, "x", 1, 8).box(0.02, 0.02, 0.1, 0.11, 0.05, -0.03, 0xc4c8cf).box(0.03, 0.03, 0.1, 0.06, 0.05, -0.07, 0xe8792a, 1, 0, 0.9),
  spray_system: () => new Kit().box(0.3, 0.03, 0.3, 0, 0.1, 0, 0x22242b).cyl(0.06, 0.04, -0.12, 0.06, -0.1, 0x1d1c22, "x", 1, 8).cyl(0.06, 0.04, 0.12, 0.06, -0.1, 0x1d1c22, "x", 1, 8).box(0.03, 0.1, 0.03, 0, 0.05, 0.13, 0x22242b).cyl(0.11, 0.2, 0, 0.215, -0.02, 0x1f6fa8, "y", 1, 10).cyl(0.07, 0.07, 0, 0.35, -0.02, 0xc4c8cf, "y", 1, 8).box(0.03, 0.26, 0.03, -0.13, 0.28, -0.13, 0x22242b).box(0.03, 0.26, 0.03, 0.13, 0.28, -0.13, 0x22242b).box(0.29, 0.03, 0.03, 0, 0.42, -0.13, 0xe8792a).cyl(0.03, 0.03, 0, 0.3, 0.1, 0xf2bd2c, "z", 1, 8),
  hedge_shears: () => new Kit().box(0.035, 0.012, 0.32, -0.02, 0.012, 0.14, 0xc4c8cf, 1, 0, 0.07).box(0.035, 0.012, 0.32, 0.02, 0.018, 0.14, 0xd5d9df, 1, 0, -0.07).cyl(0.02, 0.022, 0, 0.016, -0.02, 0x22242b, "y", 1, 6).box(0.035, 0.035, 0.26, -0.06, 0.018, -0.16, 0xb5733a, 1, 0, -0.2).box(0.035, 0.035, 0.26, 0.06, 0.018, -0.16, 0xb5733a, 1, 0, 0.2),
  chainsaw: () => new Kit().box(0.2, 0.2, 0.3, 0, 0.11, -0.2, 0xe8792a).box(0.07, 0.012, 0.4, 0, 0.09, 0.15, 0xc4c8cf).box(0.085, 0.03, 0.42, 0, 0.09, 0.15, 0x34333b).box(0.03, 0.05, 0.22, 0, 0.245, -0.2, 0x22242b).box(0.03, 0.06, 0.03, 0, 0.215, -0.1, 0x22242b).box(0.03, 0.06, 0.03, 0, 0.215, -0.3, 0x22242b).box(0.24, 0.14, 0.03, 0, 0.14, -0.04, 0x22242b).box(0.205, 0.05, 0.1, 0, 0.19, -0.26, 0x22242b),
  hand_winch: () => new Kit().box(0.22, 0.02, 0.28, 0, 0.01, 0, 0x34333b).box(0.02, 0.16, 0.16, -0.09, 0.1, 0, 0xc8261e).box(0.02, 0.16, 0.16, 0.09, 0.1, 0, 0xc8261e).cyl(0.055, 0.16, 0, 0.11, 0, 0x8a8f98, "x", 1, 10).cyl(0.012, 0.08, 0.14, 0.11, 0, 0x22242b, "x", 1, 6).box(0.02, 0.11, 0.025, 0.17, 0.15, 0, 0x22242b).cyl(0.018, 0.06, 0.2, 0.2, 0, 0xf2bd2c, "x", 1, 6).box(0.03, 0.03, 0.06, 0, 0.05, 0.14, 0xc4c8cf),
  chain_hoist: () => { const k = new Kit().cyl(0.1, 0.12, 0, 0.2, 0, 0xf2bd2c, "x", 1, 10).cyl(0.105, 0.03, 0, 0.2, 0, 0x22242b, "x", 1, 10).box(0.03, 0.06, 0.03, 0, 0.32, 0, 0x8a8f98).cyl(0.03, 0.02, 0, 0.35, 0, 0x8a8f98, "x", 1, 8); for (let i = 0; i < 4; i++) k.box(0.022, 0.03, 0.022, i % 2 ? 0.012 : -0.012, 0.085 - i * 0.022, 0.03, 0x7d838c); return k.box(0.035, 0.03, 0.05, 0, 0.012, 0.03, 0xc8261e).cyl(0.06, 0.03, 0.075, 0.2, 0, 0xc4c8cf, "x", 1, 8); },
  // (RB20) BASS & DISORDER's own
  grand_piano: () => { // the baby grand: an oxblood case that narrows to its tail, the lid propped open on gold, three legs, the keys at +z
    const k = new Kit(), RED = 0x7a1f2a, DRED = 0x5a1620, GOLD = 0xe8b23a, IV = 0xf4efe2, BL = 0x1d1c22;
    k.box(1.5, 0.3, 0.75, 0, 0.75, 0.55, RED).box(1.2, 0.3, 0.5, -0.15, 0.75, -0.07, RED).box(0.85, 0.3, 0.42, -0.32, 0.75, -0.52, RED).box(0.55, 0.3, 0.24, -0.47, 0.75, -0.83, RED);
    k.box(1.4, 0.02, 0.6, 0, 0.905, 0.45, GOLD).box(1.1, 0.02, 0.5, -0.15, 0.905, -0.07, GOLD).box(0.75, 0.02, 0.4, -0.32, 0.905, -0.5, GOLD); // the iron frame
    for (let i = 0; i < 9; i++) k.box(0.012, 0.012, 1.3 - i * 0.09, -0.6 + i * 0.12, 0.922, -0.1 + i * 0.045, IV); // strings
    k.box(1.42, 0.04, 1.55, 0.06, 1.24, -0.1, DRED, 1, 0, 0, 0.5).box(0.03, 0.62, 0.03, 0.42, 1.2, 0.1, GOLD, 1, 0, 0, -0.2); // the lid, and its prop
    k.box(1.5, 0.1, 0.22, 0, 0.66, 0.84, DRED).box(1.36, 0.03, 0.17, 0, 0.725, 0.84, IV);
    for (let i = 0; i < 16; i++) { if (i % 7 === 2 || i % 7 === 6) continue; k.box(0.04, 0.02, 0.1, -0.62 + i * 0.083, 0.75, 0.8, BL); }
    k.box(1.5, 0.2, 0.05, 0, 0.84, 0.72, RED).box(0.7, 0.26, 0.03, 0, 1.03, 0.62, DRED, 1, -0.25); // the fall board and the music desk
    for (const [x, z] of [[-0.62, 0.7], [0.62, 0.7], [-0.45, -0.75]]) k.cyl(0.055, 0.56, x, 0.32, z, RED, "y", 1, 8, 0.075).cyl(0.06, 0.05, x, 0.025, z, GOLD, "y", 1, 8);
    k.box(0.06, 0.5, 0.06, -0.1, 0.33, 0.55, DRED).box(0.06, 0.5, 0.06, 0.1, 0.33, 0.55, DRED).box(0.36, 0.06, 0.12, 0, 0.09, 0.57, DRED);
    for (const x of [-0.1, 0, 0.1]) k.box(0.05, 0.02, 0.14, x, 0.07, 0.68, GOLD);
    // (RB21, Blake: "put the DO NOT PUSH PIANO sign on the piano itself") a yellow card propped on the fall board, lettered by hand
    { const FONT: Record<string, string[]> = { D: ["110", "101", "101", "101", "110"], O: ["111", "101", "101", "101", "111"], N: ["1001", "1101", "1011", "1001", "1001"], T: ["111", "010", "010", "010", "010"], P: ["111", "101", "111", "100", "100"], U: ["101", "101", "101", "101", "111"], S: ["111", "100", "111", "001", "111"], H: ["101", "101", "111", "101", "101"], I: ["111", "010", "010", "010", "111"], A: ["111", "101", "111", "101", "101"] };
      const px = 0.017, cz = 0.752, cy = 0.95;
      k.box(0.86, 0.3, 0.014, 0, cy + 0.15, cz - 0.008, 0xf2bd2c).box(0.9, 0.03, 0.05, 0, cy, cz - 0.01, BL);
      ["DO NOT PUSH", "PIANO"].forEach((line, li) => { const wide = [...line].reduce((n, ch) => n + (FONT[ch]?.[0].length ?? 2) + 1, -1); let x = -wide * px / 2; const y0 = cy + 0.262 - li * 0.125;
        for (const ch of line) { const g = FONT[ch]; if (!g) { x += 3 * px; continue; }
          g.forEach((row, r) => { for (let c = 0; c < row.length; c++) { if (row[c] !== "1") continue; let e = c; while (e < row.length - 1 && row[e + 1] === "1") e++; k.mark((e - c + 1) * px, px, 0.006, x + ((c + e + 1) / 2) * px, y0 - r * px, cz + 0.002, li ? 0xc8261e : BL); c = e; } });
          x += (g[0].length + 1) * px; } });
    }
    return k;
  },
  effects_pedal: () => new Kit().box(0.12, 0.05, 0.2, 0, 0.025, 0, 0xf2bd2c).box(0.1, 0.012, 0.07, 0, 0.056, 0.05, 0x1d1c22).cyl(0.016, 0.03, -0.03, 0.065, -0.05, 0x1d1c22, "y", 1, 6).cyl(0.016, 0.03, 0.03, 0.065, -0.05, 0x1d1c22, "y", 1, 6).cyl(0.022, 0.025, 0, 0.062, 0.05, 0xc4c8cf, "y", 1, 6),
  drumsticks: () => new Kit().cyl(0.012, 0.4, -0.02, 0.012, 0, 0xe3c078, "z", 1, 6).cyl(0.012, 0.4, 0.02, 0.014, 0.01, 0xe3c078, "z", 1, 6, 0.008),
  cymbal: () => new Kit().cyl(0.25, 0.012, 0, 0.02, 0, 0xe8b23a, "y", 1, 14).cyl(0.07, 0.04, 0, 0.04, 0, 0xf2cf5a, "y", 1, 8, 0.03).cyl(0.012, 0.02, 0, 0.065, 0, 0x1d1c22, "y", 1, 6),
  snare_drum: () => new Kit().cyl(0.2, 0.16, 0, 0.09, 0, 0xc8261e, "y", 1, 14).cyl(0.205, 0.02, 0, 0.18, 0, 0xc4c8cf, "y", 1, 14).cyl(0.205, 0.02, 0, 0.01, 0, 0xc4c8cf, "y", 1, 14).cyl(0.185, 0.012, 0, 0.196, 0, 0xf4efe2, "y", 1, 14),
  cello: () => { const k = new Kit(), W = 0xa0552f; // standing on its spike, facing +z
    k.cyl(0.25, 0.14, 0, 0.36, 0, W, "z", 1, 12).cyl(0.19, 0.14, 0, 0.72, 0, W, "z", 1, 12).box(0.26, 0.3, 0.13, 0, 0.55, 0, W);
    k.box(0.05, 0.56, 0.04, 0, 1.0, 0.07, 0x1d1c22).box(0.07, 0.12, 0.06, 0, 1.2, 0.04, W).cyl(0.012, 0.12, 0, 0.06, 0, 0xc4c8cf, "y", 1, 6).box(0.09, 0.02, 0.06, 0, 0.42, 0.09, 0xe3c078).box(0.05, 0.24, 0.02, 0, 0.26, 0.08, 0x1d1c22);
    return k; },
  piano_stool: () => { const k = new Kit().box(0.6, 0.09, 0.35, 0, 0.455, 0, 0x7a1f2a).box(0.62, 0.04, 0.37, 0, 0.4, 0, 0x1d1c22); for (const x of [-0.26, 0.26]) for (const z of [-0.13, 0.13]) k.box(0.045, 0.38, 0.045, x, 0.19, z, 0x1d1c22); return k; },
  metronome: () => new Kit().cyl(0.065, 0.2, 0, 0.1, 0, 0x8a5a3c, "y", 1, 4, 0.02).box(0.012, 0.15, 0.012, 0.02, 0.12, 0.05, 0xe8b23a, 1, 0, 0, -0.3).box(0.03, 0.03, 0.02, 0.035, 0.15, 0.05, 0xc4c8cf),
  sheet_music: () => { const k = new Kit().box(0.24, 0.02, 0.32, 0, 0.01, 0, 0xf4efe2); for (let i = 0; i < 4; i++) k.box(0.2, 0.004, 0.012, 0, 0.022, -0.1 + i * 0.065, 0x1d1c22); return k; },
  // (RB19.1) RIVET HARDWARE's own
  paint_tin: () => new Kit().cyl(0.12, 0.24, 0, 0.12, 0, 0xe9e4d8, "y", 1, 10).cyl(0.125, 0.02, 0, 0.245, 0, 0xc4c8cf, "y", 1, 10).box(0.16, 0.14, 0.02, 0, 0.12, 0.115, 0xd9c7a0).box(0.02, 0.02, 0.26, 0, 0.3, 0, 0x8a8f98),
  cement_bag: () => new Kit().box(0.42, 0.16, 0.62, 0, 0.08, 0, 0xb9b4a8).box(0.43, 0.165, 0.2, 0, 0.08, 0, 0xd0342c).box(0.36, 0.02, 0.5, 0, 0.165, 0, 0xa9a498),
  timber_plank: () => new Kit().box(0.24, 0.07, 2.4, 0, 0.035, 0, 0xe3c078).box(0.245, 0.072, 0.03, 0, 0.035, 1.19, 0xf0d9a0).box(0.245, 0.072, 0.03, 0, 0.035, -1.19, 0xf0d9a0).box(0.05, 0.072, 0.3, 0.05, 0.036, 0.3, 0xc9955a),
  fence_post: () => new Kit().cyl(0.065, 1.5, 0, 0.065, 0, 0x8fa86a, "z", 1, 8).cyl(0.045, 0.02, 0, 0.065, 0.75, 0xe9d2a0, "z", 1, 8),
  wooden_pallet: () => { const k = new Kit(); for (const z of [-0.5, 0, 0.5]) k.box(1.0, 0.09, 0.12, 0, 0.045, z, 0xb5733a); for (const x of [-0.42, -0.2, 0, 0.2, 0.42]) k.box(0.14, 0.03, 1.2, x, 0.105, 0, 0xcfa468); for (const x of [-0.42, 0, 0.42]) k.box(0.14, 0.03, 1.2, x, 0.015, 0, 0xc9955a); return k; },
  cement_mixer: () => { const k = new Kit(); // a drum on a tilt in a yellow frame, two wheels, a handle, a motor box
    k.box(0.7, 0.08, 1.0, 0, 0.36, 0, 0xf2bd2c).box(0.08, 0.36, 0.08, -0.3, 0.18, 0.42, 0xf2bd2c).box(0.08, 0.36, 0.08, 0.3, 0.18, 0.42, 0xf2bd2c);
    k.cyl(0.19, 0.1, -0.38, 0.19, -0.36, 0x1d1c22, "x").cyl(0.19, 0.1, 0.38, 0.19, -0.36, 0x1d1c22, "x");
    const c = new THREE.CylinderGeometry(0.26, 0.42, 0.62, 10); k.g.add(c, trs(0, 0.86, 0.08, -0.55, 0, 0), { color: C(0xe8792a), flat: true }); c.dispose();
    const d = new THREE.CylinderGeometry(0.42, 0.3, 0.26, 10); k.g.add(d, trs(0, 0.58, -0.18, -0.55, 0, 0), { color: C(0xc8581f), flat: true }); d.dispose();
    k.box(0.3, 0.3, 0.26, 0, 0.56, -0.5, 0x34323c).box(0.04, 0.04, 0.5, -0.3, 0.9, -0.66, 0x34323c).box(0.04, 0.04, 0.5, 0.3, 0.9, -0.66, 0x34323c).box(0.64, 0.04, 0.04, 0, 0.9, -0.9, 0x34323c).box(0.04, 0.56, 0.04, -0.3, 0.64, -0.44, 0x34323c).box(0.04, 0.56, 0.04, 0.3, 0.64, -0.44, 0x34323c);
    return k; },
  number_plate: () => new Kit().box(0.5, 0.12, 0.02, 0, 0.06, 0, 0xf2bd2c).box(0.4, 0.05, 0.024, 0, 0.06, 0, 0x1d1c22),
};
/** a stand-in model for a loot id the workshop hasn't made (null: there isn't one, draw the grey box) */
export const procLoot = (id: string): THREE.BufferGeometry | null => (LOOT[id] ? LOOT[id]().g.build() : null);
/** the same thing's fine marks (lettering), which go on WITHOUT an outline; null if it has none */
export const procMarks = (id: string): THREE.BufferGeometry | null => { const k = LOOT[id]?.(); return k && k.marks ? k.fine.build() : null; };

/**
 * THE CAR ON THE HOIST: low, wide and loud. NO wheels: its wheels are loot, standing at its four corners, so a hub
 * with a brake disc shows when one is gone. Painted panels are white (they take the car's own colour); everything
 * else keeps its own. You walk under it, so it has an underside: a floor pan, a sump, an exhaust.
 */
export function hoistCar(): THREE.BufferGeometry {
  const k = new Kit(), W = 0xffffff, GLASS = 0x7ab6d6, own = 0.5;
  k.box(1.9, 0.34, 4.3, 0, 0.5, 0, W).box(1.84, 0.16, 1.5, 0, 0.74, 1.3, W).box(1.86, 0.22, 1.1, 0, 0.78, -1.55, W); // the body, the long bonnet, the haunches
  k.box(1.5, 0.4, 1.55, 0, 1.02, -0.28, W).box(1.54, 0.3, 1.2, 0, 1.03, -0.28, GLASS, own).box(1.3, 0.3, 0.06, 0, 1.0, 0.5, GLASS, own, -0.5).box(1.3, 0.26, 0.06, 0, 1.0, -1.05, GLASS, own, 0.6);
  k.box(0.34, 0.03, 4.2, 0, 0.83, 0.02, 0xf4efe2, own).box(0.34, 0.03, 1.5, 0, 1.235, -0.28, 0xf4efe2, own); // the stripe
  for (const s of [-1, 1]) { k.box(0.4, 0.14, 0.06, s * 0.62, 0.62, 2.16, 0xfff2b0, 0).box(0.46, 0.1, 0.06, s * 0.6, 0.66, -2.16, 0xe0342c, 0).box(0.07, 0.3, 0.07, s * 0.72, 1.0, -1.95, DARK, own).box(0.1, 0.12, 4.0, s * 0.97, 0.36, 0, DARK, own); }
  k.box(1.96, 0.05, 0.4, 0, 1.17, -1.98, W).box(1.5, 0.12, 0.08, 0, 0.42, 2.17, DARK, own).box(1.94, 0.1, 0.16, 0, 0.36, 2.12, DARK, own).box(1.94, 0.1, 0.16, 0, 0.36, -2.12, DARK, own); // the wing, the grille, the splitters
  for (const s of [-1, 1]) k.cyl(0.07, 0.2, s * 0.5, 0.36, -2.2, STEEL, "z", own, 8); // twin exhausts
  // underneath
  k.box(1.5, 0.05, 3.9, 0, 0.31, 0, 0x26272d, own).box(0.5, 0.16, 0.7, 0, 0.24, 1.2, 0x5b6068, own).cyl(0.06, 3.0, 0.3, 0.26, -0.5, 0x8a8f98, "z", own, 8).box(0.36, 0.14, 0.6, 0.3, 0.24, -1.5, 0x8a8f98, own);
  // a hub and a brake disc at each corner
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { k.cyl(0.2, 0.05, sx * 0.86, 0.36, sz * 1.38, 0xb9bec6, "x", own, 12); k.cyl(0.08, 0.16, sx * 0.84, 0.36, sz * 1.38, 0xc8261e, "x", own, 8); k.box(0.18, 0.5, 0.86, sx * 0.86, 0.5, sz * 1.38, 0x1d1c22, own); }
  return k.g.build();
}
/** the hoist's carriage: a sleeve on each post and four yellow arms reaching in under the sills. It moves with the car. */
export function hoistArms(): THREE.BufferGeometry {
  const k = new Kit();
  for (const sx of [-1, 1]) {
    k.box(0.46, 0.5, 0.52, sx * 1.55, 0.2, 0, 0x1f4fa8);
    for (const sz of [-1, 1]) { k.box(0.95, 0.09, 0.14, sx * 1.05, 0.22, sz * 0.62, 0xf2bd2c, 1, 0, sx * sz * -0.95); k.cyl(0.09, 0.06, sx * 0.72, 0.28, sz * 1.02, 0x1d1c22); }
  }
  return k.g.build();
}
/** the roller tool chest you push (a trolley by the rules): its lid is at 1.1 m, where its load rides */
export function toolChest(): THREE.BufferGeometry {
  const k = new Kit(), RED = 0xb3221b;
  k.box(0.72, 0.9, 0.56, 0, 0.61, 0, RED).box(0.76, 0.05, 0.6, 0, 1.085, 0, 0x1d1c22);
  for (let i = 0; i < 6; i++) { k.box(0.64, 0.115, 0.02, 0, 0.25 + i * 0.145, 0.285, 0xc8261e); k.box(0.5, 0.025, 0.03, 0, 0.29 + i * 0.145, 0.3, 0xc4c8cf); }
  for (const sx of [-0.3, 0.3]) { k.box(0.04, 0.04, 0.2, sx, 1.0, -0.36, 0x8a8f98); for (const sz of [-0.2, 0.2]) k.cyl(0.07, 0.06, sx, 0.07, sz, 0x1d1c22, "x", 1, 10); }
  k.box(0.7, 0.05, 0.05, 0, 1.0, -0.46, 0x1d1c22).box(0.66, 0.04, 0.5, 0, 0.15, 0, 0x7a1712);
  return k.g.build();
}
