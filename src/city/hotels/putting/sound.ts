import type {Round} from "./round";

type Tone=(at:number,a:number,b:number,seconds:number,gain:number,shape?:OscillatorType)=>void;
export function puttingSounds(play:Tone){
  let last:Round["sound"]|undefined;
  return (s?:Round["sound"])=>{
    if(!s || !last) {last=s && {...s};return;}
    if(s.putts!==last.putts){
      play(0,2150,814,.036,.076,"triangle");
      play(0,601,345,.094,.082);
    }
    if(s.rails!==last.rails)play(0,379,164,.064,.063,"triangle");
    if(s.drops!==last.drops){
      play(0,744,212,.133,.095,"triangle");
      play(.067,317,116,.136,.083);
      play(.158,1174,1174,.323,.044);
    }
    if(s.won!==last.won)for(const [i,n] of [523,659,784,988,1568].entries()){
      play(.42+.104*i,n,n,.58,.051);
    }
    Object.assign(last,s);
  };
}
