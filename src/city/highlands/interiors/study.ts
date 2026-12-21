import * as T from "three";
import {model} from "../../harbor/model";
import {deskX,deskZ} from "../desk/monitor";
import {collection} from "../desk/collection";
import {upper as y} from "../floors";
import {brass,ink,linen,slate,walnut,oak,teal,white,type House} from "../houseKit";
import {flowers,soft,turn,ring,volumes,type Builder} from "./decor";
import {bookcase,readingLamp,sofa} from "./furnishings";

function vinyl(h:House,b:Builder) {
  const x=16.462,z=-5.826;
  h.solid(x,z,3.32,.876,y+.91,y);
  soft(b,walnut,[x,y+.563,z],3.29,.757,.858,.041);
  for(const s of [-1,1]){
    for(const v of [-1,1])b.box(brass,[x+1.417*s,y+.131,z+.297*v],.063,.257,.061);
    const u=x+s*1.197;
    b.box(ink,[u,y+1.381,z],.594,.861,.456);
    for(const [r,v] of [[.086,1.594],[.203,1.218]]) {
      b.add(new T.TorusGeometry(r,.017,6,22),brass,[u,y+v,z-.243]);
      b.add(new T.CylinderGeometry(r,r,.066,16).rotateX(Math.PI/2),"#454146",[u,y+v,z-.253]);
      b.add(new T.SphereGeometry(r*.416,8,5),ink,[u,y+v,z-.289]);
    }
    b.box(ink,[x+s*.783,y+.553,z-.427],1.508,.573,.021);
    for(let j=0;j<26;j++) {
      const p=x+s*(.094+j*.054);
      b.box([teal,"#914738","#3d4442",oak,linen,brass,walnut][j%7],
        [p,y+.526,z-.451],.042,.44+.044*Math.sin(2*j),.11);
    }
  }
  const t=y+.952;
  soft(b,oak,[x,t+.051,z],.942,.123,.738,.036);
  soft(b,ink,[x,t+.117,z],.893,.039,.679,.016);
  for(let i=0;i<2;i++) {
    const u=x+.346-i*.114;
    b.add(new T.CylinderGeometry(.039,.044,.044,14),brass,[u,t+.154,z-.223]);
  }
  const arm=model();
  arm.box(brass,[0,.113,0],.059,.151,.056);
  arm.span(linen,[0,.188,0],[-.052,.147,-.386],.027);
  arm.box(ink,[-.074,.122,-.389],.087,.058,.072);
  const stylus=h.movable(h.room,arm,"Library / tonearm");
  stylus.position.set(x+.313,t+.108,z+.229);
  const disc=model();
  disc.add(new T.CylinderGeometry(.292,.292,.031,48),ink,[0,0,0]);
  for(let i=0;i<6;i++)ring(disc,"#363c42",[0,.016,0],.129+.027*i,.002);
  disc.add(new T.CylinderGeometry(.094,.094,.019,20),"#c45b32",[0,.018,0]);
  disc.box(white,[0,.028,.05],.11,.004,.017);
  disc.add(new T.CylinderGeometry(.012,.012,.04,8),brass,[0,.034,0]);
  const record=h.movable(h.room,disc,"Library / LP");
  record.position.set(x-.134,t+.154,z);
  let start:number|undefined;
  h.action(x,z-1.473,1.83,"Listening room / turntable","Play vinyl","Lift needle",on=>{
    start=on ? NaN:undefined;
    return on ? "Now playing: Blue Hour on vinyl.":"Needle lifted.";
  },y);
  stylus.rotation.y=-.09;
  return (time:number)=>{
    if(Number.isNaN(start))start=time;
    const elapsed=start===undefined ? undefined:Math.max(0,time-start);
    stylus.rotation.y=elapsed===undefined ? -.09:.586+.083*Math.sin(elapsed*.112);
    if(elapsed!==undefined) record.rotation.y=-elapsed*Math.PI*10/9;
    return elapsed;
  };
}

