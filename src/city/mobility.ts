import { occupiedCrossing } from "./central";
import { approachOffset, assignedTrack, bayOffsetAt, bayProgress, baySlope, changeStart, compactBay, committedToApproach, crossingCenter, crossingDepth,
  crossings, junctions, lanes, mustStop, orchardJunction, ridgeJunction, signalColor, signalTime, stopBar, tangent, turnLead, turnLength,
  receivingOffset, turnRadius, turnShift, shiftLength, shiftProgress, shiftSlope, turnSign, usesBay, walkStart, type Junction, type Lane } from "./junctions";
import { canMerge, dispatch, positionCab, readTrip, tripPacket, type Trip } from "./taxi/service";
import { routeOptions, type Itinerary, type Rank } from "./taxi/routes";
import { destinations, localOffset, seeded, southInlet, type Point } from "./plan";
import {changeBend,changeDirection,changeEnd,changeOffset,changeProgress,changeSlope,exitIsOuter,lateralGap,outside} from "./travelLanes";
import { downhill, highwayGap, highwaySpeed, locateHighway, opposite, passSignal, trafficExits, trafficLanes, uphill } from "./highlands/highwayTraffic";
import { highwayOffset } from "./highlands/highway";
import { roadBodies, trafficBody as body } from "./fleet/specs";
import type { RoadUser } from "./fleet/footprint";
import { atCurb, dispatchLoop, dwell, loop, onward, stopGap, stopOn } from "./bus/line";
import { tireGrip, visibility, type WeatherFront } from "./weather/conditions";
import { crosswalks } from "./crosswalks";
import { zoneSpeed } from "./speedZones";
import { roadside } from "./roadside/dispatch";
import { couriers, type BicycleState } from "./cycling/dispatch";
import * as deliveries from "./cycling/orders";
import type { ParkingSpace } from "./fleet";

export type Motorist = Point & {
  id: number; lane: Lane; next: Lane; distance: number;
  cruise: number; speed: number; heading: number; odometer: number;
  braking: boolean; wait: number; blockedByPlayer: boolean; admitted: boolean;
  floor?:number; motion?:{pitch:number;roll:number;bend:number};
  staged?:boolean;
  enteredOuter?:boolean;
  responder:boolean;
  duty?:"responding"|"service";
  bus?:{elapsed:number};
  bike?:BicycleState;
  cab?:boolean; cabStop?:Lane; curbTurn?:number; curbSignal?:number;
};

const laneStart = tangent;
const clearOfStripes=crossingCenter+crossingDepth/2+.56;
const leftSeconds=5.5,crossSeconds=3.2;
// Transit already uses the low bits for doors, sprints and parcels.
// Keep the waiting position independent in the same six-float packet.
const transitWaiting=1<<20;
const outerEntry=1<<21;

// Right is positive; keep the signal active while queued and on the turn
// until the outgoing lane takes over. Vary the relay timing by vehicle.
export function turnSignal(car:Motorist,time:number) {
  const turnaround=car.motion && passSignal(car);
  const changing=car.distance<changeEnd && changeDirection(car);
  const signalAt=usesBay(car.lane,car.next) ? car.lane.leftBay!.entry+13:Math.max(36,car.speed*3.5);
  if (!turnaround && !car.curbSignal && !changing && car.lane.length-car.distance>signalAt) return 0;
  const turn=turnaround || car.curbSignal || changing || turnSign(car.lane,car.next);
  if(!turn) return 0;
  const phase=(time*(1.37+.027*(car.id%8))+car.id*.371)%1;
  return phase<.54 ? turn*(.01+phase/.54):0;
}

// Signed curvature of the lane in the intersection. Ease the steering
// linkages over the first and last metre instead of snapping at the tangent.
export function turnCurvature(car:Motorist) {
  const {lane,next,distance,curbTurn,bus,motion}=car;
  if(motion)return motion.bend;
  if(curbTurn) return curbTurn;
  if(lane.outer && distance>changeStart && distance<changeEnd){
    const t=changeProgress(distance),direction=changeDirection(car);
    return changeBend(direction,t)/(1+changeSlope(direction,t)**2)**1.5;
  }
  const sign=turnSign(lane,next);
  if (!sign) return 0;
  if(lane.leftBay && sign<0) {
    const shift=lane.pairedBay && !bus && lane.length-distance<stopBar;
    const progress=shift ? shiftProgress(lane.length-distance):bayProgress(lane,distance);
    if(progress>0 && progress<1) {
      const length=shift ? shiftLength:lane.leftBay.taper;
      const slope=shift ? shiftSlope(progress):baySlope(lane,progress);
      const bend=6*(shift ? turnShift:lane.offset)*(2*progress-1)/(length*length);
      return bend*Math.min(1,progress*length,(1-progress)*length)/(1+slope*slope)**1.5;
    }
  }
  const radius=turnRadius(lane,next,sign,!!bus);
  const t=distance-lane.length+tangent-turnLead(lane,next,sign,!!bus);
  return Math.max(0,Math.min(1,t,radius*Math.PI/2-t))*sign/radius;
}

// Distance along a lane includes an arc through its destination junction.
// Tangent-continuous paths keep the rear from sliding sideways on turns.
export function locate(car: Motorist) {
  const { lane, next, distance } = car;
  if(lane===uphill || lane===downhill && distance<=lane.length-tangent)return locateHighway(car);
  if(car.motion) {
    car.floor=0;
    car.motion=undefined;
  }
  const sign = turnSign(lane,next);
  car.heading = headings[lane.index];
  let u = distance, v = lane.offset;
  if(lane.outer){
    const direction=changeDirection(car),t=changeProgress(distance);
    if(car.enteredOuter??outside(car))v=lane.outer;
    v+=changeOffset(direction,t);
    car.heading+=Math.atan(changeSlope(direction,t));
  }
  if(lane.leftBay && sign<0) {
    const progress=bayProgress(lane,distance);
    v=bayOffsetAt(lane,progress);
    car.heading+=Math.atan(baySlope(lane,progress));
    if(lane.pairedBay && !car.bus && lane.length-distance<stopBar) {
      const t=shiftProgress(lane.length-distance);
      v-=turnShift*t*t*(3-2*t);
      car.heading+=Math.atan(shiftSlope(t));
    }
  }
  if (sign && distance>lane.length-tangent) {
    const start = lane.length-tangent+turnLead(lane,next,sign,!!car.bus);
    const arc = distance-start;
    if (arc>0) {
      const radius = turnRadius(lane,next,sign,!!car.bus);
      const angle = Math.min(Math.PI/2,arc/radius);
      car.heading += sign*angle;
      u = start+radius*Math.sin(angle);
      v += sign*(radius*(1-Math.cos(angle))+Math.max(0,arc-radius*Math.PI/2));
    }
  }
  car.x = lane.from.x+lane.dx*u-lane.dz*v;
  car.z = lane===downhill ? ridgeJunction.z+(lane.length-u):lane.from.z+lane.dz*u+lane.dx*v;
  if(car.bus) atCurb(car);
  if(car.bike?.drop) deliveries.pullOver(car.bike.drop,car);
}

