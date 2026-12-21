import { harbor, soundPier } from "../plan";
import { timeOfDay } from "../timeOfDay";

const {x}=soundPier;
export const desk={x,z:harbor-40};
export const audience={x,z:desk.z+1.66,heading:Math.PI/2,pitch:.217};
export const stage={x,z:harbor-68,floor:1.55};
export const stands=[
  {x:x-8,z:harbor-13,title:"BEAN BEAT",sub:"HONEY COLD BREW",color:"#b12e49"},
  {x:x+8,z:harbor-13,title:"BLUE FIN",sub:"GRILLED FISH   /   LIME",color:"#175972"},
  {x:x-8,z:harbor-28,title:"SUNDECK",sub:"LEMON   /   BASIL   /   ICE",color:"#995011"},
  {x:x+8,z:harbor-28,title:"SIDE B",sub:"VINYL   /   LOCAL PRESSINGS",color:"#443173"},
];
export const counter={x:stands[0].x,z:stands[0].z+1.75};

export const tracks=[
  {title:"Little Lights",root:110,bass:[0,5,9,7],keys:[12,16,19,23,21,19,16,14],color:"#3cf1cd"},
  {title:"Outbound",root:92.5,bass:[0,3,8,10],keys:[15,12,19,22,20,19,15,10],color:"#ff645d"},
  {title:"Salt Air",root:130.81,bass:[0,7,5,9],keys:[24,21,16,14,12,16,19,16],color:"#ffce55"},
];
export type Cue={start:number;track:number};
export function validCue(c:Cue,seconds:number) {
  return c && Number.isFinite(c.start) && c.start>=0 && c.start<=seconds &&
    Number.isInteger(c.track) && c.track>=0 && c.track<tracks.length;
}

export const period=32;
export const bursts=[2,4,6,7,8.5,9.5,11,11.5,12];
// 16 bars at 120 bpm. A cue restarts the band and brings the pyrotechnics
// in on the second bar, including during the daytime rehearsal.
export function setAt(seconds:number,cue?:Cue,night=timeOfDay()!=="Day") {
  const elapsed=seconds-(cue?.start??0);
  const set=Math.floor(elapsed/period);
  const index=(set+(cue?.track??0))%tracks.length;
  const local=elapsed-set*period;
  const track=tracks[index];
  return {track,index,local,beat:local*2,burst:night || (!!cue && set===0),
    next:(index+1)%tracks.length};
}

export function encore(seconds:number,previous?:Cue):Cue {
  return {start:seconds,track:setAt(seconds,previous).next};
}
export type SetTime=ReturnType<typeof setAt>;
