import {test} from "node:test";
import assert from "node:assert/strict";
import {buildNow,createCityEntry} from "../src/city/entry";
import {watchGraphics} from "../src/components/graphics";

function fixture(build:()=>Generator<string|void,void>) {
  let busy=false, visible=false, failures=0, modal=false;
  let pressed=false;
  const dialog=Object.assign(new EventTarget(),{
    append:()=>{visible=true;},showModal:()=>{modal=true;},close:()=>{modal=false;},
    matches:(selector:string)=>selector===":active" && pressed,
  });
  const message={textContent:"",setAttribute(){},remove(){visible=false;}};
  const canvas=Object.assign(new EventTarget(),{
    ownerDocument:{createElement:()=>message,defaultView:new EventTarget()},
    closest:()=>({querySelector:()=>dialog}),
    setAttribute:(key:string,value:string)=>{busy=key==="aria-busy" && value==="true";},
    removeAttribute:()=>{busy=false;},
  });
  const stop=watchGraphics(canvas,target=>target===canvas,()=>{},()=>failures++);
  const entry=createCityEntry(canvas as unknown as HTMLCanvasElement,build);
  return {...entry,stop,canvas,dialog,message,press:(held:boolean)=>{pressed=held;},
    status:()=>{assert.equal(modal,visible);return {busy,visible,failures};}};
}

test("the first city frame announces the build and the resident city needs no later delay",()=>{
  let count=0;
  const view=fixture(function*(){count++;});
  assert.ok(view.prepare(false));
  assert.equal(view.prepare(true),false);
  assert.deepEqual(view.status(),{busy:true,visible:true,failures:0});
  assert.equal(count,0);
  assert.ok(view.prepare(true));
  assert.equal(view.message.textContent,"Drawing the city");
  assert.deepEqual(view.status(),{busy:true,visible:true,failures:0});
  assert.equal(view.prepare(true),false);
  assert.deepEqual(view.status(),{busy:true,visible:true,failures:0});
  assert.ok(view.prepare(true));
  assert.deepEqual(view.status(),{busy:false,visible:false,failures:0});
  for(const requested of [true,false,true,false,true])assert.ok(view.prepare(requested));
  assert.equal(count,1);
  view.stop();
});

test("Back still owns a press on the first draw and releases the ready city without rebuilding",()=>{
  let builds=0;
  const view=fixture(function*(){builds++;});
  assert.equal(view.prepare(true),false);
  assert.ok(view.prepare(true));
  view.press(true);
  assert.equal(view.prepare(true),false);
  assert.equal(view.prepare(true),false);
  assert.deepEqual(view.status(),{busy:true,visible:true,failures:0});
  assert.ok(view.prepare(false));
  assert.deepEqual(view.status(),{busy:false,visible:false,failures:0});
  view.press(false);
  assert.ok(view.prepare(true));
  assert.equal(builds,1);
  view.stop();
});

test("a delayed click stays inside the loading dialog and an abandoned tap can expire",t=>{
  let now=10;
  t.mock.method(performance,"now",()=>now);
  for(const click of [true,false]) {
    const view=fixture(function*(){});
    assert.equal(view.prepare(true),false);
    assert.ok(view.prepare(true));
    assert.equal(view.prepare(true),false);
    const touch={pointerType:"touch",pointerId:3};
    view.dialog.dispatchEvent(Object.assign(new Event("pointerdown"),touch));
    for(let i=0;i<4;i++)assert.equal(view.prepare(true),false);
    view.dialog.dispatchEvent(Object.assign(new Event("pointerup"),touch));
    now+=100;
    assert.equal(view.prepare(true),false);
    assert.deepEqual(view.status(),{busy:true,visible:true,failures:0});
    if(click)view.dialog.dispatchEvent(new Event("click"));
    else now+=250;
    assert.ok(view.prepare(true));
    assert.deepEqual(view.status(),{busy:false,visible:false,failures:0});
    view.stop();
  }
});

