import { test } from "node:test";
import assert from "node:assert/strict";
import { apronEdge, blocks, localOffset, medianOffset, halfRoad, terminalGate, travelWidth } from "../src/city/plan";
import { drainage, inlet } from "../src/city/drainage";
import { carHold, compactBay, crossingCenter, crossingDepth, crossings, curbLaneEnds, junctions, lanes, mustStop, reverseLane, signalColor,
  birchJunction, markedJunctions, orchardJunction, ridgeJunction, signalCycle, standardBay, stopLanes, stopBar, tangent, turnLength, turnShift, turnSign } from "../src/city/junctions";
import {gravelStart,orchardApron} from "../src/city/orchardEntry";
import { cityTraffic, locate, touchesCar, turnCurvature, turnSignal } from "../src/city/mobility";
import { trafficBody } from "../src/city/fleet/specs";
import { dwell, loop, onward } from "../src/city/bus/line";
import { contactShape, driverBody } from "../src/city/fleet/footprint";
import { weatherFront } from "../src/city/weather/conditions";
import { roadSurface } from "../src/city/roadSurface";
import { approachPaint } from "../src/city/architecture/streetPaint";
import { postedMph, signDistance, speedSigns } from "../src/city/speedZones";
import {changeEnd,changeLength,exitIsOuter} from "../src/city/travelLanes";
import {directions} from "../src/city/navigation";
import {currentStreet,roadName} from "../src/city/streetNames";

test("the map and dashboard name both lanes, choose by heading and leave the airfield clear",()=>{
  for(const lane of lanes) {
    for(const v of [lane.offset,lane.outer??lane.offset]){
      const x=lane.from.x+lane.dx*lane.length/2-lane.dz*v;
      const z=lane.from.z+lane.dz*lane.length/2+lane.dx*v;
      assert.equal(currentStreet(x,z,Math.atan2(-lane.dz,-lane.dx)),roadName(lane));
    }
  }
  assert.equal(currentStreet(-27,-216,Math.PI/2),"Terminal Rd");
  assert.equal(currentStreet(-27,-216,Math.PI),"Airport Rd");
  assert.equal(currentStreet(-27,-191,-Math.PI/2),"Terminal Rd");
  assert.equal(currentStreet(-27,-102,Math.PI/2),undefined);
  assert.equal(currentStreet(-27,0,0),undefined);
  assert.equal(currentStreet(-690,-900,0),undefined);
  assert.equal(currentStreet(-690,-804,0),"Grand Ave");
  const end=(x:number)=>lanes.find(l=>l.dz===1 && l.to.x===x && l.to.z===-216)!;
  assert.ok(mustStop(end(-27)) && mustStop(end(-490)));
  assert.notEqual(approachPaint(end(-27)),approachPaint(end(-490)));
});

test("the seven airport corridors carry two lanes each way up to the waterfront or the last bridge",()=>{
  const road=roadSurface(),ends=road.getAttribute("approaches");
  const p=road.getAttribute("position");
  let distance=0;
  for(let i=0;i<ends.count;i+=4){
    if(ends.getW(i)!==2)continue;
    distance+=Math.abs(p.getZ(i+2)-p.getZ(i));
  }
  road.dispose();
  assert.equal(distance,5*(1224-11*2*halfRoad)+2*(1084-10*2*halfRoad));
  for(const axis of [-1750,-1220,-780,-630,-490,-27,150]){
    const bank=axis===-780 || axis===-630;
    const street=lanes.filter(l=>l.dz && l.from.x===axis);
    assert.equal(street.filter(l=>l.outer).length,bank ? 20:22);
    for(const lane of street){
      if(Math.max(lane.from.z,lane.to.z)>terminalGate.z || bank && Math.min(lane.from.z,lane.to.z)<-1300){
        assert.equal(lane.outer,undefined);
        continue;
      }
      assert.equal(lane.outer,lane.offset+travelWidth);
      assert.equal(lane.outer,reverseLane(lane).outer);
      assert.ok(lane.outer!+travelWidth/2<halfRoad-1);
      const guide=directions(lane.dz>0 ? "Airfield":"Harbor Pier");
      const x=axis-lane.dz*lane.outer!,z=lane.from.z+lane.dz*30;
      guide.update({x,z,heading:-lane.dz*Math.PI/2});
      assert.ok(Math.hypot(guide.state.points[0].x-x,guide.state.points[0].z-z)<1e-6);
    }
  }
});

test("turn-only lanes at Airport Road have stop bars and keep through guidance inside",()=>{
  const drops=lanes.filter(curbLaneEnds);
  assert.equal(drops.length,4);
  const signal=drops.find(l=>l.to.signal)!;
  const terminal=lanes.find(l=>l.dz===1 && l.to.x===terminalGate.x && l.to.z===terminalGate.z)!;
  for(const axis of [-1750,150]){
    const lane=drops.find(l=>l.from.x===axis)!;
    assert.ok(mustStop(lane) && lane.dz===1 && lane.to.z===terminalGate.z);
    assert.notEqual(approachPaint(lane),approachPaint(signal));
    assert.notEqual(approachPaint(lane),approachPaint(terminal));
    for(const next of lane.to.exits.filter(l=>l.to!==lane.from)){
      const goal={x:next.from.x+next.dx*65-next.dz*next.offset,z:next.from.z+next.dz*65+next.dx*next.offset,
        heading:Math.atan2(-next.dz,-next.dx),name:roadName(next)};
      for(const offset of [lane.offset,lane.outer!]){
        const guide=directions(goal.name,goal);
        guide.update({x:axis-offset,z:-297,heading:-Math.PI/2});
        const right=turnSign(lane,next)>0;
        assert.deepEqual(guide.state.points[1],{x:axis-(right ? lane.outer!:lane.offset),z:-234});
      }
    }
  }
});

test("at Ferry Boulevard the outside lane turns right and through drivers merge before the signal",()=>{
  const flow=cityTraffic();
  flow.cars.length=1;
  const car=flow.cars[0];
  for(const axis of [-780,-630]){
    const lane=lanes.find(l=>l.from.x===axis && l.to.z===-1300 && l.dz===-1)!;
    const next=lane.to.exits.find(l=>l.dz===-1)!;
    const right=lane.to.exits.find(l=>turnSign(lane,l)>0)!;
    assert.ok(lane.to.signal && !next.outer);
    assert.notEqual(approachPaint(lane),approachPaint(reverseLane(next)));
    Object.assign(car,{lane,next:right,enteredOuter:true,distance:changeEnd});
    locate(car);
    assert.equal(car.x,axis+lane.outer!);
    Object.assign(car,{next,distance:12,admitted:false,speed:6,cruise:10});
    locate(car);
    assert.equal(car.x,axis+lane.outer!);
    const blocked=driverBody({x:axis+lane.offset,z:lane.from.z-21,heading:Math.PI/2},"sierra");
    for(let i=0;i<50;i++)flow.step(.05,i*.05,blocked);
    assert.ok(car.blockedByPlayer && !car.speed);
    assert.equal(car.x,axis+lane.outer!);
    for(let i=0;i<1800 && car.lane===lane;i++){
      const x=car.x,z=car.z;
      flow.step(.05,2.5+i*.05);
      assert.ok(Math.hypot(car.x-x,car.z-z)<.8);
      if(car.lane===lane && car.distance>=changeEnd)assert.equal(car.x,axis+lane.offset);
    }
    assert.equal(car.lane,next);
    assert.equal(car.x,axis+next.offset);
  }
});

