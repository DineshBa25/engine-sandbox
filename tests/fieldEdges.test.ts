import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { depotRoad, depotWalk, walkCenter } from "../src/city/aviation/fieldWalks";
import { fieldEdges } from "../src/city/aviation/fieldEdges";
import { atRunwayBench, viewingPoint, viewingSeats, birchLane } from "../src/city/central";
import { birchJunction, crossingCenter } from "../src/city/junctions";
import { streetNetwork } from "../src/city/streets";
import { curbside } from "../src/city/walk";
import { home,halfRoad } from "../src/city/plan";
import { inlet } from "../src/city/drainage";
import { scenery } from "../src/city/scenery";
import { curbHeight } from "../src/city/paving";
import {passengerWalk,recessed} from "../src/city/airportBays";

test("the field fence keeps both public sidewalks and the apron entrance clear",t=>{
  const document=globalThis.document;
  t.after(()=>Object.assign(globalThis,{document}));
  const brush=new Proxy({},{get:()=>()=>brush});
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})}});
  const city=scenery(new T.Group());
  fieldEdges(city);
  for(const side of [-1,1]){
    const at=(d:number)=>(side===1 ? -216:108)+side*d;
    for(let x=-1740;x<=140;x++){
      const gate=side===1 && x>=-35 && x<=-19;
      if(gate)continue;
      const bay=side===1 && recessed(x,side);
      const foot=at(bay ? passengerWalk:9.1);
      assert.ok(!city.solids.blocked(x,foot,0,.65));
      assert.equal(city.pavingTops.height(x,foot),curbHeight);
      if(bay && recessed(x-.01,side) && recessed(x+.01,side))
        assert.equal(city.pavingTops.height(x,at(9.1)),undefined);
    }
    assert.ok(city.solids.blocked(-1128,at(14.4),0,.28));
    assert.equal(city.solids.beamReach(-1128,1,at(9),-1128,1,at(18)),1);
    assert.ok(!city.solids.blocked(-1128,at(14.4),3,.28));
  }
  const [a,b]=depotWalk.spans[0];
  for(let z=a+.8;z<b-.8;z+=.25){
    const x=depotRoad+walkCenter;
    assert.equal(city.pavingTops.height(x,z),curbHeight);
    assert.ok(!city.solids.blocked(x,z,0,.65));
    assert.ok(!city.solids.blocked(depotRoad+1.85,z,0,1.75));
  }
  for(const z of [65,0,-108,-172]){
    const foot=curbside({...home.truck,x:depotRoad+1.85,z,heading:Math.PI/2},city.solids.blocked)!;
    assert.deepEqual(foot,{x:depotRoad+walkCenter,z});
    assert.equal(city.pavingTops.height(foot.x,foot.z),curbHeight);
  }
  for(let z=-208;z<=-178;z+=.25){
    for(const x of [-30,-27,-24]){
      assert.ok(!city.solids.blocked(x,z,0,1.2));
      assert.equal(city.pavingTops.height(x,z),undefined);
    }
    for(const x of [-276,-83,-36,-18])assert.ok(!city.solids.blocked(x,z,0,.4));
  }
  for(let x=-1750;x<=150;x+=5)assert.ok(!city.solids.blocked(x,0,0,20));
  assert.ok(city.solids.blocked(-1267,96.51,0,.3));
  assert.ok(!city.solids.blocked(-1270,96.51,0,.6));
});

test("Birch parking opens onto the viewing area, with both seats and the gutter clear",t=>{
  const document=globalThis.document;
  t.after(()=>Object.assign(globalThis,{document}));
  const brush=new Proxy({},{get:()=>()=>brush});
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})}});
  const city=scenery(new T.Group());
  fieldEdges(city);
  streetNetwork(city);
  // A straight curb cut faces each residential corner, with no step
  // under the tactile pad and 1.45 m of level sidewalk behind it.
  for(const side of [-1,1])for(const offset of [-.45,0,.9]){
    const x=birchJunction.x+side*(crossingCenter+offset);
    for(let i=0;i<=29;i++){
      const depth=i*.075,z=birchLane-halfRoad-depth;
      const y=city.pavingTops.height(x,z);
      assert.ok(y!==undefined && Math.abs(y-Math.min(curbHeight,depth*.08))<1e-6);
      assert.ok(!city.solids.blocked(x,z,0,.35));
    }
  }
  const {x,z}=viewingPoint;
  const {gardens,spaces}=city.pine.birch;
  assert.equal(spaces.length,7);
  assert.equal((spaces[3].left+spaces[3].right)/2,x);
  for(const {left,right} of spaces){
    assert.ok(right-left>=8.19);
    const parked={...home.truck,x:(left+right)/2,z:birchLane-6.47};
    const foot=curbside(parked,city.solids.blocked)!;
    assert.equal(foot.x,parked.x);
    assert.equal(foot.z,birchLane-9.1);
    assert.equal(city.pavingTops.height(foot.x,foot.z),curbHeight);
    for(let u=left+1.2;u<=right-1.2;u+=.25)
      assert.ok(!city.solids.blocked(u,birchLane-6.47,0,1.18));
  }
  for(const u of gardens)assert.ok(city.solids.blocked(u,birchLane-6.47,0,.2));
  for(let u=-1322;u<-1228;u+=.25){
    assert.ok(!city.solids.blocked(u,birchLane-halfRoad+inlet.centre,0,inlet.halfWidth));
    assert.ok(!city.solids.blocked(u,birchLane-1.85,0,1.75));
  }
  for(let v=z-1.63;v<birchLane-halfRoad;v+=.1){
    assert.ok(!city.solids.blocked(x,v,curbHeight,.65));
    assert.equal(city.pavingTops.height(x,v),curbHeight);
  }
  for(const seat of viewingSeats){
    assert.ok(city.solids.blocked(seat.x,z,0,.3));
    assert.ok(!atRunwayBench({x:seat.x,z:z+1}) && !atRunwayBench({x,z:z-1}));
    for(let t=0;t<=1;t+=.1)assert.ok(!city.solids.blocked(x+(seat.x-x)*t,z-1,curbHeight,.4));
    const place=atRunwayBench({x:seat.x,z:z-1})?.place;
    assert.deepEqual(place?.stool,seat);
    assert.equal(place?.heading,Math.PI/2);
  }
});
