import {clamp} from "./engines";
import {wheelbase} from "./taxi";
import type {Jet} from "./flight";

// Tread speed in m/s. Keep the extra distance a tire rolls (or loses
// to sliding) separate from the ground track used for taxi and pushback.
export const wheelSpin=()=>({speed:0,offset:0,slip:0});
type Spin=ReturnType<typeof wheelSpin>;

function step(w:Spin,dt:number,contact:boolean,distance:number,road:number,
  traction:number,retardation:number){
  const before=w.speed;
  if(contact){
    const slip=road-before;
    w.speed=before+clamp(slip,-traction*dt,traction*dt);
    // Let the scrub decay between audio updates. Ignore ordinary
    // acceleration at taxi speed and the inaudible tail.
    const tail=w.slip>.0001 ? w.slip*Math.exp(-dt/.069):0;
    w.slip=Math.max(slip-1,tail);
  }else{
    w.slip=0;
    if(before===0 && distance===0)return;
    const drag=.36+.000073*before*before;
    w.speed=Math.max(0,before-(drag+retardation)*dt);
  }
  w.offset+=(before+w.speed)*.5*dt-distance;
}

// Both sets of mains are braked on retraction. The unbraked nose tires
// keep turning until they meet the two rubber pads high in the well.
// Accelerations at the tread are estimates, including runway spin-up.
export function spinWheels(s:Jet,dt:number,ground:boolean,grip:number,roll:number,nose:number){
  if(!ground && !s.mainSpin.speed && !s.noseSpin.speed && !s.mainSpin.slip && !s.noseSpin.slip)return;
  const contact=ground && s.gear>=.98;
  const traction=340*clamp(grip,.1,1)**3;
  const braking=s.gearDown ? 0:49*clamp((1-s.gear)/.025);
  step(s.mainSpin,dt,contact,roll,s.speed,traction,braking);
  // The nose can be well clear of the pavement with both mains down.
  // Allow about 45 mm across the wheelbase for tire deflection.
  const down=contact && s.pitch<.003;
  const noseSpeed=down ? Math.hypot(s.speed,wheelbase*s.yawRate):0;
  step(s.noseSpin,dt,down,nose,noseSpeed,traction*1.42,s.gear===0 ? 126:0);
}
