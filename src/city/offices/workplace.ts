import * as T from "three";
import type {Interior} from "../hotels/kit";
import {flowers,soft,turn,volumes,ring,planter} from "../highlands/interiors/decor";
import {sofa} from "../highlands/interiors/furnishings";
import {gold,ivory,charcoal} from "../parking/kit";
import {chairOffset,deskPitch,deskX,deskZ,conferenceSeat} from "./plan";

function chair(k:Interior,x:number,z:number,dir:number){
  const {b,colors:{dark,fabric}}=k;
  turn(b,charcoal,[x,.067,z],[[.317,.021],[.129,.092],[.046,.108],[.046,.464],[.296,.489]]);
  for(let j=0;j<5;j++){
    const u=x+.366*Math.sin(j*1.2566),v=z+.366*Math.cos(j*1.2566);
    b.span(dark,[x,.191,z],[u,.143,v],.044);
    b.add(new T.CylinderGeometry(.049,.05,.064,8).rotateZ(1.57),charcoal,[u,.119,v]);
  }
  soft(b,fabric,[x,.615,z],.734,.163,.687,.063);
  soft(b,dark,[x,1.009,z+dir*.288],.664,.787,.141,.066,-dir*.137);
  soft(b,fabric,[x,1.021,z+dir*.255],.62,.69,.143,.067,-dir*.137);
  for(const s of [-1,1]){
    b.box(dark,[x+s*.363,.731,z],.041,.366,.062);
    soft(b,dark,[x+s*.363,.893,z],.068,.079,.453,.031);
  }
  k.solid(x,z,.762,.731);
}

function desk(k:Interior,x:number,z:number){
  const {b,colors:{wood,oak,dark,stone}}=k;
  soft(b,oak,[x,.934,z],6.776,.111,2.663,.048);
  k.solid(x,z,6.779,2.666);
  for(const s of [-1,1]){
    b.box(wood,[x+s*2.988,.481,z],.647,.816,2.479);
    b.box(dark,[x,.494,z+s*.046],6.428,.776,.084);
    for(let j=0;j<4;j++){
      b.box(oak,[x+2.988,.193+j*.196,z+s*1.247],.596,.171,.04);
      b.box(gold,[x+2.988,.239+j*.196,z+s*1.274],.329,.025,.03);
    }
    for(const d of [-1,0,1]){
      const u=x+d*deskPitch;
      chair(k,u,z+s*chairOffset,s);
      b.box(charcoal,[u,1.003,z+s*.443],.464,.029,.299);
      b.box(dark,[u,1.216,z+s*.37],.092,.449,.087);
      soft(b,charcoal,[u,1.591,z+s*.438],1.364,.788,.079,.034);
      b.box("#1b3942",[u,1.606,z+s*.482],1.297,.703,.026);
      b.box(wood,[u,1.593,z+s*.388],.204,.068,.029);
      b.box(dark,[u,1.007,z+s*1.055],.67,.039,.211);
      for(let j=0;j<6;j++){
        const width=.28+.498*(.5+.5*Math.cos(j+3*d));
        b.box(j===2 ? gold:"#77adab",[u+.451-width*.5,1.37+.081*j,z+s*.497],width,.024,.014);
      }
      for(let j=0;j<4;j++)b.box(stone,[u,1.029,z+s*(.978+j*.049)],j===3 ? .384:.627,.014,.026);
      turn(b,ivory,[u-.746,.998,z+s*.93],[[.057,0],[.068,.149],[.059,.149],[.059,.13],[0,.13]]);
      turn(b,"#45211a",[u-.746,1.129,z+s*.93],[[.059,0],[0,.001]]);
      b.add(new T.SphereGeometry(.078,8,6).scale(.821,.48,1.23),stone,[u+.482,1.01,z+s*1.036]);
    }
  }
  flowers(b,x-3.071,.998,z,.137,stone);
  volumes(b,x+3,.998,z);
  for(const s of [-1,1]){
    b.box(dark,[x+2.241*s,4.281,z],.03,1.667,.03);
    b.box(gold,[x,3.497,s*.49+z],5.98,.147,.24);
    k.lit.box(ivory,[x,3.415,s*.49+z],5.834,.038,.178);
    b.box(gold,[x+2.241*s,3.564,z],.126,.124,1.19);
  }
}

