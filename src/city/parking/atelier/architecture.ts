import {planter,soft,turn} from "../../highlands/interiors/decor";
import type {Kit} from "../kit";
import {atelier} from "../sites";
import {stage} from "./plan";

export const black="#0e182b",ink="#102b60",blue="#234ec6",milk="#f6ebd9",steel="#718198";
export const bronze="#cd7141",ice="#9ceaff",copper="#ffb76a";
const front=-Math.PI/2;
export function atelierFront({b,lit,sign}:Kit){
  const {entry:x,centre:z,door}=atelier;
  b.box(ink,[x-.11,3.77,z],.83,1.306,5.2);
  sign(x-.534,3.768,z,4.637,.936,front,"C H R O M A","BEACON SQUARE    /    PAINT STUDIO    /    B4",ice);
  for(const s of [-1,1]){
    const v=z+s*(door+1.145);
    b.box(ink,[x-.27,2.16,v],.5,4.32,2.31);
    for(let i=-6;i<=6;i++){
      const a=v+s*.159*i;
      b.box(blue,[x-.551,2.16,a],.107,4.32,.061);
      lit.box(i%2 ? ice:copper,[x-.609,2.08,a],.012,3.11-.42*i,.027);
    }
    sign(x-.636,1.673,v,1.974,.65,front,s<0 ? "TEST DRIVE":"BODYSHOP","PICK A COLOUR   /   ON FOOT",copper);
    b.box(bronze,[x-.391,1.574,z+s*door],.556,3.148,.153);
    lit.box(ice,[x-.681,1.574,z+s*door],.024,3.148,.057);
  }
  b.box(bronze,[x-.391,3.142,z],.556,.115,2*door+.153);
  lit.box(ice,[x-.681,3.142,z],.024,.057,2*door+.057);
}

function podium({b,lit}:Kit){
  const {x,radius:r,height:h}=stage;
  turn(b,black,[x,0,0],[[0,h],[r-.064,h],[r,h-.045],[r,0]],96);
  turn(b,steel,[x,0,0],[[0,h+.002],[r-.184,h+.002]],96);
  for(const y of [.041,.117])turn(lit,ice,[x,0,0],[[r+.002,y],[r+.002,y+.021]],96);
  for(let i=0;i<72;i++){
    const a=i*Math.PI/36,c=Math.cos(a),s=Math.sin(a);
    const lo=i%6 ? 2.964:2.847;
    b.span(i%6 ? steel:milk,[x+lo*c,h+.004,lo*s],[x+3.09*c,h+.004,3.09*s],.018);
  }
  for(const r of [2.16,3.06]){
    turn(b,black,[x,0,0],[[r-.136,3.718],[r-.136,3.858],[r+.136,3.858],[r+.136,3.718],[r-.136,3.718]],96);
    turn(lit,milk,[x,0,0],[[r-.103,3.712],[r+.103,3.712]],96);
    turn(lit,ice,[x,0,0],[[r+.14,3.744],[r+.14,3.784]],96);
    for(let i=0;i<6;i++)b.box(steel,[x+r*Math.sin(i*Math.PI/3),4,Math.cos(i*Math.PI/3)*r],.048,.375,.048);
  }
}

// Lenticular backdrop: parallel vanes catch alternating strips of finish and light.
function backdrop({b,lit,sign}:Kit){
  for(let j=-44;j<=44;j++){
    const v=.146*j,y=1.92+Math.sin(.128*j)*.61+.41*Math.cos(.061*j);
    const d=.14+.116*Math.cos(.3*j);
    b.box(ink,[14.626,2.1,v],.21+d,4.2,.096);
    b.box(blue,[14.517-d*.5,y,v],.014,1.93,.097);
    lit.box(ice,[14.505-d*.5,y+.87,v],.016,.074,.098);
    b.box(bronze,[14.509-d*.5,y-.88,v],.016,.142,.095);
  }
  b.box(black,[14.278,2.579,0],.223,1.22,4.96);
  sign(14.16,2.579,0,4.873,1.182,front,"C H R O M A","SPECIAL FINISHES    /    BEACON SQUARE",copper);
  for(const s of [-1,1]){
    b.box(bronze,[14.14,2.579+s*.627,0],.047,.041,4.96);
    b.box(ink,[14.322,1.934,s*4.295],.219,3.868,1.72);
    for(let i=0;i<3;i++){
      const x=14.197,y=1.14+.657*i;
      lit.span(i===1 ? copper:ice,[x,y-.36,s*3.805],[x,y+.36,s*4.784],.096);
    }
  }
  // Low leather bench with three stitched cushions and inset feet.
  b.box(black,[13.67,.174,0],.74,.348,5.6);
  lit.box(copper,[13.281,.144,0],.054,.035,5.55);
  for(let j=-1;j<=1;j++){
    soft(b,"#92432b",[13.596,.387,j*2.042],1.038,.238,2.024,.098);
    soft(b,"#ac5633",[13.979,.81,j*2.042],.235,.834,2.024,.089,0,0,-.15);
    for(let a=-5;a<=5;a++)b.box(bronze,[13.853,.827,j*2.042+a*.158],.014,.436,.008);
  }
}

export function shell(k:Kit){
  const {b,lit,sign}=k,{half,door}=atelier;
  b.box("#3b495e",[7.5,-.101,0],15,.209,half*2);
  b.box(black,[7.5,4.291,0],15,.223,half*2);
  b.box(black,[14.89,2.1,0],.244,4.2,half*2);
  for(let i=0;i<17;i++)b.box(ink,[.645+.842*i,4.117,0],.172,.134,13.48);
  sign(.452,3.731,0,3.949,.739,-front,"B4    /    EXIT","BEACON SQUARE     •     LIFT IN GARAGE",copper);
  for(const s of [-1,1]){
    b.box(blue,[.176,2.1,(half+door)*.5*s],.352,4.2,half-door);
    lit.box(ice,[.36,1.651,s*door],.027,3.302,.061);
    b.box(black,[7.5,2.1,(half-.092)*s],15,4.2,.184);
    for(const x of [1.399,13.674]){
      planter(b,x,5.923*s,.426,0);
      for(let j=0;j<3;j++)lit.box(j===1 ? copper:ice,[x+.17*(j-1),2.133,6.673*s],.062,3.684,.097);
    }
    for(const z of [3.75,5.312]){
      b.box(steel,[7.5,4.052,z*s],14.4,.186,.473);
      for(const a of [-1,1])lit.box(milk,[7.5,3.951,z*s+.142*a],14.4,.022,.111);
    }
    for(const a of [.696,1.864])b.box(steel,[7.461,.009,s*a],14.16,.007,.018);
    lit.box(ice,[7.449,.008,s*4.954],13.984,.009,.024);
  }
  podium(k);
  backdrop(k);
}