test("cancelled fingers, lost capture and blur release the opening dialog",()=>{
  for(const blur of [false,true]) {
    const view=fixture(function*(){});
    assert.equal(view.prepare(true),false);
    const touch=(type:string,pointerId:number)=>
      view.dialog.dispatchEvent(Object.assign(new Event(type),{pointerType:"touch",pointerId}));
    touch("pointerdown",1);
    touch("pointerdown",2);
    assert.ok(view.prepare(true));
    assert.equal(view.prepare(true),false);
    touch("pointercancel",1);
    assert.equal(view.prepare(true),false);
    if(blur)view.canvas.ownerDocument.defaultView.dispatchEvent(new Event("blur"));
    else touch("lostpointercapture",2);
    assert.ok(view.prepare(true));
    assert.deepEqual(view.status(),{busy:false,visible:false,failures:0});
    view.stop();
  }
});

test("releasing a press outside Back or disposing during the first draw clears the modal",()=>{
  for(const dispose of [false,true]){
    const view=fixture(function*(){});
    assert.equal(view.prepare(true),false);
    view.press(true);
    assert.ok(view.prepare(true));
    assert.equal(view.prepare(true),false);
    assert.equal(view.prepare(true),false);
    if(dispose)view.dispose();
    else {
      view.press(false);
      assert.ok(view.prepare(true));
    }
    assert.deepEqual(view.status(),{busy:false,visible:false,failures:0});
    view.stop();
  }
});

test("leaving or disposing a pending city frame clears the message without building",()=>{
  const view=fixture(function*(){assert.fail("cancelled build");});
  assert.equal(view.prepare(true),false);
  assert.ok(view.prepare(false));
  assert.deepEqual(view.status(),{busy:false,visible:false,failures:0});
  assert.equal(view.prepare(true),false);
  view.dispose();
  assert.deepEqual(view.status(),{busy:false,visible:false,failures:0});
  view.stop();
});

test("a construction exception reports one failure and never retries in the animation loop",()=>{
  let builds=0;
  const view=fixture(function*(){builds++; yield "Streets"; throw new Error("texture");});
  for(let i=0;i<6;i++)assert.equal(view.prepare(true),false);
  assert.equal(builds,1);
  view.stop();
  view.canvas.dispatchEvent(new Event("engine:city-error"));
  assert.deepEqual(view.status(),{busy:false,visible:false,failures:1});
});

test("budgeted work yields between pieces and publishes only the completed city", t=>{
  let now=0, attached=false;
  t.mock.method(performance,"now",()=>now);
  const view=fixture(function*(){
    yield "Downtown";
    for(let i=0;i<4;i++){
      now+=6;
      yield;
    }
    attached=true;
  });
  assert.equal(view.prepare(true),false);
  assert.equal(view.prepare(true),false);
  assert.equal(view.message.textContent,"Loading downtown");
  assert.equal(view.prepare(true),false);
  assert.equal(now,12);
  assert.equal(view.prepare(true),false);
  assert.equal(now,24);
  assert.equal(attached,false);
  assert.equal(view.prepare(true),true);
  assert.equal(attached,true);
  assert.equal(view.prepare(true),false);
  assert.equal(view.prepare(true),true);
  assert.deepEqual(view.status(),{busy:false,visible:false,failures:0});
  view.stop();
});

test("leaving or unmounting during construction runs cleanup once and can restart",()=>{
  const events:string[]=[];
  const view=fixture(function*(){
    events.push("opening");
    try {
      yield "Downtown";
      events.push("attached");
    } finally {
      events.push("closed");
    }
  });
  for(const action of ["leave","dispose","complete"]) {
    assert.equal(view.prepare(true),false);
    assert.equal(view.prepare(true),false);
    if(action==="leave")assert.equal(view.prepare(false),true);
    if(action==="dispose")view.dispose();
    if(action==="complete") {
      assert.ok(view.prepare(true));
      assert.equal(view.prepare(true),false);
      assert.ok(view.prepare(true));
    }
    assert.deepEqual(view.status(),{busy:false,visible:false,failures:0});
  }
  assert.deepEqual(events,["opening","closed","opening","closed","opening","attached","closed"]);
  view.stop();
});

test("synchronous fixtures run the same ordered work to completion",()=>{
  const pieces:string[]=[];
  const build=buildNow(function*(id:string) {
    pieces.push(id);
    yield "Streets";
    pieces.push("blocks");
    yield;
    return pieces.length;
  });
  assert.equal(build("city"),2);
  assert.deepEqual(pieces,["city","blocks"]);
});
