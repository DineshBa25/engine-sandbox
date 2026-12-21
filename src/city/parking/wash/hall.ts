import * as T from "three";
import {soft} from "../../highlands/interiors/decor";
import {charcoal,type Kit} from "../kit";
import {colors,edge,ends,mid,post,signs,span} from "./plan";

const pearl="#e9f4f2",ink="#0d2831",alloy="#9caebc",blue="#157c92";
const sides=[-1,1];

function channel({b,lit}:Kit) {
  b.box("#172e38",[mid,.003,0],span*2+.62,.009,7.46);
  for(const s of sides){
    const v=s*2.21;
    b.box("#0a141b",[mid,.011,v],span*2,.008,.42);
    for(let i=0;i<96;i++)b.box("#667780",[ends[0]+.096+i*.185,.017,v],.072,.009,.405);
    for(const r of sides){
      b.box(alloy,[mid,.016,v+r*.218],span*2,.01,.025);
      b.box(blue,[mid,.011,s*.968+r*.302],span*2,.01,.092);
    }
    b.box("#273940",[mid,.012,s*.968],span*2,.01,.51);
    lit.box(colors.idle,[mid,.021,s*1.26],span*2,.01,.041);
    for(const d of sides) {
      // The short stripes end at the two edges of the stopping zone.
      for(let j=0;j<3;j++){
        const u=mid+d*(.89+j*.21);
        b.box(pearl,[u,.014,s*1.638],.096,.012,.405);
      }
      for(let j=0;j<4;j++){
        const u=mid+d*(span+.71-1.43*j);
        lit.span(colors.idle,[u,.021,s*.37],[u-d*.36,.021,0],.043);
      }
    }
  }
}

export function hall(k:Kit) {
  const {b,lit,lamp,board,sign}=k;
  channel(k);
  const boards:ReturnType<Kit["board"]>[]=[],beacons:ReturnType<Kit["lamp"]>[]=[];
  for(const u of ends) {
    const out=Math.sign(u-mid);
    soft(b,ink,[u,3.663,0],.61,1.026,7.38,.105);
    for(const side of sides) {
      const angle=side*Math.PI/2;
      boards.push(board(u+side*.312,3.649,0,3.57,.851,angle,signs));
      for(const s of sides){
        const v=s*edge;
        b.box(blue,[u+side*.312,3.659,s*2.68],.023,.82,1.64);
        for(let j=-1;j<=1;j++)b.span(pearl,[u+side*.339,3.427,s*(2.683+j*.22)],
          [u+side*.339,3.879,s*(2.876+j*.22)],.056);
        if(side===out) {
          soft(b,pearl,[u,1.721,v],post.width,3.442,post.depth,.071);
          b.box(charcoal,[u,.278,v],.694,.556,.634);
          for(let j=0;j<3;j++)b.box("#ffab3e",[u,.14+j*.151,v],.703,.062,.64);
          b.box(blue,[u,1.866,v-s*.312],.469,2.586,.044);
          for(let j=0;j<6;j++){
            const y=.793+j*.409;
            b.add(new T.CylinderGeometry(.085,.119,.073,12).rotateX(-s*Math.PI/2),ink,[u,y,v-s*.36]);
            lit.box(colors.idle,[u,y,v-s*.4],.061,.038,.014);
          }
        }
        const x=u+side*.343;
        b.box(ink,[x,1.791,v],.025,2.382,.44);
        beacons.push(lamp([x+side*.019,2.46,v],[.019,.933,.178],colors.idle));
        b.add(new T.CylinderGeometry(.154,.154,.042,24).rotateZ(Math.PI/2),alloy,[x+side*.026,1.665,v]);
        b.add(new T.CylinderGeometry(.132,.132,.018,24).rotateZ(Math.PI/2),pearl,[x+side*.052,1.665,v]);
        b.span("#e03322",[x+side*.065,1.665,v],[x+side*.065,1.744,v+.046],.021);
        for(let j=0;j<4;j++)lit.box(j===3 ? "#ff9351":colors.idle,[x+side*.017,.799+j*.151,v],.019,.032,.268);
      }
    }
  }
  for(const s of sides){
    const v=s*2.896;
    b.box(ink,[mid,3.906,v],span*2,.397,.361);
    b.box(alloy,[mid,3.737,v],span*2,.083,.469);
    lit.box(colors.idle,[mid,3.888,v-s*.193],span*2,.061,.045);
    for(const d of sides) {
      b.add(new T.CylinderGeometry(.067,.067,span*2,12).rotateZ(Math.PI/2),
        d===1 ? blue:alloy,[mid,3.93+d*.091,s*3.396]);
    }
    sign(mid,3.899,v+s*.19,3.63,.371,s===1 ? 0:Math.PI,"STUDIO EAST    /    WASH","",colors.idle);
    for(let j=0;j<7;j++) {
      const u=mid+(j-3)*2.34;
      b.box(alloy,[u,4.15,s*2.64],.14,.24,1.998);
      lit.span(pearl,[u,4.026,v-s*.35],[u-.589,4.026,s*1.294],.115);
      lit.span(pearl,[u-.589,4.026,s*1.294],[u,4.026,0],.115);
    }
  }
  let showing=0;
  return (i:number)=>{
    if(i===showing)return;
    showing=i;
    for(const set of boards)set(i);
    for(const light of beacons)light(signs[i].tone);
  };
}
