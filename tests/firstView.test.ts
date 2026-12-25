import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {drawFirstView, type ViewRenderer} from "../src/city/firstView";

function texture() {
  const map=new T.DataTexture(new Uint8Array([120,40,25,255]),1,1);
  map.needsUpdate=true;
  return map;
}

test("first view compiles visible leaves with scene lighting and never reparents them",()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  const root=new T.Group(),hidden=new T.Group();
  scene.add(root,hidden);
  hidden.visible=false;
  root.position.z=-8;
  const box=new T.BoxGeometry();
  const make=(map=texture())=>new T.Mesh(box,new T.MeshBasicMaterial({map}));
  const map=texture(),a=make(map),b=make(map),unlit=make();
  const beyond=make(),layer=make(),empty=new T.InstancedMesh(box,make().material,1);
  const parent=make(),target=new T.WebGLRenderTarget(2,2),screen=make(target.texture);
  parent.add(make());
  parent.children[0].visible=false;
  hidden.add(make());
  beyond.position.x=90;
  layer.layers.set(2);
  empty.count=0;
  unlit.material.visible=false;
  root.add(a,b,beyond,layer,unlit,empty,parent,screen);
  const events:string[]=[];
  const renderer:ViewRenderer={
    compile(subject,eye,lighting){
      assert.equal(eye,camera);
      assert.equal(lighting,scene);
      assert.deepEqual(subject.children.map(o=>o.id),[a,b,screen].map(o=>o.id));
      assert.equal(a.parent,root);
      events.push("compile");
      return new Set();
    },
    initTexture(tex){
      assert.ok(tex===map || tex===parent.material.map);
      events.push(tex===map ? "shared":"parent");
    },
    render(world,eye){
      assert.equal(world,scene);
      assert.equal(eye,camera);
      events.push("draw");
    },
  };
  const tasks=drawFirstView(renderer,scene,camera);
  assert.ok(!tasks.next().done);
  assert.deepEqual(events,["compile"]);
  for(const _ of tasks) { /* texture batches */ }
  assert.deepEqual(events,["compile","shared","parent","draw"]);
  assert.equal(a.parent,root);
  assert.equal(b.parent,root);
  assert.equal(parent.children.length,1);
  target.dispose();
});

test("expensive texture uploads yield between calls and a cancelled view never draws",t=>{
  let now=0;
  t.mock.method(performance,"now",()=>now);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  for(let i=0;i<5;i++) {
    const m=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({map:texture()}));
    m.position.z=-3;
    scene.add(m);
  }
  const log:T.Texture[]=[];
  const steps=drawFirstView({
    compile:()=>new Set(),
    initTexture(tex){log.push(tex);now+=7;},
    render(){assert.fail("draw after cancellation");},
  },scene,camera);
  assert.ok(!steps.next().done);
  assert.equal(log.length,0);
  assert.ok(!steps.next().done);
  assert.equal(log.length,2);
  now+=600;
  assert.ok(!steps.next().done);
  assert.equal(log.length,4);
  steps.return();
  assert.ok(steps.next().done);
  assert.equal(log.length,4);
});
