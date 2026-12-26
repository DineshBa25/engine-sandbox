import {test, type TestContext} from "node:test";
import assert from "node:assert/strict";
import {buildNow,createCityEntry,waitForCityFiles} from "../src/city/entry";
import * as T from "three";
import type {ViewRenderer} from "../src/city/firstView";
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
  const changes:boolean[]=[];
  const entry=createCityEntry(canvas as unknown as HTMLCanvasElement,build,active=>changes.push(active));
  return {...entry,changes,stop,canvas,dialog,message,press:(held:boolean)=>{pressed=held;},
    status:()=>{assert.equal(modal,visible);return {busy,visible,failures};}};
}

function renderer(log:string[]):ViewRenderer {
  return {
    compile(){log.push("compile");return new Set();},
    initTexture(){log.push("upload");},
    render(){log.push("draw");}
  };
}

function present(view:ReturnType<typeof fixture>,advanceFrame=true) {
  const log:string[]=[];
  view.render(renderer(log),new T.Scene(),new T.PerspectiveCamera());
  assert.equal(view.message.textContent,"Preparing materials");
  assert.equal(view.prepare(true),false);
  assert.equal(view.message.textContent,"Loading textures");
  assert.equal(view.prepare(true),false);
  assert.deepEqual(log,["compile","draw"]);
  if(advanceFrame)assert.equal(view.prepare(true),false);
}

function inputClock(t:TestContext) {
  let now=0;
  t.mock.method(performance,"now",()=>now);
  return (ms=17)=>{now+=ms;};
}

test("a pending city download yields each frame and only the current visit builds",async t=>{
  const advance=inputClock(t);
  const file=Promise.withResolvers<string>();
  let starts=0;
  const built:string[]=[];
  const view=fixture(function*(){
    const visit=++starts;
    const data=yield* waitForCityFiles(file.promise);
    built.push(visit+" "+data);
  });
  assert.ok(view.prepare(false));
  assert.equal(starts,0);
  assert.equal(view.prepare(true),false);
  for(let n=0;n<4;n++)assert.equal(view.prepare(true),false);
  assert.equal(starts,1);
  assert.equal(view.message.textContent,"Loading city files");
  assert.ok(view.prepare(false));
  assert.deepEqual(view.status(),{busy:false,visible:false,failures:0});
  file.resolve("ready");
  await file.promise;
  assert.deepEqual(built,[]);
  assert.equal(view.prepare(true),false);
  assert.equal(view.prepare(true),false);
  await file.promise;
  assert.ok(view.prepare(true));
  present(view);
  view.prepare(true);
  advance();
  assert.ok(view.prepare(true));
  assert.deepEqual(built,["2 ready"]);
  assert.deepEqual(view.changes,[true,false,true,false]);
  view.dispose();
  view.stop();
});

test("a failed download releases the city hold and only reports a live failure",async()=>{
  for(const cancel of [false,true]) {
    const file=Promise.withResolvers<string>();
    const view=fixture(function*(){
      yield* waitForCityFiles(file.promise);
      assert.fail("cannot build scenery without the module");
    });
    view.prepare(true);
    view.prepare(true);
    if(cancel)view.prepare(false);
    file.reject(new Error("offline"));
    await Promise.resolve();
    assert.equal(view.prepare(!cancel),cancel);
    assert.deepEqual(view.status(),{busy:false,visible:false,failures:cancel ? 0 : 1});
    assert.deepEqual(view.changes,[true,false]);
    view.dispose();
    view.stop();
  }
});

test("the opening hold spans uploads and releases once on presentation, cancellation or failure",t=>{
  const advance=inputClock(t);
  const view=fixture(function*(){});
  view.prepare(true);
  assert.ok(view.prepare(true));
  present(view);
  view.prepare(true);
  assert.deepEqual(view.changes,[true]);
  advance();
  assert.ok(view.prepare(true));
  view.stop();
  view.dispose();
  assert.deepEqual(view.changes,[true,false]);
  for(const fail of [false,true]) {
    const aborted=fixture(function*(){if(fail)throw Error("fixture");});
    aborted.prepare(true);
    aborted.prepare(fail);
    aborted.dispose();
    assert.deepEqual(aborted.changes,[true,false]);
    aborted.stop();
  }
});

