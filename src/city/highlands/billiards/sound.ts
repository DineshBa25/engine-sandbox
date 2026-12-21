import {tableX,tableZ,type Match} from "./match";
import {upper} from "../floors";
import {groundAt,lodge} from "../route";
import type {Pose} from "../../plan";
export type Billiards=Match["shot"]["sound"];

type Tone=(at:number,a:number,b:number,len:number,gain:number,shape?:OscillatorType)=>void;

export function poolSounds(play:Tone){
  let last:Billiards|undefined;
  return (eye:Pose,sound?:Billiards)=>{
    if(!sound){last=undefined;return;}
    const d=Math.hypot(eye.x-lodge.x-tableX,eye.z-lodge.z-tableZ,
      (eye.height-groundAt(lodge.x,lodge.z)-upper)*2.6);
    if(d<10 && last){
      const g=Math.min(1,(10-d)/6);
      if(sound.stroke>last.stroke){
        play(0,720,211,.047,.116*g,"triangle");
        play(0,221,61,.095,.063*g);
      }
      for(let i=0;i<Math.min(5,sound.collision-last.collision);i++){
        const note=1117+(i*732+sound.collision*217)%808;
        play(.012*i,note,note*.69,.032,.056*g,"triangle");
        play(.012*i,note*.31,161,.039,.035*g);
      }
      if(sound.rail>last.rail)play(0,236,111,.072,.047*g,"triangle");
      if(sound.pocket>last.pocket){
        play(0,381,82,.113,.078*g,"triangle");
        play(.107,251,69,.113,.071*g);
      }
    }
    if(last)Object.assign(last,sound);else last={...sound};
  };
}
