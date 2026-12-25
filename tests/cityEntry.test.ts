import {test} from "node:test";
import assert from "node:assert/strict";
import {buildNow,createCityEntry} from "../src/city/entry";
import {watchGraphics} from "../src/components/graphics";

function fixture(build:()=>Generator<string|void,void>) {
  let busy=false, visible=false, failures=0, modal=false;
  const dialog={append:()=>{visible=true;},showModal:()=>{modal=true;},close:()=>{modal=false;}};
  const message={textContent:"",setAttribute(){},remove(){visible=false;}};
  const canvas=Object.assign(new EventTarget(),{
    ownerDocument:{createElement:()=>message},
    closest:()=>({querySelector:()=>dialog}),
    setAttribute:(key:string,value:string)=>{busy=key==="aria-busy" && value==="true";},
    removeAttribute:()=>{busy=false;},
  });
  const stop=watchGraphics(canvas,target=>target===canvas,()=>{},()=>failures++);
  const entry=createCityEntry(canvas as unknown as HTMLCanvasElement,build);
  return {...entry,stop,canvas,message,status:()=>{assert.equal(modal,visible);return {busy,visible,failures};}};
}

test("the first city frame announces the build and the resident city needs no later delay",()=>{
  let count=0;
  const view=fixture(function*(){count++;});
  assert.ok(view.prepare(false));
  assert.equal(view.prepare(true),false);
  assert.deepEqual(view.status(),{busy:true,visible:true,failures:0});
  assert.equal(count,0);
  assert.ok(view.prepare(true));
  assert.deepEqual(view.status(),{busy:false,visible:false,failures:0});
  for(const requested of [true,false,true,false,true])assert.ok(view.prepare(requested));
  assert.equal(count,1);
  view.stop();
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
    if(action==="complete")assert.equal(view.prepare(true),true);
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
