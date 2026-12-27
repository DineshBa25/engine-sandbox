import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { bench } from "../commons";
import { harbor, pier, river, wharves } from "../plan";
import type { City } from "../scenery";

const teal="#135663",navy="#173843",brass="#bb8950";
const edge=harbor+.32;
const sections=[
  [wharves[2]+32.5,pier.x-pier.width/2],
  [pier.x+pier.width/2,river.north-.5],
];

function lantern({box,part,shade,solids}:City,x:number) {
  const z=harbor+1.54;
  box("#918a78",x,.24,z,.46,.32,.46,true);
  box(navy,x,.68,z,.296,.61,.296,true);
  box(brass,x,.972,z,.315,.076,.315,true);
  part("column",teal,x,2.52,z,.128,3.15,.128,true);
  box(brass,x,4.06,z,.234,.074,.234,true);
  box(navy,x,4.155,z,.51,.126,.51,true);
  part("light","#ffe6ae",x,4.43,z,.32,.44,.32,true);
  for(const s of [-1,1])box(teal,x+s*.176,4.43,z,.034,.48,.064,true);
  box(navy,x,4.69,z,.56,.09,.56,true);
  part("pine",teal,x,4.85,z,.61,.25,.61,true);
  solids.add(x,z,.46,.46,.42);
  solids.add(x,z,.156,.156,4.98);
  shade.pool(x,z+1.6,10,false,.92);
  shade.posts.push({x,y:4.43,z,facing:1});
}

export function promenade(city:City) {
  const {world,solids,shade,box}=city;
  // Keep the posts and rails solid. A mipmapped mask averages the narrow
  // pickets into a stable silhouette when viewed from the road or the air.
  const pickets=canvasMap(64,4,c=>{
    c.fillStyle="black";c.fillRect(0,0,64,4);
    c.fillStyle="white";c.fillRect(26,0,12,4);
  });
  pickets.wrapS=T.RepeatWrapping;
  pickets.repeat.x=22;
  const metal=new T.MeshLambertMaterial({color:teal,alphaMap:pickets,transparent:true,
    depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
  shade.receive(metal);
  const spans=sections.map(([a,b])=>Math.ceil((b-a)/2.48));
  const panels=new T.InstancedMesh(new T.PlaneGeometry(1,.88),metal,spans[0]+spans[1]);
  panels.name="Harbor Drive rail infill";
  const matrix=new T.Matrix4();
  let index=0;
  sections.forEach(([a,b],i)=>{
    const length=b-a,step=length/spans[i],mid=(b+a)*.5;
    box("#a8967e",mid,.148,edge,length,.15,.41);
    box(navy,mid,.273,edge,length,.084,.081);
    box(teal,mid,1.123,edge,length,.072,.087);
    box("#b6794d",mid,1.194,edge,length,.078,.132);
    solids.add(mid,edge,length,.18,1.24);
    for(let j=0;j<=spans[i];j++){
      const x=a+j*step;
      box(navy,x,.673,edge,.095,1.06,.102,true);
      box(teal,x,.286,edge,.17,.164,.175,true);
      if(j<spans[i])panels.setMatrixAt(index++,matrix.makeScale(step,1,1).setPosition(x+step/2,.698,edge));
    }
    // Lamps sit between the existing trees, keeping the pavement beside
    // Harbor Drive open. Benches leave gaps for the two pier approaches.
    for(let x=18*Math.ceil((a+3-9)/18)+9;x<b-3;x+=18){
      lantern(city,x);
      if(x+6<b)bench(city,x+4,harbor+1.83,1,.08);
    }
  });
  world.add(panels);
}