function route(lane: Lane, seed: number, highway=false) {
  if(lane===uphill)return downhill;
  const options = (highway ? trafficExits(lane.to):lane.to.exits).filter(edge => edge.to !== lane.from);
  const through = options.find(edge => edge.dx === lane.dx && edge.dz === lane.dz);
  return through && seed < .56 ? through : options[Math.floor(seed*217)%options.length];
}

export function cityTraffic(parking:ParkingSpace[]=[],withTransit=false) {
  const random = seeded(119718);
  const cars: Motorist[] = [];
  const queues = trafficLanes.map(():Motorist[]=>[]);
  const counts=new Uint16Array(trafficLanes.length);
  // Body identity is fixed by ID. A dispatched taxi follows the regular
  // fleet in the live packet and uses the fallback during its trip.
  const halfLengths:number[]=[];
  const nose=(car:Motorist)=>halfLengths[car.id]??body(car).length*.5;
  // Leave turning room even for two short cars in the same queue.
  const spacing=(a:Motorist,b:Motorist)=>Math.max(6.1,nose(a)+nose(b)+1.75);
  const occupied = [...junctions,uphill.to].map(() => new Set<Motorist>());
  const pedestrians=crosswalks();
  const closed = new Set<Lane>();
  let stoppedAt: Point | undefined;
  let stationary = 0;
  function avoidParkedVehicle(driver:Point|undefined, dt:number) {
    if (!driver || !stoppedAt || Math.hypot(driver.x-stoppedAt.x,driver.z-stoppedAt.z)>2.8) {
      stationary=0;
      closed.clear();
      stoppedAt=driver && {x:driver.x,z:driver.z};
    } else if (stationary<4) {
      stationary+=dt;
      if (stationary<4) return;
      for (const lane of lanes) {
        const x=driver.x-lane.from.x,z=driver.z-lane.from.z;
        const u=x*lane.dx+z*lane.dz,v=z*lane.dx-x*lane.dz;
        // A stopped car in one of two lanes still leaves the other open.
        if (Math.abs(v-lane.offset)<2.37 && (!lane.outer || Math.abs(v-lane.outer)<2.37) &&
          u>0 && u<lane.length) closed.add(lane);
      }
    }
  }
  for (const lane of lanes) {
    const market = lane.from.z === -420 || lane.from.x === -490;
    const slots = market ? 3 : lane.busy ? 3 : 2;
    for (let i=0;i<slots;i++) {
      if (random() > (market ? .82 : lane.busy ? .51 : .32)) continue;
      const distance = 18+(i+.15+.7*random())*(lane.length-38)/slots;
      const cruise = (lane.busy ? 8 : 7)+random()*5.4;
      const car: Motorist = {
        lane, next:route(lane,random(),cars.length%53!==14), distance, cruise, id:cars.length,
        speed:0,
        odometer:0, heading:0, x:0, z:0, braking:false, wait:0, admitted:false, staged:false, blockedByPlayer:false,
        responder:cars.length%53===14
      };
      if(lane.outer)car.enteredOuter=turnSign(lane,car.next) ? outside(car):!!(car.id%2);
      car.speed=Math.min(cruise,zoneSpeed(lane,car.next,distance,nose(car)),
        Math.sqrt(7*Math.max(0,lane.length-distance-stopBar-nose(car))));
      locate(car);
      if (!destinations.some(p => Math.hypot(car.x-p.x,car.z-p.z)<10)) cars.push(car);
    }
  }

  const service=roadside(parking,cars);
  const buses=withTransit ? dispatchLoop(cars.length):[];
  for(const bus of buses) {
    locate(bus);
    cars.push(bus);
    for(const c of cars) {
      if(c===bus || c.lane!==bus.lane || Math.abs(c.distance-bus.distance)>=spacing(c,bus)) continue;
      c.distance=bus.distance+spacing(c,bus)*Math.sign(c.distance-bus.distance || 1);
      locate(c);
    }
  }
  const riders=withTransit ? couriers(cars):[];
  for(const rider of riders) {
    locate(rider);
    cars.push(rider);
  }
  // Stagger the first wave far enough apart for turns from Westview.
  // Keep every existing city, responder and transit ID stable.
  const ridgeRandom=seeded(3008);
  for(const lane of [uphill,downhill]) {
    for(let i=0;i<18;i++) {
      const fromCity=(i+(lane===uphill ? .22:.59)+.18*ridgeRandom())*lane.length/18;
      const car:Motorist={id:cars.length,lane,next:route(lane,ridgeRandom()),distance:lane===uphill ? fromCity:lane.length-fromCity,
        x:0,z:0,heading:0,speed:0,cruise:8+ridgeRandom()*4,odometer:0,braking:false,wait:0,
        admitted:false,blockedByPlayer:false,responder:false};
      locate(car);
      car.speed=highwaySpeed(car,nose(car));
      cars.push(car);
    }
  }
  for(const car of cars)halfLengths[car.id]=body(car).length*.5;
  const regularCount=cars.length;
  let trip:Trip|undefined;
  function endTrip() {
    if (!trip) return;
    occupied[trip.car.lane.to.index].delete(trip.car);
    cars.pop();
    trip=undefined;
  }
  function board(plan:Itinerary) {
    endTrip();
    trip=dispatch(plan,regularCount);
    cars.push(trip.car);
    return trip;
  }
  // A city frame can run two traffic ticks at one player pose. Retain the
  // last measured velocity across those ticks instead of alternating between
  // double speed and zero. Drop stale samples after a stop or relocation.
  let lastX=NaN,lastZ=NaN,still=0,vx=0,vz=0,ax=0,az=0;
  function driverMotion(driver:Point|undefined,dt:number) {
    const x=driver?.x??NaN,z=driver?.z??NaN;
    const dx=x-lastX,dz=z-lastZ;
    still+=dt;
    if(!driver || !(dx*dx+dz*dz<81) || still<=0) {
      vx=vz=ax=az=still=0;
    } else if(dx || dz) {
      const u=dx/still,v=dz/still;
      // Smooth the measured acceleration across repeated pose samples.
      // Bound the effect of an irregular frame or a fast direction change.
      const k=still/(still+.15);
      ax+=k*(Math.max(-4,Math.min(4,(u-vx)/still))-ax);
      az+=k*(Math.max(-4,Math.min(4,(v-vz)/still))-az);
      vx=u;
      vz=v;
      still=0;
    } else if(still>=.15)vx=vz=ax=az=still=0;
    lastX=x;
    lastZ=z;
  }

  function receivingLeader(car:Motorist) {
    const queue=queues[car.next.index];
    const last=queue[queue.length-1];
    // Only the booked route tells us the next turn before we cross.
    // Reserve both lanes for an unknown turn or an upcoming merge.
    if(!last || !car.next.outer || trip?.car!==car)return last;
    const outer=exitIsOuter(car);
    const following=trip.path[trip.index+2];
    const track=following ? assignedTrack(car.next,following):car.next.outer; // final stop is at the curb
    if(track!==undefined && (track===car.next.outer)!==outer)return last;
    for(let i=queue.length-1;i>=0;i--){
      const other=queue[i];
      if(other.lane!==car.next)continue;
      if(outside(other)===outer || changeDirection(other) && other.distance-nose(other)<changeEnd)return other;
    }
  }
  function exitOpen(car:Motorist) {
    const onward=queues[car.next.index];
    const last=onward[onward.length-1];
    if(!last)return true;
    if(!car.lane.to.signal)return last.distance>=laneStart+spacing(car,last)+2;
    // Reserve space beyond the far crosswalk for the entire stream.
    // Cars still in the intersection have yet to join the exit queue.
    let rear=last,available=last.distance;
    for(const ahead of occupied[car.lane.to.index]){
      if(ahead===car || ahead.next!==car.next)continue;
      available-=spacing(rear,ahead);
      rear=ahead;
    }
    return available-spacing(rear,car)-nose(car)>=clearOfStripes;
  }
  // The reverse of an outbound lane leads into this junction. Side roads
  // yield at the line. A left turn needs a gap across the opposing lane,
  // including on a permissive green. Reservations handle admitted traffic.
  function approaching(exit:Lane,driver:RoadUser|undefined,left:boolean,fromStop=0) {
    const seconds=fromStop || (left ? leftSeconds:crossSeconds);
    const line=left || fromStop ? 0:stopBar;
    for(const other of queues[reverse[exit.index]]) {
      if(other.admitted)continue;
      // Two opposed left turns must not wait for one another indefinitely.
      if(left && turnSign(other.lane,other.next)<0) {
        if(other.lane.leftBay || other.lane.outer)continue;
        break;
      }
      const gap=other.lane.length-other.distance-nose(other)-line;
      // A queue at the opposing stop bar has zero speed on the first
      // green tick. Let it start before granting a permissive left.
      if(left && other.lane.to.signal && gap<stopBar+1 && !other.blockedByPlayer && exitOpen(other))return true;
      if(other.speed>.5 && gap<seconds*other.speed)return true;
      if(fromStop && !other.blockedByPlayer && gap<seconds*Math.min(8,other.speed+2))return true;
      if(other.lane.outer)continue;
      break;
    }
    return !!driver && driverApproaching(exit,driver,left,fromStop);
  }
  function driverApproaching(exit:Pick<Lane,"from"|"length"|"dx"|"dz"|"offset"|"outer">,driver:RoadUser,left:boolean,fromStop=0) {
    const x=driver.x-exit.from.x,z=driver.z-exit.from.z;
    const along=x*exit.dx+z*exit.dz;
    if(along<(left ? -5:0) || along>exit.length)return false;
    const v=x*exit.dz-z*exit.dx;
    if((exit===uphill ? Math.abs(v-highwayOffset(driver.z)):lateralGap(exit,v))>2.25)return false;
    const closing=-vx*exit.dx-vz*exit.dz;
    if(along<stopBar)return true;
    if(closing<=.45)return false;
    // Westview crosses the wide painted median from a standing start.
    // Check the full crossing time from either end of Library Street.
    const ridge=exit.from===ridgeJunction && exit.dz!==0;
    if(!left && !ridge)return along-stopBar<crossSeconds*closing;
    const seconds=fromStop || (ridge ? 6.5:leftSeconds);
    const acceleration=Math.max(0,-ax*exit.dx-az*exit.dz);
    // Project the initial pull-away for 1.5 s, then coast through the
    // balance of the gap. A stationary vehicle can still be passed.
    const front=driver.footprint,launch=1.5;
    const travel=seconds*closing+launch*(seconds-launch/2)*acceleration;
    return along-(front ? front.radius-front.front:0)<travel;
  }
  // At the start of green the player, like the first through car in an AI
  // queue, can still be on the brake. Allow a short start-up interval for
  // a vehicle facing the junction with its nose near the opposing stop bar.
  function startingOnGreen(exit:Lane,driver:RoadUser,seconds:number) {
    const {from,dx,dz}=exit,body=driver.footprint;
    if(!from.signal || !body || body.c*dx+body.s*dz<.9)return false;
    // The first green follows the actual end of pedestrian clearance.
    // Use the same clock as the all-red hold at a fractional handoff.
    const elapsed=dx ? pedestrians.elapsed(from,seconds)+walkStart:signalTime(from,seconds)-17;
    if(elapsed<0 || elapsed>=3)return false;
    const x=driver.x+body.front*body.c-from.x,z=driver.z+body.front*body.s-from.z;
    const gap=x*dx+z*dz-body.radius-stopBar;
    return gap>=-3 && gap<=4.5 && lateralGap(exit,x*dz-z*dx)<1.5;
  }
  function yieldToTraffic(car:Motorist,driver:RoadUser|undefined,stop:boolean,seconds:number) {
    const {to,dx,dz}=car.lane;
    const left=turnSign(car.lane,car.next)<0;
    if(!left && !stop)return false;
    // A right turn into the curb lane joins only the near stream.
    // Check reserved paths separately in reserveJunctions.
    // The Westview approach also uses the longer gap for the highway.
    const fromStop=stop && to===ridgeJunction ? (left ? 7.5:6.5):0;
    if(left && driver && car.lane===marinaEnd && driverApproaching(orchardArm,driver,true))return true;
    for(const exit of trafficExits(to)) {
      if((fromStop || car.next.outer) && !left && exit===car.next)continue;
      if(stop && !!exit.dx!==!!dx && approaching(exit,driver,false,fromStop))return true;
      if(left && exit.dx===dx && exit.dz===dz &&
        (approaching(exit,driver,true) || driver && startingOnGreen(exit,driver,seconds)))return true;
    }
    return false;
  }

  // A driver can pull away after the left turn was reserved. Keep the
  // reservation, but check again until the turning vehicle must commit.
  function leftTurnGap(car:Motorist,driver:RoadUser,grip:number) {
    const {lane,next,distance}=car;
    const opposing=lane===marinaEnd ? orchardArm:throughExit[lane.index];
    if(!opposing || !driverApproaching(opposing,driver,true))return Infinity;
    const r=turnRadius(lane,next,-1,!!car.bus),half=nose(car);
    const offset=lane.pairedBay && !car.bus ? -turnShift:approachOffset(lane,-1);
    const space=offset+opposing.offset-body(car).width/2-(driver.footprint?.radius??1.2)-.45;
    // At arc distance s the front corner swings at most
    // s²/(2r) + half*s/r towards the opposing lane.
    const hold=Math.sqrt(half*half+2*r*Math.max(0,space))-half;
    const gap=lane.length-tangent+turnLead(lane,next,-1,!!car.bus)+hold-distance;
    if(gap<car.speed*car.speed/(2*5.4*grip))return Infinity;
    return Math.max(0,gap-.35);
  }

  // Only opposing left turns from paired median pockets follow separate
  // arcs. A bus needs the full center of the intersection.
  function canPassLeft(car:Motorist,other:Motorist) {
    return car.lane.pairedBay && !car.bus && !other.bus && turnSign(other.lane,other.next)<0;
  }
  // Each side independently yields to through traffic and right turns.
  function releaseTurn(car:Motorist,crossing:Set<Motorist>,seconds:number,driver?:RoadUser) {
    const {lane}=car;
    const opposing=throughExit[lane.index]!;
    if(!exitOpen(car))return;
    for(const other of crossing)if(other.lane.index===reverse[opposing.index] && !canPassLeft(car,other))return;
    if(signalColor(lane.to,!!lane.dx,seconds)==="green" && approaching(opposing,undefined,true))return;
    if(driver && driverApproaching(opposing,driver,true))return;
    car.staged=false;
  }

  // A vehicle clearing late can extend all-red. Reflect this on both
  // the roadside heads and the wet pavement, including after a handoff.
  const holds=new Set<number>();
  function signalHolds(seconds:number) {
    holds.clear();
    for(const node of crossings){
      if(pedestrians.held.has(node.index))holds.add(node.index);
      else for(const car of occupied[node.index]){
        if(signalColor(node,!!car.lane.dx,seconds)==="red")holds.add(node.index);
      }
    }
    return holds;
  }

  // From a side stop, the turn into the curb lane stays entirely on
  // the near half of the avenue. A left turn from the far side does not.
  function separateRightTurn(turn:Motorist,straight:Motorist) {
    return !!turn.next.outer && reverse[turn.next.index]===straight.lane.index &&
      straight.next===throughExit[straight.lane.index] && mustStop(turn.lane) && turnSign(turn.lane,turn.next)>0;
  }
  function reserveJunctions(seconds:number,driver:RoadUser|undefined,diverted:Lane|undefined,traction:number,walking?:Lane) {
    // Reserve the junction for the longest-waiting approach, but never
    // enter a blocked exit. Yellow is a stop unless already committed.
    for (const node of junctions) {
      if(node.signal && pedestrians.held.has(node.index)) continue;
      const crossing = occupied[node.index];
      if(node.signal)for(const car of crossing)if(car.staged)releaseTurn(car,crossing,seconds,driver);
      let first: Motorist | undefined,stage=false;
      const incoming=approaches[node.index];
      for(let j=0;j<incoming.length;j++) {
        const {lane,bay}=incoming[j];
        const approach=queues[lane.index];
        if(!approach.length) continue;
        let car:Motorist|undefined,leader:Motorist|undefined;
        for(let i=0;i<approach.length;i++) {
          const candidate=approach[i];
          if((lane.leftBay || lane.outer) && secondQueue(candidate)!==bay)continue;
          if(!candidate.admitted) {car=candidate;break;}
          leader=candidate;
        }
        if(!car)continue;
        // Ask for a clear through path at braking distance. At a signal
        // limit the request to two seconds of travel, inside the amber
        // interval. The green, pedestrian and exit checks still apply.
        const room=lane.length-car.distance-stopBar-nose(car);
        if(!node.signal && room>=0 && car.blockedByPlayer)continue;
        if(room>5 && (!(node.signal || priority[lane.index]) || car.next!==throughExit[lane.index] ||
           room>Math.min((node.signal ? 2:crossSeconds)*car.speed,1+car.speed**2/((car.bus || car.bike ? 4.6:7)*traction)) ||
           car.blockedByPlayer || car.next===diverted || closed.has(car.next)))continue;
        if (!lane.leftBay && !lane.outer && !car.bus && !car.cab && !car.duty && (car.next===diverted || closed.has(car.next) ||
            !car.bike?.chosen && car.wait>24 && queues[car.next.index].length>6)) {
          const options=node.exits.filter(edge=>edge.to!==lane.from && edge!==diverted && !closed.has(edge));
          if (options.length) car.next=options.reduce((a,b)=>queues[a.index].length<=queues[b.index].length?a:b);
        }
        if (node.signal && signalColor(node,!!car.lane.dx,seconds) !== "green") continue;
        // A walker can close just one arm of an unsignalized junction.
        // A turn into the occupied arm also needs a clear exit.
        if(walking && (reverse[lane.index]===walking.index || car.next===walking))continue;
        if(pedestrians.pier.occupied.size && (pedestrians.pier.occupied.has(trafficLanes[reverse[lane.index]]) ||
          pedestrians.pier.occupied.has(car.next)))continue;
        const stop=mustStop(car.lane);
        if(stop) {
          // Queue time alone is not a stop. Reach the painted line first.
          const gap=car.lane.length-car.distance-nose(car)-stopBar;
          if(gap>.08 || car.speed>.02 || car.wait<.85)continue;
        }
        const left=turnSign(lane,car.next)<0;
        const elapsed=node.signal && left ? signalTime(node,seconds)-(lane.dx ? 0:17):0;
        // A longer-waiting bus opposite needs the full turn. Give it
        // the same chance to request entry as the car across from it
        // once the through queues start, even if one exit was blocked.
        if(bay && lane.pairedBay && elapsed<3 && !car.bus && !car.duty) {
          const opposite=queues[reverse[throughExit[lane.index]!.index]];
          if(opposite.some(c=>c.bus && !c.admitted && !c.blockedByPlayer && c.wait>car.wait &&
            usesBay(c.lane,c.next) && c.lane.length-c.distance-stopBar-nose(c)<.1 && exitOpen(c)))continue;
        }
        // Let both through queues start. Only advance a stopped driver
        // with time to move beyond the stripes before the end of green.
        // Leave six seconds of green for a rider starting from rest and
        // seven for the longer bus to cross the stripes on wet pavement.
        const mayStage=elapsed>=3 && elapsed<(car.bus ? 5:car.bike ? 6:9) && room<.1 && car.speed<.3 &&
          !car.blockedByPlayer &&
          !(driver && (driverApproaching(throughExit[lane.index]!,driver,true) ||
            startingOnGreen(throughExit[lane.index]!,driver,seconds)));
        let yieldInside=yieldToTraffic(car,driver,stop,seconds);
        if(yieldInside && !mayStage)continue;
        if (leader && leader.distance-car.distance < spacing(car,leader)+.6) continue;
        // Opposing straight movements can run together. A stream on one
        // approach may follow its leader along the same curved path.
        let conflict = false;
        for (const other of crossing) {
          if(separateRightTurn(car,other) || separateRightTurn(other,car))continue;
          // Stagger parallel entries enough to leave a merge gap in
          // the receiving block before either driver changes lanes.
          if(lane.outer && other.lane===lane && other.next===car.next && other.distance-car.distance<spacing(car,other)){
            conflict=true;
            break;
          }
          if (other.lane===lane && (secondQueue(other)!==bay ||
              other.next===car.next && !other.staged && !yieldInside)) continue;
          if (other.lane.dx===-lane.dx && other.lane.dz===-lane.dz) {
            const opposingLeft=turnSign(other.lane,other.next)<0;
            if(left && canPassLeft(car,other))continue;
            if(!left && (!opposingLeft || other.staged))continue;
            if(mayStage && !opposingLeft){yieldInside=true;continue;}
          }
          conflict = true;
        }
        if (conflict) continue;
        if (!exitOpen(car)) continue;
        if (!first || (car.duty && !first.duty) ||
          (car.duty===first.duty && car.wait>first.wait)) {
          first=car;
          stage=yieldInside;
        }
      }
      if (first) {
        first.admitted=true;
        first.staged=stage;
        crossing.add(first);
      }
    }
  }

  function queueTraffic(diverted:Lane|undefined) {
    counts.fill(0);
    for (const car of cars) {
      if (trip && car===trip.car && trip.phase!=="moving") {
        if (trip.phase==="arrived" || !canMerge(trip,cars)) continue;
        trip.phase="moving";
      }
      // Resolve detours before the driver is committed to a marked lane.
      if((car.lane.leftBay || car.lane.outer) && !committedToApproach(car.lane,car.distance) && !car.bus &&
          !car.cab && !car.duty && !car.bike?.chosen && (car.next===diverted || closed.has(car.next))) {
        for(const exit of car.lane.to.exits) {
          if(exit.to===car.lane.from || exit===diverted || closed.has(exit))continue;
          car.next=exit;
          break;
        }
      }
      // Reuse the slots from the last tick. Each lane normally has zero
      // to three cars. Insert by distance, preserving arrival order on ties.
      const index=car.lane.index,queue=queues[index];
      let j=counts[index]++;
      while(j>0 && queue[j-1].distance<car.distance) { queue[j]=queue[j-1]; j--; }
      queue[j]=car;
    }
    for(let i=0;i<queues.length;i++) {
      if(counts[i]<queues[i].length)queues[i].length=counts[i];
    }
  }

  function playerGap(car:Motorist,x:number,z:number,walking:boolean,shape?:RoadUser["footprint"]) {
    const c=Math.cos(car.heading),s=Math.sin(car.heading);
    const along=c*x+s*z;
    let inFront=along>0,across=c*z-s*x;
    let halfWidth=walking ? 1.54:2.37;
    if(shape) {
      // Project the whole body into the follower's lane. A truck's
      // tail can still block it after its cab enters a driveway.
      const side=c*shape.s-s*shape.c,forward=c*shape.c+s*shape.s;
      const a=across+side*shape.front,b=across+side*shape.rear;
      across=a*b<=0 ? 0:Math.min(Math.abs(a),Math.abs(b));
      halfWidth=shape.radius+body(car).width/2+.16;
      inFront=along+Math.max(forward*shape.front,forward*shape.rear)>0;
    }
    // Look into the target lane before the front corner starts moving
    // sideways. A car level with us must clear the merge first.
    const {lane,next}=car;
    let merge=Infinity;
    if(lane.outer && car.distance<changeEnd && changeDirection(car)){
      const lateral=(car.z+z-lane.from.z)*lane.dx-(car.x+x-lane.from.x)*lane.dz;
      const forward=x*lane.dx+z*lane.dz;
      const clear=walking ? 1.25:6;
      if(Math.abs(lateral-(outside(car) ? lane.outer:lane.offset))<halfWidth && forward> -nose(car)-clear){
        merge=Math.max(0,changeStart-car.distance,forward-nose(car)-clear);
      }
    }
    if(!inFront || Math.abs(across)>=halfWidth)return merge;
    // Midway through a right turn the tangent points into the opposing
    // queue. The actual vehicle follows the arc. Its outer front corner
    // sweeps a larger radius than the center, then settles into the exit.
    // Only dismiss a vehicle wholly beyond that outer edge. Keep braking
    // for a trailer or turning nose that still projects into the path.
    if(!walking && car.admitted && turnSign(lane,next)>0){
      const lateral=(car.z+z-next.from.z)*next.dx-(car.x+x-next.from.x)*next.dz;
      const side=shape ? shape.s*next.dx-shape.c*next.dz:0;
      const reach=shape ? Math.max(side*shape.front,side*shape.rear)+shape.radius:1.2;
      const r=turnRadius(lane,next,1,!!car.bus);
      const outer=receivingOffset(next,1)+r-Math.hypot(r+body(car).width/2,nose(car));
      const closing=Math.max(0,vz*next.dx-vx*next.dz);
      if(lateral+reach+.16+.5*closing<outer)return Infinity;
    }
    return Math.min(merge,along-nose(car)-(walking ? 1.25:8.4));
  }

  function step(dt: number, seconds: number, driver?: RoadUser, walker?:Point, front?:WeatherFront) {
    const pace=front ? visibility(front.rain.value,front.fog.value):1;
    const grip=front ? tireGrip(front.wet.value):1;
    driverMotion(driver,dt);
    avoidParkedVehicle(driver,dt);
    service.step(dt,closed);
    const incident=service.call;
    const diverted=incident?.unit.duty==="service" ? incident.site.lane:undefined;
    queueTraffic(diverted);
    const clearing=(node:Junction)=>occupied[node.index].size>0 ||
      node.exits.some(exit=>{
        const q=queues[exit.index];
        const last=q[q.length-1];
        return !!last && last.distance-nose(last)<clearOfStripes;
      });
    pedestrians.step(dt,seconds,driver,walker,clearing);
    pedestrians.pier.step(dt,driver,walker,clearing,vx,vz);
    const walking=walker && occupiedCrossing(walker);
    reserveJunctions(seconds,driver,diverted,pace*grip,walking);

    for (const queue of queues) {
      let throughLeader: Motorist | undefined, bayLeader: Motorist | undefined;
      for (let j=0;j<queue.length;j++) {
        const car=queue[j];
        const { lane, next, distance } = car;
        const sign=turnSign(lane,next);
        const bay=sign<0 ? lane.leftBay:undefined;
        const second=lane.outer ? outside(car):!!bay;
        let ahead=second ? bayLeader:throughLeader;
        const adjacent=second ? throughLeader:bayLeader;
        // Until its rear clears the taper, a car in either queue can
        // still occupy the common lane. Beyond that point allow passing.
        if(adjacent?.lane===lane && (lane.outer ?
          adjacent.distance-nose(adjacent)<changeEnd && (changeDirection(car) || changeDirection(adjacent)):
          lane.length-adjacent.distance+nose(adjacent)>stopBar+lane.leftBay!.storage) &&
          (ahead?.lane!==lane || adjacent.distance<ahead.distance))ahead=adjacent;
        const remaining = lane.length-distance;
        const onRidge=lane===uphill || lane===downhill;
        const through=car.admitted || lane===uphill;
        let gap = through ? Infinity : remaining-stopBar-nose(car);
        // A rider needs a short straight push-off to get both hands back
        // on the grips before the front wheel starts steering.
        if(car.staged)gap=remaining-tangent+turnLead(lane,next,sign,!!car.bus)-(car.bike ? .85:0);
        if(car.bus) gap=Math.min(gap,stopGap(car,dt));
        if(car.bike?.drop) gap=Math.min(gap,deliveries.stopGap(car.bike.drop,car,dt));
        if (incident?.unit===car && lane===incident.site.lane) gap=Math.min(gap,incident.site.stop-distance);
        if (trip && car===trip.car && lane===trip.to.lane) gap=Math.min(gap,trip.to.distance-distance);
        if (ahead?.lane===lane) gap = Math.min(gap,ahead.distance-distance-spacing(car,ahead));
        if (through) {
          const leader=receivingLeader(car);
          const toExit=remaining-tangent+turnLength(lane,next,!!car.bus);
          if (leader?.lane===next) gap = Math.min(gap,toExit+leader.distance-laneStart-spacing(car,leader));
          if (ahead?.lane===next) gap = Math.min(gap,toExit+ahead.distance-laneStart-spacing(car,ahead));
          // Keep the stagger reserved at entry. A faster car can catch
          // the other lane before either driver knows the next turn.
          // A leader that crossed this tick is still in the old queue.
          if (lane.outer && adjacent) {
            if (adjacent.lane===lane && adjacent.admitted && adjacent.next===next)
              gap=Math.min(gap,adjacent.distance-distance-spacing(car,adjacent));
            else if (adjacent.lane===next)
              gap=Math.min(gap,toExit+adjacent.distance-laneStart-spacing(car,adjacent));
          }
        }
        car.blockedByPlayer=false;
        if(walking && car.admitted && (reverse[lane.index]===walking.index || next===walking)){
          // A person can enter after the driver has reserved a route.
          // Prefer the approach line while the near crossing is clear.
          const front=remaining-nose(car);
          if(front>=crossingCenter+crossingDepth/2)gap=Math.min(gap,Math.max(0,front-stopBar));
          else if(next===walking){
            // The entrance may already be behind us. Follow the same
            // turn arc as the wheels to the inner edge of the exit
            // crossing. Yield there before the walker reaches our lane.
            // A nose already over the stripes still uses playerGap.
            const exit=front-tangent+turnLength(lane,next,!!car.bus)-laneStart;
            const stripe=exit+crossingCenter-crossingDepth/2;
            if(stripe>=0)gap=Math.min(gap,Math.max(0,stripe-1.25));
          }
        }
        if(driver && car.admitted && sign<0 && remaining>0) {
          const room=leftTurnGap(car,driver,grip);
          if(room<gap) {
            gap=room;
            car.blockedByPlayer=true;
          }
        }
        for(let i=0;i<(walker ? 2:1);i++) {
          const target=i ? walker:driver;
          if(!target) continue;
          const x=target.x-car.x,z=target.z-car.z;
          const range=onRidge ? 80:34;
          if(Math.abs(x)>range || Math.abs(z)>range)continue;
          const space=onRidge && car.motion && target.z>ridgeJunction.z+tangent ?
            highwayGap(car,target,i ? 1.54:(driver?.footprint?.radius??1.2)+body(car).width/2+.16)
              -nose(car)-(i ? 1.25:5.8):
            playerGap(car,x,z,!!i,i ? undefined:driver?.footprint);
          if(space<gap) {
            gap=space;
            car.blockedByPlayer=true;
          }
        }
        // A tighter entrance to a two-way side street calls for less
        // speed. Hold lateral acceleration near 3 m/s² on these turns
        // and use a lower ceiling for standing passengers on the bus.
        let curveSpeed2=26;
        if(sign && car.bus)curveSpeed2=1.85*turnRadius(lane,next,sign,true);
        else if(sign>0 && (lane.outer || next.outer))curveSpeed2=3*turnRadius(lane,next,sign);
        else if(sign<0 && !lane.to.signal && lane.to.exits.length===3)
          curveSpeed2=Math.min(curveSpeed2,3*turnRadius(lane,next,sign));
        let corner = sign ? Math.sqrt(grip*(curveSpeed2+7*Math.max(0,remaining-tangent))) : Infinity;
        if(bay && (bay===compactBay || car.bus) && remaining>stopBar+bay.storage) {
          // Peak curvature of the cubic occurs at either end. Brake
          // before the dotted opening, then hold speed until straight.
          const radius=bay.taper*bay.taper/(6*lane.offset);
          const before=Math.max(0,remaining-bay.entry);
          corner=Math.min(corner,Math.sqrt(grip*((car.bus ? 1.85:2.5)*radius+3*before)));
        }
        // Start slowing sooner in poor visibility. The hard gap cap still
        // applies when a pedestrian steps out or another vehicle cuts in.
        const boost=car.bike?.sprint ? 1.48:car.duty==="responding" ? 1.24:1;
        const limit=onRidge ? highwaySpeed(car,nose(car),grip,pace):
          Math.min(car.cruise*pace*boost,car.duty==="responding" || car.bike ? Infinity:zoneSpeed(lane,next,distance,nose(car),grip,pace));
        const target = Math.min(limit,corner,Math.sqrt((car.bus || car.bike ? 4.6:7)*pace*grip*Math.max(0,gap)));
        const acceleration=car.bus ? 1.65:car.bike ? 1.36*boost:2.8;
        const speed = Math.min(Math.max(0,gap)/dt,Math.max(car.speed-5.4*grip*dt,Math.min(target,car.speed+acceleration*grip*dt)));
        car.braking = speed < car.speed-.05 || speed<.3;
        car.wait = speed<.3 ? car.wait+dt : 0;
        car.speed=speed;
        const travel = speed*dt;
        // Distance on the approach is measured along the street axis.
        // Project wheel travel at the midpoint instead of gaining speed
        // whenever a driver crosses into the left-turn lane.
        if(lane.outer && distance+travel>changeStart && distance<changeEnd){
          const slope=changeSlope(changeDirection(car),changeProgress(distance+travel*.5));
          car.distance+=travel/Math.sqrt(1+slope*slope);
        } else if(bay && remaining<=bay.entry+travel && remaining>=stopBar+bay.storage) {
          const slope=baySlope(lane,bayProgress(lane,distance+travel*.5));
          car.distance+=travel/Math.sqrt(1+slope*slope);
        } else if(bay && lane.pairedBay && !car.bus && remaining<=stopBar+travel && remaining>=stopBar-shiftLength) {
          const slope=shiftSlope(shiftProgress(remaining-travel*.5));
          car.distance+=travel/Math.sqrt(1+slope*slope);
        } else car.distance+=travel;
        car.odometer+=travel;
        // A through car can reserve at braking distance, then stop
        // behind the player before it reaches the stop line. Give up
        // that early claim so the marked crossing can open. Never free
        // the intersection under a vehicle that has entered it.
        if(car.admitted && car.blockedByPlayer && !lane.to.signal && !sign && !onRidge &&
           speed<.02 && car.wait>=.35 && lane.length-car.distance>=stopBar+nose(car)){
          occupied[lane.to.index].delete(car);
          car.admitted=false;
        }
        const crossed = car.distance>lane.length-tangent ? car.distance-(lane.length-tangent+turnLength(lane,next,!!car.bus)):-1;
        if (crossed>=0) {
          occupied[lane.to.index].delete(car);
          car.admitted=false;
          car.staged=false;
          car.distance=laneStart+crossed;
          car.enteredOuter=exitIsOuter(car);
          car.lane=next;
          if(car.bike) car.bike.chosen=false;
          if(car.bus) {
            car.bus.elapsed=0;
            car.next=onward(next);
          } else if(trip && car===trip.car) {
            trip.index++;
            car.next=trip.path[trip.index+1] ?? route(next,0);
          } else car.next=route(next,random(),!car.bike && !car.responder);
        }
        locate(car);
        if (trip && car===trip.car) positionCab(trip);
        if(second)bayLeader=car;
        else throughLeader=car;
      }
    }
  }

  // The active vehicle may be restored at an arbitrary saved location.
  // Move any conflicting spawn to a clear stretch before showing the scene.
  function clearSpawn(p: Point) {
    for (const car of cars) {
      if (car.cab || Math.hypot(car.x-p.x,car.z-p.z)>6.5) continue;
      if (car.admitted) occupied[car.lane.to.index].delete(car);
      for (const lane of car.bus ? loop:lanes) {
        if(car.bus && stopOn(lane)) continue;
        if (Math.hypot(lane.from.x-p.x,lane.from.z-p.z)<100 ||
            cars.some(other => other.lane===lane && Math.abs(other.distance-36)<spacing(car,other))) continue;
        car.lane=lane;
        car.enteredOuter=false;
        if(car.bike) {
          car.bike.chosen=false;
          car.bike.drop=undefined;
        }
        if(car.bus) car.bus.elapsed=0;
        car.next=car.bus ? onward(lane):route(lane,random());
        car.admitted=false;
        car.staged=false;
        car.distance=36;
        car.speed=0;
        locate(car);
        break;
      }
    }
  }
  // The driving tab owns right-of-way decisions when both simulators are open.
  // Ship lane coordinates rather than Three.js transforms so the flight view
  // can run the same traffic through a missed packet or closed tab.
  function snapshot() {
    const extra=trip ? tripPacket(trip):[];
    const data=new Float32Array(cars.length*6+extra.length);
    data.set(extra,cars.length*6);
    for (const c of cars) {
      const i=c.id*6;
      data[i]=laneIndex.get(c.lane)!;
      data[i+1]=laneIndex.get(c.next)!;
      data[i+2]=c.distance;
      data[i+3]=c.speed;
      data[i+4]=c.odometer;
      // Extra bits belong to a fixed type by ID; a bicycle never has doors.
      const mode=c.bus ? Math.round(c.bus.elapsed*1000):c.bike ? deliveries.mode(c.bike):Number(!!c.staged);
      data[i+5]=Number(c.admitted)+2*Number(c.braking)+4*mode+((c.bike || c.bus) && c.staged ? transitWaiting:0)
        +(c.lane.outer && (c.enteredOuter??outside(c)) ? outerEntry:0);
    }
    return data;
  }
  function restore(data:Float32Array) {
    if (!(data instanceof Float32Array) || data.length<regularCount*6) return false;
    const hasTrip=data.length>regularCount*6;
    const end=(regularCount+Number(hasTrip))*6;
    const remote=hasTrip ? readTrip(data.subarray(end),regularCount):undefined;
    if(hasTrip && (!remote || remote.path[remote.index]!==lanes[data[end-6]] ||
      (remote.index<remote.path.length-1 && remote.path[remote.index+1]!==lanes[data[end-5]]))) return false;
    for (let i=0;i<end;i+=6) {
      const lane=trafficLanes[data[i]],next=trafficLanes[data[i+1]];
      if (!lane || !next || lane.to!==next.from || !Number.isFinite(data[i+2]+data[i+3]+data[i+4])) return false;
      const c=cars[i/6];
      if((c?.responder || c?.bike || c?.bus) && (lane.index>=lanes.length || next.index>=lanes.length))return false;
      if(c?.bike || c?.bus) {
        const value=data[i+5]-(lane.outer && (data[i+5]&outerEntry) ? outerEntry:0);
        const holding=value>=transitWaiting;
        const flags=value-(holding ? transitWaiting:0);
        if(holding && (!(flags&1) || !lane.to.signal || turnSign(lane,next)>=0))return false;
        if(c.bike && (lane.from===next.to || !deliveries.validMode(flags,lane)))return false;
        if(c.bus && (!loop.includes(lane) || next!==onward(lane) ||
          !Number.isInteger(flags) || flags<0 || flags>dwell*4000+3))return false;
      }
    }
    endTrip();
    if(remote) {trip=remote;cars.push(remote.car);}
    for (const set of occupied) set.clear();
    for (const c of cars) {
      const i=c.id*6;
      c.lane=trafficLanes[data[i]];
      c.next=trafficLanes[data[i+1]];
      c.distance=data[i+2];
      c.speed=data[i+3];
      c.odometer=data[i+4];
      c.enteredOuter=!!(data[i+5]&outerEntry);
      c.admitted=!!(data[i+5]&1);
      c.braking=!!(data[i+5]&2);
      c.staged=c.admitted && !!(data[i+5]&(c.bike || c.bus ? transitWaiting:4)) &&
        c.lane.to.signal && turnSign(c.lane,c.next)<0;
      if(c.bike) deliveries.readMode(data[i+5]&~(transitWaiting|outerEntry),c.bike);
      if(c.bus) c.bus.elapsed=((data[i+5]&~(transitWaiting|outerEntry))>>2)/1000;
      if (c.admitted) occupied[c.lane.to.index].add(c);
      locate(c);
      if (trip && c===trip.car) positionCab(trip);
    }
    return true;
  }
  return { cars, buses, riders, step, clearSpawn, snapshot, restore, board, endTrip, pedestrians, signalHolds, service,
    options:(from:Rank)=>routeOptions(from,closed), get trip(){return trip;} };
}