test("a tap delivered after two separate post-draw frames still belongs to Back",t=>{
  const advance=inputClock(t);
  const view=fixture(function*(){});
  view.prepare(true);
  assert.ok(view.prepare(true));
  present(view,false);
  advance(4800);
  assert.equal(view.prepare(true),false);
  advance(27);
  assert.equal(view.prepare(true),false);
  const touch={pointerType:"touch",pointerId:8};
  view.dialog.dispatchEvent(Object.assign(new Event("pointerdown"),touch));
  advance(220);
  assert.equal(view.prepare(true),false);
  assert.deepEqual(view.status(),{busy:true,visible:true,failures:0});
  view.dialog.dispatchEvent(Object.assign(new Event("pointerup"),touch));
  view.dialog.dispatchEvent(new Event("click"));
  assert.ok(view.prepare(false));
  assert.deepEqual(view.status(),{busy:false,visible:false,failures:0});
  view.stop();
});

test("back-to-back animation callbacks cannot dismiss Back before queued input arrives",t=>{
  const advance=inputClock(t);
  const view=fixture(function*(){});
  assert.equal(view.prepare(true),false);
  assert.ok(view.prepare(true));
  present(view);
  advance(2500);
  assert.equal(view.prepare(true),false);
  advance(1);
  assert.equal(view.prepare(true),false);
  assert.deepEqual(view.status(),{busy:true,visible:true,failures:0});
  const touch={pointerType:"touch",pointerId:2};
  view.dialog.dispatchEvent(Object.assign(new Event("pointerdown"),touch));
  advance(150);
  assert.equal(view.prepare(true),false);
  view.dialog.dispatchEvent(Object.assign(new Event("pointerup"),touch));
  view.dialog.dispatchEvent(new Event("click"));
  assert.ok(view.prepare(false));
  assert.deepEqual(view.status(),{busy:false,visible:false,failures:0});
  view.stop();
});

