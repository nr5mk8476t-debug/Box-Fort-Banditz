// Audio decisions independent of the browser and draw rate.
export const pickupNotes = [
  [392], [494,659], [523,659,784], [587,740,880,1175], [659,831,988,1319,1568]
] as const;

export function deadlineBeat(left:number) {
  if (left <= 0 || left > 30) return -1;
  // 120 bpm, double-time hats for the final ten seconds.
  return Math.floor((30-left)*4 + 1e-6);
}
export function depositCue(start:number, tick:number, duration:number, hz:number) {
  const n = Math.ceil(duration - (tick-start)/hz);
  return start > 0 && n >= 1 && n <= 3 ? n : 0;
}
export function enginePitch(speed:number,approach:number) {
  return (51 + 44*Math.min(1,Math.max(0,speed))) * (1+.055*Math.max(-1,Math.min(1,approach)));
}
export function bridgeVolume(saved:Partial<{sfxVolume:number;voiceVolume:number;ambienceVolume:number}>) {
  const effects = saved.sfxVolume ?? .8;
  return {voiceVolume:saved.voiceVolume ?? effects,ambienceVolume:saved.ambienceVolume ?? effects*.75};
}
