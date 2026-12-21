import * as T from "three";
import {model} from "../harbor/model";
import {gold,ivory} from "../parking/kit";
import {ring,soft,turn} from "../highlands/interiors/decor";
import type {Encounter} from "../sidewalks";
import {seeded,type Pose} from "../plan";
import type {Suite} from "./kit";
import {gate,reach,regatta,sails,pennants} from "./race";

const centre=1.998,seat=4.311;
const course=(t:number,lane:number)=>{
  const a=t*2*Math.PI;
  const rx=.94+.216*lane,rz=.547+.182*lane;
  return {x:-rx*Math.sin(a),z:rz*Math.cos(a),angle:Math.atan2(rz*Math.sin(a),-rx*Math.cos(a))};
};

function cutter(colour:string,material:T.Material) {
  const b=model();
  const shape=new T.Shape();
  shape.moveTo(-.149,-.038);shape.lineTo(.03,-.052);shape.lineTo(.171,0);
  shape.lineTo(.03,.052);shape.lineTo(-.149,.038);shape.closePath();
  b.add(new T.ExtrudeGeometry(shape,{depth:.053,bevelEnabled:false}).rotateX(-Math.PI/2),colour,[0,-.021,0]);
  b.box("#543937",[0,.17,0],.009,.303,.01);
  b.box(ivory,[-.034,.037,0],.18,.013,.068);
  b.faces(colour,[[0,.315,0],[0,.269,0],[-.089,.293,.018]]);
  for(const s of [-1,1])for(let j=0;j<7;j++){
    const at=(i:number,end:number):[number,number,number]=>[s*(.01+end*(1-i/7)*.125),.061+i*.028+end*.018,.011*end];
    b.faces(j===2 || s===-1 && j>3 ? colour:ivory,
      [at(j,0),at(j,1),at(j+1,0),at(j,1),at(j+1,1),at(j+1,0)]);
  }
  return new T.Mesh(b.finish(),material);
}

function courseTable(k:Suite,x:number) {
  const {b,lit,solid,colors:{wood,dark,oak},board}=k;
  solid(x,centre,3.323,2.374,.885);
  soft(b,dark,[x,.414,centre],3.084,.7,2.185,.086);
  for(let j=-16;j<=16;j++){
    b.box(j%4 ? oak:gold,[x+.09*j,.418,centre+1.098],.053,.492,.05);
  }
  for(const y of [.143,.645])soft(b,gold,[x,y,centre],3.181,.043,2.222,.021);
  soft(b,wood,[x,.731,centre],3.321,.146,2.374,.055);
  soft(b,gold,[x,.796,centre],3.161,.029,2.23,.014);
  lit.box("#126477",[x,.766,centre],3.094,.106,2.156);
  for(const s of [-1,1]){
    b.box(gold,[x,.818,centre+s*1.094],3.164,.037,.045);
    b.box(gold,[x+s*1.556,.818,centre],.049,.037,2.176);
  }
  const rand=seeded(310);
  for(let i=0;i<184;i++){
    const u=x+(rand()-.5)*2.969,v=centre+(rand()-.5)*2.08;
    lit.box(i%3 ? "#2c8493":"#70b4b8",[u,.819,v],.026+rand()*.095,.003,.008);
  }
  for(let i=0;i<13;i++) {
    lit.box(i%2 ? "#fff3c3":"#16252f",[x,.822,centre+.437+.047*i],.044,.004,.046);
  }
  for(const t of [gate,reach])for(const j of [-.67,2.55]){
    const p=course(t,j);
    lit.add(new T.CylinderGeometry(.019,.038,.084,10),"#72ff77",[x+p.x,.849,centre+p.z]);
  }
  for(let i=0;i<27;i++){
    const a=2.4*i,r=.096+.055*rand();
    b.add(new T.DodecahedronGeometry(r).scale(1.4,1,1),i%2 ? "#5a6f70":"#3c4d51",
      [x+.324*Math.cos(a),.824+.052*rand(),centre+.151*Math.sin(a)]);
  }
  b.add(new T.CylinderGeometry(.317,.389,.15,20).scale(1,.99,.637),"#68855f",[x,.907,centre]);
  for(let i=0;i<5;i++){
    const r=.118-.012*i;
    b.add(new T.CylinderGeometry(r-.012,r,.088,16),i%2 ? sails[0]:ivory,[x,1.024+.088*i,centre]);
  }
  turn(b,dark,[x,1.42,centre],[[0,0],[.112,0],[.107,.033],[0,.033]]);
  ring(b,gold,[x,1.49,centre],.106,.005);
  lit.add(new T.CylinderGeometry(.054,.054,.119,12),"#fff19f",[x,1.512,centre]);
  b.add(new T.ConeGeometry(.097,.097,12),"#9f4636",[x,1.615,centre]);
  for(const s of [-1,1]){
    b.box(gold,[x+s*.647,1.55,.237],.035,1.069,.035);
  }
  soft(b,gold,[x,2.222,.22],1.49,.412,.082,.036);
  return board(x,2.222,.264,1.449,.381,0,[
    {title:"ALDER CUP",line:"TAKE A SEAT TO RACE",tone:gold},
    {title:"LAP  1 / 2",line:"TRIM BETWEEN THE GREEN BUOYS",tone:sails[0]},
    {title:"FINAL LAP",line:"TRIM BETWEEN THE GREEN BUOYS",tone:sails[0]},
    ...pennants.map((name,i)=>({title:name.toUpperCase()+" WINS",line:"THE ALDER CUP",tone:sails[i]}))
  ]);
}

export function cup(k:Suite) {
  const x=k.half*.432,h=k.hotel;
  // Point guests from the lift to the starboard end of the balcony.
  k.b.box(gold,[0,4.216,6.073],4.104,.917,.145);
  k.sign(0,4.216,6.151,4.005,.848,0,"ALDER CUP  >","TERRACE  /  MINIATURE REGATTA",sails[0]);
  for(const s of [-1,1])k.b.box(gold,[s*1.717,4.819,6.073],.054,.351,.056);
  const score=courseTable(k,x);
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const race=regatta();
  const fleet=sails.map((colour,j)=>{
    const boat=cutter(colour,material);
    boat.name="Alder Cup / "+pennants[j];
    k.room.add(boat);
    return boat;
  });
  k.effects.push((t,dt)=>{
    race.advance(dt);
    score(race.winner>=0 ? 3+race.winner:race.racing ? 1+Math.floor(race.progress[0]):0);
    fleet.forEach((boat,j)=>{
      const p=course(race.progress[j],j);
      boat.position.set(x+p.x,.823+Math.sin(4*t+j)*.004,centre+p.z);
      boat.rotation.set(.088*Math.cos(3*t+2*j),p.angle,.037*Math.sin(4*t+j),"YXZ");
    });
  });
  const stool={x:h.x-9+x,z:h.z-32+seat},name="Alder Cup";
  return (p:Pose):Encounter|undefined=>{
    if(p.z>h.z-32+5.66 || Math.hypot(p.x-stool.x,p.z-stool.z)>2.84)return;
    return {...stool,name,line:"Tidal Suite / Miniature regatta",action:"Skipper Coral",reply:"",
      place:{stool,name,heading:Math.PI/2,pitch:-.14,minHorizontalFov:84,service:race.control,
        cup:{x:stool.x+1.407,y:h.floor+.805,z:stool.z-1.189}}};
  };
}