test("Airport Road has two painted lanes each way with no lateral jump at any through junction",()=>{
  const road=roadSurface(),ends=road.getAttribute("approaches"),p=road.getAttribute("position");
  const arms=lanes.filter(l=>l.dx && l.from.z===terminalGate.z);
  assert.equal(arms.length,44);
  const car={...cityTraffic().cars[0]};
  for(const lane of arms){
    assert.equal(lane.outer,localOffset+travelWidth);
    const mid=(lane.from.x+lane.to.x)/2;
    let painted=false;
    for(let i=0;i<p.count;i+=4){
      if(p.getZ(i)!==lane.from.z-halfRoad || p.getZ(i+1)!==lane.from.z+halfRoad ||
        p.getX(i)>mid || p.getX(i+2)<mid)continue;
      assert.equal(ends.getW(i),2);
      painted=true;
    }
    assert.ok(painted);
    const next=lane.to.exits.find(l=>l.dx===lane.dx);
    if(!next)continue;
    for(const enteredOuter of [false,true]){
      Object.assign(car,{lane,next,distance:lane.length+tangent,enteredOuter});
      locate(car);
      assert.equal(exitIsOuter(car),enteredOuter);
      assert.equal(car.z,next.from.z+next.dx*(enteredOuter ? next.outer!:next.offset));
    }
  }
  road.dispose();
});

test("side by side traffic can pass a stopped inner lane without changing lanes at the next light",()=>{
  const flow=cityTraffic();
  flow.cars.length=2;
  const lane=lanes.find(l=>l.from.x===-27 && l.from.z===-1150 && l.dz===1)!;
  const next=lane.to.exits.find(e=>e.dz===1)!;
  const [inside,outside]=flow.cars;
  for(const car of flow.cars){
    Object.assign(car,{lane,next,enteredOuter:car===outside,distance:34,speed:8,cruise:10});
    locate(car);
  }
  const waiting=driverBody({x:inside.x,z:inside.z+24,heading:-Math.PI/2},"sierra");
  for(let n=0;n<300 && outside.lane===lane;n++)flow.step(.05,n*.05,waiting);
  assert.ok(inside.blockedByPlayer && !inside.speed);
  assert.equal(outside.lane,next);
  assert.equal(outside.enteredOuter,true);
  assert.ok(Math.abs(outside.x-(lane.from.x-lane.outer!))<1e-6);
});

test("a faster pickup keeps the gap for a merge through Central on Airport Road",()=>{
  const flow=cityTraffic();
  // Replay the approaches from the city drive without depending on which
  // turn the random route generator chooses on the following block.
  flow.cars.length=2;
  const [car,truck]=flow.cars;
  const lane=lanes.find(l=>l.to.x===-1220 && l.to.z===-216 && l.dx===-1)!;
  const next=lane.to.exits.find(l=>l.dx===-1)!;
  Object.assign(truck,{lane,next,enteredOuter:false,admitted:true,distance:88.61,speed:10.74,cruise:10.74});
  Object.assign(car,{lane,next,enteredOuter:true,admitted:true,distance:98.29,speed:4.98,cruise:8.38});
  locate(truck);
  locate(car);
  for(let i=1;i<=54 && truck.lane===lane;i++){
    const speed=truck.speed;
    flow.step(.1,55+i*.1);
    assert.ok(car.x<truck.x-6);
    assert.ok(truck.speed>0 && truck.speed>=speed-.541);
  }
  assert.equal(truck.lane,next);
  assert.equal(car.lane,next);
});

test("a driver yields to the occupied curb lane before moving over for a right turn",()=>{
  const flow=cityTraffic();
  flow.cars.length=1;
  const lane=lanes.find(l=>l.from.x===-27 && l.from.z===-1150 && l.dz===1)!;
  const car=flow.cars[0];
  const next=lane.to.exits.find(l=>turnSign(lane,l)>0)!;
  Object.assign(car,{lane,next,distance:12,speed:5,cruise:10,enteredOuter:false});
  locate(car);
  const waiting=driverBody({x:lane.from.x-lane.outer!,z:lane.from.z+21,heading:-Math.PI/2},"sierra");
  for(let i=0;i<52;i++)flow.step(.05,i*.05,waiting);
  assert.ok(car.blockedByPlayer && !car.speed);
  assert.equal(car.x,lane.from.x-lane.offset);
  for(let i=0;i<180 && car.distance<changeEnd;i++)flow.step(.05,3+i*.05);
  assert.ok(car.distance>=changeEnd);
  assert.equal(car.x,lane.from.x-lane.outer!);
  assert.equal(exitIsOuter(car),false);
});

test("a flight reproduces steering and position in the middle of a two-lane approach",()=>{
  const drive=cityTraffic([],true),flight=cityTraffic([],true);
  const car=drive.cars[0];
  const lane=lanes.find(l=>l.dz===-1 && l.from.x===-490 && l.outer)!;
  const next=lane.to.exits.find(l=>turnSign(lane,l)<0)!;
  Object.assign(car,{lane,next,distance:changeEnd-changeLength*.75,enteredOuter:true});
  locate(car);
  assert.ok(turnCurvature(car)<0);
  const packet=drive.snapshot();
  assert.ok(flight.restore(packet));
  assert.equal(flight.cars[0].enteredOuter,true);
  assert.equal(flight.cars[0].x,car.x);
  assert.equal(flight.cars[0].heading,car.heading);
  assert.equal(turnCurvature(flight.cars[0]),turnCurvature(car));
});

