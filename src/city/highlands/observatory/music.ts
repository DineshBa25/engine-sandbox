import type {Pose} from "../../plan";
import {observatory} from "./plan";
import {interval} from "./formations";

const score=[
  [50,57,62,66,69,74,73,69,50,57,66,69,76,74,69,66],
  [47,54,62,69,66,62,61,57,47,54,61,64,69,73,74,66],
  [43,55,62,66,71,78,74,71,43,55,62,71,78,81,78,74],
  [45,52,64,69,73,76,69,64,50,57,62,66,69,74,78,81],
];
type Tone=(at:number,a:number,b:number,len:number,gain:number,shape?:OscillatorType)=>void;
export function chimes(play:Tone){
  let previous=-1;
  return (p:Pose,elapsed?:number)=>{
    if(elapsed===undefined){previous=-1;return;}
    const bar=Math.floor(elapsed/interval);
    const beat=Math.floor(elapsed*2);
    if(previous===beat || !score[bar])return;
    previous=beat;
    const range=Math.hypot(p.x-observatory.x,p.z-observatory.z,(p.height-observatory.height)*4);
    if(range>16)return;
    const v=.054*Math.min(1,(16-range)/9);
    const note=440*2**((score[bar][beat%16]-69)/12);
    play(0,note,note,1.74,v);
    play(.016,note*2,note*2.003,.86,v*.292,"triangle");
    if(beat%4===0)play(0,note*.5,note*.5,2.26,v*.756);
  };
}
