import {test} from "node:test";
import assert from "node:assert/strict";
import {directions} from "../src/city/navigation";
import {destinations,home,inWater} from "../src/city/plan";
import {ranks} from "../src/city/taxi/routes";
import {lanes} from "../src/city/junctions";

test("directions from Market Street reach every destination on land, including the airfield gate",()=>{
  for(const target of destinations) {
    const guide=directions(target.name);
    guide.update(home.truck);
    const {points,metres,destination}=guide.state;
    const end=ranks.find(r=>r.name===destination)!;
    if(target.name==="Airfield") assert.equal(destination,"Airfield gate");
    if(!metres) {assert.equal(target.name,"Market Street");continue;}
    assert.ok(Math.hypot(end.x-points.at(-1)!.x,end.z-points.at(-1)!.z)<11);
    for(let i=1;i<points.length;i++) {
      const a=points[i-1],b=points[i];
      if(i>1 && i<points.length-1) assert.ok(lanes.some(l=>l.from===a && l.to===b));
      for(let step=0;step<=50;step++) {
        const t=step/50;
        assert.ok(!inWater(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t),target.name);
      }
    }
    guide.update({...home.truck,x:end.x,z:end.z});
    assert.equal(guide.state.instruction,"Arrived");
    assert.equal(guide.state.metres,0);
  }
});

test("driving to the showroom gives correct turns, shorter distances and an arrival cue",()=>{
  const guide=directions("Alder Motors");
  let previous=Infinity;
  for(const [x,z,heading,instruction,next] of [
    [-375,-424,0,"Turn left",115],[-454,-424,0,"Turn left",36],
    [-492,-390,-Math.PI/2,"Turn right",174],[-492,-301,-Math.PI/2,"Turn right",85],
    [-645,-218,0,"Arrive",299],[-918,-218,0,"Arrive",26],[-929,-218,0,"Arrived",0]
  ] as const) {
    guide.update({x,z,heading});
    assert.equal(guide.state.instruction,instruction);
    assert.equal(guide.state.next,next);
    assert.ok(guide.state.metres<previous);
    previous=guide.state.metres;
  }
});

test("missing a turn replans from the actual approach without teleporting the driver",()=>{
  const g=directions("Alder Motors");
  g.update(home.truck);
  const driver={...home.truck,x:-553};
  g.update(driver);
  assert.equal(driver.x,-553);
  assert.equal(g.state.points[0].x,driver.x);
  assert.equal(g.state.points[1].x,-630);
  g.update({...home.truck,x:0,z:0});
  assert.equal(g.state.instruction,"Rejoin road");
});
