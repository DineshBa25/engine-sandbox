import * as T from "three";
import {model} from "../../harbor/model";
import {upper as y} from "../floors";
import {brass,white,ink,walnut,oak,linen,teal,type House} from "../houseKit";
import {soft,turn,ring,rug,type Builder} from "./decor";
import {poolTable} from "../billiards/table";
import {collection} from "../billiards/collection";
import {tableX,tableZ} from "../billiards/match";
import {readingLamp,sofa} from "./furnishings";

function cabinet(h:House,b:Builder) {
  b.box(walnut,[7.417,y+1.919,11.822],4.643,2.894,.14);
  for(let j=0;j<28;j++)b.box(oak,[5.214+j*.162,y+1.919,11.744],.12,2.784,.064);
  for(const height of [.693,2.562]) {
    b.box(walnut,[6.428,y+height,11.617],2.076,.131,.284);
    b.box(brass,[6.428,y+height,11.47],2.078,.023,.023);
  }
  for(let j=0;j<9;j++) {
    const u=5.564+j*.218;
    turn(b,j%2 ? "#353632":"#774028",[u,y+.762,11.574],[[.037,0],[.028,.558],[.02,1.127]],8);
    turn(b,"#dbb788",[u,y+1.876,11.574],[[.024,0],[.014,1.124],[0,1.124]],7);
    b.box(brass,[u,y+1.255,11.574],.07,.05,.07);
  }
  // Shadow box with two crossed cues, a brass triangle and a score rail.
  b.span(linen,[7.698,y+1.202,11.629],[9.382,y+2.983,11.629],.029);
  b.span(linen,[9.382,y+1.202,11.642],[7.698,y+2.983,11.642],.029);
  b.add(new T.TorusGeometry(.564,.035,6,3).rotateZ(Math.PI/2),brass,[8.544,y+1.883,11.564]);
  b.add(new T.CircleGeometry(.221,22),ink,[8.544,y+1.901,11.542]);
  for(const v of [1.83,1.964])b.add(new T.TorusGeometry(.066,.019,5,14),white,[8.544,y+v,11.51]);
  b.box(ink,[8.511,y+.964,11.604],1.565,.052,.076);
  for(let i=0;i<14;i++)b.add(new T.SphereGeometry(.062,7,5),i<7 ? brass:teal,[7.792+i*.094+(i>=7 ? .202:0),y+.963,11.604]);
  h.glow.box("#ffc773",[7.459,y+3.402,11.651],4.61,.046,.131);
  h.solid(7.417,11.728,4.637,.397,y+3.4,y);
  h.lighting.light(7.417,11.513,3.97,y);
}

function table(h:House,b:Builder) {
  const x=tableX,z=tableZ;
  rug(h,x,z,6.531,4.626,y+.011,"#324546","#7f4128");
  soft(b,walnut,[x,y+.706,z],3.61,.297,2.08,.071);
  h.solid(x,z,3.62,2.09,y+.94,y);
  for(const s of [-1,1]) {
    soft(b,oak,[x,y+.887,z+s*.97],3.59,.12,.158,.022);
    soft(b,oak,[x+s*1.739,y+.884,z],.143,.127,1.874,.022);
    b.box("#124d43",[x+s*1.679,y+.886,z],.057,.071,1.608);
    b.box(brass,[x,y+.686,z+s*1.043],3.453,.03,.025);
    b.box(brass,[x+s*1.814,y+.686,z],.024,.03,1.913);
    for(const q of [-1,1]) {
      const u=x+1.38*q,v=z+.69*s;
      turn(b,walnut,[u,y+.013,v],[[.161,0],[.168,.067],[.111,.12],[.067,.231],[.156,.318],[.119,.438],[.186,.56]],12);
      ring(b,brass,[u,y+.071,v],.169,.019);
      b.box("#124d43",[x+.803*q,y+.887,z+.903*s],1.44,.072,.06);
      for(let k=1;k<=3;k++)
        b.add(new T.BoxGeometry(.032,.012,.032).rotateY(.79),white,[x+q*k*.396,y+.949,z+.972*s]);
    }
    for(const q of [-1,0,1]) {
      const p:[number,number,number]=[x+1.642*q,y+.948,z+s*.9];
      b.add(new T.CylinderGeometry(.094,.084,.024,18),"#0e1111",p);
      ring(b,walnut,p,.103,.019);
    }
  }
}

function pendants(h:House){
  const b=model(),glow=model(),x=tableX,z=tableZ;
  for(const s of [-1,1])b.box(brass,[x+.934*s,y+3.08,z],.029,1.451,.029);
  b.box(brass,[x,y+2.742,z],2.735,.054,.057);
  for(const d of [-1,0,1]){
    const u=x+d*.914;
    turn(b,teal,[u,y+2.254,z],[[.369,0],[.369,.062],[.16,.244],[.063,.296],[.032,.318],[.032,.48]]);
    ring(b,brass,[u,y+2.287,z],.372,.02);
    glow.add(new T.CylinderGeometry(.352,.347,.041,20),"#fff1b2",[u,y+2.255,z]);
    h.lighting.light(u,z,1.49,y);
  }
  const fixture=new T.Group();
  fixture.name="Billiards / pendants";
  h.room.add(fixture);
  h.movable(fixture,b,"Billiards / shades");
  h.movable(fixture,glow,"Billiards / bulbs",new T.MeshBasicMaterial({vertexColors:true}));
  return fixture;
}

export function billiards(h:House) {
  const b=model();
  table(h,b);
  cabinet(h,b);
  collection(h,b);
  h.pot(2.4,10.4,.509,y);
  sofa(h,b,5.164,y,5.972,3,1,"#7b4238","#b4845b",[teal,linen,brass]);
  readingLamp(h,b,2.963,6.043,y);
  h.decor(b,"Game room / baize, brass and cue wall");
  return poolTable(h,pendants(h));
}
