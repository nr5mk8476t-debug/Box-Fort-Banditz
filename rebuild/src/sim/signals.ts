// The four avenues meet the inner ring. X and Z each get 12 s green,
// 2 s amber and 2 s clearance before traffic crosses in the other direction.
export const junctions = [[72,0],[-72,0],[0,72],[0,-72]] as const;
export const cycle = 32;
export function phase(seconds:number, eastWest:boolean) {
  const t = ((seconds + (eastWest ? 0 : 16)) % cycle + cycle) % cycle;
  return t < 12 ? 2 : t < 14 ? 1 : 0;
}
export function redAhead(x:number,z:number,yaw:number,tick:number) {
  const dx=Math.sin(yaw), dz=Math.cos(yaw), horizontal=Math.abs(dx)>.98;
  if(!horizontal && Math.abs(dz)<.98) return false;
  for(const [jx,jz] of junctions) {
    const along=(jx-x)*dx+(jz-z)*dz;
    if(along<7 || along>10.8 || Math.abs((jx-x)*dz-(jz-z)*dx)>3) continue;
    return phase(tick/60,horizontal)!==2;
  }
  return false;
}
// Only pavement-to-pavement links at a controlled intersection need a wait.
export function crossingWait(x:number,z:number,bx:number,bz:number,seconds:number,duration:number) {
  const horizontal=Math.abs(bx-x)>Math.abs(bz-z);
  for(const [jx,jz] of junctions){
    if(Math.abs((x+bx)/2-jx)>7 || Math.abs((z+bz)/2-jz)>7) continue;
    if(horizontal ? (x-jx)*(bx-jx)>=0 : (z-jz)*(bz-jz)>=0) continue;
    const t=(seconds+(horizontal?0:16))%cycle;
    return t+duration<=14 ? 0 : cycle-t;
  }
  return 0;
}
