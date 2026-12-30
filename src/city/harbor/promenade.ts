import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { bench } from "../commons";
import { rampOffset, rampWidth, straightRamp } from "../curbRamps";
import { pierJunctions } from "../junctions";
import { curbHeight } from "../paving";
import { harbor, halfRoad, pier, pierWalk } from "../plan";
import type { City } from "../scenery";

const teal="#135663",navy="#173843",brass="#bb8950";
const edge=harbor+.32;
const sections=[
  [pierWalk.start,pier.x-pier.width/2],
  [pier.x+pier.width/2,pierWalk.end-.5],
];
const ramps=pierJunctions.flatMap(n=>[-1,1].map(side=>n.x+side*(halfRoad+rampOffset)));
export const nearLanding=(x:number,halfWidth:number)=>
  ramps.some(u=>Math.abs(u-x)<rampWidth/2+halfWidth);

function paving(city:City) {
  const {start,end,curb,depth}=pierWalk;
  const inside=curb-depth;
  // Keep a 1.37 m level route behind the flares. Split the actual top
  // of the seawall so no slab fills in the bottom of a curb ramp.
  let a=start;
  function level(b:number){
    city.part("approach","#bbb8ab",(a+b)/2,curbHeight-.12,curb-depth/2,b-a,.24,depth);
  }
  for(const x of ramps){
    level(x-rampWidth/2);
    straightRamp(city,x,curb,-1,depth);
    a=x+rampWidth/2;
  }
  level(end);

  // Rise 190 mm over the remaining 3.88 m to the timber deck. The
  // surface either side meets the bases of the original posts and seats.
  const run=inside-harbor;
  function apron(left:number,right:number,top:number){
    const rise=top-curbHeight,angle=Math.atan2(rise,run);
    const c=(left+right)/2,y=(top+curbHeight)/2,z=(inside+harbor)/2;
    const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),angle);
    city.part("box",top===pier.deck ? "#c7b69d":"#b4aa97",c,
      y-.16*Math.cos(angle),z-.16*Math.sin(angle),right-left,.32,Math.hypot(run,rise),false,q);
    city.pavingTops.add(c,z,right-left,run,y,0,-rise/run);
  }
  const left=pier.x-pier.width/2,right=pier.x+pier.width/2;
  apron(start,left,.08);
  apron(left,right,pier.deck);
  apron(right,end,.08);
  // Return the stone coping beside the two exposed edges of the rise.
  // Leave the level promenade and the flared end of each ramp clear.
  const length=run-.42,z=harbor+length/2;
  for(const x of [left,right]){
    city.box("#aa9981",x,.252,z,.28,.414,length);
    city.box("#dbcfbc",x,.492,z,.34,.066,length);
    city.solids.add(x,z,.34,length,.525);
  }
}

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
  paving(city);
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
      const seat=x+(nearLanding(x+4,1.23) ? 7.8:4);
      if(seat+2<b)bench(city,seat,harbor+1.83,1,.065);
    }
  });
  world.add(panels);
}
