import {soundZ} from "../../aircraft/jet/landing";
import * as T from "three";
import {island} from "../../aircraft/jet/causeway";
import {bay} from "../../aircraft/gannet";
import {seeded} from "../plan";
import type {Batch} from "./bayPavement";
import type {Lamp} from "./bayLights";
import type {Solids} from "./bayBuildings";

// A vessel can pass between the north shore and the reclaimed airport.
// Keep water clear below the bridge to the west and along the ferry berth.
export function bayFront(b:Batch,lamp:Lamp,solids:Solids){
  const rand=seeded(1594);
  const slab="#898d84",asphalt="#414c54",gold="#d59233",steel="#47606a";
  // The market and pier have their own deck. End the shore slabs at
  // its edges. A single 5 km triangle under the walk creates streaks
  // through the shops when its near edge crosses the camera plane.
  const west=1471-island,east=2489-island;
  for(const [start,end] of [[-4220,west],[east,1020]]){
    // The road and promenade rise from the seawall. Only their exposed
    // sections need end faces where the shore meets the market.
    for(let z=start;z<end;z+=128){
      const span=Math.min(end-z,128),mid=z+span*.5;
      b.box("#797a73",[-902,-1.46,mid],42,6,span);
      b.box("#858b83",[-913,1.6075,mid],14,.135,span);
      b.box("#a2a69c",[-890,1.5775,mid],17,.075,span);
    }
  }
  // The vertical section continues below the promenade to the water.
  b.box("#797a73",[-881.69,-1.855,(west+east)*.5],1.2,5.19,east-west);
  const crown=new T.IcosahedronGeometry(5.4).scale(1,1.31,1);
  for(let u=770;u<4210;u+=22){
    if(Math.abs(island-u-soundZ)<72)continue;
    b.add(crown,rand()>.5 ? "#3b6640":"#628244",[-902,7,-u]);
    lamp(u,-914,7,"#ffd482",1.05);
    lamp(u,-883,3.4,"#ffd89c",.8);
  }
  // A loop serves the convention hall, offices and freight aprons. The
  // first junction sits beyond the existing Quay Street roundabout.
  b.box(asphalt,[-935,.82,-2480],13,.26,3360);
  for(let u=800;u<=4160;u+=480){
    b.box(asphalt,[-964,.82,-u],67,.28,13);
    for(const s of [-1,1])lamp(u+s*8,-940,7,"#ffc986",1.08);
  }
  for(let u=814;u<4160;u+=15)b.box("#e7c386",[-935,.982,-u],.44,.055,6);

  // A low glass concourse and four vaulted roofs on the exhibition pier.
  const centre=1440;
  b.box(slab,[-833,-.48,-centre],126,4.6,238);
  b.box("#355764",[-831,8.46,-centre],91,13.3,206);
  solids.add(bay.x-831,bay.z-centre,91,206,34);
  for(let i=0;i<4;i++){
    const u=centre-75+i*50;
    for(let j=0;j<12;j++){
      const a=j*Math.PI/12,c=(j+1)*Math.PI/12;
      const z0=-u-25*Math.cos(a),z1=-u-25*Math.cos(c);
      const y0=15+18*Math.sin(a),y1=15+18*Math.sin(c);
      const p:[number,number,number]=[-881,y0,z0],q:[number,number,number]=[-781,y0,z0];
      const r:[number,number,number]=[-781,y1,z1],t:[number,number,number]=[-881,y1,z1];
      b.faces("#f2eee0",[p,t,q,q,t,r]);
      b.faces("#668999",[q,r,[-781,15,-u],t,p,[-881,15,-u]]);
    }
    for(const side of [-1,1])lamp(u,-831+side*47,13,"#ffe3b5",1.25);
  }
  for(const u of [1050,2140,2610]){
    b.box("#877b67",[-826,-1,-u],128,5.4,32);
    for(let i=0;i<4;i++)lamp(u,-870+32*i,4,"#ffd28e",.86);
    for(const side of [-1,1])b.box(steel,[-825,1.86,side*15-u],122,.38,1.25);
  }
  // The quay cranes reach across the water, leaving the road to their rear.
  b.box(slab,[-842,-.89,-3520],98,5.4,992);
  for(let i=0;i<5;i++){
    const u=3150+i*182;
    for(const s of [-1,1]){
      const z=-u+s*12;
      b.span(gold,[-836,1.8,z],[-812,34,z],3.2);
      b.span(gold,[-801,1.8,z],[-812,34,z],3.1);
      b.span(gold,[-812,32,z],[-812,61,z],3.4);
      b.span(gold,[-859,33,z],[-743,33,z],3);
      b.span(steel,[-812,61,z],[-753,35,z],1.18);
      b.span(steel,[-812,61,z],[-856,35,z],1.06);
    }
    b.box(gold,[-812,61,-u],4,4,28);
    b.box("#efe5cd",[-847,30,-u],14,8,23);
    b.box(steel,[-774,30,-u],7,4,25);
    lamp(u,-812,64,"#ff4935",1.3);
    solids.add(bay.x-812,bay.z-u,5,28,63);
    solids.add(bay.x-801,bay.z-u,116,28,35,30);
    for(let k=0;k<7;k++)for(let j=0;j<4;j++){
      const h=(1+Math.floor(rand()*3))*2.6;
      const color=["#963e30","#b17738","#3e677d","#328581","#e5dfcb"][Math.floor(rand()*5)];
      b.box(color,[-881+j*10,1.8+h*.5,-u+36+k*15],8.8,h,12.2);
    }
  }
}
