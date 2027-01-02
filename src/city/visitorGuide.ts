import type {VisitorRow} from "./architecture/pineLayout";
import type {Lane} from "./junctions";
import type {Driver,Guidance} from "./navigation";
import {airportEdge,airportCurb} from "./plan";

export const pullIn=20;

// Keep the turn onto Pine distinct from the short S-curve to the curb.
// The same curve appears on the dash and on the city map.
export function curbPath(lane:Lane,bay:{x:number;z:number},remaining=Infinity) {
  const from=lane.from.z+lane.dx*(lane.outer??lane.offset);
  const points=[];
  for(let i=0;i<=8;i++){
    const back=pullIn*(1-i/8);
    if(back<remaining)points.push({x:bay.x-back*lane.dx,
      z:from+(bay.z-from)*(.5-.5*Math.cos(Math.PI*i/8))});
  }
  return points;
}

export function atVisitorCurb(driver:Driver,run:VisitorRow,state:Guidance,through:boolean){
  const {side,stalls,lane}=run;
  const {length,width,offset}=driver.body??{length:4.8,width:1.9,offset:0};
  const c=Math.cos(driver.heading),s=Math.sin(driver.heading);
  // The pickup's rig origin is forward of the body centre. Test the
  // projected corners, including the tailgate when approaching at an angle.
  const x=driver.x+c*offset,z=driver.z+s*offset;
  const halfX=(Math.abs(c)*length+Math.abs(s)*width)/2;
  const halfZ=(Math.abs(s)*length+Math.abs(c)*width)/2;
  const bay=stalls.find(b=>(b.x-x)*side>=-(b.right-b.left)/2);
  // On the five-stop drive, passing the last space continues the trip.
  // A driver who picked parking on the map gets a legal return route.
  if(!bay){
    if(!through)return false;
    state.instruction="Arrived";
    state.points=[];
    state.next=state.metres=0;
    return true;
  }
  const ahead=(bay.x-x)*side,across=(bay.z-z)*side;
  const inset=(lane.outer ? (airportCurb-airportEdge)/2:1.32)-halfZ;
  const parallel=-c*side>0 && Math.abs(across)<=inset;
  const inside=parallel && x-halfX>=bay.left && x+halfX<=bay.right;
  state.street=undefined;
  if(inside && Math.abs(driver.speed??0)<.15){
    state.instruction="Arrived";
    state.points=[];
    state.next=state.metres=0;
    return true;
  }
  const point={x,z};
  const path=parallel ? []:curbPath(lane,bay,ahead);
  if(!parallel && lane.outer && ahead>pullIn+12 && (z-lane.from.z)*side<lane.outer-1)
    path.unshift({x:bay.x-side*(pullIn+12),z:lane.from.z+side*lane.outer});
  if(!path.length)path.push({x:bay.x,z:bay.z});
  state.points=[point,...path];
  state.metres=Math.round(Math.hypot(ahead,across));
  state.next=state.metres;
  if(inside){
    state.instruction="Stop here";
    state.next=0;
  }else if(parallel)state.instruction=ahead<0 ? "Back up":"Pull forward";
  else if(Math.abs(across)<.65 && Math.abs(ahead)<5){
    state.instruction="Straighten";
    state.next=0;
  }else state.instruction="Park right";
  return true;
}
