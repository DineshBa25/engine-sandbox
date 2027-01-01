import * as T from "three";
import type {obstacles} from "../plan";
import {applePitch,driveRows,fieldRise,yards} from "./farmGround";
import type {Batch} from "./bayPavement";
import type {Lamp} from "./bayLights";

const yard=yards[0];
const start=driveRows.z+2*driveRows.step-1.14;
const spacing=driveRows.step*2;
const outer=driveRows.x+applePitch-.54,inner=driveRows.x+.54;
const height=1.075;
const count=(driveRows.count-2)/2;

// Stagger the lanterns along the mulch on either side of each walking
// aisle. Level the light heads and cut the cedar uprights to the grade.
export const aisleLamps=[-1,1].flatMap(s=>Array.from({length:count*2},(_,i)=>{
  const x=yard.x+s*(i%2 ? inner:outer),z=yard.z+start+driveRows.step*i;
  return {x,z,y:yard.level+height,ground:fieldRise(x,z)-.09};
}));

export function guideLights(b:Batch,solids:ReturnType<typeof obstacles>,lamp:Lamp){
  const copper="#bb854c",iron="#27423f";
  for(const {x,y,z,ground} of aisleLamps){
    const length=y-ground;
    b.box("#945934",[x,ground+length*.5-.104,z],.147,length-.007,.147);
    b.box("#787669",[x,ground+.026,z],.25,.174,.25);
    b.box(iron,[x,ground+.16,z],.17,.107,.17);
    b.box(copper,[x,y-.24,z],.155,.038,.155);
    b.box(iron,[x,y-.119,z],.198,.054,.198);
    b.box("#ffd688",[x,y,z],.145,.188,.145);
    for(const a of [-.076,.076])for(const d of [-.076,.076])
      b.box(iron,[x+a,y,z+d],.016,.194,.016);
    b.box(iron,[x,y+.103,z],.246,.025,.246);
    b.box(copper,[x,y+.12,z],.258,.01,.258);
    const hood=new T.CylinderGeometry(.044,.178,.092,4).rotateY(Math.PI/4);
    b.addOwned(hood,iron,[x,y+.171,z]);
    b.box(copper,[x,y+.226,z],.064,.022,.064);
    solids.add(x,z,.215,.215,y+.237,ground-.04);
    for(const face of [-1,1])lamp(-z+face*.074,x,y,"#ffcf86",.43);
  }
}

// The falloff finishes before the midpoint of a lamp interval.
// At most one light per side contributes, even in the wet reflection.
// Keep these in farm coordinates so the camera can change origins.
export const aisleLight=`
  bool inAppleAisle(vec3 p){
    return abs(abs(p.x)-${((inner+outer)/2).toFixed(3)})<8.4 && p.y<2.23 &&
      p.z>${(start-5.8).toFixed(3)} && p.z<${(start+(count*2-1)*driveRows.step+5.8).toFixed(3)};
  }
  vec3 aisleBulb(vec3 p,float side){
    float z0=${start.toFixed(3)}+side*${driveRows.step};
    float i=clamp(floor((p.z-z0)/${spacing}+.5),0.,${count-1}.);
    return vec3(sign(p.x)*mix(${outer.toFixed(3)},${inner.toFixed(3)},side),${height},z0+i*${spacing});
  }
  float aislePool(vec3 d){
    float fall=1.-smoothstep(5.,30.,dot(d,d));
    float hood=1.-smoothstep(-.21,.16,d.y);
    float bounce=.14*(1.-smoothstep(.09,1.13,d.y));
    return (hood+bounce)*fall*3.48/(1.85+dot(d,d));
  }
  float aisleSpill(vec3 p){
    if(!inAppleAisle(p))return 0.;
    return aislePool(p-aisleBulb(p,0.))+aislePool(p-aisleBulb(p,1.));
  }
`;
