import * as T from "three";
import type {Batch} from "./bayPavement";

type V=[number,number,number];
const trim="#fff0d6",shadow="#b09e80",sage="#58857a";
export const beadboard="#bbd7cf";
export const columns=[-6.72,-3.95,-1.35,1.35,3.95,6.72];

// A curved knee between the post and beam. Extrude a quarter ring
// through the thickness of the bracket, leaving the spandrel open.
function bracket(b:Batch,x:number,side:number){
  const at=(u:number,h:number,z=0):V=>[x+side*u,h,z-7.06];
  const profile=(angle:number,r:number,z:number)=>
    at(.72-Math.cos(angle)*r,2.35+Math.sin(angle)*r,z);
  const strip=(tone:string,a:V,p:V,q:V,d:V)=>b.faces(tone,[a,p,q,q,d,a]);
  for(let i=0;i<12;i++){
    const u=i*Math.PI/24,v=(i+1)*Math.PI/24;
    for(const z of [-.047,.047]){
      strip(trim,profile(u,.54,z),profile(v,.54,z),profile(v,.627,z),profile(u,.627,z));
    }
    for(const r of [.54,.627]){
      strip(r>.6 ? shadow:trim,profile(u,r,-.047),profile(v,r,-.047),
        profile(v,r,.047),profile(u,r,.047));
    }
  }
  b.box(trim,at(.139,2.66),.083,.646,.109);
  b.box(trim,at(.464,2.93),.575,.092,.116);
  b.box(shadow,at(.136,2.34),.119,.047,.14);
  b.box(trim,at(.137,2.312),.147,.035,.153);
  // A peg and a turned boss hold the open corner below the header.
  b.span(sage,at(.136,2.924),at(.326,2.737),.071);
  for(const [r,d,color] of [[.109,.114,trim],[.083,.127,sage],[.049,.138,trim]] as const)
    b.addOwned(new T.CylinderGeometry(r,r,d,16).rotateX(Math.PI/2),color,at(.256,2.818));
}

export function porchRoof(b:Batch){
  // The roof rises away from the posts. Close the two exposed ends of
  // the void, with a level ceiling returning to the house under the pitch.
  b.box(beadboard,[0,3.157,-5.847],13.844,.052,2.17);
  b.box(trim,[0,3.04,-7.06],13.946,.219,.302);
  b.box(shadow,[0,2.947,-7.066],13.895,.041,.352);
  b.box(trim,[0,2.916,-7.064],13.908,.032,.393);
  b.box(trim,[0,3.113,-4.862],13.796,.066,.132);
  for(const k of [-1,1]){
    const x=k*6.91;
    b.faces(trim,[[x,3.155,-6.96],[x,3.759,-4.797],[x,3.155,-4.797]]);
    b.box(trim,[x,3.103,-5.845],.121,.156,2.166);
  }
  for(const x of columns){
    b.box(trim,[x,1.016,-7.06],.426,.108,.44);
    b.box(shadow,[x,1.096,-7.06],.307,.055,.301);
    b.box(trim,[x,1.139,-7.06],.273,.041,.275);
    b.box(trim,[x,2.884,-7.06],.405,.097,.422);
    b.box(shadow,[x,2.813,-7.06],.323,.057,.323);
    b.box(trim,[x,2.764,-7.06],.297,.045,.299);
    for(const k of [-1,1]){
      if(Math.abs(x+k*.72)<6.94)bracket(b,x,k);
      b.box(shadow,[x,1.912,-7.06+k*.101],.126,1.363,.009);
      b.box(trim,[x,1.912,-7.06+k*.106],.102,1.336,.012);
    }
  }
}
