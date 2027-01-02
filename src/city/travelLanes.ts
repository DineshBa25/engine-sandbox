import {assignedTrack,changeStart,turnSign, type Lane} from "./junctions";
import type {Motorist} from "./mobility";
import {travelWidth} from "./plan";

// The shortest block is 96 m. Leave the zebra behind before moving
// across, then straighten with room to queue at the next stop line.
export const changeLength=38, changeEnd=changeStart+changeLength;

export function outside(car:Motorist,next=car.next) {
  if(!car.lane.outer)return false;
  if(car.lane===car.cabStop)return true;
  const track=assignedTrack(car.lane,next);
  return track===undefined ? !!car.enteredOuter:track===car.lane.outer;
}
export function changeDirection(car:Motorist){
  if(!car.lane.outer || car.enteredOuter===undefined)return 0;
  return Number(outside(car))-Number(car.enteredOuter);
}
export const changeProgress=(distance:number)=>Math.max(0,Math.min(1,(distance-changeStart)/changeLength));
export const changeSlope=(direction:number,t:number)=>direction*travelWidth*6*t*(1-t)/changeLength;
export const changeOffset=(direction:number,t:number)=>direction*travelWidth*t*t*(3-2*t);
export const changeBend=(direction:number,t:number)=>direction*travelWidth*6*(1-2*t)/changeLength**2;

export function exitIsOuter(car:Motorist) {
  const sign=turnSign(car.lane,car.next);
  return !!car.next.outer && (sign ? sign>0:outside(car));
}

// Measure a vehicle in either oncoming lane. Include the whole lane
// change, so the gap cannot appear to open while it straddles the line.
export function lateralGap(lane:Pick<Lane,"offset"|"outer">,lateral:number) {
  return Math.max(0,lane.offset-lateral,lateral-(lane.outer??lane.offset));
}
