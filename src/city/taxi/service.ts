import { lanes } from "../junctions";
import type { Motorist } from "../mobility";
import { itinerary, pullout, bays, type Itinerary } from "./routes";

export const fare=(m:number)=>"$"+(3+Math.round(m/100)*.25).toFixed(2);

export type Trip=Itinerary & {
  car:Motorist; index:number; phase:"boarding"|"moving"|"arrived";
};

export function dispatch(plan:Itinerary,id:number):Trip {
  const {from,path}=plan;
  const car:Motorist={
    id,lane:from.lane,next:path[1],distance:from.distance,x:from.x,z:from.z,heading:from.heading,
    speed:0,cruise:12,odometer:0,braking:true,wait:0,blockedByPlayer:false,admitted:false,
    responder:false,cab:true,cabStop:plan.to.lane,enteredOuter:!!from.lane.outer,
  };
  return {...plan,car,index:0,phase:"boarding"};
}

export function canMerge(trip:Trip,cars:Motorist[]) {
  const {lane,distance}=trip.car;
  return !cars.some(c=>c!==trip.car && c.lane===lane &&
    c.distance<distance+7 && c.distance>distance-8-c.speed*1.65);
}

// Ease between the parking strip and the travel lane with zero slope at
// either end. The wheels follow the derivative of the same curb path.
export function positionCab(trip:Trip) {
  const {car,from,to}=trip;
  const departing=car.lane===from.lane;
  const d=departing ? car.distance-from.distance : car.lane===to.lane ? to.distance-car.distance : Infinity;
  car.curbTurn=0;
  car.curbSignal=0;
  if(d>pullout) return;
  // Start from the actual lane track, including the end of a change
  // into the curb lane on the short approach to the dealership.
  const target=departing ? from:to;
  const a=(target.z-car.z)*car.lane.dx*.5, k=Math.PI/pullout;
  const offset=a*(1+Math.cos(k*d));
  const slope=a*k*Math.sin(k*d)*(departing ? -1:1);
  car.z+=car.lane.dx*offset;
  car.heading+=Math.atan(slope);
  car.curbTurn=-a*k*k*Math.cos(k*d)/(1+slope*slope)**1.5;
  car.curbSignal=departing ? -1:1;
  if (!departing && d<.001) {
    trip.phase="arrived";
    car.speed=car.curbSignal=car.curbTurn=0;
    car.braking=true;
  }
}

// Only an active ride adds a trailer to the normal six-float traffic records.
// Include the planned blocks so a flight tab can continue between broadcasts.
export function tripPacket(trip:Trip) {
  return [bays.indexOf(trip.from),bays.indexOf(trip.to),trip.index,Number(trip.phase!=="boarding"),
    ...trip.path.map(l=>lanes.indexOf(l))];
}

export function readTrip(data:Float32Array,id:number) {
  const [from,to,index,moving]=data;
  const path=Array.from(data.subarray(4),i=>lanes[i]);
  if(!bays[from] || !bays[to] || bays[from].name===bays[to].name || !path[index] || ![0,1].includes(moving) ||
     path[0]!==bays[from].lane || path[path.length-1]!==bays[to].lane ||
     path.some((lane,i)=>!lane || (i>0 && (lane.from!==path[i-1].to || lane.to===path[i-1].from)))) return;
  const trip=dispatch(itinerary(bays[from],bays[to],path),id);
  trip.index=index;
  if(moving) trip.phase="moving";
  return trip;
}
