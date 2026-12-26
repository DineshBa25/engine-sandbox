import { test } from "node:test";
import assert from "node:assert/strict";
import { localOffset, medianOffset, halfRoad, travelWidth } from "../src/city/plan";
import { crossingCenter, crossingDepth, junctions, lanes, mustStop, stopLanes, stopBar, tangent, turnLength } from "../src/city/junctions";
import { cityTraffic, locate, touchesCar, turnCurvature } from "../src/city/mobility";
import { trafficBody } from "../src/city/fleet/specs";
import { roadSurface } from "../src/city/roadSurface";

test("painted approaches and bare junctions cover each connected block exactly once",()=>{
  const road=roadSurface();
  const p=road.getAttribute("position"),normal=road.getAttribute("normal"),uv=road.getAttribute("uv");
  let area=0;
  for(let i=0;i<p.count;i+=4) {
    const width=Math.hypot(p.getX(i+1)-p.getX(i),p.getZ(i+1)-p.getZ(i));
    const length=Math.hypot(p.getX(i+2)-p.getX(i),p.getZ(i+2)-p.getZ(i));
    area+=length*width;
    assert.equal(width,2*halfRoad);
    assert.ok(normal.getY(i)>.999 && length>0);
    const paint=uv.getY(i+1)-uv.getY(i)>.3;
    assert.equal(paint,length>2*halfRoad);
  }
  const total=junctions.length*(2*halfRoad)**2+
    lanes.reduce((sum,l)=>sum+(l.length-2*halfRoad)*halfRoad,0);
  assert.ok(Math.abs(area-total)<1e-5);
  assert.ok(stopBar-.2-crossingCenter-crossingDepth/2>=1.22);
  assert.equal(new Set(lanes.map(l=>l.offset)).size,2);
  assert.ok(localOffset>travelWidth/2 && medianOffset+travelWidth/2<halfRoad-2.5);
  road.dispose();
});

test("both directions of every bend meet the next lane with continuous position and heading",()=>{
  const car={...cityTraffic().cars[0]};
  let transitions=0;
  for(const lane of lanes) for(const next of lane.to.exits) {
    if(next.to===lane.from) continue;
    if(lane.offset!==next.offset) transitions++;
    Object.assign(car,{lane,next,distance:lane.length-tangent+turnLength(lane,next)});
    locate(car);
    assert.ok(Math.abs(car.x-(next.from.x+next.dx*tangent-next.dz*next.offset))<1e-7);
    assert.ok(Math.abs(car.z-(next.from.z+next.dz*tangent+next.dx*next.offset))<1e-7);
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
    assert.equal(through.length,2);
    assert.ok(through.every(e=>!mustStop(e.to.exits.find(l=>l.to===node)!)));
  }
  assert.ok(lanes.every(l=>l.to.x!==-1000 || l.to.z!==1260 || !mustStop(l)));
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
