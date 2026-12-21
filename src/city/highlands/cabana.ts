import * as T from "three";
import {model} from "../harbor/model";
import {ink,linen,oak,white,teal,walnut,brass,type House} from "./houseKit";
import {flowers,ring,soft,turn,type Builder} from "./interiors/decor";
import {upper} from "./floors";
import {telescope} from "./telescope";
import {summerKitchen} from "./cookout";

function towels(b:Builder,x:number,y:number,z:number) {
  for(let i=0;i<3;i++) {
    const a=y+.093+i*.079;
    b.add(new T.CylinderGeometry(.093,.093,.591,14).rotateX(Math.PI/2),
      i===2 ? teal:white,[x+.095*(i===1 ? 1:-1),a,z]);
    for(const s of [-1,1]) b.add(new T.TorusGeometry(.054,.006,5,14),
      i===2 ? linen:teal,[x+.095*(i===1 ? 1:-1),a,z+s*.296]);
  }
}

export function chaise(h:House,z:number) {
  const {inside:b}=h;
  soft(b,walnut,[31,.267,z],2.345,.117,1.069,.044);
  for(const s of [-1,1]) {
    for(const d of [-1,1]) b.box(ink,[31+s*1.031,.157,z+d*.424],.087,.183,.087);
    b.box(brass,[31,.219,z+s*.525],2.107,.027,.026);
    b.span(walnut,[30.281,.313,z+s*.411],[30.281,.614,z+s*.411],.053);
  }
  soft(h.cloth,white,[31.419,.409,z],1.528,.168,1.064,.079);
  soft(h.cloth,white,[30.236,.599,z],1.01,.168,1.064,.079,0,0,-.426);
  soft(h.cloth,teal,[30.165,.779,z],.507,.155,.946,.077,0,0,-.426);
  b.box("#407b79",[31.778,.506,z],.537,.024,1.119);
  for(const d of [-1,1]) {
    b.box("#407b79",[31.778,.328,z+d*.554],.537,.361,.022);
    for(const u of [-.068,0,.068]) b.box(linen,[31.778+u,.521,z+d*.449],.023,.01,.193);
  }
  h.solid(31,z,2.345,1.069,.857);
}

function grill(h:House,b:Builder) {
  const steel="#8a9193";
  soft(b,walnut,[28,.565,13.479],4.996,.968,.901,.061);
  soft(b,linen,[28,1.072,13.477],5.083,.085,.973,.041);
  h.solid(28,13.48,5.065,.968,1.649);
  for(let i=0;i<8;i++) {
    const u=25.868+.611*i;
    b.box(i===3 || i===4 ? steel:oak,[u,.563,13.014],.587,.819,.075);
    b.box(brass,[u,.784,12.939],.29,.034,.089);
  }
  soft(b,ink,[28,1.154,13.454],1.61,.182,.801,.025);
  flowers(b,30.082,1.116,13.424,.147,teal);
  for(let i=0;i<3;i++) {
    const u=26.044+.246*i;
    turn(b,i%2 ? teal:ink,[u,1.115,13.502],[[.091,0],[.091,.222],[.034,.26],[.034,.389],[0,.389]],10);
    ring(b,brass,[u,1.266,13.502],.092,.011);
  }
  return summerKitchen(h,b);
}

function overlook(h:House,b:Builder) {
  // Brass spotting scope on a separate tripod, beside the main view axis.
  const {x,z}=telescope,y=upper;
  for(let i=0;i<3;i++) {
    const a=i*2.094;
    b.span(walnut,[x+.539*Math.sin(a),y,z+.539*Math.cos(a)],[x,y+1.285,z],.058);
  }
  turn(b,brass,[x,y+1.186,z],[[.148,0],[.15,.097],[.031,.161],[.031,.409]]);
  for(const [offset,l,r,c] of [[.161,.913,.116,brass],[.631,.146,.136,ink],
    [.721,.055,.125,"#6893ae"],[-.366,.276,.064,ink],[-.536,.077,.087,brass]] as const)
    b.add(new T.CylinderGeometry(r,r,l,18).rotateZ(-Math.PI/2+.125),c,[x+offset,y+1.591+.126*offset,z]);
  h.solid(x,z,.815,.815,y+1.819,y);
  for(const s of [-1,1]) {
    const v=9.698*s;
    b.box(walnut,[25.188,y+.29,v],3.412,.544,.716);
    h.solid(25.188,v,3.422,.727,y+.745,y);
    for(let j=0;j<4;j++) soft(h.cloth,linen,[23.917+.847*j,y+.665,v],.84,.199,.742,.094);
    for(let j=0;j<19;j++) b.box(oak,[23.615+.172*j,y+.293,v-.371*s],.118,.472,.035);
    soft(h.cloth,teal,[25.188,y+.922,v+.321*s],3.433,.876,.138,.067,.097*s);
    for(const d of [-1,1])soft(h.cloth,"#c36c42",[25.188+d*1.226,y+1.061,v+.031*s],.649,.602,.241,.103,.178*s,0,d*.19);
  }
}

export function cabana(h:House) {
  const b=model();
  overlook(h,b);
  const kitchen=grill(h,b);
  for(const x of [25,31]) for(const z of [6,14]) {
    b.box(brass,[x,.34,z],.235,.539,.24);
    b.box(brass,[x,3.216,z],.27,.34,.265);
    // Pulled-back drapes and tiebacks leave the central walkway clear.
    const sign=x<28 ? 1:-1;
    for(let j=0;j<7;j++) {
      const u=x+sign*(.114+j*.083),v=x+sign*(.11+j*.042);
      const g=z+(j%2 ? .063:-.043);
      b.span(j%2 ? linen:white,[u,3.467,g],[v,1.266,g],.097);
      b.span(j%2 ? linen:white,[v,1.266,g],[u,.196,g],.098);
    }
    b.box(oak,[x+.232*sign,1.266,z],.46,.115,.311);
    b.box(brass,[x+.232*sign,1.27,z],.45,.034,.327);
  }
  for(const z of [6.088,13.903]) for(let j=0;j<14;j++) {
    const x=25+j*6/14,u=x+6/14;
    const a=(q:number)=>3.37-.42*Math.sin(Math.PI*q/14);
    b.span(ink,[x,a(j),z],[u,a(j+1),z],.016);
    h.glow.add(new T.SphereGeometry(.063,8,5),"#fff0b2",[x,a(j)-.059,z]);
  }
  soft(b,walnut,[25.691,.484,8.872],.819,.861,1.951,.056);
  b.box(linen,[25.681,.913,8.859],.927,.069,2.048);
  for(const d of [-1,1])towels(b,25.621,.95,8.841+.41*d);
  h.solid(25.691,8.872,.9,2.02,.96);
  h.decor(b,"Cabana / curtains, summer kitchen and viewing deck");
  return kitchen;
}
