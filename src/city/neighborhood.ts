import {greens, greenEntrance} from "./park/crownGreen";
import {marinaBlock,marinaWalk} from "./park/marinaWalk";
import {crownGardens,meadowGarden} from "./architecture/gardenTrees";
import {centralAvenue,pocket} from "./central";
import {pineAvenue} from "./junctions";
import {houseLots,driveHalf} from "./architecture/driveway";
import {house} from "./architecture/homes";
import {fencedYard} from "./architecture/yards";
import {greenway} from "./commons";
import {landing,pineStop} from "./architecture/pineStop";
import {centralGate, libraryGate, pathHalf, type TrailGate} from "./architecture/greenway";
import {lawnHeight} from "./paving";
import {residentialWalk,walkWidth as inset} from "./curbRamps";
import {approach,faceYaw,level} from "./inside/addresses";
import { halfRoad, seeded, type Block } from "./plan";
import type { City } from "./scenery";
import type { ParkingSpace } from "./fleet";
import { bodies, modelFor, parkedId } from "./fleet/specs";

const siding=["#929f91","#e1d4af","#70889b","#ab6048","#f4e3cc","#d8c6ab","#dcd6ca","#808e90","#9b7f6c","#6b7e74"];
const slate=["#4c545b","#65524e","#454c56","#844d3a"];
const lawn=["#7d9951","#8ca058","#779557","#85a25a","#95a959"];
const trim="#f6ead6",oak="#a16341",iron="#37444b";

// Split the block into actual adjacent surfaces. A sidewalk slab stretching
// beneath the lawn otherwise wins the depth test from the flight camera.
export function greenBlock(city:City,b:Block,park:boolean,homes=false) {
  const {x,z,length:l,width:w}=b;
  const inner=l-2*inset,depth=w-2*inset;
  residentialWalk(city,b,homes);
  if(!park) return;
  if(greens.includes(b))return greenEntrance(city,b);
  if(b!==marinaBlock)city.pavingTops.add(x,z,inner,depth,lawnHeight);
  city.pavingTops.add(x,z,inner,3,.149);
  city.pavingTops.add(x,z,3,depth,.149);
  city.box("#d9c495",x,.024,z,inner,.25,3);
  for(const s of [-1,1]) {
    const v=z+s*(depth+3)/4;
    city.box("#d9c495",x,.024,v,3,.25,(depth-3)/2);
    for(const side of [-1,1]){
      if(b===marinaBlock && side>0 && s<0){marinaWalk(city);continue;}
      const u=x+side*(inner+3)/4;
      if(b===marinaBlock)city.pavingTops.add(u,v,(inner-3)/2,(depth-3)/2,lawnHeight);
      city.part(crownGardens(x,z) || x>540 && z> -1150 && z< -1020 ? "turf":"box",
        "#7e994e",u,.004,v,(inner-3)/2,.246,(depth-3)/2);
    }
  }
}

function backyard(city:City,x:number,z:number,side:number,space:number,style:number) {
  if(space<17) return;
  const v=z-side*Math.min(14,space-5.2);
  if(style===1) {
    const length=Math.min(6.55,2*(Math.abs(z-v)-9.25),2*(space-2.79-Math.abs(z-v)));
    city.box("#d4c9b0",x,.215,v,11.1,.198,length);
    city.box("#3eabbd",x,.337,v,9.7,.079,length-.965);
    city.solids.add(x,v,9.7,length-.965,.4);
    for(const d of [-1,1]) {
      city.box(trim,x+6.62,.38,v+1.43*d,1.21,.324,2.33,true);
      city.box("#348a96",x+6.62,.579,v+1.43*d,1.07,.147,2.14,true);
    }
  } else if(style===2 || style===3) {
    // Keep a path at the foot of the patio stairs on shallow lots.
    const depth=Math.min(5.14,2*(Math.abs(z-v)-10.16));
    for(let i=-1;i<=1;i++) {
      const u=x+i*3.4;
      city.box(oak,u,.28,v,2.42,.321,depth,true);
      city.box("#583a2f",u,.45,v,2.21,.086,depth-.22,true);
      for(const d of [-1,1]){
        for(let j=-3;j<=3;j++){
          const a=u+.53*d+.05*Math.sin(j+i),b=v+j*(depth-1.42)/6;
          city.part("leaf",i===1 ? "#779237":"#46784f",a,.692,b,.78,.615,.876,true);
          if(i!==0)city.part("leaf",i===1 ? "#ec9749":"#b64935",a+.139*d,.856,b+.11,.31,.273,.303,true);
        }
      }
      city.solids.add(u,v,2.42,depth,.92);
    }
  } else {
    city.box(style===4 ? "#b4503b":oak,x-4,1.35,v,4.82,2.7,3.74);
    city.part("roof",iron,x-4,3.279,v,5.27,1.19,4.15);
    city.box(trim,x-4,1.19,v+side*1.91,2.4,2.156,.14,true);
    city.solids.add(x-4,v,4.82,3.74,3.88);
    const yaw=faceYaw(side);
    city.addresses.add({name:style===4 ? "Seed library":"Potting shed",x:x-4,z:v,yaw,accent:oak,
      entry:approach(x-4,v+side*2.88,yaw),levels:[level("shed",.16,2.47,4.82,3.74)]});
  }
}

