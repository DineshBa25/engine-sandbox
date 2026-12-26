import { test } from "node:test";
import assert from "node:assert/strict";
import { localOffset, medianOffset, halfRoad, travelWidth } from "../src/city/plan";
import { crossingCenter, crossingDepth, junctions, lanes, stopBar, tangent, turnLength } from "../src/city/junctions";
import { cityTraffic, locate, turnCurvature } from "../src/city/mobility";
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