const laneIndex = new Map(trafficLanes.map((lane,i)=>[lane,i]));
const headings=trafficLanes.map(lane=>Math.atan2(lane.dz,lane.dx));
const reverse = trafficLanes.map(lane => opposite(lane).index);
const throughExit=trafficLanes.map(lane=>trafficExits(lane.to).find(e=>e.dx===lane.dx && e.dz===lane.dz));
// Use the straight portion of the private drive for both left-turn
// sight checks without adding a dead end to the AI routing graph.
const marinaEnd=opposite(orchardJunction.exits.find(e=>e.dx===-1)!);
const orchardArm={from:orchardJunction,dx:1,dz:0,offset:localOffset,length:southInlet.north-orchardJunction.x};
const priority=trafficLanes.map(lane=>!mustStop(lane) && trafficExits(lane.to).some(e=>mustStop(opposite(e))));
const secondQueue=(car:Motorist)=>car.lane.outer ? outside(car):usesBay(car.lane,car.next);
const approaches=junctions.map(node=>trafficExits(node).flatMap(exit=>{
  const lane=opposite(exit);
  return lane.leftBay || lane.outer ? [{lane,bay:false},{lane,bay:true}] : [{lane,bay:false}];
}));

export function touchesCar(car: Motorist | Rank, x: number, z: number, radius: number, height=0) {
  const spec="id" in car ? body(car):roadBodies.prius;
  const above=height-("floor" in car ? car.floor??0:0);
  if(above>spec.height || above< -1.4) return false;
  const dx=x-car.x, dz=z-car.z;
  const c=Math.cos(car.heading), s=Math.sin(car.heading);
  const u=Math.max(0,Math.abs(dx*c+dz*s)-spec.length*.5);
  const v=Math.max(0,Math.abs(dz*c-dx*s)-spec.width*.5);
  return u*u+v*v < radius*radius;
}