function desk(h:House,b:Builder) {
  const x=deskX,z=deskZ;
  h.solid(x,z,3.624,1.324,y+.898,y);
  soft(b,walnut,[x,y+.851,z],3.624,.114,1.324,.048);
  b.box(teal,[x,y+.919,z],1.44,.018,.937);
  for(const s of [-1,1]) {
    const u=x+s*1.26;
    b.box(walnut,[u,y+.431,z],.789,.723,1.076);
    for(let j=0;j<3;j++) {
      b.box(oak,[u,y+.216+j*.226,z-.542],.736,.201,.026);
      b.box(brass,[u,y+.216+j*.226,z-.577],.26,.032,.034);
    }
    for(let k=0;k<9;k++)b.box(oak,[u-.328+k*.081,y+.438,z+.546],.057,.593,.046);
    for(const v of [-1,1]) b.box(ink,[u,y+.046,z+v*.457],.617,.092,.044);
  }
  soft(h.cloth,"#76412d",[x,y+.49,-9.943],.777,.173,.712,.083);
  soft(h.cloth,"#76412d",[x,y+.946,-10.26],.781,1.104,.191,.094,-.158);
  for(let j=0;j<5;j++)soft(h.cloth,"#9a573a",[x,y+.723+.147*j,-10.111-j*.022],.7,.14,.125,.062);
  for(const s of [-1,1]) {
    b.box(brass,[x+s*.389,y+.656,-9.95],.031,.344,.036);
    soft(b,walnut,[x+s*.389,y+.812,-9.94],.076,.073,.505,.036);
  }
  h.solid(x,-9.944,.768,.916,y+1.47,y);
  turn(b,ink,[x,y,-9.944],[[.269,.045],[.104,.109],[.057,.142],[.057,.455]]);
  for(let j=0;j<5;j++){
    const u=x+.382*Math.cos(j*1.257),v=-9.944+.382*Math.sin(j*1.257);
    b.span(ink,[u,y+.088,v],[x,y+.119,-9.944],.042);
    b.add(new T.SphereGeometry(.056,7,4),ink,[u,y+.059,v]);
  }
  soft(b,ink,[x,y+1.448,z+.22],1.326,.699,.061,.03);
  b.box(ink,[x,y+1.13,z+.263],.091,.381,.078);
  soft(b,slate,[x,y+.941,z+.234],.449,.029,.282,.014);
  soft(b,ink,[x,y+.944,z-.242],.644,.03,.237,.013);
  for(let k=0;k<5;k++){
    const u=x+.287,v=z-.33+.044*k;
    for(let i=0;i<15;i++){
      if(k===0 && i>4 && i<10)continue;
      const enter=k===2 && i===14;
      b.box(enter ? brass:"#e3d9bf",[u-.041*i,y+.966,v],.036,.017,.036);
      if(k>0 && i<14)b.box(slate,[u-.041*i+.004,y+.975,v+.006],.01,.001,.004);
    }
    if(k===0)soft(b,white,[x,y+.966,v],.202,.015,.036,.006);
  }
  b.add(new T.SphereGeometry(.061,14,10).scale(.81,.593,1.41),white,[x-.488,y+.949,z-.252]);
  b.box(slate,[x-.488,y+.984,z-.231],.007,.007,.031);
  volumes(b,x-1.144,y+.912,z+.106);
  flowers(b,x+1.481,y+.911,z+.131,.148,teal);
  const u=x+.91;
  turn(b,brass,[u,y+.911,z-.279],[[.151,0],[.151,.024],[.031,.061],[.021,.505]]);
  b.box(brass,[u,y+1.416,z-.279],.519,.026,.034);
  soft(b,"#214238",[u,y+1.457,z-.279],.478,.156,.213,.076);
  h.glow.box("#fff3c6",[u,y+1.376,z-.279],.405,.037,.168);
  h.lighting.light(u,z,2.88,y);
}

export function study(h:House) {
  const b=model();
  for(let j=0;j<4;j++)bookcase(h,b,2.398+2.184*j,y,-11.578,2.173,1,9+j);
  h.decor(b,"Study / library");
  desk(h,b);
  collection(h,b);
  h.pot(2.26,-6.34,.518,y);
  readingLamp(h,b,10.734,-10.724,y);
  h.decor(b,"Study / architect's table");
  const player=vinyl(h,b);
  sofa(h,b,17.52,y,-10.827,3,1,"#704335","#b78159",[linen,teal,"#bc9d69"]);
  readingLamp(h,b,19.876,-10.757,y);
  h.pot(20.968,-6.246,.419,y);
  h.decor(b,"Listening room / record cabinet");
  return player;
}
