import assert from "node:assert/strict";
import { test } from "node:test";
import { lookGestures } from "../src/controls/lookGestures";

function seat() {
  const surface=Object.assign(new EventTarget(),{setPointerCapture(){}});
  const target=new EventTarget();
  Object.assign(globalThis,{window:target, document:new EventTarget()});
  const view={active:true,field:80,x:0,y:0,resets:0};
  const gestures=lookGestures(surface as HTMLCanvasElement,{
    active:()=>view.active,field:()=>view.field,
    pan:(dx,dy)=>{ view.x+=dx;view.y+=dy; },
    zoom:value=>{view.field=Math.max(32,Math.min(80,value));},
    reset:()=>{view.x=view.y=0;view.field=80;view.resets++;},
  });
  const point=(name:string,id:number,x:number,y=0)=>surface.dispatchEvent(Object.assign(new Event(name),{
    pointerId:id,button:0,pointerType:"touch",clientX:x,clientY:y,
  }));
  const wheel=(deltaY:number)=>surface.dispatchEvent(Object.assign(new Event("wheel",{cancelable:true}),{deltaY,deltaMode:0}));
  return {view,point,wheel,target,...gestures};
}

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
  assert.equal(view.field,40);
  assert.deepEqual([view.x,view.y],[10,5]);
  point("pointerdown",3,85);
  point("lostpointercapture",3,100);
  point("pointermove",3,200);
  assert.deepEqual([view.x,view.y,view.field],[10,5,40]);
  point("pointerup",2,130,5);
  point("pointermove",1,54,7);
  assert.deepEqual([view.x,view.y,view.field],[14,7,40]);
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
  assert.equal(view.field,40);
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
  assert.ok(lens<80);
  dispose();
  assert.ok(wheel(-100));
  assert.equal(view.field,lens);
});
