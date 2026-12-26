import { junctions, lanes, mustStop, signalColor, stopBar, tangent, turnLead, turnLength, turnRadius, turnSign, type Lane } from "./junctions";
import { canMerge, dispatch, positionCab, readTrip, tripPacket, type Trip } from "./taxi/service";
import { routeOptions, type Itinerary, type Rank } from "./taxi/routes";
import { destinations, seeded, type Point } from "./plan";
import { roadBodies, trafficBody as body } from "./fleet/specs";
import { atCurb, dispatchLoop, dwell, loop, onward, stopGap, stopOn } from "./bus/line";
import { tireGrip, visibility, type WeatherFront } from "./weather/conditions";
import { crosswalks } from "./crosswalks";
import { roadside } from "./roadside/dispatch";
import { couriers, type BicycleState } from "./cycling/dispatch";
import * as deliveries from "./cycling/orders";
import type { ParkingSpace } from "./fleet";

export type Motorist = Point & {
  id: number; lane: Lane; next: Lane; distance: number;
  cruise: number; speed: number; heading: number; odometer: number;
  braking: boolean; wait: number; blockedByPlayer: boolean; admitted: boolean;
  responder:boolean;
  duty?:"responding"|"service";
  bus?:{elapsed:number};
  bike?:BicycleState;
  cab?:boolean; curbTurn?:number; curbSignal?:number;
};

const nose=(car:Motorist)=>body(car).length*.5;
// Leave turning room even for two short cars in the same queue.
const spacing=(a:Motorist,b:Motorist)=>Math.max(6.1,nose(a)+nose(b)+1.75);
const laneStart = tangent;

// Right is positive; keep the signal active while queued and on the turn
// until the outgoing lane takes over. Vary the relay timing by vehicle.
export function turnSignal(car:Motorist,time:number) {
  if (!car.curbSignal && car.lane.length-car.distance>Math.max(36,car.speed*3.5)) return 0;
  const turn=car.curbSignal || turnSign(car.lane,car.next);
  if(!turn) return 0;
  const phase=(time*(1.37+.027*(car.id%8))+car.id*.371)%1;
  return phase<.54 ? turn*(.01+phase/.54):0;
}

// Signed curvature of the lane in the intersection. Ease the steering
// linkages over the first and last metre instead of snapping at the tangent.
export function turnCurvature({lane,next,distance,curbTurn}:Motorist) {
  if(curbTurn) return curbTurn;
  const sign=turnSign(lane,next);
  if (!sign) return 0;
  const radius=turnRadius(lane,next,sign);
  const t=distance-lane.length+tangent-turnLead(lane,next,sign);
  return Math.max(0,Math.min(1,t,radius*Math.PI/2-t))*sign/radius;
}

// Distance along a lane includes an arc through its destination junction.
// Tangent-continuous paths keep the rear from sliding sideways on turns.
export function locate(car: Motorist) {
  const { lane, next, distance } = car;
  const sign = turnSign(lane,next);
  car.heading = Math.atan2(lane.dz,lane.dx);
  let u = distance, v = lane.offset;
  if (sign && distance>lane.length-tangent) {
    const start = lane.length-tangent+turnLead(lane,next,sign);
    const arc = distance-start;
    if (arc>0) {
      const radius = turnRadius(lane,next,sign);
      const angle = Math.min(Math.PI/2,arc/radius);
      car.heading += sign*angle;
      u = start+radius*Math.sin(angle);
      v += sign*(radius*(1-Math.cos(angle))+Math.max(0,arc-radius*Math.PI/2));
    }
  }
  car.x = lane.from.x+lane.dx*u-lane.dz*v;
  car.z = lane.from.z+lane.dz*u+lane.dx*v;
  if(car.bus) atCurb(car);
  if(car.bike?.drop) deliveries.pullOver(car.bike.drop,car);
}

function route(lane: Lane, seed: number) {
  const options = lane.to.exits.filter(edge => edge.to !== lane.from);
  const through = options.find(edge => edge.dx === lane.dx && edge.dz === lane.dz);
  return through && seed < .56 ? through : options[Math.floor(seed*217)%options.length];
}

