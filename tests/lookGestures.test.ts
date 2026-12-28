import assert from "node:assert/strict";
import { test } from "node:test";
import { lookGestures } from "../src/controls/lookGestures";

function seat(min=32,max=80,select?:(x:number,y:number)=>boolean) {
  const surface=Object.assign(new EventTarget(),{setPointerCapture(){}});
  const target=new EventTarget();
  Object.assign(globalThis,{window:target, document:new EventTarget()});
  const view={active:true,field:80,x:0,y:0,resets:0};
  const gestures=lookGestures(surface as HTMLCanvasElement,{
    select,active:()=>view.active,field:()=>view.field,
    pan:(dx,dy)=>{ view.x+=dx;view.y+=dy; },
    zoom:value=>{view.field=Math.max(min,Math.min(max,value));},
    reset:()=>{view.x=view.y=0;view.field=80;view.resets++;},
  });
  const point=(name:string,id:number,x:number,y=0)=>surface.dispatchEvent(Object.assign(new Event(name),{
    pointerId:id,button:0,pointerType:"touch",clientX:x,clientY:y,
  }));
  const wheel=(deltaY:number)=>surface.dispatchEvent(Object.assign(new Event("wheel",{cancelable:true}),{deltaY,deltaMode:0}));
  return {view,point,wheel,target,surface,...gestures};
}

function apparentScale(start:number,end:number) {
  return Math.tan(start*Math.PI/360)/Math.tan(end*Math.PI/360);
}

test("pinch distance determines magnification across cockpit and driver lenses",()=>{
  for(const field of [44,66,72,76,78,84,103]) {
    const {point,view}=seat(28,103);
    view.field=field;
    point("pointerdown",1,60);
    point("pointerdown",2,110);
    for(const distance of [60,70,85,100]) {
      point("pointermove",2,60+distance);
      const expected=Math.min(apparentScale(field,28),distance/50);
      assert.ok(Math.abs(apparentScale(field,view.field)-expected)<1e-9);
    }
    point("pointermove",2,125);
    assert.ok(Math.abs(apparentScale(field,view.field)-1.3)<1e-9);
  }
});

test("a two-finger pinch preserves bearing, including at the stops and on the first lift",()=>{
  const {view,point}=seat();
  point("pointerdown",1,60);
  point("pointermove",1,70,5);
  point("pointerdown",2,110,5);
  point("pointermove",1,10,5);
  point("pointermove",2,170,5);
  assert.equal(view.field,32);
  point("pointermove",1,50,5);
  point("pointermove",2,130,5);
  assert.ok(Math.abs(apparentScale(80,view.field)-2)<1e-9);
  assert.deepEqual([view.x,view.y],[10,5]);
  const magnified=view.field;
  point("pointerdown",3,85);
  point("lostpointercapture",3,100);
  point("pointermove",3,200);
  assert.deepEqual([view.x,view.y,view.field],[10,5,magnified]);
  point("pointerup",2,130,5);
  point("pointermove",1,54,7);
  assert.deepEqual([view.x,view.y,view.field],[14,7,magnified]);
  point("pointercancel",1,54,7);
  point("pointermove",1,200,200);
  assert.deepEqual([view.x,view.y],[14,7]);
});

test("touch reset is local, a pinch cannot trigger it and interruptions forget captured fingers",()=>{
  const {view,point,target,clear}=seat();
  const tap=(x:number)=>{point("pointerdown",3,x);point("pointerup",3,x);};
  point("pointerdown",1,20);
  point("pointerdown",2,70);
  point("pointermove",2,120);
  point("pointerup",1,20);
  point("pointerup",2,120);
  tap(120);
  tap(200);
  assert.ok(Math.abs(apparentScale(80,view.field)-2)<1e-9);
  tap(195);
  assert.equal(view.field,80);
  assert.equal(view.resets,1);
  for (const kind of ["blur","resize","pagehide","seat change"]) {
    point("pointerdown",1,40);
    if (kind==="seat change") clear();
    else target.dispatchEvent(new Event(kind));
    point("pointermove",1,90);
    assert.equal(view.x,0);
  }
});

test("wheel input is scoped to the active camera and ignored after disposal",()=>{
  const {view,point,wheel,dispose}=seat();
  view.active=false;
  assert.ok(wheel(-100));
  point("pointerdown",1,90);
  point("pointermove",1,60);
  assert.deepEqual([view.x,view.field],[0,80]);
  view.active=true;
  assert.equal(wheel(-100),false);
  const lens=view.field;
  assert.ok(Math.abs(apparentScale(80,lens)-Math.exp(.1))<1e-9);
  dispose();
  assert.ok(wheel(-100));
  assert.equal(view.field,lens);
});

test("two quick picks on an instrument leave the map enlarged, a background double click still resets",()=>{
  const {view,point,surface}=seat(16,80,x=>x>50);
  function twice(x:number){
    for(let i=0;i<2;i++){
      point("pointerdown",2,x);
      point("pointerup",2,x);
    }
    surface.dispatchEvent(new Event("dblclick"));
  }
  twice(80);
  assert.equal(view.resets,0);
  twice(20);
  assert.ok(view.resets>0);
});

test("a steady press can realign the standby instrument, a drag or interrupted press cannot",()=>{
  const surface=Object.assign(new EventTarget(),{setPointerCapture(){}});
  const target=new EventTarget();
  Object.assign(globalThis,{window:target,document:new EventTarget()});
  let pans=0,holds=0;
  const gestures=lookGestures(surface as HTMLCanvasElement,{
    active:()=>true,steadyTap:()=>true,select:()=>false,hold:()=>{holds++;return true;},
    pan:x=>{pans+=x;},field:()=>5,zoom:()=>{},reset:()=>{},
  });
  const pointer=(kind:string,time:number,x=200)=>{
    const e=Object.assign(new Event(kind),{pointerId:1,button:0,pointerType:"touch",clientX:x,clientY:180});
    surface.dispatchEvent(Object.defineProperty(e,"timeStamp",{value:time}));
  };
  pointer("pointerdown",10);
  pointer("pointermove",600,202);
  pointer("pointerup",2010,203);
  assert.deepEqual([holds,pans],[1,0]);
  pointer("pointerdown",3000);
  pointer("pointerup",4999);
  pointer("pointerdown",5000);
  pointer("pointermove",6200,218);
  pointer("pointerup",7300);
  assert.deepEqual([holds,pans],[1,18]);
  pointer("pointerdown",8000);
  target.dispatchEvent(new Event("blur"));
  pointer("pointerup",11000);
  assert.equal(holds,1);
  gestures.dispose();
});

test("one touch on the installed knob cannot also operate the new dialog under the finger",()=>{
  const {point,surface,dispose}=seat(16,80,x=>x>50);
  const finish=()=>surface.dispatchEvent(new Event("touchend",{cancelable:true}));
  point("pointerdown",1,140);
  point("pointerup",1,140);
  assert.equal(finish(),false);
  assert.equal(finish(),true);
  point("pointerdown",2,25);
  point("pointerup",2,25);
  assert.equal(finish(),true);
  point("pointerdown",3,155);
  point("pointercancel",3,155);
  assert.equal(finish(),true);
  dispose();
});
