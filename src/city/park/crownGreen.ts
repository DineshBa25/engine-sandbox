import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { airportRoad, depotRoad } from "../aviation/fieldWalks";
import { parterre } from "../commons";
import { walkWidth } from "../curbRamps";
import { curbHeight, lawnHeight } from "../paving";
import { blocks, halfRoad, type Block, type Point } from "../plan";
import { reflectiveSigns } from "../routeSigns";
import type { City } from "../scenery";
import type { Encounter } from "../sidewalks";
import { streetAt } from "../streetNames";

const name="Crown Green",path=.149,run=2.35;
const front=airportRoad-halfRoad-walkWidth;
const timber="#99542f",iron="#304440",gravel="#d9c495",grass="#7e994e";
export const greens=blocks.filter(b=>b.x>depotRoad && b.x< -1110 && b.z+b.width/2===airportRoad-halfRoad);

const seat=(x:number)=>({x:x+3.8,z:front-2.08});
const seats=greens.map(b=>seat(b.x));

export function atGreen(eye:Point):Encounter|undefined {
  if(eye.z<front-2.08 || eye.z>front-.36)return;
  const stool=seats.find(s=>Math.abs(eye.x-s.x)<1.08);
  if(!stool)return;
  return {...stool,name,line:"Airport Rd · Willow St path",action:"Sit on bench",reply:"",
    place:{stool,name,picnic:true,heading:-Math.PI/2,pitch:.055,
      cup:{x:stool.x+.89,z:stool.z+.04,y:curbHeight+.475}}};
}

// Keep the existing cross paths. The whole lawn used to have one
// rectangular height, which would lift a walker off the sloping ends.
export function greenEntrance(city:City,b:Block) {
  const {x,z}=b,half=b.length/2-walkWidth,depth=b.width/2-walkWidth;
  const {box,part,solids,pavingTops}=city;
  function slab(left:number,right:number,near:number,far:number,top:number,color:string){
    const u=x+(left+right)/2,v=(near+far)/2;
    box(color,u,top-.125,v,right-left,.25,far-near);
    pavingTops.add(u,v,right-left,far-near,top);
  }
  slab(-half,half,z-1.5,z+1.5,path,gravel);
  slab(-half,-1.5,z+1.5,front,lawnHeight,grass);
  slab(1.5,half,z+1.5,front-3.4,lawnHeight,grass);
  slab(6.55,half,front-3.4,front,lawnHeight,grass);
  slab(1.5,6.55,front-3.4,front,curbHeight,"#bdb5a5");
  for(const side of [-1,1]){
    slab(side<0 ? -half:1.5,side<0 ? -1.5:half,z-depth,z-1.5,lawnHeight,grass);
    const end=z+side*depth,d=end-side*run,a=z+side*1.5;
    slab(-1.5,1.5,Math.min(d,a),Math.max(d,a),path,gravel);
    const rise=path-curbHeight,slope=side*Math.atan2(rise,run);
    const mid=(d+end)/2,y=(curbHeight+path)/2;
    const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),slope);
    part("box","#ccbf9e",x,y-.09*Math.cos(slope),mid-.09*Math.sin(slope),
      3,.18,Math.hypot(run,rise),false,q);
    pavingTops.add(x,mid,3,run,y,0,-side*rise/run);
  }

  // A slatted seat beside a full-depth space for a chair or stroller.
  const p=seat(x);
  for(const side of [-1,1]){
    const u=p.x+side*.82;
    box(iron,u,curbHeight+.22,p.z,.085,.44,.53,true);
    box(iron,u,curbHeight+.65,p.z-.257,.071,.51,.064,true);
    box(iron,u,curbHeight+.56,p.z+.18,.048,.24,.047,true);
    box(iron,u,curbHeight+.68,p.z,.06,.047,.494,true);
  }
  for(let i=-2;i<=2;i++){
    box(timber,p.x,curbHeight+.45,p.z+i*.1,2.15,.05,.087,true);
    box(timber,p.x,curbHeight+.725+i*.081,p.z-.213,2.15,.071,.038,true);
  }
  solids.add(p.x,p.z,2.15,.56,curbHeight+.935);
  const index=greens.indexOf(b);
  const flower=["#ffc54e","#ef885b","#f9e6cb","#d58db5","#ffc54e"][index];
  parterre(city,x+4,front-4.34,4.91,1.52,flower);
  // Low border in front of the sign leaves all of its lettering visible.
  for(let i=-3;i<=3;i++){
    const u=x-4+i*.56;
    part("leaf",i%2 ? "#577946":"#6a8946",u,.305,front-.76,.83,.47,.741,true);
    part("leaf",flower,u+.077,.475,front-.66,.34,.173,.38,true);
  }

  // Shade trees flank each opening without moving later
  // district seeds. The pedestrian loops stay on the public sidewalk.
  for(const side of [-1,1])for(let i=0;i<3;i++){
    const u=x+side*(9.2+i*(half-15)/2);
    city.tree(u,front-3.8-.84*Math.cos(u),8.6+1.6*Math.sin(u),false,
      ["#709547","#8c9c4a","#507d55","#ae813e"][(index+i+(side>0?1:0))%4]);
  }
  box("#887864",x-4,.327,front-1.71,4.43,.4,.58);
  box("#e3d8bd",x-4,.57,front-1.71,4.59,.086,.67);
  box(iron,x-4,1.232,front-1.71,4.13,1.26,.199);
  solids.add(x-4,front-1.71,4.59,.67,1.862);
}

export function greenSigns(city:City) {
  const pos:number[]=[],uv:number[]=[],indices:number[]=[];
  const map=canvasMap(512,148*greens.length,c=>{
    c.textAlign="left";
    for(const [i,b] of greens.entries()){
      const y=i*148;
      c.fillStyle="#13473e";c.fillRect(0,y,512,148);
      c.fillStyle="#efba61";
      c.fillRect(0,y,10,148);
      c.beginPath();c.arc(67,y+62,38,0,Math.PI*2);c.fill();
      c.fillStyle="#13473e";
      for(const x of [46,82,68]){
        const h=x===68 ? 73:47;
        c.beginPath();c.moveTo(x,y+107-h);c.lineTo(x-23,y+107);c.lineTo(x+23,y+107);c.fill();
      }
      c.fillStyle="#fff2ce";c.fillRect(28,y+108,78,4);
      c.font="bold 54px sans-serif";
      c.fillText(name,125,y+65,359);
      c.font="bold 30px sans-serif";
      c.fillStyle="#9dd7c6";
      const edge=b.length/2+halfRoad;
      c.fillText(streetAt(b.x-edge)+"  /  "+streetAt(b.x+edge),126,y+115,358);
      const k=pos.length/3;
      for(const v of [0,1])for(const u of [0,1]){
        pos.push(b.x-4+(u-.5)*4.039,.648+1.168*v,front-1.605);
        uv.push(u,1-(i+1-v)/greens.length);
      }
      indices.push(k,k+1,k+2,k+2,k+1,k+3);
    }
  });
  const panels=reflectiveSigns(city,map,pos,uv,indices);
  panels.name=name;
  city.world.add(panels);
}