test("painted approaches and bare junctions cover each connected block exactly once",()=>{
  const road=roadSurface();
  const p=road.getAttribute("position"),normal=road.getAttribute("normal"),uv=road.getAttribute("uv");
  let area=0,bays=0,privateStrip=0;
  for(let i=0;i<p.count;i+=4) {
    if(p.getX(i)>=orchardJunction.x+halfRoad && p.getX(i+2)>p.getX(i)){
      const a=orchardApron[privateStrip++],b=orchardApron[privateStrip];
      for(const [j,s] of [a,b].entries())for(let k=0;k<2;k++){
        const v=i+2*j+k;
        assert.ok(Math.abs(p.getX(v)-s.x)<.001);
        assert.ok(Math.abs(p.getZ(v)-orchardJunction.z-(2*k-1)*s.r)<.001);
        assert.ok(normal.getY(v)>.999);
      }
      continue;
    }
    const width=Math.hypot(p.getX(i+1)-p.getX(i),p.getZ(i+1)-p.getZ(i));
    const length=Math.hypot(p.getX(i+2)-p.getX(i),p.getZ(i+2)-p.getZ(i));
    area+=length*width;
    assert.equal(width,2*halfRoad);
    assert.ok(normal.getY(i)>.999 && length>0);
    // The anisotropic road texture needs two independent gradients,
    // including the plain swatches under the zebra and stop bar.
    assert.notEqual((uv.getX(i+1)-uv.getX(i))*(uv.getY(i+2)-uv.getY(i))-
      (uv.getX(i+2)-uv.getX(i))*(uv.getY(i+1)-uv.getY(i)),0);
    // The turn swatch runs along V, regular streets and junctions along U.
    if(uv.getX(i+1)!==uv.getX(i)) {
      assert.ok([standardBay,compactBay].some(b=>Math.abs(length-b.length)<.001));
      assert.equal(uv.getY(i),0);
      assert.equal(uv.getY(i+2),28/64);
      bays++;
    } else {
      const painted=uv.getY(i+1)-uv.getY(i)>.2;
      if(length>2*halfRoad)assert.ok(painted);
      if(!painted)assert.ok(length===2*halfRoad || Math.abs(length-(stopBar-halfRoad))<.001);
    }
  }
  const total=junctions.length*(2*halfRoad)**2+(apronEdge-terminalGate.z-halfRoad)*2*halfRoad+
    lanes.reduce((sum,l)=>sum+(l.length-2*halfRoad)*halfRoad,0);
  assert.ok(Math.abs(area-total)<1e-5);
  assert.equal(privateStrip,orchardApron.length-1);
  assert.ok(gravelStart>orchardJunction.x+stopBar+6);
  assert.equal(bays,lanes.filter(l=>l.leftBay).length);
  assert.ok(bays>0);
  for(const lane of lanes.filter(l=>l.leftBay)) {
    assert.ok(lane.to.signal && lane.offset===medianOffset && !(lane.dx && lane.from.z===-420));
    assert.ok(lane.length-lane.leftBay!.entry-(reverseLane(lane).leftBay?.entry ?? stopBar)>=2);
  }
  assert.ok(stopBar-.2-crossingCenter-crossingDepth/2>=1.22);
  assert.equal(new Set(lanes.map(l=>l.offset)).size,2);
  assert.ok(localOffset>travelWidth/2 && medianOffset+travelWidth/2<halfRoad-2.5);
  road.dispose();
});

test("crossings lie on their incoming lanes at both ends of every painted block",()=>{
  const road=roadSurface(),p=road.getAttribute("position");
  const ends=road.getAttribute("approaches"),g=road.getAttribute("gutter");
  const key=(x:number,z:number)=>[Math.round(x*100),Math.round(z*100)].join();
  const stripes=new Map<string,number>();
  const stem=reverseLane(orchardJunction.exits.find(e=>e.dx===-1)!);
  stripes.set(key(orchardJunction.x+crossingCenter,orchardJunction.z),approachPaint(stem));
  const terminal=lanes.find(l=>l.to.x===terminalGate.x && l.to.z===terminalGate.z && l.dz===1)!;
  stripes.set(key(terminalGate.x,terminalGate.z+crossingCenter),approachPaint(terminal));
  for(const lane of lanes){
    const paint=approachPaint(lane);
    const marked=lane.to.signal || mustStop(lane) || markedJunctions.includes(lane.to);
    assert.equal(!!paint,marked);
    if(marked)stripes.set(key(lane.to.x-lane.dx*crossingCenter,lane.to.z-lane.dz*crossingCenter),paint);
  }
  for(let i=0;i<p.count;i+=4)for(const start of [true,false]){
    const kind=start ? ends.getX(i):ends.getY(i);
    if(!kind)continue;
    const along=(start ? crossingCenter:ends.getZ(i)-crossingCenter)-halfRoad-inlet.setback;
    const t=(along-g.getX(i))/(g.getX(i+2)-g.getX(i));
    if(t<0 || t>1)continue;
    const mid=(a:number,b:number,c:number)=>(a+b)/2+t*(c-a);
    const id=key(mid(p.getX(i),p.getX(i+1),p.getX(i+2)),mid(p.getZ(i),p.getZ(i+1),p.getZ(i+2)));
    assert.equal(stripes.get(id),kind,id);
    stripes.delete(id);
  }
  assert.equal(stripes.size,0);
  road.dispose();
});

test("both ends of a block, including reversed turn bays, paint inlets exactly where the wheels find them",()=>{
  const {profiles,cells}=drainage();
  const count=[...profiles.values()].reduce((n,e)=>n+Number(e.left)+Number(e.right),0);
  assert.equal(count,4*blocks.length+7);
  const overlook=reverseLane(birchJunction.exits.find(e=>e.dx===-1)!);
  assert.ok(profiles.get(overlook)?.left && profiles.get(overlook)?.right);
  const surface=roadSurface(),p=surface.getAttribute("position"),g=surface.getAttribute("gutter");
  const key=(x:number,z:number)=>[Math.round(x*1000),Math.round(z*1000)].join();
  const iron=new Set([...cells.values()].flat().map(f=>key(f.x,f.z)));
  for(let i=0;i<p.count;i+=4)for(const side of [0,1]){
    const a=i+side,b=a+2;
    if(!g.getW(a))continue;
    const start=g.getX(a),end=g.getX(b),pitch=g.getZ(a);
    const first=Math.ceil(Math.min(start,end)/pitch),last=Math.floor(Math.max(start,end)/pitch);
    for(let k=first;k<=last;k++){
      const t=(k*pitch-start)/(end-start),other=i+1-side;
      const at=(u:number,v:number,w:number)=>u+(v-u)*t+(w-u)*inlet.centre/(2*halfRoad);
      const x=at(p.getX(a),p.getX(b),p.getX(other)),z=at(p.getZ(a),p.getZ(b),p.getZ(other));
      assert.ok(iron.delete(key(x,z)),`no matching wheel contact at ${x}, ${z}`);
    }
  }
  assert.equal(iron.size,0);
  surface.dispose();
});

test("both directions of every bend meet the next lane with continuous position and heading",()=>{
  const car={...cityTraffic().cars[0]};
  let transitions=0;
  for(const lane of lanes) for(const next of lane.to.exits) {
    if(next.to===lane.from) continue;
    if(lane.offset!==next.offset) transitions++;
    Object.assign(car,{lane,next,distance:lane.length-tangent+turnLength(lane,next)});
    locate(car);
    const target=next.outer && turnSign(lane,next)>0 ? next.offset+travelWidth:next.offset;
    assert.ok(Math.abs(car.x-(next.from.x+next.dx*tangent-next.dz*target))<1e-7);
    assert.ok(Math.abs(car.z-(next.from.z+next.dz*tangent+next.dx*target))<1e-7);
    assert.ok(Math.cos(car.heading)*next.dx+Math.sin(car.heading)*next.dz>.999999);
    assert.ok(Math.abs(turnCurvature(car))<1e-7);
  }
  assert.ok(transitions>100);
});

