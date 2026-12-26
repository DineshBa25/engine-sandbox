import {test} from "node:test";
import assert from "node:assert/strict";
import {paintFields} from "../src/aircraft/fields";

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
