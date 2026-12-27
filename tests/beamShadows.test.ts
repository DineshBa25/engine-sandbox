import {test} from "node:test";
import assert from "node:assert/strict";
import {trafficShadows} from "../src/city/beamShadows";
import {home,obstacles} from "../src/city/plan";
import {lampLayout} from "../src/city/fleet/lamps";
import {roadBodies} from "../src/city/fleet/specs";

test("each road light sees the closest bumper, including a rotated car or a gap on one side",()=>{
  const shade=trafficShadows(),{front,frontZ}=lampLayout("integra"),taxi=roadBodies.prius;
  const depths=shade.map.image.data;
  const p={...home.truck,x:0,z:0,heading:0};
  const axis=(i:number)=>depths[128*4+i];
  shade.begin(p,5,"integra","fog");
  const car=(x:number,z:number)=>shade.add(x,z,0,taxi.length,taxi.width);
  car(-11,-frontZ);
  assert.equal(axis(0),Math.round((11-front-taxi.length/2)*8));
  assert.equal(axis(1),255);
  assert.ok(axis(2)<255 && axis(3)===255);
  car(-7,-frontZ);
  car(-13,-frontZ);
  assert.equal(axis(0),Math.round((7-front-taxi.length/2)*8));
  shade.begin({...p,heading:Math.PI/2},5,"integra","high");
  shade.add(0,-10,0,5,2);
  assert.equal(axis(0),Math.round((9-front)*8));
  assert.equal(axis(0),axis(1));
  assert.equal(axis(2),255);
  assert.equal(axis(3),255);
});

test("the road shadow clears when a car moves away or another parking level is active",()=>{
  const s=trafficShadows();
  const p={...home.truck,x:0,z:0,heading:0};
  s.begin(p,1,"sierra","high");
  s.add(-8,0,Math.PI/3,4.2,2);
  s.upload();
  const {data}=s.map.image;
  assert.ok(data.some(x=>x<255));
  const version=s.map.version;
  s.begin(p,1,"sierra","high");
  s.add(10,0,0,4.2,2);
  s.add(-10,0,0,4.2,2,-3.6);
  s.add(-10,23,0,4.2,2);
  s.upload();
  assert.ok(data.every(x=>x===255));
  assert.equal(version,s.map.version);
  s.begin(p,1);
  assert.equal(s.enabled,false);
  s.map.dispose();
});

test("a post across a cell boundary masks just its own slice of one headlight",()=>{
  const blocks=obstacles(),shade=trafficShadows(),{front,frontZ}=lampLayout("integra");
  const p={...home.truck,x:-10,z:-frontZ,heading:Math.PI};
  const post=blocks.add(0,0,.105,.105,3.63);
  const wall=blocks.add(10,0,1,90,5);
  const visits:unknown[]=[];
  blocks.forEachBeamBlock(p.x,p.z,35,b=>visits.push(b));
  assert.deepEqual(visits,[post,wall]);
  shade.begin(p,5,"integra","low",blocks);
  const data=shade.map.image.data,mid=128*4;
  const back=Math.round((19.5-front)*8);
  assert.equal(data[mid],Math.round((10-front-.0525)*8));
  assert.equal(data[mid+1],back);
  for(const side of [-1,1])assert.equal(data[mid+side*4*3],back);
  shade.add(-4,0,0,2,2);
  assert.equal(data[mid],Math.round((5-front)*8));
  shade.begin(p,5,"integra","high");
  assert.ok(data.every(d=>d===255));
  shade.map.dispose();
});

test("a rising shutter clears the fog lamps first and an overhead deck casts no street shadow",()=>{
  const blocks=obstacles(),s=trafficShadows();
  const p={...home.truck,x:0,z:0,heading:Math.PI/2};
  blocks.add(0,-7,16,21,5.8,3);
  blocks.add(0,-7,12,2,.2);
  const sheet=blocks.add(0,-9,9,.1,2.4,0,()=>true);
  const {data}=s.map.image;
  sheet.clearance=.4;
  s.begin(p,1,"integra","fog",blocks);
  const mid=128*4;
  assert.ok(data[mid]<255 && data[mid+1]<255);
  assert.equal(data[mid+2],255);
  assert.equal(data[mid+3],255);
  sheet.clearance=1.6;
  s.begin(p,1,"integra","fog",blocks);
  assert.ok(data.every(d=>d===255));
  s.map.dispose();
});