test("the stem of each T and both minor approaches on a signed through route stop",()=>{
  const birch=junctions.find(n=>n.x===-1220 && n.z===108)!;
  const library=junctions.find(n=>n.x===-1000 && n.z===-516)!;
  for(const n of [birch,library]) {
    const approaches=lanes.filter(l=>l.to===n && mustStop(l));
    assert.equal(approaches.length,n===birch ? 1:2);
    assert.ok(approaches.every(l=>n===birch ? l.dz===-1 : !!l.dx));
  }
  for(const lane of stopLanes) {
    const node=lane.to;
    assert.ok(!node.signal);
    const through=node.exits.filter(e=>!!e.dx!==!!lane.dx);
    assert.equal(through.length,node===ridgeJunction ? 1:2);
    assert.ok(through.every(e=>!mustStop(e.to.exits.find(l=>l.to===node)!)));
  }
  assert.equal(stopLanes.filter(l=>l.to===ridgeJunction).length,2);
  for(const exit of ridgeJunction.exits)assert.equal(mustStop(reverseLane(exit)),!!exit.dx);
});

test("a Sierra waiting diagonally at Alder Fuel keeps approaching traffic behind its tailgate",()=>{
  const flow=cityTraffic();
  const lane=lanes.find(l=>l.from.x===-1000 && l.from.z===-324 && l.dz===1)!;
  flow.cars.length=1;
  const car=flow.cars[0];
  Object.assign(car,{lane,next:lane.to.exits.find(l=>l.dx===-1),distance:3,speed:8,cruise:9});
  locate(car);
  const waiting=driverBody({x:-1006.63,z:-299.10,heading:5.37},"sierra");
  for(let i=0;i<160;i++)flow.step(.05,i*.05,waiting);
  assert.ok(car.blockedByPlayer && car.speed===0 && car.z<-309 && car.z>-313);
  const clear=driverBody({x:-1011,z:-297.8,heading:0},"sierra");
  for(let i=160;i<260;i++)flow.step(.05,i*.05,clear);
  assert.ok(!car.blockedByPlayer && car.z>waiting.z);
});

test("Marked intersections hold through and turning traffic on both crossed arms until the walker reaches the sidewalk",()=>{
  for(const {x,z,exits} of markedJunctions){
    for(const entry of exits)for(const next of exits){
      if(entry===next)continue;
      const lane=reverseLane(entry);
      for(const arm of [entry,next]){
        const flow=cityTraffic();
        flow.cars.length=1;
        const car=flow.cars[0];
        Object.assign(car,{lane,next,distance:lane.length-42,speed:9,cruise:9});
        locate(car);
        // Stand in the half of the street opposite this car's path.
        const side=arm===entry ? -1:1;
        const walker={x:x+crossingCenter*arm.dx+6*side*arm.dz,
          z:z+crossingCenter*arm.dz-6*side*arm.dx};
        for(let i=0;i<144;i++)flow.step(.05,i*.05,undefined,walker);
        assert.ok(car.speed<.01 && !car.admitted);
        assert.ok(Math.abs(lane.length-car.distance-trafficBody(car).length/2-stopBar)<.01);
        walker.x+=3.2*side*arm.dz;
        walker.z-=3.2*side*arm.dx;
        // At the pier a second person can still be on the stripes after
        // the player steps up. Keep the same eight seconds of clear road.
        let occupied=0;
        for(let i=144;i<304+occupied;i++){
          flow.step(.05,i*.05,undefined,walker);
          const visitors=flow.pedestrians.pier.occupied;
          if(car.lane===lane && (visitors.has(entry) || visitors.has(next))){
            assert.ok(!car.admitted && car.speed<.01);
            occupied++;
            assert.ok(occupied<=340,"visitor did not clear the crossing in 17 seconds");
          }
        }
        assert.equal(car.lane.index,next.index);
      }
    }
  }
});

test("an empty Library Street stays at cruising speed on green and stops at the bar on amber",()=>{
  const lane=lanes.find(l=>l.to.x===-1000 && l.to.z===-420 && l.dz===-1)!;
  const next=lane.to.exits.find(l=>l.dz===-1)!;
  for(const phase of [17,29,34]){
    const flow=cityTraffic();
    flow.cars.length=1;
    const car=flow.cars[0];
    Object.assign(car,{lane,next,speed:11,cruise:11,distance:lane.length-45});
    locate(car);
    for(let i=0;i<116;i++){
      flow.step(.05,signalCycle-lane.to.offset+phase+i*.05);
      if(phase===17){
        assert.equal(car.speed,11);
        assert.equal(car.braking,false);
      }else assert.equal(car.admitted,false);
    }
    if(phase===17)assert.equal(car.lane,next);
    else{
      assert.ok(Math.abs(car.speed)<1e-9);
      assert.ok(Math.abs(lane.length-car.distance-stopBar-trafficBody(car).length/2)<.01);
    }
  }
});

test("Library at Market forms two queues each way and gives oncoming through traffic the first green",()=>{
  const flow=cityTraffic();
  const inbound=lanes.find(l=>l.to.x===-1000 && l.to.z===-420 && l.dz===-1)!;
  const opposite=lanes.find(l=>l.to===inbound.to && l.dz===1)!;
  flow.cars.length=4;
  for(const [i,car] of flow.cars.entries()) {
    const lane=i<2 ? inbound:opposite;
    const next=lane.to.exits.find(l=>l.to!==lane.from && turnSign(lane,l)===(i%2 ? 0:-1))!;
    Object.assign(car,{lane,next,distance:lane.length-(i%2 ? 80:70),speed:8,cruise:9});
    locate(car);
  }
  const [left,through,otherLeft,otherThrough]=flow.cars;
  const exits=flow.cars.map(c=>c.next);
  const cleared=new Set<number>();
  assert.ok(Array.from({length:20},(_,i)=>turnSignal(left,i/20)).some(s=>s<0));
  const firstGreen=17;
  for(let i=0;i<=690;i++) {
    const time=i*.05;
    flow.step(.05,signalCycle-inbound.to.offset+time);
    flow.cars.forEach((c,index)=>{if(c.lane===exits[index])cleared.add(index);});
    if(time===16) {
      assert.equal(left.x,otherLeft.x);
      assert.equal(left.x,inbound.to.x);
      assert.ok(Math.abs(through.x-inbound.to.x-medianOffset)<1e-6);
      assert.ok(Math.abs(otherThrough.x-inbound.to.x+medianOffset)<1e-6);
      for(const c of flow.cars) {
        assert.ok(c.speed<1e-6);
        assert.ok(Math.abs(c.lane.length-c.distance-stopBar-trafficBody(c).length/2)<.01);
      }
    }
    if(time===firstGreen+.5) {
      assert.ok(through.admitted && otherThrough.admitted);
      assert.ok(!left.admitted && !otherLeft.admitted);
    }
    if(time<firstGreen)assert.ok(flow.cars.every(c=>!c.admitted));
  }
  assert.equal(cleared.size,4);
});

