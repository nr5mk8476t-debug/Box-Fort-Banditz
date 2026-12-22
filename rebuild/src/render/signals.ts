import { ROAD_DROP } from "../sim/city.js";
import * as THREE from "three";
import { junctions, phase } from "../sim/signals.js";

// Two instanced draws for all four intersections, including the zebra stripes.
export function installSignals(scene:THREE.Scene) {
  const body=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),192);
  const bulbs=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,7),new THREE.MeshBasicMaterial(),48);
  const transform=new THREE.Object3D(),color=new THREE.Color();
  let count=0,lens=0;
  function box(x:number,y:number,z:number,w:number,h:number,d:number,tint:string) {
    transform.position.set(x,y,-z);transform.scale.set(w,h,d);transform.updateMatrix();
    body.setMatrixAt(count,transform.matrix);body.setColorAt(count++,color.set(tint));
  }
  for(const [jx,jz] of junctions) for(const horizontal of [true,false]) for(const sign of [-1,1]){
    const dx=horizontal?sign:0,dz=horizontal?0:sign;
    const half=(horizontal?jz:jx)===0?4:3;
    const x=jx-dx*7.35+dz*(half+.55),z=jz-dz*7.35-dx*(half+.55);
    box(x,1.4,z,.14,2.8,.14,"#263143");
    box(x,2.85,z,dx?.38:.69,1.58,dz?.38:.69,"#141520");
    box(x,1,z,.17,.32,.17,"#ffc333");
    for(let k=0;k<3;k++){
      transform.position.set(x-dx*.21,3.34-.49*k,-z+dz*.21);
      transform.scale.setScalar(.194);transform.updateMatrix();bulbs.setMatrixAt(lens++,transform.matrix);
    }
    // White stop line on the approaching half only, behind the zebra.
    box(jx-dx*7+dz*half/2,-ROAD_DROP+.018,jz-dz*7-dx*half/2,dx?.22:half,.012,dz?.22:half,"#fff2d4");
    for(let k=-half+.5;k<half;k++)
      box(jx-dx*5.25+dz*k,-ROAD_DROP+.018,jz-dz*5.25-dx*k,dx?1.6:.48,.022,dz?1.6:.48,"#fff2d4");
  }
  body.count=count;scene.add(body,bulbs);
  let prev=-1;
  return (tick:number)=>{
    const sec=Math.floor(tick/60);
    if(prev===sec)return;
    prev=sec;
    for(let i=0;i<lens;i++){
      const on=phase(sec,i%12<6)===i%3;
      bulbs.setColorAt(i,color.set((on?["#ff3525","#ffbf22","#32ff89"]:["#501b22","#493622","#124035"])[i%3]));
    }
    bulbs.instanceColor!.needsUpdate=true;
  };
}
