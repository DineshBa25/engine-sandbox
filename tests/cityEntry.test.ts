import {test} from "node:test";
import assert from "node:assert/strict";
import {createCityEntry} from "../src/city/entry";
import {watchGraphics} from "../src/components/graphics";

function fixture(build:()=>void) {
  let busy=false, visible=false, failures=0;
  const canvas=Object.assign(new EventTarget(),{
    ownerDocument:{createElement:()=>({
      setAttribute(){},remove(){visible=false;},
    })},
    closest:()=>({append:()=>{visible=true;}}),
    setAttribute:(key:string,value:string)=>{busy=key==="aria-busy" && value==="true";},
    removeAttribute:()=>{busy=false;},
  });
  const stop=watchGraphics(canvas,target=>target===canvas,()=>{},()=>failures++);
  const entry=createCityEntry(canvas as unknown as HTMLCanvasElement,build);
  return {...entry,stop,canvas,status:()=>({busy,visible,failures})};
}

test("the first city frame announces the build and the resident city needs no later delay",()=>{
  let count=0;
  const view=fixture(()=>count++);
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
  const view=fixture(()=>assert.fail("cancelled build"));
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
  const view=fixture(()=>{builds++; throw new Error("texture");});
  for(let i=0;i<6;i++)assert.equal(view.prepare(true),false);
  assert.equal(builds,1);
  view.stop();
  view.canvas.dispatchEvent(new Event("engine:city-error"));
  assert.deepEqual(view.status(),{busy:false,visible:false,failures:1});
});