test("opposing vans clear both widths of paired left turns after the through queues pass",()=>{
  for(const z of [-804,400])for(const rain of [false,true]){
    const flow=cityTraffic(),front=rain ? weatherFront("Rain"):undefined;
    const westbound=lanes.find(l=>l.to.x===-1000 && l.to.z===z && l.dz===1)!;
    const eastbound=reverseLane(westbound.to.exits.find(l=>l.dz===1)!);
    assert.ok(westbound.pairedBay && eastbound.pairedBay);
    const vans=[flow.cars[4],flow.cars[18]],through=flow.cars.slice(6,16);
    flow.cars.splice(0,flow.cars.length,...vans,...through);
    for(const [i,c] of flow.cars.entries()){
      const lane=i%2 ? eastbound:westbound;
      const next=lane.to.exits.find(e=>e.to!==lane.from && turnSign(lane,e)===(i<2 ? -1:0))!;
      const behind=stopBar+trafficBody(c).length/2+8*Math.max(0,Math.floor(i/2)-1);
      Object.assign(c,{lane,next,distance:lane.length-behind,speed:0,cruise:i<2 ? 10:4});
      locate(c);
    }
    const exits=vans.map(c=>c.next);
    // Each van must stay on its side of the bisector between the arc
    // centers even if the other driver stops anywhere along the turn.
    const x=carHold+exits[0].offset+turnShift, norm=Math.hypot(x,carHold);
    let waiting=false;
    for(let i=0;i<=450;i++){
      flow.step(.05,signalCycle-westbound.to.offset+17+i*.05,undefined,undefined,front);
      if(i<60)assert.ok(vans.every(c=>!c.admitted));
      if(vans.every(c=>c.staged && c.speed<.01) && through.some(c=>c.admitted)){
        waiting=true;
        for(const c of vans)assert.ok(Math.abs(c.z-z)+trafficBody(c).length/2<crossingCenter-crossingDepth/2);
      }
      for(const [index,c] of vans.entries()){
        const {length,width}=trafficBody(c);
        assert.equal(length,6.18);
        const u=Math.cos(c.heading),v=Math.sin(c.heading);
        const center=(index ? -1:1)*((c.x+1000)*x-(c.z-z)*carHold);
        const edge=(length*Math.abs(u*x-v*carHold)+width*Math.abs(v*x+u*carHold))/2;
        assert.ok((center-edge)/norm>.30);
      }
    }
    assert.ok(waiting && vans.every((c,i)=>c.lane===exits[i] && !c.staged));
  }
});

test("a waiting Route 7 bus gets its turn across a paired bay without cutting off a through car",()=>{
  const flow=cityTraffic([],true),bus=flow.buses[0];
  const lane=loop.find(l=>l.to.x===-1000 && l.to.z===-420)!;
  const opposite=reverseLane(lane.to.exits.find(e=>e.dz===lane.dz)!);
  const [left,through]=flow.cars;
  flow.cars.splice(0,flow.cars.length,bus,left,through);
  for(const c of flow.cars){
    const from=c===bus ? lane:opposite;
    const next=c===through ? reverseLane(lane):from.to.exits.find(e=>turnSign(from,e)<0)!;
    Object.assign(c,{lane:from,next,distance:from.length-stopBar-trafficBody(c).length/2,
      speed:0,wait:c===bus ? 40:12});
    locate(c);
  }
  const front=weatherFront("Rain"),exit=bus.next;
  for(let i=0;i<=360;i++){
    flow.step(.05,signalCycle-lane.to.offset+17+i*.05,undefined,undefined,front);
    if(i===20)assert.ok(through.admitted && !bus.admitted && !left.admitted);
    if(i===64)assert.ok(bus.staged && !left.admitted);
    if(bus.lane===lane && bus.admitted)assert.ok(!left.admitted);
  }
  assert.equal(bus.lane,exit);
});

test("a right turn clears Pine and Central while the player waits across the double yellow",()=>{
  const lane=lanes.find(l=>l.to.x===-1220 && l.to.z===400 && l.dz===-1)!;
  const next=lane.to.exits.find(l=>l.dx===1)!;
  const green=signalCycle-lane.to.offset+17;
  for(const model of ["integra","sierra"] as const){
    const flow=cityTraffic(),car=flow.cars[0],shape=contactShape(model);
    flow.cars.length=1;
    Object.assign(car,{lane,next,distance:lane.length-stopBar-trafficBody(car).length/2,speed:0});
    locate(car);
    const driver=driverBody({x:lane.to.x+16,z:lane.to.z-localOffset,heading:0},model);
    const weather=weatherFront(model==="sierra" ? "Rain":"Clear");
    let released=false;
    for(let i=0;i<signalCycle*20;i++){
      const t=green+i*.05;
      flow.step(.05,t,driver,undefined,weather);
      for(const offset of shape.samples)assert.ok(!touchesCar(car,driver.x+offset,driver.z,shape.radius));
      if(signalColor(lane.to,true,t)==="green" && !flow.signalHolds(t).has(lane.to.index)){
        released=true;
        break;
      }
    }
    assert.ok(released,model);
    assert.notEqual(car.lane,lane);
  }
});

test("a right turn still stops for a pickup tail across its exit and resumes when it clears",()=>{
  const lane=lanes.find(l=>l.to.x===-1220 && l.to.z===400 && l.dz===-1)!;
  const next=lane.to.exits.find(l=>l.dx===1)!;
  const flow=cityTraffic(),car=flow.cars[0];
  flow.cars.length=1;
  Object.assign(car,{lane,next,distance:lane.length-stopBar-trafficBody(car).length/2,speed:0});
  locate(car);
  const start=signalCycle-lane.to.offset+17;
  const pickup={x:lane.to.x+16,z:lane.to.z-localOffset,heading:Math.PI/2};
  for(let i=0;i<260;i++){
    if(i===140){
      assert.ok(car.admitted && car.blockedByPlayer && car.speed===0);
      pickup.heading=0;
    }
    const driver=driverBody(pickup,"sierra");
    flow.step(.05,start+i*.05,driver);
    for(const u of contactShape("sierra").samples){
      assert.ok(!touchesCar(car,driver.x+u*Math.cos(pickup.heading),
        driver.z+u*Math.sin(pickup.heading),driver.footprint!.radius));
    }
  }
  assert.equal(car.lane,next);
});

test("a left turn from Birch into Central clears either car waiting for a gap",()=>{
  const lane=lanes.find(l=>l.to.x===-1220 && l.to.z===108 && l.dx===-1)!;
  const next=lane.to.exits.find(l=>l.dz===1)!;
  for(const model of ["integra","sierra"] as const){
    const flow=cityTraffic();
    flow.cars.length=1;
    const left=flow.cars[0];
    Object.assign(left,{lane,next,speed:4,distance:lane.length-21});
    locate(left);
    // Captured after stopping on the minor arm, then edging forward
    // to see westbound traffic. Keep the player there through the arc.
    const driver=driverBody({x:-1218.64,z:115.119,heading:1.4119},model);
    const {c,s}=driver.footprint!;
    for(let i=0;i<240 && left.lane===lane;i++){
      flow.step(.05,12+i*.05,driver);
      for(const u of contactShape(model).samples)
        assert.ok(!touchesCar(left,driver.x+c*u,driver.z+s*u,driver.footprint!.radius));
    }
    assert.equal(left.lane.index,next.index,model+" waiting at the T");
  }
});