export function residential(city:City,b:Block,driveways:ParkingSpace[],gates?:TrailGate[]) {
  const {x,z,length:l,width:w}=b;
  const {random,choose,box,solids,tree}=city;
  // Lot accents never consume the shared generator used by shops and taxis.
  const detail=seeded(1+Math.round((x+3200)*8192+z+1700));
  const lots=houseLots(b);
  const reserve=Math.max(2.55,w/2-48);
  const infill=seeded(1+Math.round((x+3700)*4096+z+1700));
  const gate=libraryGate(b,inset,reserve)??centralGate(b,inset,reserve);
  // Cut the same two pockets from the grass mesh and the walking surface.
  // A slab under the turf would still lift the walker and hide the pavers.
  function verge(a:number,b:number,side:number,far:number,
      lay:(a:number,b:number,near:number,far:number)=>void){
    const start=z+side*(gate ? pathHalf:0);
    if(gate?.street===centralAvenue){
      const lip=centralAvenue+gate.side*pocket.start;
      if(Math.abs((gate.side===1 ? a:b)-lip)<.001){
        const behind=lip+gate.side*pocket.depth;
        const first=z+side*(pocket.offset-pocket.width/2),last=first+side*pocket.width;
        // Keep one continuous yard behind the pad. Extending these
        // returns across it puts thin box edges in the view down the trail.
        const left=Math.min(lip,behind),right=Math.max(lip,behind);
        lay(left,right,start,first);
        lay(gate.side===1 ? behind:a,gate.side===1 ? b:behind,start,far);
        lay(left,right,last,far);
        return;
      }
    }
    lay(a,b,start,far);
  }
  if(gate) {
    gates?.push(gate);
    // Stop the lawn at the path. Its height would mask the foot of the ramp.
    for(const s of [-1,1])verge(x-l/2+inset,x+l/2-inset,s,z+s*(w/2-inset),(a,b,near,far)=>
      city.pavingTops.add((a+b)/2,(near+far)/2,b-a,Math.abs(far-near),lawnHeight));
  } else city.pavingTops.add(x,z,l-2*inset,w-2*inset,lawnHeight);
  for(const side of [-1,1]) for(let i=0;i<lots.length;i++) {
    const {left,cx,width,garage}=lots[i];
    const curb=z+side*w/2;
    const axis=curb+side*halfRoad;
    const pine=axis===pineAvenue,meadow=meadowGarden(cx,axis);
    const planted=pine || meadow;
    const cz=curb-side*(20+random()*6);
    const grass=lawn[Math.floor(detail()*lawn.length)];
    const edge=left+(i===0 ? inset:0),end=left+width-(i===lots.length-1 ? inset:0);
    const front=curb-side*inset;
    const tile=(color:string,a:number,b:number,near:number,far:number)=>{
      const dims=[(a+b)/2,.004,(near+far)/2,b-a,2*(lawnHeight-.004),Math.abs(near-far)] as const;
      if(gate || planted)city.part("turf",color,...dims);
      else box(color,...dims);
    };
    // Replace vacant lots without renumbering parking spaces, shops or
    // changing the colours of existing homes downstream in the city seed.
    const filled=random()<.18;
    if(filled){random();random();random();} // original two trees and height
    const roll=filled ? infill:random;
    const finish=(colors:string[])=>filled ? colors[Math.floor(infill()*colors.length)]:choose(colors);
    const h=roll()<.53 ? 7.4:4.4;
    const style=Math.floor((filled ? infill():detail())*5);
    const home=house(city,cx,cz,side,h,finish(siding),finish(slate),style);
    verge(edge,end,side,cz,(a,b,near,far)=>tile(grass,a,b,near,far));
    if(pine && side>0 && landing.x>edge && landing.x<cx-.76){
      const a=landing.x-landing.width/2,b=a+landing.width;
      tile(grass,edge,a,cz,front);
      tile(grass,a,b,cz,front-landing.depth);
      tile(grass,b,cx-.76,cz,front);
      pineStop(city);
    }else tile(grass,edge,cx-.76,cz,front);
    const span=Math.abs(front-cz);
    city.part("sidewalk",style===2 ? "#c47f5c":"#dcd1bd",cx,.004,(front+cz)/2,1.52,2*(lawnHeight-.004),span);
    tile(grass,cx+.76,garage-driveHalf,cz,front);
    city.part("sidewalk",style===3 ? "#838688":"#c8c2ae",garage,.004,(front+cz)/2,driveHalf*2,2*(lawnHeight-.004),span);
    tile(grass,garage+driveHalf,end,cz,front);
    // Frame the walk without putting posts in the driving or walking lanes.
    const bloom=["#ebaf4c","#eca69b","#a692cd","#f2ebd2","#c85056"][style];
    const leaves=planted ? ["#f4efc4","#ccdfbb"]:["#66844b","#496735"];
    for(const s of [-1,1]){
      const u=cx+s*1.16, v=cz+side*11.66;
      box(iron,u,.41,v,.093,.576,.093,true);
      city.part("light","#ffdf9d",u,.746,v,.171,.142,.171,true);
      box(iron,u,.831,v,.24,.051,.24,true);
      for(let j=0;j<4;j++){
        const x=u+s*(.15+.153*Math.sin(j*4)),z=v+side*(.56+j*.478);
        city.part(planted ? "shrub":"leaf",leaves[j%2],x,.29,z,.714,.48,.673,true);
        city.part(planted ? "blossom":"leaf",bloom,x+s*.06,.499+.047*Math.sin(j),z,.336,.177,.321,true);
      }
    }
    if(!filled && detail()<.52) {
      driveways.push({x:garage,z:cz+side*11.87,heading:side*(detail()<.48 ? -1:1)*Math.PI/2,floor:lawnHeight});
    }
    backyard(city,cx,cz,side,Math.abs(z-cz),style);
    // Leave the outer verge for turning pedestrians, dogs and crosswalk tails.
    const outer=gate && i===(gate.side===1 ? 0:lots.length-1);
    home.gate=fencedYard(city,cx,cz,side,edge+(i===0 ? 1:0),end-(i===lots.length-1 ? 1:0),z+side*reserve,style,i===0,outer ? gate.side:0);
    const bedX=cx-4.4,bedZ=curb-side*4.6;
    if(meadow && (i+side)%3!==1){
      city.planting.irisBed(bedX,bedZ,side,style);
    }else{
      if(planted)city.planting.hedge(bedX,bedZ,side);
      else box("#4b6742",bedX,.46,bedZ,6.6,.92,1.25,true);
      solids.add(bedX,bedZ,6.6,1.25,.93);
    }
    const mailX=cx+1.754,mailZ=curb-side*3.77;
    if(planted){
      city.planting.delivery({x:mailX,z:mailZ,side,number:home.number.split(" ")[0]},style,garage);
    }else{
      box(oak,mailX,.68,mailZ,.13,1.194,.13,true);
      box(style===4 ? "#c84532":iron,mailX,1.28,mailZ,.369,.33,.568,true);
      box("#d26937",cx+1.956,1.401,curb-side*3.66,.049,.257,.221,true);
      if(style!==2) {
        box(style===0 ? "#2e6277":"#385b48",garage-2.9,.64,curb-side*5,.677,1,.718,true);
        box(iron,garage-2.9,1.17,curb-side*5,.717,.079,.769,true);
      }
    }
    // The widest crown reaches 41% of the height. Keep it clear of the eaves.
    const maxTree=(Math.abs(curb-cz)-8-8.4)/.41;
    tree(cx-8,curb-side*8,Math.min(maxTree,7+roll()*6),roll()<.45,filled ? "#487854":undefined);
  }
  greenway(city,b,reserve,gate);
}

