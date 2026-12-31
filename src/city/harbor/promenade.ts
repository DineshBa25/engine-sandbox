import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { quayHeight, quayStone } from "./quayStone";
import { pierBanners } from "./banners";
import { librarySeat, visitorGuide } from "./directory";
import { model } from "./model";
import { rampOffset, rampWidth, straightRamp } from "../curbRamps";
import { pierJunctions } from "../junctions";
import { curbHeight } from "../paving";
import { harbor, halfRoad, pier, pierWalk, type Point, type Pose } from "../plan";
import type { City } from "../scenery";
import type { Encounter } from "../sidewalks";

const teal="#135663",navy="#173843",brass="#bb8950";
const edge=harbor+.32;
const sections=[
  [pierWalk.start,pier.x-pier.width/2],
  [pier.x+pier.width/2,pierWalk.end-.5],
];
const ramps=pierJunctions.flatMap(n=>[-1,1].map(side=>n.x+side*(halfRoad+rampOffset)));
export const nearLanding=(x:number,halfWidth:number)=>
  ramps.some(u=>Math.abs(u-x)<rampWidth/2+halfWidth);

// The seat, collision box, picnic spot and feet are all referenced to
// the same sloping pavement. Keep clear of both returns at the pier.
const seatZ=harbor+1.83;
const posts:number[]=[];
export const pierSeats:Point[]=[];
for(const [a,b] of sections){
  for(let x=18*Math.ceil((a+3-9)/18)+9;x<b-3;x+=18){
    posts.push(x);
    // At Union Square use the other side of the lamp. Sliding further
    // toward the pier would put the new planting bed across the approach.
    const u=x+(nearLanding(x+4,1.23) ? -4:4);
    if(u-2>a && u+2<b)pierSeats.push({x:u,z:seatZ});
  }
}

const run=pierWalk.curb-pierWalk.depth-harbor;
const benches=[...pierSeats,librarySeat];
const seatFloor=(stool:Point)=>stool===librarySeat ? curbHeight:quayHeight(seatZ);
const length=2.22,depth=.55;

export function atPierSeat(p:Point):Encounter|undefined{
  // Approach from behind, from either end, or from the water side.
  // A walker following the continuous through path gets no seat prompt.
  if(Math.abs(p.z-seatZ)>1.32 && Math.abs(p.z-librarySeat.z)>1.32)return;
  const stool=benches.find(s=>Math.abs(p.z-s.z)<=1.32 && Math.abs(s.x-p.x)<length/2+.72);
  if(!stool)return;
  const name="Harbor Drive";
  return {...stool,name,line:stool===librarySeat ? "Maple Place · Library":"Waterfront promenade",action:"Sit on bench",reply:"",
    place:{name,stool,heading:Math.PI/2,pitch:.036,picnic:true,
      cup:{x:stool.x+.8,z:stool.z-.04,y:seatFloor(stool)+.46}}};
}

function seating(city:City){
  const m=model();
  for(const side of [-1,1]){
    const x=side*.826;
    m.box(navy,[x,.024,0],.164,.055,.58);
    m.span(teal,[x,.044,-.192],[x,.385,-.078],.074);
    m.span(teal,[x,.044,.201],[x,.385,.155],.074);
    m.box(navy,[x,.376,.018],.092,.063,.593);
    m.span(teal,[x,.375,.297],[x,.928,.377],.065);
    for(const s of [-1,1])m.box(brass,[x,.052,s*.253],.043,.016,.041);
  }
  m.box(teal,[0,.34,0],1.646,.064,.064);
  for(let i=0;i<6;i++){
    const z=(i-2.5)*.094;
    m.box(i%3 ? "#b16a37":"#9f522d",[0,.434,z],length,.052,.08);
  }
  for(let i=0;i<5;i++){
    m.box(i%2 ? "#ac5e30":"#c17e43",[0,.535+i*.091,.266+i*.013],length,.081,.044);
  }
  m.box(brass,[0,.953,.319],length,.015,.059);
  const paint=new T.MeshLambertMaterial({vertexColors:true});
  city.shade.receive(paint);
  const seats=new T.InstancedMesh(m.finish(),paint,benches.length);
  seats.name="Harbor Drive / cedar benches";
  const visible=city.view.batch(seats);
  for(const stool of benches){
    const {x,z}=stool,floor=seatFloor(stool);
    visible.candidates.push(new T.Matrix4().makeTranslation(x,floor,z));
    city.solids.add(x,z+.052,length,depth+.106,floor+.96);
    city.shade.building(x,z,length,depth,.83);
  }
  city.world.add(seats);
  return (eye?:Pick<Pose,"x"|"z"|"height">)=>{
    seats.visible=!eye || Math.abs(eye.z-seatZ)<215 && eye.height<215 &&
      eye.x>pierWalk.start-215 && eye.x<pierWalk.end+215;
    if(seats.visible)visible.draw(false);
  };
}

function paving(city:City) {
  const {start,end,curb,depth}=pierWalk;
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

  quayStone(city,posts,pierSeats);
  const left=pier.x-pier.width/2,right=pier.x+pier.width/2;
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
  });
  for(const x of posts)lantern(city,x);
  pierBanners(city,posts);
  visitorGuide(city);
  world.add(panels);
  return seating(city);
}