test("a left turn at Pine gives the driver time to start on green without waiting on a parked car",()=>{
  const lane=lanes.find(l=>l.to.x===-1000 && l.to.z===400 && l.dz===1)!;
  const next=lane.to.exits.find(l=>l.dx===1)!;
  const green=signalCycle-lane.to.offset+17;
  for(const model of ["integra","sierra"] as const)for(const delay of [1.7,Infinity]){
    const flow=cityTraffic();
    flow.cars.length=1;
    const left=flow.cars[0];
    Object.assign(left,{lane,next,speed:0,distance:lane.length-stopBar-trafficBody(left).length/2});
    locate(left);
    let admitted=false;
    for(let i=0;i<190;i++){
      const t=i*.05,z=418.7-1.5*Math.max(0,t-delay)**2;
      const driver=driverBody({x:-1000+medianOffset,z,heading:Math.PI/2},model);
      flow.step(.05,green+t,driver);
      for(const offset of contactShape(model).samples)
        assert.ok(!touchesCar(left,driver.x,z+offset,driver.footprint!.radius));
      if(left.admitted){
        assert.ok(delay===Infinity ? t>=3:z<395,`${model} turn at ${t}, driver z=${z}`);
        admitted=true;
        break;
      }
    }
    assert.ok(admitted);
  }
});

test("a delayed green at Grand still lets a stopped player start before an opposing left",()=>{
  const lane=loop.find(l=>l.to.x===-1000 && l.to.z===-804)!;
  const green=signalCycle-lane.to.offset;
  const flow=cityTraffic(),left=flow.cars[0];
  flow.cars.length=1;
  Object.assign(left,{lane,next:onward(lane),speed:0,distance:lane.length-stopBar-trafficBody(left).length/2});
  locate(left);
  const delays=flow.pedestrians.timing();
  delays[crossings.indexOf(lane.to)]=86;
  flow.pedestrians.restore(flow.pedestrians.snapshot(),delays,green);
  const driver=driverBody({x:-1017.55,z:-800.45,heading:Math.PI},"integra");
  for(let i=0;i<=235;i++){
    flow.step(.05,green+i*.05,driver);
    if(i<172)assert.ok(flow.signalHolds(green+i*.05).has(lane.to.index));
    if(i<232)assert.ok(!left.admitted);
  }
  assert.ok(left.admitted);
});

test("one delivery van can wait beyond the Market stripes and finish after a continuous opposing queue",()=>{
  const flow=cityTraffic();
  const lane=lanes.find(l=>l.to.x===-1110 && l.to.z===-420 && l.dx===1)!;
  const node=lane.to;
  const opposite=lanes.find(l=>l.to===node && l.dx===-1)!;
  const side=lanes.find(l=>l.to===node && l.dz===-1)!;
  const saved=flow.snapshot();
  flow.cars.length=18;
  const [van,follower,cross,...oncoming]=flow.cars.slice(4);
  const half=trafficBody(van).length/2;
  assert.equal(half,3.09);
  function lineUp(c:typeof van,from:typeof lane,sign:number,behind:number){
    const next=node.exits.find(e=>e.to!==from.from && turnSign(from,e)===sign)!;
    Object.assign(c,{lane:from,next,distance:from.length-behind,speed:0,cruise:c===van ? 10:3});
    locate(c);
  }
  lineUp(van,lane,-1,stopBar+half);
  lineUp(follower,lane,0,23);
  lineUp(cross,side,0,16);
  oncoming.forEach((c,i)=>lineUp(c,opposite,0,16+8*i));
  const destination=van.next;
  for(let i=0;i<=240;i++){
    const t=signalCycle-node.offset+i*.1;
    flow.step(.1,t);
    if(i<30)assert.ok(!van.admitted);
    if(i>=70 && i<=170){
      assert.ok(van.staged && van.admitted && !follower.admitted);
      assert.equal(van.heading,0);
      assert.ok(van.speed<1e-6);
      assert.ok(node.x-van.x+half<crossingCenter-crossingDepth/2);
      assert.ok(oncoming.some(c=>c.admitted && c.lane===opposite));
    }
    if(i===105){
      saved.set(flow.snapshot());
      const flight=cityTraffic();
      assert.ok(flight.restore(saved));
      assert.ok(flight.cars[van.id].staged);
      assert.ok(Math.abs(flight.cars[van.id].x-van.x)<.001);
    }
    if(i>=170 && van.lane===lane){
      assert.ok(flow.signalHolds(t).has(node.index));
      assert.ok(!cross.admitted);
    }
  }
  assert.ok(van.lane===destination && !van.staged);
  assert.ok(cross.admitted);
});

test("the wet Market Loop and a courier can wait clear of the stripes, then finish the turn",()=>{
  const corners=loop.filter(lane=>turnSign(lane,onward(lane))<0);
  assert.equal(corners.length,4);
  const plaza=lanes.find(l=>l.to.x===-890 && l.to.z===-420 && l.dx===-1)!;
  for(const lane of [...corners,plaza]) {
    const flow=cityTraffic([],true),all=flow.cars.slice(),rain=weatherFront("Rain");
    const unit=lane===plaza ? flow.riders[0]:flow.buses[0];
    const {to}=lane,half=trafficBody(unit).length/2;
    const exit=lane===plaza ? to.exits.find(l=>l.dz===1)!:onward(lane);
    const opposite=reverseLane(to.exits.find(l=>l.dx===lane.dx && l.dz===lane.dz)!);
    Object.assign(unit,{lane,next:exit,distance:lane.length-stopBar-half,speed:0});
    if(unit.bus)unit.bus.elapsed=dwell;
    locate(unit);
    const straight=unit.heading;
    const oncoming=all.slice(0,10);
    for(const [i,c] of oncoming.entries()) {
      Object.assign(c,{lane:opposite,next:reverseLane(lane),distance:opposite.length-16-8*i,speed:0,cruise:3});
      locate(c);
    }
    // Isolate the queue but retain stable IDs in the full handoff packet.
    flow.cars.splice(0,all.length,unit,...oncoming);
    let turned=false;
    for(let i=0;i<=600;i++) {
      const seconds=signalCycle-to.offset+(lane.dx ? 0:17)+i*.05;
      const {x,z}=unit;
      flow.step(.05,seconds,undefined,undefined,rain);
      assert.ok(Math.hypot(unit.x-x,unit.z-z)<=unit.speed*.05+.0001);
      if(i<60)assert.ok(!unit.admitted);
      if(i===220) {
        assert.ok(unit.staged && unit.speed<.001 && Math.abs(unit.heading-straight)<1e-9);
        assert.ok(lane.length-unit.distance+half<crossingCenter-crossingDepth/2);
        assert.ok(oncoming.some(c=>c.admitted && c.lane===opposite));
        const flight=cityTraffic([],true);
        flow.cars.splice(0,flow.cars.length,...all);
        if(unit.bike)unit.bike.sprint=true;
        const packet=flow.snapshot();
        flow.cars.splice(0,all.length,unit,...oncoming);
        assert.ok(flight.restore(packet));
        const copy=flight.cars[unit.id];
        assert.ok(copy.staged && copy.admitted);
        if(unit.bus)assert.equal(copy.bus!.elapsed,dwell);
        if(unit.bike) {
          assert.ok(copy.bike!.sprint && !copy.bike!.drop);
          unit.bike.sprint=false;
        }
        packet[unit.id*6+5]-=1;
        assert.ok(!flight.restore(packet));
      }
      if(unit.lane===exit)break;
      if(Math.abs(turnCurvature(unit))>.01){
        turned=true;
        assert.ok(!unit.staged);
        if(unit.bus)assert.ok(Math.abs(turnCurvature(unit))*unit.speed**2<1.86);
      }
      if(i>=340)assert.ok(flow.signalHolds(seconds).has(to.index));
    }
    assert.ok(turned && unit.lane===exit && !unit.staged);
  }
});

