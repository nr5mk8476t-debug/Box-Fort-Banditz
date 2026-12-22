// From repository root with Three + tsx installed: node --import tsx godot/tools/convert.cts
const THREE=require("three");
const {GLTFExporter}=require("three/examples/jsm/exporters/GLTFExporter.js");
const {mergeVertices}=require("three/examples/jsm/utils/BufferGeometryUtils.js");
const {beanGeometry}=require("../../rebuild/src/render/bean.ts");
const {fortBuild}=require("../../rebuild/src/sim/forts.ts");
const fs=require("node:fs");
global.FileReader=class {
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer(); this.onloadend()}
};
async function convert(){
 const target=__dirname+"/../assets/";
 const g=beanGeometry("bandit").clone();
 const {color,ink,position}=g.attributes;
 const red=new THREE.Color(0xe5483a), black=new THREE.Color(0x14101c);
 for(let i=0;i<position.count;i++){
   const c=ink.getX(i)?black:color.getW(i)===0.5?red:null;
   if(c)color.setXYZ(i,c.r,c.g,c.b);
   color.setW(i,1);
 }
 // Static bind pose. Strip skin and game-only flags after resolving team & outline.
 for(const key of Object.keys(g.attributes))if(!["position","color","normal"].includes(key))g.deleteAttribute(key);
 const mesh=new THREE.Mesh(mergeVertices(g,0.000001),new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));
 mesh.name="RedBandit";
 const bin=await new GLTFExporter().parseAsync(mesh,{binary:true});
 fs.writeFileSync(target+"bandit.glb",Buffer.from(bin));
 const parts=fortBuild(1,0,{x:0,z:-25}).parts.filter(p=>Math.abs(p.x)<3 && !p.hidden);
 fs.writeFileSync(target+"fort.json",JSON.stringify(parts,null,1)+"\n");
 console.log(position.count/3,g.boundingBox,parts.length,new Set(parts.map(p=>p.mat)));
}
convert();