function roomDivider(k:Interior,s:number){
  const {b,lit,colors:{wood,stone,fabric,dark}}=k;
  const x=s*10.556;
  b.box(wood,[x,2.599,14.5],8.804,5.042,.264);
  k.solid(x,14.5,8.795,.266);
  for(const d of [-1,1]){
    const v=14.5+d*.429;
    const form=x+s*3.797;
    b.box(dark,[form,2.556,v],1.183,4.955,.556);
    b.box(dark,[x-s*3.817,2.556,v],1.183,4.955,.556);
    for(const dir of [-1,1]){
      const u=x+dir*3.797;
      for(let i=0;i<5;i++) {
        const y=1.118+i*.723;
        b.box(wood,[u,y,v+.256*d],1.096,.072,.497);
        lit.box(ivory,[u,y-.054,v+.326*d],1.01,.032,.108);
        if(i===4)continue;
        if(i%2===0){
          turn(b,i ? gold:stone,[u,y+.035,v+.278*d],[[.14,0],[.191,.158],[.076,.384],[.085,.46],[0,.463]]);
        }else{
          for(let j=0;j<8;j++){
            const h=.383+.09*Math.cos(i+j);
            b.box([fabric,stone,"#b4764f"][j%3],[u-.374+j*.106,y+.039+h/2,v+.303*d],.094,h,.287);
          }
        }
      }
    }
    b.box(wood,[x,.573,v],8.931,1.036,.876);
    b.box(stone,[x,1.069,v],8.957,.093,.931);
    for(let j=-4;j<=4;j++){
      b.box(dark,[x+.951*j,.602,v+.436*d],.918,.788,.031);
      b.box(gold,[x+.951*j,.856,v+.469*d],.232,.026,.047);
    }
  }
  k.solid(x,14.5,8.933,1.762);
}


function conference(k:Interior) {
  const {b,colors:{wood,stone}}=k;
  const x=conferenceSeat.x,z=conferenceSeat.z-1.663;
  for(const s of [-1,1]){
    turn(b,wood,[x+2.05*s,.066,z],[[.619,0],[.617,.069],[.407,.146],[.407,.772],[.56,.811]]);
    for(let j=-2;j<=2;j++){
      const u=x+j*1.266;
      chair(k,u,z+s*1.663,s);
      b.box("#294447",[u,.994,z+.87*s],.824,.02,.498);
      b.box(ivory,[u,1.011,z+.87*s],.341,.018,.419);
      b.box(gold,[u+.233,1.029,z+.87*s],.014,.019,.356);
    }
  }
  soft(b,wood,[x,.935,z],7.206,.097,2.58,.045);
  b.box(stone,[x,.987,z],5.94,.018,.413);
  for(const side of [-1,1]){
    flowers(b,x+side*2.368,.998,z,.139);
    for(let i=0;i<3;i++){
      const u=x+side*(1.259+i*.201);
      turn(b,ivory,[u,.997,z],[[.059,0],[.064,.151],[.056,.153],[0,.144]]);
      ring(b,gold,[u,1.131,z],.063,.007);
    }
  }
  soft(b,charcoal,[x,1.037,z+.428],.434,.057,.286,.023);
  b.box("#347081",[x,1.068,z+.428],.401,.007,.267);
  for(let i=-1;i<=1;i++)b.box(gold,[x+.113*i,1.072,z+.428],.085,.009,.166);
  k.solid(x,z,7.21,2.58);
  for(let j=-2;j<=2;j++){
    const u=x+j*1.131;
    ring(b,gold,[u,3.241,z],.48,.021);
    k.lit.add(new T.CylinderGeometry(.448,.467,.082,22),ivory,[u,3.224,z]);
    b.box(charcoal,[u,4.217,z],.022,1.883,.024);
  }
}

export function workplace(k:Interior){
  const {b,colors:{oak,dark,stone,fabric,velvet}}=k;
  for(const s of [-1,1]){
    roomDivider(k,s);
    desk(k,deskX,deskZ(s));
    for(const d of [-1,1]){
      planter(b,s*6.938,14.5+d*1.677,.541,.059);
      k.solid(s*6.938,14.5+d*1.677,.894,.894);
    }
    sofa(k,b,-10.451,.073,7.769+s*2.357,4,-s,fabric,stone,[velvet,ivory,oak]);
  }
  conference(k);
  b.box(dark,[-10.451,.066,7.769],6.073,.014,6.46);
  for(const d of [-1,1]){
    b.box(gold,[-10.451+d*2.821,.079,7.769],.027,.015,6.075);
    b.box(gold,[-10.451,.079,7.769+d*3.028],5.691,.015,.032);
  }
  soft(b,oak,[-10.451,.327,7.769],3.796,.509,1.396,.114);
  soft(b,stone,[-10.451,.608,7.769],4.042,.136,1.469,.061);
  k.solid(-10.451,7.769,4.053,1.471);
  volumes(b,-11.736,.678,7.616);
  flowers(b,-9.617,.677,7.914,.182,velvet);
}