test("the short Grand Avenue pocket carries Route 7 past the taper before a following car pulls alongside",()=>{
  const lane=loop.find(l=>l.to.x===-1000 && l.to.z===-804)!;
  assert.equal(lane.leftBay,compactBay);
  assert.ok(lane.pairedBay && reverseLane(lane).leftBay===compactBay);
  for(const wet of [false,true]){
    const flow=cityTraffic([],true),bus=flow.buses[0],through=flow.cars[1];
    const front=wet ? weatherFront("Rain"):undefined;
    flow.cars.splice(0,flow.cars.length,bus,through);
    Object.assign(bus,{lane,next:onward(lane),speed:10.6,distance:28});
    Object.assign(through,{lane,next:lane.to.exits.find(e=>e.dx===lane.dx),speed:10.6,distance:12});
    locate(bus);
    locate(through);
    let left=false,right=false;
    for(let k=0;k<440;k++){
      const {x,z}=bus;
      flow.step(.05,signalCycle-lane.to.offset+17+k*.05,undefined,undefined,front);
      const curvature=turnCurvature(bus);
      if(curvature<0)left=true;
      if(curvature>0 && left)right=true;
      assert.ok(Math.abs(curvature)*bus.speed**2<=1.86);
      assert.ok(Math.hypot(bus.x-x,bus.z-z)<=bus.speed*.05+.0001);
      if(lane.length-bus.distance+4>stopBar+compactBay.storage)
        assert.ok(bus.distance-through.distance>=4+trafficBody(through).length/2+1.74);
    }
    assert.ok(left && right);
    for(const c of flow.cars) {
      assert.ok(!c.admitted && c.speed<1e-9);
      assert.ok(Math.abs(lane.length-c.distance-trafficBody(c).length/2-stopBar)<.001);
    }
    assert.equal(bus.z,lane.to.z);
    assert.equal(through.z,lane.to.z-medianOffset);
  }
});

test("a taper shares the same pose and steering with a flight joining mid-turn",()=>{
  const a=cityTraffic(),b=cityTraffic();
  const lane=lanes.find(l=>l.leftBay && l.dz===-1)!;
  const next=lane.to.exits.find(l=>turnSign(lane,l)<0)!;
  const car=a.cars[0];
  const {entry,taper}=lane.leftBay!;
  Object.assign(car,{lane,next,distance:lane.length-entry+taper*.25});
  locate(car);
  assert.ok(turnCurvature(car)<0);
  assert.ok(b.restore(a.snapshot()));
  const copy=b.cars[0];
  assert.ok(Math.hypot(car.x-copy.x,car.z-copy.z)<.001);
  assert.ok(Math.abs(car.heading-copy.heading)<1e-5);
  car.distance+=taper*.5;
  locate(car);
  assert.ok(turnCurvature(car)>0);
});

test("a driver stops behind the bar at Birch, waits for through traffic, then turns",()=>{
  const flow=cityTraffic();
  const lane=stopLanes.find(l=>l.to.x===-1220 && l.to.z===108)!;
  const next=lane.to.exits.find(e=>e.dx===-1)!;
  const through=lanes.find(e=>e.to===lane.to && e.dx===-1)!;
  flow.cars.length=2;
  const [driver,other]=flow.cars;
  const line=lane.length-stopBar-trafficBody(driver).length/2;
  Object.assign(driver,{lane,next,speed:3,distance:line-4});
  Object.assign(other,{lane:through,next,speed:10,distance:through.length-55});
  locate(driver);
  locate(other);
  let stopped=0,passed=false;
  for(let tick=1;tick<=300 && !driver.admitted;tick++){
    flow.step(.05,tick*.05);
    if(driver.admitted)break;
    if(driver.speed<1e-6) {
      assert.ok(Math.abs(driver.distance-line)<.001);
      stopped++;
    }
    if(other.admitted)passed=true;
  }
  assert.ok(stopped>=16 && passed && driver.admitted);
  assert.equal(other.lane,next);
});

test("Westview yields across the median to a driver coming down Ridge Highway",()=>{
  for(const dx of [-1,0,1]){
    // The left turn off Library can be reserved before the second pose
    // reveals the approaching Sierra's speed. Recheck before crossing.
    const flow=cityTraffic();
    const lane=lanes.find(l=>l.to===ridgeJunction && l.dx===dx)!;
    const next=ridgeJunction.exits.find(e=>e.dx===(dx || 1))!;
    flow.cars.length=1;
    const car=flow.cars[0],line=lane.length-stopBar-trafficBody(car).length/2;
    Object.assign(car,{lane,next,speed:0,distance:line});
    locate(car);
    const {samples,radius}=contactShape("sierra");
    const rain=weatherFront("Rain");
    const distance=dx<0 ? 54:dx>0 ? 78:86;
    for(let tick=0;tick<280 && car.lane===lane;tick++) {
      const p={x:ridgeJunction.x+medianOffset,z:ridgeJunction.z+distance-16*.05*tick,heading:Math.PI/2};
      flow.step(.05,tick*.05,driverBody(p,"sierra"),undefined,rain);
      if(dx && p.z>ridgeJunction.z)assert.ok(Math.abs(car.distance-line)<.001);
      for(const u of samples)assert.ok(!touchesCar(car,p.x,p.z+u,radius));
    }
    assert.equal(car.lane,next);
  }
});

for(const [street,x] of [["Library Street",-1000],["Union Square",-1110]] as const)
test(street+" traffic slows to 20 by the Marina sign and waits for 25 on the return",()=>{
  for(const dz of [-1,1])for(const rain of [false,true]){
    const lane=lanes.find(l=>l.to.x===x && l.to.z===-1150 && l.dz===dz)!;
    const next=lane.to.exits.find(e=>e.dz===dz)!;
    assert.ok(speedSigns.includes(next));
    assert.equal(postedMph(next),dz<0 ? 20:25);
    const flow=cityTraffic();
    flow.cars.length=1;
    const [car]=flow.cars;
    const weather=weatherFront(rain ? "Rain":"Clear");
    const mph=.44704*(rain ? .82:1);
    Object.assign(car,{lane,next,distance:lane.length-44,cruise:14,speed:postedMph(lane)!*mph});
    locate(car);
    let braking=false,passed=false;
    for(let tick=0;tick<300;tick++){
      const before=car.speed;
      flow.step(.05,tick*.05,undefined,undefined,weather);
      assert.ok(before-car.speed<.1);
      if(car.braking)braking=true;
      if(car.lane!==next || car.distance<signDistance){
        if(dz>0)assert.ok(car.speed<=20*mph+.001);
      } else {
        if(dz<0)assert.ok(car.speed<=20*mph+.001);
        if(car.distance>signDistance+24){passed=true;break;}
      }
    }
    assert.ok(passed);
    assert.equal(braking,dz<0);
    assert.ok(Math.abs(car.speed-postedMph(next)!*mph)<.001);
  }
});

