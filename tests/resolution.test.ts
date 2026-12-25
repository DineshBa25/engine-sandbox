import {afterEach,test} from "node:test";
import assert from "node:assert/strict";
import {cityQuality,loadQuality,setCityQuality,watchQuality} from "../src/city/quality";
import {sceneResolution} from "../src/city/resolution";

afterEach(()=>{
  setCityQuality("Auto");
  Reflect.deleteProperty(globalThis,"localStorage");
});

function probe(dpr=2) {
  const writes:number[][]=[];
  const view=sceneResolution({setDrawingBufferSize(w,h,ratio){writes.push([w,h,ratio]);}});
  let time=0;
  const frames=(n:number,ms:number)=>{
    for(let i=0;i<n;i++)view.frame(time+=ms);
  };
  view.resize(390,514,dpr,true);
  return {view,frames,writes,scale:()=>writes.at(-1)![2]};
}

test("Auto steps down under sustained pressure, never below layout pixels, and recovers slowly",()=>{
  const {frames,writes,scale}=probe();
  frames(60,40);
  assert.equal(scale(),2);
  frames(1,40);
  assert.equal(scale(),1.5);
  frames(61,40);
  assert.equal(scale(),1);
  frames(61,50);
  assert.equal(writes.length,3);
  frames(143,16);
  assert.equal(scale(),1);
  frames(1,16);
  assert.equal(scale(),1.5);
  frames(157,16);
  assert.equal(scale(),2);
  assert.deepEqual(writes.map(w=>w[2]),[2,1.5,1,1.5,2]);
});

test("Auto ignores warmup, isolated spikes, paused samples and long gaps",()=>{
  const {frames,view,writes}=probe();
  frames(13,150);
  for(let i=0;i<4;i++){
    frames(29,50);
    frames(19,17);
  }
  frames(47,45);
  view.frame(undefined);
  frames(60,60);
  frames(1,3000);
  // The first frame after the gap anchors 12 warmup and 48 measured intervals.
  frames(59,60);
  assert.equal(writes.length,1);
  frames(1,60);
  assert.equal(writes.length,2);
});

test("manual choices act while paused, keep the studio sharp and avoid duplicate canvas resizes",()=>{
  const {frames,view,writes,scale}=probe();
  setCityQuality("Performance");
  view.frame(undefined);
  assert.equal(scale(),1);
  frames(500,15);
  view.resize(390,514,2,true);
  assert.equal(writes.length,2);
  view.resize(390,514,2,false);
  assert.equal(scale(),2);
  frames(200,50);
  assert.equal(scale(),2);
  view.resize(390,514,2,true);
  assert.equal(scale(),1);
  setCityQuality("High");
  frames(500,55);
  assert.equal(scale(),2);
  for(let i=0;i<10;i++)view.resize(390,514,2,true);
  assert.equal(writes.length,5);
});

test("rotation respects the full-HD ceiling and starts a fresh measurement window",()=>{
  const {frames,view,writes,scale}=probe(3);
  frames(60,50);
  view.resize(1440,900,3,true);
  assert.equal(scale(),Math.sqrt(1.6));
  frames(60,50);
  assert.equal(writes.length,2);
  frames(1,50);
  assert.equal(scale(),1);
  view.resize(1440,900,3,false);
  assert.equal(scale(),2);
  view.resize(390,514,.8,true);
  frames(200,50);
  assert.equal(scale(),.8);
  setCityQuality("Performance");
  view.frame(undefined);
  assert.equal(scale(),.8);
});

test("only valid graphics settings persist, and unavailable storage still allows a session change",()=>{
  let saved="";
  Object.assign(globalThis,{localStorage:{
    getItem:()=>saved,
    setItem:(key:string,value:string)=>{assert.equal(key,"sim.city-graphics.v1");saved=value;},
  }});
  let notifications=0;
  const remove=watchQuality(()=>notifications++);
  setCityQuality("High");
  setCityQuality("High");
  assert.equal(loadQuality(),"High");
  assert.equal(notifications,1);
  remove();
  for(const bad of ['{"mode":"Ultra"}','{"mode":true}',"null","{"]) {
    saved=bad;
    assert.equal(loadQuality(),"Auto");
  }
  Object.assign(globalThis,{localStorage:{
    getItem(){throw Error("denied");},setItem(){throw Error("denied");},
  }});
  setCityQuality("Performance");
  assert.equal(cityQuality(),"Performance");
  assert.equal(loadQuality(),"Auto");
  assert.equal(notifications,1);
});
