import type { Pose } from "../plan";
import { stage, bursts, type SetTime } from "./show";

type Play=(at:number,from:number,to:number,length:number,gain:number,wave?:OscillatorType)=>void;

export function bandSound(play:Play) {
  let last=-1,track=-1;
  return (eye:Pose,set:SetTime,radio=false)=>{
    const d=Math.hypot(eye.x-stage.x,eye.z-stage.z,eye.height);
    const local=Math.max(0,1-d/127)**2;
    const gain=radio ? Math.max(.72,local):local;
    if(!gain) {last=-1;return;}
    const step=Math.floor(set.beat*2);
    if(step===last && track===set.index) return;
    last=step;
    track=set.index;
    const song=set.track;
    const key=(n:number)=>song.root*2**(n/12);
    const bass=song.bass[Math.floor(step/8)%4];
    const note=key(song.keys[step%8]);
    // Play only the current eighth, never catch up a queue of missed notes.
    if(step%4===0 || step%8===5) play(0,174,42,.237,.13*gain);
    if(step%4===2) {
      play(0,265,120,.116,.046*gain,"triangle");
      play(0,2430,460,.08,.013*gain,"sawtooth");
    }
    if(step%2===0) play(0,key(bass)*.5,key(bass)*.5,.44,.082*gain,"triangle");
    if(step%2===1) play(0,5410,2110,.064,.012*gain,"square");
    if(step%4===1) {
      for(const n of [0,7,12]) play(0,key(bass+n),key(bass+n),.53,.029*gain,"triangle");
    }
    if(step%8!==6) play(0,note*.997,note,.33,.038*gain,"triangle");
    if(local>0 && set.burst && bursts.includes(step/4)) {
      play(.28,130,26,.78,.22*local);
      play(.31,470,46,.43,.049*local,"sawtooth");
    }
  };
}
