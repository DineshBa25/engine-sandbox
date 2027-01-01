import {afterEach,test} from "node:test";
import assert from "node:assert/strict";
import {cityQuality,loadQuality,setCityQuality,watchQuality} from "../src/city/quality";
import {sceneResolution} from "../src/city/resolution";

afterEach(()=>{
  setCityQuality("Auto");
  Reflect.deleteProperty(globalThis,"localStorage");
});

function probe(dpr=2,profile:"flight"|"road"="flight") {
  const writes:number[][]=[];
  const view=sceneResolution({setDrawingBufferSize(w,h,ratio){writes.push([w,h,ratio]);}},undefined,profile);
  let time=0;
  const frames=(n:number,ms:number)=>{
    for(let i=0;i<n;i++)view.frame(time+=ms);
  };
  view.resize(390,514,dpr,true);
  return {view,frames,writes,scale:()=>writes.at(-1)![2]};
}

test("a paused view wakes after a buffer change and sleeps at a fixed resolution",()=>{
  const events:string[]=[];
  const view=sceneResolution({setDrawingBufferSize(){events.push("resize");}},()=>events.push("wake"));
  view.resize(390,514,2,true);
  view.resize(390,514,2,true);
  view.frame(undefined);
  assert.deepEqual(events,["resize","wake"]);
  setCityQuality("Performance");
  for(let i=0;i<60;i++)view.frame(undefined);
  assert.deepEqual(events,["resize","wake","resize","wake"]);
});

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

test("road Auto recovers after a slow stretch on a capped phone and limits the extra pixels on rotation",()=>{
  const {view,frames,scale,writes}=probe(2,"road");
  view.resize(320,524,2,true);
  frames(122,50);
  assert.equal(scale(),1);
  frames(156,1000/30);
  assert.equal(scale(),1);
  frames(1,1000/30);
  assert.equal(scale(),1.5);
  frames(157,1000/30);
  assert.equal(scale(),2);
  view.resize(844,390,2,true);
  assert.equal(scale(),Math.sqrt(960*720/(844*390)));
  view.resize(1280,720,2,true);
  frames(360,33);
  assert.equal(scale(),1);
  assert.equal(writes.length,8);
  const aircraft=probe();
  aircraft.frames(122,50);
  aircraft.frames(400,1000/30);
  assert.equal(aircraft.scale(),1);
});

test("a brief oversized layout keeps phone detail ready without boosting the large canvas",()=>{
  const {view,frames,scale}=probe(2,"road");
  frames(122,50);
  frames(175,33);
  assert.equal(scale(),1.5);
  view.resize(1280,654,2,true);
  frames(8,33);
  assert.equal(scale(),1);
  view.resize(1024,702,2,true);
  frames(8,33);
  assert.equal(scale(),1);
  view.resize(844,390,2,true);
  assert.equal(scale(),Math.sqrt(960*720/(844*390)));
  frames(6,45);
  assert.equal(scale(),1);
  view.resize(1280,654,2,true);
  frames(8,33);
  view.resize(320,524,2,true);
  frames(200,33);
  assert.equal(scale(),1,"rolling back still starts the full cooldown");
});

test("a pause, sustained pressure or a settled large layout cancels the previous phone scale",()=>{
  for(const kind of ["pause","pressure","settled","display","quality"]){
    const {view,frames,scale}=probe(2,"road");
    frames(122,50);
    frames(175,33);
    assert.equal(scale(),1.5);
    view.resize(1280,654,2,true);
    frames(3,33);
    if(kind==="pause")view.frame(undefined);
    if(kind==="pressure")frames(6,44);
    if(kind==="settled")frames(94,33);
    if(kind==="display")view.resize(1280,654,1,true);
    if(kind==="quality"){setCityQuality("Performance");frames(2,33);}
    view.resize(320,524,2,true);
    assert.equal(scale(),1,kind);
  }
});

test("an over-budget road trial rolls back without bouncing through a rotation or a pause",()=>{
  const {view,frames,scale}=probe(2,"road");
  frames(122,50);
  frames(157,33);
  assert.equal(scale(),1.5);
  frames(2,100);
  frames(5,33);
  frames(5,45);
  assert.equal(scale(),1);
  view.frame(undefined,true);
  view.resize(844,390,2,true);
  frames(880,33);
  assert.equal(scale(),1);
  frames(80,33);
  assert.ok(scale()>1.4);
  setCityQuality("Performance");
  frames(400,33);
  assert.equal(scale(),1);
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

test("on foot Auto sharpens a still phone view, restoring the moving scale on the first input",()=>{
  const {view,scale,frames,writes}=probe();
  const pose={x:1177,z:-1047,height:2.93,heading:0,pitch:0,bank:0};
  frames(122,50);
  let now=6100;
  const read=(n:number)=>{for(let i=0;i<n;i++)view.frame(now+=50,false,pose);};
  read(25);
  assert.equal(scale(),1);
  read(30);
  assert.equal(scale(),1.5);
  pose.heading+=.01;
  read(1);
  assert.equal(scale(),1);
  read(25);
  assert.equal(scale(),1.5);
  view.frame(now+=50);
  assert.equal(scale(),1);
  read(26);
  view.resize(1280,720,2,true);
  read(50);
  assert.deepEqual(writes.map(w=>w[2]),[2,1.5,1,1.5,1,1.5,1,1.5,1]);
});

test("the extra detail backs off under pressure and respects pause and manual limits",()=>{
  const {view,scale,frames}=probe();
  const pose={x:0,z:0,height:0,heading:0,pitch:0,bank:0};
  frames(122,50);
  let now=6100;
  const read=(n:number,step=33)=>{for(let i=0;i<n;i++)view.frame(now+=step,false,pose);};
  read(46);
  assert.equal(scale(),1.5);
  read(1,100);read(3);
  assert.equal(scale(),1.5);
  read(6,50);read(50);
  assert.equal(scale(),1);
  read(950);
  assert.equal(scale(),1.5);
  view.frame(now+=33,true,pose);
  assert.equal(scale(),1);
  setCityQuality("Performance");
  read(80);
  assert.equal(scale(),1);
  setCityQuality("High");
  read(160,60);
  assert.equal(scale(),2);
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

test("covered scenes refresh at 4 Hz without holding back the first visible or paused camera frame",()=>{
  const {view,scale}=probe();
  for(let t=0;t<5000;t+=10)assert.equal(view.frame(t,true),t%250===0);
  assert.equal(view.frame(4990),true);
  assert.equal(view.frame(4991,true),true);
  assert.equal(view.frame(4992,true),false);
  assert.equal(view.frame(undefined),true);
  assert.equal(view.frame(undefined),true);
  for(let i=0;i<60;i++)assert.ok(view.frame(5000+50*i));
  assert.equal(scale(),2);
  assert.ok(view.frame(8000));
  assert.equal(scale(),1.5);
});

test("rotation, restoration, quality changes and a new clock invalidate a covered frame",()=>{
  const {view,scale}=probe();
  assert.ok(view.frame(1000,true));
  assert.equal(view.frame(1010,true),false);
  view.resize(844,390,2,true);
  assert.ok(view.frame(1020,true));
  assert.equal(view.frame(1030,true),false);
  view.invalidate();
  assert.ok(view.frame(1040,true));
  setCityQuality("Performance");
  assert.ok(view.frame(1050,true));
  assert.equal(scale(),1);
  assert.equal(view.frame(1060,true),false);
  assert.ok(view.frame(0,true));
  view.resize(844,390,2,false);
  assert.ok(view.frame(10,true));
  assert.equal(view.frame(20,true),false);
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