export function cityTraffic(parking:ParkingSpace[]=[],withTransit=false) {
  const random = seeded(119718);
  const cars: Motorist[] = [];
  const queues = lanes.map(():Motorist[]=>[]);
  const occupied = junctions.map(() => new Set<Motorist>());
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
        if (Math.abs(v-lane.offset)<2.37 && u>0 && u<lane.length) closed.add(lane);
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
        lane, next:route(lane,random()), distance, cruise, id:cars.length,
        speed:0,
        odometer:0, heading:0, x:0, z:0, braking:false, wait:0, admitted:false, blockedByPlayer:false,
        responder:cars.length%53===14
      };
      car.speed=Math.min(cruise,Math.sqrt(7*Math.max(0,lane.length-distance-stopBar-nose(car))));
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
  let lastX=NaN,lastZ=NaN,still=0,vx=0,vz=0;
  function driverMotion(driver:Point|undefined,dt:number) {
    const x=driver?.x??NaN,z=driver?.z??NaN;
    const dx=x-lastX,dz=z-lastZ;
    still+=dt;
    if(!driver || !(dx*dx+dz*dz<81) || still<=0) {
      vx=vz=still=0;
    } else if(dx || dz) {
      vx=dx/still;
      vz=dz/still;
      still=0;
    } else if(still>=.15)vx=vz=still=0;
    lastX=x;
    lastZ=z;
  }

  // The reverse of an outbound lane leads into this junction. Side roads
  // yield at the line. A left turn needs a gap across the opposing lane,
  // including on a permissive green. Reservations handle admitted traffic.
  function approaching(exit:Lane,driver:Point|undefined,left:boolean) {
    const seconds=left ? 5.5:3.2;
    const line=left ? 0:stopBar;
    for(const other of queues[reverse[exit.index]]) {
      if(other.admitted)continue;
      // Two opposed left turns must not wait for one another indefinitely.
      if(left && turnSign(other.lane,other.next)<0)break;
      const gap=other.lane.length-other.distance-nose(other)-line;
      if(other.speed>.5 && gap<seconds*other.speed)return true;
      break;
    }
    if(!driver)return false;
    const x=driver.x-exit.from.x,z=driver.z-exit.from.z;
    const along=x*exit.dx+z*exit.dz;
    if(along<(left ? -5:0) || along>exit.length ||
        Math.abs(x*exit.dz-z*exit.dx-exit.offset)>2.25)return false;
    const closing=-vx*exit.dx-vz*exit.dz;
    return along<stopBar || (closing>.45 && along-line<seconds*closing);
  }
  function yieldToTraffic(car:Motorist,driver:Point|undefined,stop:boolean) {
    const {to,dx,dz}=car.lane;
    const left=turnSign(car.lane,car.next)<0;
    if(!left && !stop)return false;
    for(const exit of to.exits) {
      if(stop && !!exit.dx!==!!dx && approaching(exit,driver,false))return true;
      if(left && exit.dx===dx && exit.dz===dz && approaching(exit,driver,true))return true;
    }
    return false;
  }

  function step(dt: number, seconds: number, driver?: Point, walker?:Point, front?:WeatherFront) {
    const pace=front ? visibility(front.rain.value,front.fog.value):1;
    const grip=front ? tireGrip(front.wet.value):1;
    driverMotion(driver,dt);
    avoidParkedVehicle(driver,dt);
    service.step(dt,closed);
    const incident=service.call;
    const diverted=incident?.unit.duty==="service" ? incident.site.lane:undefined;
    for (const queue of queues) if(queue.length) queue.length = 0;
    for (const car of cars) {
      if (trip && car===trip.car && trip.phase!=="moving") {
        if (trip.phase==="arrived" || !canMerge(trip,cars)) continue;
        trip.phase="moving";
      }
      queues[car.lane.index].push(car);
    }
    for (const queue of queues) {
      // Usually zero to three cars per lane. Keep ties stable without allocating a sort buffer.
      for(let i=1;i<queue.length;i++) {
        const car=queue[i];
        let j=i;
        while(j>0 && queue[j-1].distance<car.distance) { queue[j]=queue[j-1]; j--; }
        queue[j]=car;
      }
    }
    pedestrians.step(dt,seconds,driver,walker,node=>occupied[node.index].size>0 ||
      node.exits.some(exit=>{
        const q=queues[exit.index];
        const last=q[q.length-1];
        return last && last.distance-nose(last)<11.76;
      }));
    // Reserve the junction for the longest-waiting approach, but never
    // enter a blocked exit. Yellow is a stop unless already committed.
    for (const node of junctions) {
      if(node.signal && pedestrians.held.has(node.index)) continue;
      const crossing = occupied[node.index];
      let first: Motorist | undefined;
      for (const exit of node.exits) {
        const approach=queues[reverse[exit.index]];
        let i=0;
        while(i<approach.length && approach[i].admitted) i++;
        const car=approach[i];
        if (!car || car.lane.length-car.distance > stopBar+nose(car)+5) continue;
        if (!car.bus && !car.cab && !car.duty && (car.next===diverted || closed.has(car.next) ||
            !car.bike?.chosen && car.wait>24 && queues[car.next.index].length>6)) {
          const options=node.exits.filter(edge=>edge!==exit && edge!==diverted && !closed.has(edge));
          if (options.length) car.next=options.reduce((a,b)=>queues[a.index].length<=queues[b.index].length?a:b);
        }
        if (node.signal && signalColor(node,!!car.lane.dx,seconds) !== "green") continue;
        const stop=mustStop(car.lane);
        if(stop) {
          // Queue time alone is not a stop. Reach the painted line first.
          const gap=car.lane.length-car.distance-nose(car)-stopBar;
          if(gap>.08 || car.speed>.02 || car.wait<.85)continue;
        }
        if(yieldToTraffic(car,driver,stop))continue;
        const leader=approach[i-1];
        if (leader && leader.distance-car.distance < spacing(car,leader)+.6) continue;
        // Opposing straight movements can run together. A stream on one
        // approach may follow its leader along the same curved path.
        let conflict = false;
        for (const other of crossing) {
          if (other.lane === car.lane && other.next === car.next) continue;
          if (other.lane.dx === -car.lane.dx && other.lane.dz === -car.lane.dz &&
              turnSign(other.lane,other.next) >= 0 && turnSign(car.lane,car.next) >= 0) continue;
          conflict = true;
        }
        if (conflict) continue;
        const onward = queues[car.next.index];
        const last=onward[onward.length-1];
        if (last && last.distance < laneStart + spacing(car,last)+2) continue;
        if (!first || (car.duty && !first.duty) ||
          (car.duty===first.duty && car.wait>first.wait)) first=car;
      }
      if (first) {
        first.admitted=true;
        crossing.add(first);
      }
    }

    for (const queue of queues) {
      let ahead: Motorist | undefined;
      for (const car of queue) {
        const { lane, next, distance } = car;
        const remaining = lane.length-distance;
        let gap = car.admitted ? Infinity : remaining-stopBar-nose(car);
        if(car.bus) gap=Math.min(gap,stopGap(car,dt));
        if(car.bike?.drop) gap=Math.min(gap,deliveries.stopGap(car.bike.drop,car,dt));
        if (incident?.unit===car && lane===incident.site.lane) gap=Math.min(gap,incident.site.stop-distance);
        if (trip && car===trip.car && lane===trip.to.lane) gap=Math.min(gap,trip.to.distance-distance);
        if (ahead?.lane===lane) gap = Math.min(gap,ahead.distance-distance-spacing(car,ahead));
        if (car.admitted) {
          const onward = queues[next.index];
          const leader=onward[onward.length-1];
          if (leader?.lane===next) gap = Math.min(gap,remaining-tangent+turnLength(lane,next)
            +leader.distance-laneStart-spacing(car,leader));
          if (ahead?.lane===next) gap = Math.min(gap,remaining-tangent+turnLength(lane,next)
            +ahead.distance-laneStart-spacing(car,ahead));
        }
        car.blockedByPlayer = false;
        for (let i=0;i<(walker ? 2:1);i++) {
          const target=i ? walker:driver;
          if (!target) continue;
          const x=target.x-car.x,z=target.z-car.z;
          if (Math.abs(x)>34 || Math.abs(z)>34) continue;
          const c=Math.cos(car.heading),s=Math.sin(car.heading);
          const along=c*x+s*z;
          const space=along-nose(car)-(i ? 1.25:8.4);
          if (along>0 && Math.abs(c*z-s*x)<(i ? 1.54:2.37) && space<gap) {
            gap=space;
            car.blockedByPlayer = true;
          }
        }
        const turning = turnSign(lane,next) !== 0;
        const corner = turning ? Math.sqrt(grip*(26+7*Math.max(0,remaining-tangent))) : Infinity;
        // Start slowing sooner in poor visibility. The hard gap cap still
        // applies when a pedestrian steps out or another vehicle cuts in.
        const boost=car.bike?.sprint ? 1.48:car.duty==="responding" ? 1.24:1;
        const target = Math.min(car.cruise*pace*boost,corner,Math.sqrt((car.bus || car.bike ? 4.6:7)*pace*grip*Math.max(0,gap)));
        const acceleration=car.bus ? 1.65:car.bike ? 1.36*boost:2.8;
        const speed = Math.min(Math.max(0,gap)/dt,Math.max(car.speed-5.4*grip*dt,Math.min(target,car.speed+acceleration*grip*dt)));
        car.braking = speed < car.speed-.05 || speed<.3;
        car.wait = speed<.3 ? car.wait+dt : 0;
        car.speed=speed;
        const travel = speed*dt;
        car.distance+=travel;
        car.odometer+=travel;
        const crossed = car.distance-(lane.length-tangent+turnLength(lane,next));
        if (crossed>=0) {
          occupied[lane.to.index].delete(car);
          car.admitted=false;
          car.distance=laneStart+crossed;
          car.lane=next;
          if(car.bike) car.bike.chosen=false;
          if(car.bus) {
            car.bus.elapsed=0;
            car.next=onward(next);
          } else if(trip && car===trip.car) {
            trip.index++;
            car.next=trip.path[trip.index+1] ?? route(next,0);
          } else car.next=route(next,random());
        }
        locate(car);
        if (trip && car===trip.car) positionCab(trip);
        ahead=car;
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
        if(car.bike) {
          car.bike.chosen=false;
          car.bike.drop=undefined;
        }
        if(car.bus) car.bus.elapsed=0;
        car.next=car.bus ? onward(lane):route(lane,random());
        car.admitted=false;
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
      const mode=c.bus ? Math.round(c.bus.elapsed*1000):c.bike ? deliveries.mode(c.bike):0;
      data[i+5]=Number(c.admitted)+2*Number(c.braking)+4*mode;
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
      const lane=lanes[data[i]],next=lanes[data[i+1]];
      if (!lane || !next || lane.to!==next.from || !Number.isFinite(data[i+2]+data[i+3]+data[i+4])) return false;
      if(cars[i/6]?.bike && (!deliveries.validMode(data[i+5],lane) || lane.from===next.to)) return false;
      if(cars[i/6]?.bus && (!loop.includes(lane) || next!==onward(lane) ||
        !Number.isInteger(data[i+5]) || data[i+5]<0 || data[i+5]>dwell*4000+3)) return false;
    }
    endTrip();
    if(remote) {trip=remote;cars.push(remote.car);}
    for (const set of occupied) set.clear();
    for (const c of cars) {
      const i=c.id*6;
      c.lane=lanes[data[i]];
      c.next=lanes[data[i+1]];
      c.distance=data[i+2];
      c.speed=data[i+3];
      c.odometer=data[i+4];
      c.admitted=!!(data[i+5]&1);
      c.braking=!!(data[i+5]&2);
      if(c.bike) deliveries.readMode(data[i+5],c.bike);
      if(c.bus) c.bus.elapsed=(data[i+5]>>2)/1000;
      if (c.admitted) occupied[c.lane.to.index].add(c);
      locate(c);
      if (trip && c===trip.car) positionCab(trip);
    }
    return true;
  }
  return { cars, buses, riders, step, clearSpawn, snapshot, restore, board, endTrip, pedestrians, service,
    options:(from:Rank)=>routeOptions(from,closed), get trip(){return trip;} };
}

const laneIndex = new Map(lanes.map((lane,i)=>[lane,i]));
const reverse = lanes.map(lane => lane.to.exits.find(exit => exit.to === lane.from)!.index);

export function touchesCar(car: Motorist | Rank, x: number, z: number, radius: number, height=0) {
  const spec="id" in car ? body(car):roadBodies.prius;
  if(height>spec.height) return false;
  const dx=x-car.x, dz=z-car.z;
  const c=Math.cos(car.heading), s=Math.sin(car.heading);
  const u=Math.max(0,Math.abs(dx*c+dz*s)-spec.length*.5);
  const v=Math.max(0,Math.abs(dz*c-dx*s)-spec.width*.5);
  return u*u+v*v < radius*radius;
}
