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
    for(let i=6;i<=14;i++)box("#b24a36",[16.021,3.127,s*(i+.25)*.53],.055,5.441,.06);
    for(const y of [1.97,3.63])box(iron,[16.086,y,7.195*s],.131,.143,.186);
    box(iron,[16.198,3.49,7.195*s],.354,.072,.084);
    b.addOwned(new T.CylinderGeometry(.091,.287,.223,12),iron,[16.389,3.356,7.195*s]);
    b.addOwned(new T.SphereGeometry(.147,10,6),"#ffd688",[16.389,3.241,7.195*s]);
  }
  box(iron,[0,9.153,0],33,.217,.33);
  box(cream,[16.067,4.267,0],.165,.202,6.416);
  // The wheel treads ride on the flat bar. Keep the brackets behind
  // it and the lamp in front of the moving straps along the entire run.
  box(iron,[doorX,4.303,0],.062,.114,13.422);
  box("#b1a68d",[doorX+.031,4.343,0],.008,.019,13.422);
  for(let i=-4;i<=4;i++)box(iron,[16.133,4.308,i*1.58],.28,.092,.088);
  for(const s of [-1,1]){
    box(iron,[16.26,4.299,s*6.43],.333,.548,.133);
    box("#846545",[16.307,4.089,s*6.317],.176,.176,.101);
    span(iron,[16.051,4.291,s*6.65],[16.644,4.594,s*6.65],.062);
  }
  // Folded metal hood and drip edge. The fascia leaves the rollers visible.
  b.addOwned(new T.BoxGeometry(.817,.058,13.76).rotateZ(-.165),tin,[16.397,4.664,0]);
  for(let i=-9;i<=9;i++)
    span("#717974",[16.012,4.764,i*.744],[16.8,4.633,i*.744],.032);
  box(iron,[16.798,4.575,0],.052,.111,13.81);
  box("#ffd688",[16.682,4.55,0],.135,.062,5.92);
  box(beam,[16.104,5.292,0],.199,1.09,7.33);
  for(const s of [-1,1]){
    box(cream,[16.196,5.292,s*3.626],.107,1.093,.084);
    box(cream,[16.203,5.292+s*.5,0],.081,.081,7.164);
  }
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
  // Four wired glass lights over the boarded panel. The stile and rail
  // sections run right through the leaf and trap the edges of the glass.
  b.box("#a64433",[0,1.55,mid],.116,3.16,3.076);
  b.box("#384444",[0,3.575,mid],.04,.942,2.817);
  for(const z of [.096,2.982])b.box(cream,[0,2.083,s*z],.222,4.213,.172);
  for(const y of [.066,3.123,4.102])b.box(cream,[0,y,mid],.234,.188,2.736);
  for(const z of [-.68,0,.68])b.box(cream,[0,3.61,mid+s*z],.144,.81,.069);
  const bolt=new T.CylinderGeometry(.023,.023,.021,6).rotateZ(Math.PI/2);
  const steel="#b9b198";
  for(const f of [-1,1]){
    // Shallow crossed boards. Tuck both ends into the frame. Even the
    // back grip must clear the fixed casing as the door rolls past it.
    for(const d of [-1,1]){
      b.addOwned(new T.BoxGeometry(.043,4.012,.143).rotateX(d*Math.atan2(2.715,2.87)),
        cream,[f*(.077+d*.006),1.595,mid]);
    }
    b.box(iron,[f*.067,1.175,s*.309],.023,.563,.163);
    const grip=f*.118;
    b.addOwned(new T.CylinderGeometry(.021,.021,.38,10),iron,[grip,1.175,s*.309]);
    for(const d of [-1,1]){
      b.add(bolt,steel,[f*.081,1.175+d*.236,s*.309]);
      b.box(iron,[f*.098,1.175+d*.173,s*.309],.078,.049,.064);
    }
    b.box(iron,[f*.119,.077,mid],.019,.076,3.062);
    for(let j=-2;j<=2;j++)b.add(bolt,steel,[f*.131,.077,mid+.682*j]);
  }
  for(const d of [.447,2.63]){
    const z=s*d;
    b.box(iron,[.115,4.285,z],.037,.493,.106);
    b.box(iron,[.136,4.107,z],.022,.121,.251);
    for(const j of [-1,1])b.add(bolt,steel,[.148,4.107,z+.083*j]);
    b.addOwned(new T.CylinderGeometry(.094,.094,.095,16).rotateZ(Math.PI/2),steel,[0,4.454,z]);
    b.addOwned(new T.CylinderGeometry(.062,.062,.119,12).rotateZ(Math.PI/2),iron,[.081,4.454,z]);
    b.addOwned(new T.CylinderGeometry(.038,.038,.029,6).rotateZ(Math.PI/2),steel,[.147,4.454,z]);
  }
}
