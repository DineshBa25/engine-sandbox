import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {fieldSurface} from "../src/aircraft/airfield";
import {strip} from "../src/aircraft/flight";
import {bottomland,buildLowlands,channelX} from "../src/city/aviation/lowlands";
import {buildNow} from "../src/city/entry";
import {lighting} from "../src/city/lighting";
import {obstacles} from "../src/city/plan";
import {paintFields} from "../src/aircraft/fields";

test("South Inlet replaces a single patch of grass and keeps runway 36 clear",()=>{
  const c=new Proxy({}, {get:()=>()=>{}});
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>c})}});
  const root=new T.Group(),solids=obstacles();
  const ground=new T.Mesh(fieldSurface(bottomland));
  ground.position.y=-.09;
  root.add(ground);
  const setView=buildNow(buildLowlands)(root,lighting(),solids);
  root.updateMatrixWorld();
  const inset=root.children.find(child=>child!==ground && child instanceof T.Mesh)!;
  const [north,south,sea,hill]=bottomland;
  for(const x of [north-.1,north+.1,south-.1,south+.1]){
    for(const z of [sea+.3,-17.3,hill-.1,hill+.1]){
      const ray=new T.Raycaster(new T.Vector3(x,10,z),new T.Vector3(0,-1,0));
      const hits=ray.intersectObjects([ground,inset]);
      assert.equal(hits.length,1);
      assert.equal(hits[0].object,x>north && x<south && z<hill ? inset:ground);
      assert.ok(Math.abs(hits[0].point.y+.09)<1e-5);
    }
  }
  let roofs=0;
  solids.forEachBeamBlock(2300,-300,1700,b=>{
    assert.ok(b.height<(b.x-b.length/2-strip.start)/50,"clear the approach slope");
    assert.ok(Math.abs(b.x-channelX(b.z))>b.length/2+10,"keep the canal open");
    if(b.height>15)roofs++;
  });
  assert.ok(roofs>0);
  const farms=root.getObjectByName("South Inlet / tide farms")!;
  setView(2200,-26000);
  assert.ok(!farms.visible && inset.visible);
  setView(2200,0);
  assert.ok(farms.visible);
});

test("parcels crossing the grass texture edge meet identical plots on the opposite edge",()=>{
  type Point=[number,number];
  let marks=0;
  const tile={width:0,height:0,getContext:()=>({fillRect(){marks++;}})};
  Object.assign(globalThis,{document:{createElement:()=>tile}});
  const locations=new Set<string>();
  const plots:{color:string; corners:Point[]}[]=[];
  let path:Point[]=[];
  const brush={
    fillStyle:"",
    beginPath(){path=[];},
    moveTo(x:number,y:number){path.push([x,y]);},
    lineTo(x:number,y:number){path.push([x,y]);},
    fill(){plots.push({color:this.fillStyle,corners:path});},
    closePath(){},stroke(){},fillRect(){},
    drawImage(image:unknown,x:number,y:number){
      assert.equal(image,tile);
      locations.add(x+","+y);
    },
  };
  for(const _ of paintFields(brush as unknown as CanvasRenderingContext2D)){}
  assert.deepEqual([tile.width,tile.height],[256,256]);
  assert.equal(locations.size,16);
  assert.ok(marks*locations.size>=25000);
  for(let y=0;y<1024;y+=256)for(let x=0;x<1024;x+=256)assert.ok(locations.has(x+","+y));
  for(const axis of [0,1]){
    const crossing=plots.filter(({corners})=>
      corners.some(p=>p[axis]<0) && corners.some(p=>p[axis]>0));
    assert.ok(crossing.length>=8);
    for(const plot of crossing){
      const copy=plots.find(candidate=>candidate.color===plot.color &&
        candidate.corners.every((point,i)=>point.every((coordinate,j)=>
          Math.abs(coordinate-plot.corners[i][j]-(axis===j ? 1024:0))<1e-7)));
      assert.ok(copy,"unmatched corner on axis "+axis);
    }
  }
});
