import * as T from "three";
import {seeded,type obstacles} from "../plan";
import type {Batch} from "./bayPavement";
import type {sprays} from "./foliage";
import {yards} from "./farmGround";

// Distances from the packing yard centre. Leave both lanes of the
// service loop open, including the drawbar on the workshop end.
export const wagon={x:4.74,z:3.25,track:.923,axle:1.125};

export function flowerWagon(b:Batch,solids:ReturnType<typeof obstacles>){
  const {track,axle}=wagon;
  const yard=yards[0],x=yard.x+wagon.x,z=yard.z+wagon.z,y=yard.level;
  const iron="#313633",oak="#ac6f36",honey="#e7a747",teal="#166152",brass="#e8b461",red="#ae3b2d";
  const alongZ=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2);
  const rim=new T.CylinderGeometry(.519,.519,.096,24,1,true);
  const hub=new T.CylinderGeometry(.111,.111,.245,10);
  // Two bolster beams with a pivoting forecarriage. Stepped diameters
  // put all four iron tyres on the gravel at the same height.
  for(const s of [-1,1]){
    const a=x+axle*s,r=s<0 ? .428:.519,h=y+r-.09;
    b.box(iron,[a,h,z],.106,.105,2.109);
    b.box(teal,[a,(y+.69+h)/2,z],.179,y+.69-h,1.46);
    for(const t of [-1,1]){
      const v=z+track*t;
      b.addOwned(new T.TorusGeometry(r-.054,.052,5,24),oak,[a,h,v]);
      if(s>0)b.add(rim,iron,[a,h,v],alongZ);
      else b.addOwned(new T.CylinderGeometry(r,r,.096,24,1,true),iron,[a,h,v],alongZ);
      for(let i=0;i<12;i++){
        const theta=i*Math.PI/6;
        b.span(i%3 ? honey:oak,[a,h,v],[a+(r-.063)*Math.cos(theta),h+(r-.063)*Math.sin(theta),v],.043);
      }
      b.add(hub,red,[a,h,v],alongZ);
      b.addOwned(new T.CylinderGeometry(.064,.064,.033,6),brass,[a,h,v+t*.131],alongZ);
    }
    b.box(iron,[x,y+.681,z+s*.531],3.42,.144,.119);
    b.span(teal,[x-1.14,y+.421,z+s*.52],[x-2.53,y+.22,z],.087);
    for(let i=0;i<3;i++){
      const h=y+.864+i*.119;
      b.box(i===0 ? teal:"#247765",[x,h,z+s*.754],3.31,.094,.056);
      b.box(i===0 ? teal:"#347564",[x+s*1.628,h,z],.058,.094,1.436);
    }
    for(const d of [-1.59,-.58,.58,1.59]){
      b.box(oak,[x+d,y+.963,z+s*.796],.087,.497,.053);
      for(const h of [.848,1.127])b.box(brass,[x+d,y+h,z+s*.832],.032,.034,.024);
    }
    b.box("#ffe0a4",[x,y+1.184,z+s*.755],3.386,.049,.09);
    b.box(honey,[x+s*1.638,y+1.181,z],.097,.054,1.422);
  }
  b.box(iron,[x-2.46,y+.064,z],.083,.337,.075);
  b.addOwned(new T.TorusGeometry(.104,.022,5,14),iron,[x-2.606,y+.215,z],alongZ);
  b.box(oak,[x,y+.769,z],3.366,.079,1.544);
  b.box("#432d20",[x,y+.971,z],3.183,.316,1.435);
  solids.add(x,z,3.394,2.098,y+1.24);
  solids.add(x-2.125,z,1.18,.675,y+.482);
}

export function wagonPlanting(brush:ReturnType<typeof sprays>){
  const {x,z}=wagon,rng=seeded(10147);
  // Higher white sprays in the centre, red geraniums around the
  // outside and trailing leaves spilling over the slatted sides.
  for(let i=0;i<13;i++)for(let j=-2;j<=2;j++){
    const a=x-1.421+i*.235+.096*rng(),v=z+.295*j+.09*(rng()-.5);
    const h=.458+.362*rng()-.119*Math.abs(j);
    brush.tuft(2,a,1.081,v,.571,h*.85,rng()*3,"#c6e195",2);
    brush.tuft(!j ? 5:3,a,1.089,v,.506,h,rng()*3,j ? (i%3 ? "#ff9588":"#ffdedc"):"#fffbf3");
    if(Math.abs(j)===2 && i%3!==0)
      brush.tuft(2,a,.945,z+j*.395,.411,.352,rng()*3,"#9fc386",2);
  }
  for(let i=0;i<152;i++){
    const t=i*2.4,k=.9+rng()*.175;
    const a=x+Math.cos(t)*2.891*k,v=z+.375+Math.sin(t)*4.327*k;
    const h=.115+rng()*.236+.073*Math.sin(3*t);
    brush.tuft(i%6 ? 4:5,a,-.129,v,.584,h,i,i%6 ? "#c5d491":"#ffe1ae",2);
  }
}
