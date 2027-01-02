import type { Resident } from "../people";
import type { Pose } from "../plan";
import type { Encounter } from "../sidewalks";
import { kiosk, lookout, callsigns, flightLine, type Track } from "./pattern";
import { stands } from "./traffic";

export function flightSchool(eye:Pose,time:number,tracks:Track[],appear:(p:Resident)=>void,say:(e:Encounter)=>void,arriving=false) {
  if(eye.x>79 || eye.x< -588 || eye.z>58 || eye.z< -247) return;
  const {x,z}=kiosk;
  appear({x,z,id:71001,facing:Math.PI*.5,walking:false,barista:true,drink:"ramp"});
  say({x,z:z+1.62,name:"Propeller Coffee",line:"A little cinnamon in your latte?",
    action:"Order latte",reply:"One cinnamon latte. The flight school practically runs on these.",cafe:"ramp"});
  for(const [i,stand] of stands.entries()) {
    if(i%3===1) continue;
    const side=i%2 ? 1:-1;
    appear({x:stand+side*.937,z:-97.88,id:71100+i,mechanic:true,walking:false,repairHeight:1.19,
      shirt:"#fcad19",facing:side>0 ? Math.PI:0});
    const move=(time+i*4)%16;
    const step=Math.min(5,move,Math.max(0,13-move));
    appear({x:stand-8.5,z:-99-step,id:71200+i,mechanic:true,walking:step>0 && step<5,
      shirt:"#ffe349",facing:step===5 ? Math.PI:move<8 ? -Math.PI/2:Math.PI/2});
    say({x:stand+side*1.25,z:-97.88,name:"Line crew",line:"Last check before we sign this one out.",
      action:"Ask about the wings",reply:i%2 ? "High wings keep the cabin cool and the ground in view.":
        "That little upward angle on the wings helps it roll back toward level."});
  }
  for(let i=0;i<14;i++) {
    const a=i*2*Math.PI/14+time*.055;
    // Leave the marked J1 crossing to the arriving passengers.
    const x=-276+(arriving ? 19:26)*Math.cos(a)-(arriving ? 5:0);
    if(arriving && Math.abs(x+271.5)<1.65)continue;
    appear({x,z:-118.33+1.683*Math.sin(a),id:71300+i,
      facing:Math.atan2(1.683*Math.cos(a),-26*Math.sin(a)),walking:true,coffee:i%3===1});
  }
  for(let i=0;i<6;i++) {
    const a=time*.038+i*1.047;
    appear({x:-59+13*Math.cos(a),z:-118+1.38*Math.sin(a),id:71400+i,
      facing:Math.atan2(1.38*Math.cos(a),-13*Math.sin(a)),walking:true,phone:i%3===2});
  }
  const target=tracks.reduce<Track|undefined>((a,b)=>!a || Math.hypot(b.x+35,b.z)<Math.hypot(a.x+35,a.z) ? b:a,undefined);
  if(!target) return;
  for(const [i,gap] of [2.3,3.55,5.18,6.4].entries()) {
    const x=lookout.x+gap,z=lookout.z-.19-i*.27;
    appear({x,z,id:71500+i,walking:false,facing:Math.atan2(target.z-z,target.x-x),coffee:i===1,phone:i===3,speaking:i===0});
    if(!i) say({x,z,name:"Rae / Flight school",line:callsigns[target.id].tail+" on "+target.phase.toLowerCase()+".",
      action:"Ask about the circuit",reply:target.id===flightLine.length ? "That's the Alder Air jet. Track it through the yellow scope.":
      target.missed ? "Someone's in the way. They'll climb out and try again.":
      "They touch down, add power and take off again. Watch through the yellow scope."});
  }
}