test("the first city frame announces the build and the resident city needs no later delay",t=>{
  const advance=inputClock(t);
  let count=0;
  const view=fixture(function*(){count++;});
  assert.ok(view.prepare(false));
  assert.equal(view.prepare(true),false);
  assert.deepEqual(view.status(),{busy:true,visible:true,failures:0});
  assert.equal(count,0);
  assert.ok(view.prepare(true));
  present(view);
  assert.equal(view.message.textContent,"Drawing the city");
  assert.deepEqual(view.status(),{busy:true,visible:true,failures:0});
  assert.equal(view.prepare(true),false);
  assert.deepEqual(view.status(),{busy:true,visible:true,failures:0});
  advance();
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
  present(view);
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
    present(view);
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

test("cancelled fingers, lost capture and blur release the opening dialog",t=>{
  const advance=inputClock(t);
  for(const blur of [false,true]) {
    const view=fixture(function*(){});
    assert.equal(view.prepare(true),false);
    const touch=(type:string,pointerId:number)=>
      view.dialog.dispatchEvent(Object.assign(new Event(type),{pointerType:"touch",pointerId}));
    touch("pointerdown",1);
    touch("pointerdown",2);
    assert.ok(view.prepare(true));
    present(view);
    assert.equal(view.prepare(true),false);
    advance();
    touch("pointercancel",1);
    assert.equal(view.prepare(true),false);
    if(blur)view.canvas.ownerDocument.defaultView.dispatchEvent(new Event("blur"));
    else touch("lostpointercapture",2);
    assert.ok(view.prepare(true));
    assert.deepEqual(view.status(),{busy:false,visible:false,failures:0});
    view.stop();
  }
});

test("releasing a press outside Back or disposing during the first draw clears the modal",t=>{
  const advance=inputClock(t);
  for(const dispose of [false,true]){
    const view=fixture(function*(){});
    assert.equal(view.prepare(true),false);
    view.press(true);
    assert.ok(view.prepare(true));
    present(view);
    assert.equal(view.prepare(true),false);
    assert.equal(view.prepare(true),false);
    if(dispose)view.dispose();
    else {
      advance();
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
  present(view);
  assert.equal(attached,true);
  assert.equal(view.prepare(true),false);
  now+=17;
  assert.equal(view.prepare(true),true);
  assert.deepEqual(view.status(),{busy:false,visible:false,failures:0});
  view.stop();
});

test("leaving or unmounting during construction runs cleanup once and can restart",t=>{
  const advance=inputClock(t);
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
      present(view);
      assert.equal(view.prepare(true),false);
      advance();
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

function queuedRenderer(log:string[],wait:()=>number) {
  const sync={};
  const gl={
    SYNC_GPU_COMMANDS_COMPLETE:0x9117,TIMEOUT_EXPIRED:0x911b,
    fenceSync(condition:number,flags:number){
      assert.deepEqual([condition,flags],[this.SYNC_GPU_COMMANDS_COMPLETE,0]);
      log.push("fence");
      return sync;
    },
    flush(){log.push("flush");},
    clientWaitSync(token:WebGLSync,flags:number,timeout:number){
      assert.equal(token,sync);
      assert.deepEqual([flags,timeout],[0,0]);
      log.push("poll");
      return wait();
    },
    deleteSync(token:WebGLSync){assert.equal(token,sync);log.push("delete");}
  };
  return {...renderer(log),getContext:()=>gl as WebGL2RenderingContext};
}

test("Back during shader work releases the fence and never presents the abandoned view",()=>{
  const view=fixture(function*(){});
  const log:string[]=[];
  const gpu=queuedRenderer(log,()=>0x911b);
  assert.equal(view.prepare(true),false);
  assert.ok(view.prepare(true));
  view.render(gpu,new T.Scene(),new T.PerspectiveCamera());
  for(let frame=0;frame<3;frame++){
    assert.equal(view.prepare(true),false);
    assert.equal(view.message.textContent,"Preparing materials");
  }
  assert.deepEqual(log,["compile","fence","flush","poll","poll","poll"]);
  assert.ok(view.prepare(false));
  assert.equal(log.at(-1),"delete");
  assert.deepEqual(view.status(),{busy:false,visible:false,failures:0});
  assert.equal(view.prepare(true),false);
  assert.ok(view.prepare(true));
  present(view);
  assert.equal(log.length,7);
  view.stop();
});

test("material preparation resumes after completion, driver failure or a bounded wait",t=>{
  const advance=inputClock(t);
  for(const state of [0x911a,0x911c,0x911d,0x911b]){
    const log:string[]=[];
    let status=0x911b;
    const view=fixture(function*(){});
    const gpu=queuedRenderer(log,()=>status);
    view.prepare(true);
    assert.ok(view.prepare(true));
    view.render(gpu,new T.Scene(),new T.PerspectiveCamera());
    view.prepare(true);
    assert.equal(view.message.textContent,"Preparing materials");
    status=state;
    advance(state===0x911b?5000:16);
    view.prepare(true);
    assert.equal(view.message.textContent,"Loading textures");
    assert.equal(log.at(-1),"delete");
    view.prepare(true);
    assert.equal(log.at(-1),"draw");
    assert.equal(log.filter(e=>e==="delete").length,1);
    view.stop();
  }
});

test("leaving during uploads keeps the city, discards the old view and prepares a new one",t=>{
  const advance=inputClock(t);
  let builds=0;
  const view=fixture(function*(){builds++;});
  const log:string[]=[],old=renderer(log);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  assert.equal(view.prepare(true),false);
  assert.ok(view.prepare(true));
  view.render(old,scene,camera);
  assert.equal(view.prepare(true),false);
  assert.deepEqual(log,["compile"]);
  assert.ok(view.prepare(false));
  assert.deepEqual(view.status(),{busy:false,visible:false,failures:0});
  view.render(old,scene,camera);
  assert.deepEqual(log,["compile","draw"]);
  assert.equal(view.prepare(true),false);
  assert.ok(view.prepare(true));
  present(view);
  assert.equal(view.prepare(true),false);
  advance();
  assert.ok(view.prepare(true));
  assert.equal(builds,1);
  assert.deepEqual(log,["compile","draw"]);
  view.stop();
});

test("failure in first-frame preparation reports once, releases input and never retries",()=>{
  const view=fixture(function*(){});
  const log:string[]=[];
  const failing=renderer(log);
  failing.compile=()=>{log.push("error");throw Error("lost material");};
  assert.equal(view.prepare(true),false);
  assert.ok(view.prepare(true));
  view.render(failing,new T.Scene(),new T.PerspectiveCamera());
  for(let i=0;i<3;i++)assert.equal(view.prepare(true),false);
  assert.deepEqual(log,["error"]);
  assert.deepEqual(view.status(),{busy:false,visible:false,failures:1});
  view.stop();
});
