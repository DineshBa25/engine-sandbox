import {pathHeight,slope as glideAngle} from "./ils";
import {homeLeg} from "./homeCourse";
import {bay} from "../gannet";
import {knots} from "../flight";
import {clamp} from "./engines";
import type {Jet} from "./flight";

export const cruiseHeight=6000*.3048;
export const topOfDescent=46500,intercept=12000;
export const crossFuel=1800;

// Follow the coast out of Port Alder. The leg length comes from position,
// so a change of replay speed never advances the approach by itself.
export function crossing(s:Jet,sigma:number,steer:(heading:number)=>number){
  const home=s.returning ? homeLeg(s.x,s.z):undefined;
  const d=home ? home.d:s.z-bay.z;
  const interceptHeight=pathHeight(intercept,!s.returning);
  const slope=(cruiseHeight-interceptHeight)/(topOfDescent-intercept);
  const target=d<intercept ? pathHeight(d,!s.returning):Math.min(cruiseHeight,cruiseHeight-(topOfDescent-d)*slope);
  const descent=d<intercept ? glideAngle:d<topOfDescent ? Math.atan(slope):0;
  const path=clamp(-descent+(target-s.height)*.0019,-.07,.115);
  const interceptAngle=clamp(Math.atan((bay.x-s.x)/1200),-.45,.14);
  const lead=home ? Math.atan(s.speed*s.speed*home.curvature/9.80665):0;
  const bank=clamp(steer(home ? home.course:Math.PI/2+interceptAngle)+lead,-.414,.414);
  if(d<topOfDescent)s.leg="Descent";
  else if(s.height>cruiseHeight-20)s.leg="Cruise";
  // Start reducing thrust early. The clean airframe takes several miles
  // to lose speed at idle in the descent. Avoid skipping flap detents.
  if(d>30000){
    if(s.ias>168 && s.flaps===5 && s.height>305)s.flaps=1;
    if(s.ias>182 && s.flaps===1 && s.flapAngle===1)s.flaps=0;
  }else{
    if(d<=28800 && s.flaps===0 && s.ias<208)s.flaps=1;
    if(d<=23200 && s.flaps===1 && s.ias<189)s.flaps=5;
    if(d<=17200 && s.flaps===5 && s.ias<183)s.flaps=15;
    if(d<=13300){
      s.gearDown=true;
      if(s.flaps===15 && s.ias<173)s.flaps=25;
    }
    if(d<=10600 && s.flaps===25 && s.ias<159)s.flaps=30;
  }
  const ias=d>46000 ? s.height<775 ? 195:235 : d>31000 ? 194:d>21000 ? 178:d>15600 ? 166:d>10800 ? 151:137;
  return {path,bank,speed:ias/(knots*Math.sqrt(sigma))};
}