test("a reserved turn at Willow waits if a driver pulls away on Library, then clears",()=>{
  const lane=lanes.find(l=>l.to.x===-1000 && l.to.z===-324 && l.dz===1)!;
  const next=lane.to.exits.find(e=>e.dx===1)!;
  for(const kind of ["integra","sierra"] as const)for(const launch of [true,false]){
    const flow=cityTraffic();
    const turning=flow.cars.find(c=>c.lane===lane && c.next===next)!;
    flow.cars.splice(0,flow.cars.length,turning);
    const weather=weatherFront(kind==="sierra" ? "Rain":"Clear");
    const {samples,radius}=contactShape(kind);
    let granted=Infinity,held=false;
    for(let tick=0;tick<300 && turning.lane===lane;tick++){
      // Start just after the reservation, eight ticks into the initial gap.
      const t=launch ? Math.max(0,(2*Math.floor(tick/2)-granted-8)*.05):0;
      const travel=t<3 ? 1.5*t*t:13.5+9*(t-3);
      const p={x:-1000+medianOffset,z:-296-travel,heading:Math.PI/2};
      flow.step(.05,tick*.05,driverBody(p,kind),undefined,weather);
      if(turning.admitted)granted=Math.min(granted,tick);
      if(turning.blockedByPlayer && turning.speed<.1)held=true;
      for(const offset of samples)assert.ok(!touchesCar(turning,p.x,p.z+offset,radius));
    }
    assert.equal(held,launch);
    assert.ok(Number.isFinite(granted) && turning.lane===next);
  }
});

test("a stopped right turn onto Airport Road can share only the far-side through movement",()=>{
  const lane=stopLanes.find(l=>l.to.x===-780 && l.to.z===-216 && l.dz===1)!;
  const exit=lane.to.exits.find(l=>turnSign(lane,l)>0)!;
  assert.ok(exit.outer);
  for(const path of ["far","near","left"]) {
    const flow=cityTraffic();
    flow.cars.length=2;
    const [turn,other]=flow.cars;
    const main=lanes.find(l=>l.to===lane.to && (path==="near" ? l.dx===exit.dx:l.from===exit.to))!;
    const next=main.to.exits.find(l=>path==="left" ? l.to===lane.from:l.dx===main.dx)!;
    Object.assign(turn,{lane,next:exit,speed:0,cruise:9,distance:lane.length-stopBar-2.9});
    Object.assign(other,{lane:main,next,speed:10,cruise:10,distance:main.length-26,enteredOuter:path!=="left"});
    locate(turn);
    locate(other);
    let together=false;
    for(let i=0;i<300 && (turn.lane===lane || other.lane===main);i++){
      flow.step(.05,i*.05);
      if(turn.lane===lane && other.lane===main && turn.admitted && other.admitted)together=true;
    }
    assert.equal(together,path==="far",path);
    assert.ok(turn.lane===exit && other.lane===next);
  }
});

test("a left turn off Airport Road yields across the opposing lane even on split city ticks",()=>{
  const lane=lanes.find(l=>l.to.x===-1110 && l.to.z===-216 && l.dx===1)!;
  const next=lane.to.exits.find(e=>e.dz===-1)!;
  for(const start of [25,30,35,40,45,50,55]){
    const flow=cityTraffic();
    flow.cars.length=1;
    const [car]=flow.cars;
    const line=lane.length-stopBar-trafficBody(car).length/2;
    Object.assign(car,{lane,next,speed:5.4,distance:line-6});
    locate(car);
    // The driving tab publishes its pose once per frame. Both of the
    // city's 50 ms substeps see that same northbound truck.
    let stopped=false;
    for(let t=0;t<320 && car.lane===lane;t++){
      const driver={x:lane.to.x+start-Math.floor(t/2),z:lane.to.z-localOffset};
      flow.step(.05,t*.05,driver);
      if(!car.admitted && car.speed<.02)stopped=true;
      if(driver.x>=lane.to.x-5)assert.equal(car.admitted,false);
      for(const d of [-1,1,2.65])assert.ok(!touchesCar(car,driver.x+d,driver.z,1.2));
    }
    assert.ok(stopped && car.lane===next);
  }
});

test("Marina left turns check the orchard driveway before and after reserving Southport",()=>{
  const lane=lanes.find(l=>l.to.x===740 && l.to.z===-1150 && l.dx===1)!;
  const {samples,radius}=contactShape("sierra");
  for(const launch of [0,1,2,Infinity]){
    const flow=cityTraffic();
    flow.cars.length=1;
    const [car]=flow.cars;
    const next=lane.to.exits.find(e=>turnSign(lane,e)<0)!;
    Object.assign(car,{lane,next,speed:0,distance:lane.length-stopBar-trafficBody(car).length/2});
    locate(car);
    // Either vehicle can start first. Leave the truck behind its bar
    // throughout the last case to check it doesn't lock up the junction.
    for(let tick=0;tick<280 && car.lane===lane;tick++){
      const t=tick*.05,x=756-1.6*Math.max(0,t-launch)**2,z=lane.to.z-localOffset;
      flow.step(.05,t,driverBody({x,z,heading:0},"sierra"));
      if(!launch && x>=lane.to.x-5)assert.ok(!car.admitted);
      if(launch && tick===19)assert.ok(car.admitted);
      for(const d of samples)assert.ok(!touchesCar(car,x+d,z,radius),`truck starts at ${launch}s, contact at ${t}s`);
    }
    assert.equal(car.lane,next);
  }
});

test("a left turn yields to an oncoming through car but opposed left turns can both finish",()=>{
  for(const turn of [false,true]){
    const flow=cityTraffic();
    const lane=lanes.find(l=>l.to.x===-1750 && l.to.z===-216 && l.dx===1)!;
    const opposing=lanes.find(l=>l.to===lane.to && l.dx===-1)!;
    const next=lane.to.exits.find(e=>e.dz===-1)!;
    const onward=lane.to.exits.find(e=>turn ? e.dz===1:e.dx===-1)!;
    flow.cars.length=2;
    const [a,b]=flow.cars;
    Object.assign(a,{lane,next,speed:5,distance:lane.length-20});
    Object.assign(b,{lane:opposing,next:onward,speed:10,distance:opposing.length-38});
    locate(a);
    locate(b);
    let first;
    for(let t=0;t<400 && (a.lane===lane || b.lane===opposing);t++){
      flow.step(.05,t*.05);
      if(!first && (a.admitted || b.admitted))first=a.admitted ? a:b;
    }
    if(!turn)assert.ok(first===b);
    assert.ok(a.lane===next && b.lane===onward);
  }
});
