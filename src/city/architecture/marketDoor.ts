import { MathUtils } from "three";
import { marketFront,station } from "../fuel";
import type { Pose } from "../plan";

// In metres, relative to the meeting line of the two door leaves. The
// panels travel behind the fixed sidelights, clear of the exterior mullions.
export const doorTrack=marketFront+.173;
const travel=.973;

export function marketDoor() {
  let gap=0,speed=0,hold=0;
  let render:((gap:number)=>void)|undefined;
  function step(dt:number,person?:Pick<Pose,"x"|"z"|"height">) {
    if(!person && !hold && !gap)return;
    let presence=false;
    if(person && person.height>-.35 && person.height<1) {
      const x=Math.abs(person.x-station.x),z=Math.abs(person.z-doorTrack);
      // Two approach sensors plus a wider curtain across the threshold.
      presence=(x<1.42 && z<3.36) || (x<2.14 && z<.86);
    }
    if(presence)hold=2.4;
    const previous=gap;
    while(dt>0) {
      const tick=Math.min(dt,.025);
      dt-=tick;
      if(!presence)hold=Math.max(0,hold-tick);
      const opening=hold>0,remaining=opening ? travel-gap:gap;
      if(!remaining) {
        speed=0;
        continue;
      }
      const acceleration=2.8;
      const target=Math.min(opening ? .7:.43,Math.sqrt(2*acceleration*remaining));
      // Stop closing immediately if someone re-enters the doorway.
      if(opening && speed<0)speed=0;
      speed+=MathUtils.clamp((opening ? target:-target)-speed,-acceleration*tick,acceleration*tick);
      gap=MathUtils.clamp(gap+speed*tick,0,travel);
      if(gap===0 || gap===travel)speed=0;
    }
    if(gap!==previous)render?.(gap);
  }
  return {
    step,
    get gap(){return gap;},
    get speed(){return speed;},
    get opening(){return gap/travel;},
    connect(update:(gap:number)=>void){render=update;render(gap);},
  };
}
