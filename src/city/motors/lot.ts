import { atStreetLevel } from "../paving";
import { motors, type Point, type Pose } from "../plan";
import { roadBodies, type Model } from "../fleet/specs";

export const entrance={x:motors.x,z:-237.5};
export const delivery={x:motors.x-33,z:-238,heading:-Math.PI/2};
const rowSpacing=6;
const lineup:Model[]=["mini","pickup","mustang","miata","bronco","camry","sienna","prius","carrera","runner"];
export const depth=rowSpacing*(Math.ceil(lineup.length/2)+1);
export const bar={x:entrance.x+7.5,z:entrance.z-depth+2};
const lotNumber=(i:number)=>String(i+1).padStart(2,"0");
export const exhibits=lineup.map((display,i)=>{
  const side=i%2 ? 1:-1;
  const spec=roadBodies[display];
  const angle=.48;
  const heading=side<0 ? angle : Math.PI-angle;
  const x=entrance.x+side*(2.42+spec.length/2*Math.cos(angle));
  const z=entrance.z-4.45-rowSpacing*Math.floor(i/2);
  return {display,x,z,heading,side,floor:.165,number:lotNumber(i)};
});
export const forecourt=(["integra","sierra"] as const).map((display,i)=>{
  // Leave an unobstructed diagonal path from the taxi stand to the doors.
  const side=i ? 1:-1;
  return {display,side,x:entrance.x+side*(i ? 8.1:8.97),z:entrance.z+4.8,
    heading:i ? Math.PI-.83:.83,floor:.229,number:lotNumber(exhibits.length+i)};
});
export const inventory=[...exhibits,...forecourt];
type Exhibit=typeof inventory[number];
export const placard=(car:Exhibit)=>({x:car.x-car.side*3.41,z:car.z-.3});

export function atMotors(p:Point) {
  return Math.abs(p.x-entrance.x)<16 && p.z>=entrance.z-depth-1 && p.z<=-224;
}

export function insideHall(p:Point) {
  return Math.abs(p.x-entrance.x)<12 && p.z>entrance.z-depth-.2 && p.z<=entrance.z;
}

export function toDoors(p:Point) {
  return Math.atan2(p.z-entrance.z+1.2,p.x-entrance.x);
}

// Use oriented footprints so the clear space at each angled bumper is
// walkable, and selecting a car and bumping into it agree on its location.
function distance(p:Point,car:Exhibit) {
  const dx=p.x-car.x,dz=p.z-car.z;
  const c=Math.cos(car.heading),s=Math.sin(car.heading);
  const {length,width}=roadBodies[car.display];
  const u=Math.max(0,Math.abs(c*dx+s*dz)-length/2);
  const v=Math.max(0,Math.abs(c*dz-s*dx)-width/2);
  return Math.hypot(u,v);
}

export function touchesDisplay(x:number,z:number,y:number,radius:number) {
  if(Math.abs(x-entrance.x)>13+radius || z>entrance.z+9+radius || z<entrance.z-depth-radius) return false;
  return inventory.some(car=>y<car.floor+roadBodies[car.display].height && distance({x,z},car)<radius);
}

export function testDriveAt(eye:Pose) {
  if(!atStreetLevel(eye.height) || !atMotors(eye)) return;
  const inside=insideHall(eye);
  if(inside && eye.z<bar.z+2.1 && Math.abs(eye.x-entrance.x)>3.8) return;
  if(!inside && (eye.z<=entrance.z || eye.z>entrance.z+11)) return;
  // Neither row owns the centreline. Turning toward a bay should select
  // that side even when the opposite bumper is slightly closer.
  const c=Math.cos(eye.heading),s=Math.sin(eye.heading);
  if(Math.abs(eye.x-entrance.x)<.32 && Math.abs(c)<.11) return;
  let best=Infinity, closest:Exhibit|undefined;
  for(const car of inside ? exhibits:forecourt) {
    const d=distance(eye,car);
    if(d>3.6) continue;
    const dx=eye.x-car.x,dz=eye.z-car.z;
    const facing=(dx*c+dz*s)/Math.max(.01,Math.hypot(dx,dz));
    if(facing<-.22 || (d>2.9 && facing<.79)) continue;
    const score=d-facing*2.6;
    if(score<best) {best=score;closest=car;}
  }
  return closest;
}
