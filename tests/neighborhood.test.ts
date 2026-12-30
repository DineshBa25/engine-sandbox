import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { blocks } from "../src/city/plan";
import { bodies, modelFor, parkedId } from "../src/city/fleet/specs";
import { greenBlock, residential } from "../src/city/neighborhood";
import {cornerExtent,walkWidth} from "../src/city/curbRamps";
import { districts } from "../src/city/districts";
import { streetNetwork } from "../src/city/streets";
import { scenery } from "../src/city/scenery";
import { house } from "../src/city/architecture/homes";
import { bays } from "../src/city/architecture/homeBays";

const brush=new Proxy({},{get:()=>()=>brush});
Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})}});

test("all house styles face the street with one clear opening per window and a separate door bay",()=>{
  for(const side of [-1,1]) for(const h of [4.4,7.4]) for(let style=0;style<5;style++) {
    const city=scenery(new T.Group());
    const front=7.5*side;
    const openings=[bays.low,...h>6 ? [bays.high]:[]].flatMap(y=>
      [-bays.pitch,0,bays.pitch].filter(x=>x!==0 || y!==bays.low).map(x=>({x,y})));
    let walls=0;
    const sills:number[]=[];
    city.part=(shape,_,x,y,z,length,height,width,local,rotation)=>{
      if(shape!=="home") return;
      walls++;
      const normal=new T.Vector3(0,0,1);
      if(rotation) normal.applyQuaternion(rotation);
      assert.ok(Math.abs(normal.z-side)<1e-6);
    };
    city.box=(_,x,y,z,l,t,w)=>{
      const depth=(z-front)*side;
      if(depth-w/2>.18 || depth+w/2<0) return;
      for(const p of openings) {
        const across=Math.abs(p.x-x);
        if(across>=l/2+bays.halfWidth) continue;
        assert.ok(Math.abs(p.y-y)>=t/2+bays.halfHeight,"blocked pane on style "+style);
        if(across<.01 && l>=2*bays.halfWidth && y<p.y && p.y-y<1) sills.push(p.x+p.y);
      }
    };
    house(city,0,0,side,h,"#896554","#414344",style);
    assert.equal(walls,1);
    assert.deepEqual(sills.sort(),openings.map(p=>p.x+p.y).sort());
  }
});

test("lawns, driveways, walks and park paths tile the block once without hidden slabs",()=>{
  const sizes=new Set<string>();
  for(const {length,width} of blocks) {
    const key=length+"x"+width;
    if(sizes.has(key)) continue;
    sizes.add(key);
    // Exercise the ordinary park lawn and the textured one at Southport.
    for(const [park,bx,bz] of [[false,0,0],[true,0,0],[true,640,-1085]] as const) {
      const b={x:bx,z:bz,length,width};
      const city=scenery(new T.Group());
      const tiles:{x:number;z:number;l:number;w:number}[]=[];
      let lawns=0;
      city.part=(kind,_,x,y,z,l,h,w)=>{
        if(kind==="turf")lawns++;
        if(kind==="sidewalk" || kind==="approach" || (kind==="turf" || kind==="box") && y===.004)
          tiles.push({x:x-bx,z:z-bz,l,w});
        if(kind==="corner"){
          // A unit instance represents an L-shaped casting at the curb.
          const sx=Math.sign(bx-x),sz=Math.sign(bz-z);
          tiles.push({x:x-bx+sx*cornerExtent/2,z:z-bz+sz*walkWidth/2,l:cornerExtent,w:walkWidth});
          tiles.push({x:x-bx+sx*walkWidth/2,z:z-bz+sz*(cornerExtent+walkWidth)/2,
            l:walkWidth,w:cornerExtent-walkWidth});
        }
      };
      city.box=(_,x,y,z,l,h,w)=>{if(y===.004 || y===.024) tiles.push({x:x-bx,z:z-bz,l,w});};
      greenBlock(city,b,park);
      if(park)assert.equal(lawns,bx===640 ? 4:0);
      if(!park) residential(city,b,[]);
      let area=0;
      for(const [i,t] of tiles.entries()) {
        assert.ok(t.l>0 && t.w>0);
        assert.ok(Math.abs(t.x)+t.l/2<=length/2+1e-5);
        assert.ok(Math.abs(t.z)+t.w/2<=width/2+1e-5);
        area+=t.l*t.w;
        for(const q of tiles.slice(i+1)) {
          assert.ok(Math.abs(t.x-q.x)>=(t.l+q.l)/2-1e-5 || Math.abs(t.z-q.z)>=(t.w+q.w)/2-1e-5);
        }
      }
      assert.ok(Math.abs(area-length*width)<1e-5,JSON.stringify({b,park,area}));
    }
  }
});

test("driveway vehicles fit between garage doors and sidewalk, with widthwise collision bounds",()=>{
  const city=scenery(new T.Group());
  streetNetwork(city);
  districts(city);
  let count=0;
  const models=new Set<string>();
  for(const [id,slot] of city.parking.entries()) {
    if(slot.floor===undefined) continue;
    count++;
    const model=modelFor(parkedId(id),false,false);
    models.add(model);
    const {length,width,height}=bodies[model],{x,z}=slot;
    const b=blocks.find(b=>Math.abs(b.x-x)<b.length/2 && Math.abs(b.z-z)<b.width/2)!;
    assert.ok(Math.abs(z-b.z)+length/2<b.width/2-2.5);
    assert.ok(Math.abs(x-b.x)+width/2<b.length/2-2.5);
    for(const s of [-1,1]) {
      assert.ok(city.solids.blocked(x,z+s*(length/2-.1),slot.floor+height-.1,.01));
      assert.ok(!city.solids.blocked(x,z+s*(length/2+.2),slot.floor,.1));
      assert.ok(!city.solids.blocked(x+s*(width/2+.2),z,slot.floor,.1));
    }
  }
  assert.ok(count>=650);
  assert.equal(models.size,Object.keys(bodies).length);
});