export function parkNearHomes(city:City,driveways:ParkingSpace[]) {
  const nextBody=()=>bodies[modelFor(parkedId(city.parking.length),false,false)];
  function park(space:ParkingSpace,car=nextBody()){
    const {x,z}=space;
    city.solids.add(x,z,car.width,car.length,car.height+(space.floor??0));
    city.shade.building(x,z,car.width,car.length,car.height);
    city.parking.push(space);
  }
  for(const driveway of driveways)park(driveway);
  // Keep existing model IDs. Leave all three spaces at each path open
  // and select one vehicle in each outer group, facing with traffic.
  const pick=seeded(8746);
  for(const {side,mid,spaces} of city.pine.central){
    for(const direction of [-1,1]){
      const choices=spaces.filter(s=>direction*((s.left+s.right)/2-mid)>20);
      if(!choices.length)continue;
      const {left,right}=choices[Math.floor(pick()*choices.length)];
      // Allow for the different tracks of the pickup and compact cars.
      // Tires sit just inboard of the body on these eight vehicles.
      const body=nextBody(),gap=.225+pick()*.04;
      const x=centralAvenue+side*(halfRoad-body.width/2-gap);
      const z=(left+right)/2+(pick()-.5)*.61;
      // Fleet headings point along (cos, sin). Traffic beside the
      // positive-X curb travels toward decreasing Z on Central.
      park({x,z,heading:-side*Math.PI/2},body);
    }
  }
}
