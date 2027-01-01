import * as T from "three";
import type {obstacles} from "../plan";
import type {Batch} from "./bayPavement";
import {packingHouse as site} from "./farmGround";

export const opening=3,doorX=16.29,run=3.18;
const red="#a64433",iron="#303937",cream="#ffeacc",beam="#945934",trim="#fff5dc",tin="#495553";

// Local +X faces the visitor lane. Leave the doorway and the six side
// windows hollow, including on the aircraft model of the shared farm.
export function barnFrame(b:Batch,inside:Batch,solids:ReturnType<typeof obstacles>){
  const {box,span}=b;
  const wall=(x:number,z:number,w:number,d:number,h=6,base=-.1)=>{
    box(red,[x,(h+base)/2,z],w,h-base,d);
    return solids.add(site.x+x,site.z+z,w,d,site.level+h,base>0 ? site.level+base:-Infinity);
  };
  // A continuous concrete slab, flush with the visitor apron at its lip.
  inside.box("#938676",[0,-.107,0],32,.15,16);
  inside.box("#76685a",[16.21,-.113,0],.419,.137,6);
  wall(-15.9,0,.2,15.6).overhang=0;
  wall(15.9,0,.2,2*opening,6,4.16).overhang=0;
  solids.add(site.x,site.z,32,16,site.level+9.15,site.level+6);
  for(const s of [-1,1]){
    wall(15.9,s*5.4,.2,4.8).overhang=0;
    const z=s*7.9;
    solids.cameraWall(site.x,site.z+z,32,.2,site.level+6,site.level);
    // Carry the boards between windows from the slab to the eaves.
    // The shorter runs meet behind the casing, keeping the joints
    // off the exposed siding above and below the packing line.
    for(const i of [-1,1]){
      wall(13.22*i,z,5.56,.2);
      wall(4.5*i,z,6.12,.2);
    }
    for(const x of [-9,0,9]){
      wall(x,z,2.88,.2,1.94);
      wall(x,z,2.88,.2,6,3.84);
      for(const d of [-1,1]){
        box(cream,[x+1.44*d,2.89,z],.152,2.12,.317);
        box(cream,[x,2.89+.96*d,z],2.94,.145,.327);
        box(trim,[x+.48*d,2.89,z],.068,1.84,.108);
      }
      box(trim,[x,2.89,z],2.8,.075,.125);
      box("#805a38",[x,1.846,z+s*.075],3.18,.097,.342);
    }
    box("#766e62",[0,.166,z],32.02,.51,.25);
    box(cream,[0,5.945,z],32.3,.206,.343);
    const slope=Math.atan(.38);
    b.addOwned(new T.BoxGeometry(32.93,.146,8.45/Math.cos(slope)).rotateX(s*slope),
      tin,[0,9.119-4.225*.38,s*4.225]);
    box(iron,[0,5.831,8.455*s],32.96,.216,.186);
    for(const x of [-15.68,15.68]){
      b.addOwned(new T.CylinderGeometry(.091,.091,5.42,10),iron,[x,2.68,s*8.12]);
      span(iron,[x,5.35,s*8.12],[x,5.8,s*8.42],.153);
      for(const y of [.54,2.91,5.04])box("#7c8273",[x,y,s*8.087],.2,.075,.287);
    }
    const end=16*s;
    b.faces(red,[[end,6,-8],[end,9.045,0],[end,6,8]]);
    box(cream,[end,5.952,0],.215,.187,16.1);
    // Set the loft window in a shadowed opening with louvres to either side.
    box(cream,[end+.054*s,7.163,0],.184,1.809,2.63);
    box("#384444",[end+.138*s,7.163,0],.091,1.52,2.344);
    box(trim,[end+.191*s,7.163,0],.063,.083,2.38);
    for(const d of [-1,1]){
      const front=end+.385*s;
      box(trim,[end+.198*s,7.163,d*.389],.062,1.53,.073);
      box(beam,[end+.046*s,6.91,d*1.66],.127,1.377,.577);
      for(let j=0;j<6;j++)box("#673727",[end+.119*s,6.383+j*.205,d*1.66],.092,.103,.574);
      span(cream,[front,9.09,0],[front,5.84,8.484*d],.24);
      box(cream,[end,2.961,d*7.872],.255,6.12,.26);
      span(cream,[front-.065*s,5.976,d*5.19],[front-.065*s,6.773,d*6.02],.117);
    }
    // Two louvred cupolas rise through the ridge, under folded metal caps.
    const u=7.04*s;
    // Side flashing follows the pitched roof, leaving the ridge clear inside.
    box(cream,[u,9.711,0],1.886,1.11,1.863);
    for(const edge of [-1,1]){
      box(iron,[u,9.042,.872*edge],1.914,.283,.113);
      const v=u+.934*edge;
      b.faces(iron,[[v,9.193,.94],[v,8.829,.94],[v,9.193,0],
        [v,9.193,0],[v,8.829,-.94],[v,9.193,-.94]]);
    }
    for(let j=0;j<6;j++)box(iron,[u,9.366+.144*j,0],1.943,.083,1.928);
    box(trim,[u,10.24,0],2.183,.117,2.186);
    b.addOwned(new T.ConeGeometry(1.715,1.012,4).rotateY(Math.PI/4),tin,[u,10.797,0]);
    box(iron,[u,11.526,0],.055,.613,.055);
    b.addOwned(new T.SphereGeometry(.102,8,6),"#c6944d",[u,11.848,0]);
    solids.add(site.x+u,site.z,1.966,1.966,site.level+11.95,site.level+8.62);
    box(cream,[16.065,2.053,3.117*s],.164,4.302,.234);
    box("#78685b",[16.053,.157,5.527*s],.152,.489,4.769);
    for(const y of [1.97,3.63])box(iron,[16.086,y,7.195*s],.131,.143,.186);
    box(iron,[16.198,3.49,7.195*s],.354,.072,.084);
    b.addOwned(new T.CylinderGeometry(.091,.287,.223,12),iron,[16.389,3.356,7.195*s]);
    b.addOwned(new T.SphereGeometry(.147,10,6),"#ffd688",[16.389,3.241,7.195*s]);
  }
  box(iron,[0,9.153,0],33,.217,.33);
  box(cream,[16.067,4.267,0],.165,.202,6.416);
  box(iron,[16.267,4.409,0],.186,.105,13.422);
  for(let i=-4;i<=4;i++)box(iron,[16.133,4.43,i*1.58],.284,.166,.088);
  box(beam,[16.104,5.195,0],.199,1.119,6.189);
  box(iron,[16.328,4.637,0],.577,.063,4.55);
  box("#ffd688",[16.52,4.587,0],.135,.046,4.32);
  for(const x of [-15.59,-11.23,-6.75,-2.25,2.25,6.75,11.23,15.59]){
    inside.box("#805a38",[x,5.615,0],.247,.296,15.75);
    inside.box("#945934",[x,7.215,0],.146,3.411,.168);
    for(const s of [-1,1]){
      inside.box(beam,[x,2.911,7.611*s],.329,5.914,.346);
      solids.add(site.x+x,site.z+7.611*s,.329,.346,site.level+5.9);
      inside.span("#805a38",[x,8.873,0],[x,5.954,7.722*s],.233);
      inside.span("#945934",[x,5.702,0],[x,7.304,4.2*s],.153);
      inside.span(beam,[x,5.57,5.961*s],[x,3.984,7.647*s],.176);
      inside.box(iron,[x,.171,7.61*s],.354,.398,.366);
    }
  }
}

export function barnDoor(b:Batch,s:number){
  const mid=s*1.539;
  b.box("#7c3429",[0,2.083,mid],.14,4.227,3.076);
  for(const f of [-1,1]){
    for(const z of [.1,2.982])b.box(cream,[f*.079,2.083,s*z],.053,4.213,.16);
    for(const y of [.059,4.09])b.box(cream,[f*.08,y,mid],.061,.166,3.063);
    for(const j of [0,1])b.span(cream,[f*(.089+j*.006),.14,s*(j ? .15:2.938)],
      [f*(.089+j*.006),4.013,s*(j ? 2.938:.15)],.123);
    b.box(iron,[f*.136,1.17,s*.284],.053,.434,.041);
    for(const y of [.979,1.358])b.box(iron,[f*.093,y,s*.284],.132,.053,.089);
  }
  for(const d of [.447,2.63]){
    b.box(iron,[.103,4.18,s*d],.079,.602,.083);
    b.addOwned(new T.CylinderGeometry(.116,.116,.251,12).rotateZ(Math.PI/2),iron,[.007,4.373,s*d]);
    b.addOwned(new T.CylinderGeometry(.046,.046,.03,10).rotateZ(Math.PI/2),"#c7b385",[.141,4.373,s*d]);
  }
}
