import {test} from "node:test";
import assert from "node:assert/strict";
import {Group,Mesh} from "three";
import {buildBanks} from "../src/city/highlands/landing/banks";
import {groundAt,lodge} from "../src/city/highlands/route";

function fixture() {
  const root=new Group();
  root.position.set(lodge.x,groundAt(lodge.x,lodge.z),lodge.z);
  const solids:number[][]=[];
  const work=buildBanks({
    root,
    solid(...args){solids.push(args);},
    movable(parent,shape,name,material) {
      const mesh=new Mesh(shape.finish(),material);
      mesh.name=name;
      parent.add(mesh);
      return mesh;
    },
  });
  return {root,solids,work};
}

test("a cancelled shoreline stops before either mesh is attached",()=>{
  const {root,solids,work}=fixture();
  for(let i=0;i<5;i++)assert.equal(work.next().done,false);
  assert.ok(solids.length>0 && solids.length<458);
  const count=solids.length;
  work.return(()=>{});
  assert.equal(work.next().done,true);
  assert.equal(root.children.length,0);
  assert.equal(solids.length,count);
});

test("building both banks in batches keeps the rocks, plants and distance thresholds",()=>{
  const {root,solids,work}=fixture();
  let checks=0;
  let step=work.next();
  while(!step.done) {
    assert.equal(root.children.length,0);
    checks++;
    step=work.next();
  }
  assert.ok(checks>60 && checks<300);
  assert.equal(solids.length,458);
  const meshes=root.children as Mesh[];
  // Painted cap centers share an index. The triangle counts stay unchanged.
  assert.deepEqual(meshes.map(m=>[m.name,m.geometry.attributes.position.count,m.geometry.index!.count/3]),[
    ["Lake walk / granite and alder",277756,99088],
    ["Lake walk / water lilies and cattails",52218,26202],
  ]);
  for(const distance of [194.99,195,707.99,708,60]) {
    step.value(distance);
    assert.deepEqual(meshes.map(m=>m.visible),[distance<708,distance<195]);
  }
});
