import type {Pose} from "../../plan";
import type {Pass} from "../access";
import type {Kit} from "../kit";
import {local} from "../sites";
import {gantry} from "./gantry";
import {hall} from "./hall";
import {cycle,duration,mid,phases,span} from "./plan";

export function autoWash(k:Kit) {
  const show=hall(k),move=gantry(k.root);
  let elapsed=0,active=false,finished=false;
  function reset(){
    active=finished=false;
    elapsed=0;
    move(0);
  }
  return (car:Pose,driver:Pass|undefined,dt:number,speed:number)=>{
    const {u,v}=local(k.g,car.x,car.z);
    const over=u-mid;
    if(!driver || Math.abs(car.height-k.root.position.y)>.28 || Math.abs(over)>span+1.5 || Math.abs(v)>2.63) {
      if(active || finished)reset();
      show(0);
      return;
    }
    const centred=Math.abs(v)<.72 && Math.abs(Math.cos(car.heading))<.157;
    const stopped=centred && Math.abs(over)<1 && Math.abs(speed)<.23;
    if(active && !stopped || finished && Math.abs(over)>span)reset();
    if(active) {
      elapsed+=dt;
      if(elapsed>=cycle) {
        active=false;
        finished=true;
        move(0);
      } else move(elapsed);
    }
    const phase=Math.floor(elapsed/duration);
    const canStart=stopped && !finished;
    show(finished ? 8:active ? 4+phase:canStart ? 3:centred && Math.abs(over)<1 ? 2:1);
    const ahead=over*Math.sin(car.heading);
    const hint=!centred ? "Align with blue strips":Math.abs(over)<1 ? "Stop on stripes":
      (ahead>0 ? "Forward ":"Reverse ")+Math.round(Math.abs(over))+" m";
    const label=finished ? "Waxed / Drive out":active ? phases[phase]+" / "+Math.ceil(cycle-elapsed)+" s":
      canStart ? "Auto wash / Free":hint;
    driver.wash={label,active,fraction:finished ? 1:elapsed/cycle};
    driver.detail=active ? "Cancel wash":canStart ? "Start wash":"";
    if(active)driver.take=reset;
    else if(canStart)driver.take=()=>{active=true;};
  };
}
