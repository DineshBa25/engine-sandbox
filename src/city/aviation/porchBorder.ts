import {CylinderGeometry} from "three";
import {seeded} from "../plan";
import type {Batch} from "./bayPavement";
import {slate} from "./kitchenWalk";

type V=[number,number,number];
export const bedGlass="#f4dfb1";
const bulb={x:4.22,y:1.169,z:-8.273};

// Two staggered courses of split stone, including the return at the
// outer corner. The first block tucks into the shoulder of the pot.
export function porchBorder(b:Batch,side:number){
  const random=seeded(4798+side);
  function course(end:boolean,upper:boolean){
    const limit=end ? -7.32:6.947;
    for(let start=end ? -8.365:2.04;start<limit;){
      let next=start+.274+.204*random();
      if(next>limit-.208)next=limit;
      const y=upper ? .098:-.058;
      const h=upper ? .217+.029*random():.092;
      const depth=.108+.036*random(),slope=.022*random()-.011;
      const color=slate[Math.floor(random()*slate.length)];
      const corners=(inset:number,height:number):V[]=>{
        const l=start+.005+inset,r=next-.005-inset,w=depth-inset;
        const pts=[[l+.027,w],[l,w-.029],[l,-w+.035],[l+.035,-w],
          [r-.04,-w],[r,-w+.024],[r,w-.03],[r-.029,w]];
        return pts.map(([u,v])=>{
          const top=height+(u-start)*slope;
          return end ? [side*(6.824+v),top,u]:[side*u,top,-8.467-v];
        });
      };
      const base=corners(.012,y),lip=corners(0,h-.021),top=corners(.019,h);
      const faces:V[]=[];
      for(let j=0;j<top.length;j++){
        const k=(j+1)%top.length;
        if(j && k)faces.push(top[0],top[j],top[k]);
        faces.push(base[j],lip[j],lip[k],lip[k],base[k],base[j],
          lip[j],top[j],top[k],top[k],lip[k],lip[j]);
      }
      b.faces(color,faces);
      start=next;
    }
  }
  for(const top of [false,true]){
    course(false,top);
    course(true,top);
  }
  // Recessed packing behind the stone joints.
  b.box("#44372b",[side*4.485,.059,-8.441],4.853,.221,.146);
  b.box("#44372b",[side*6.825,.059,-7.84],.118,.221,1.12);

  const x=side*bulb.x,{y,z}=bulb;
  const cap="#28413e",bronze="#ab7340";
  function turn(tint:string,offset:number,top:number,base:number,height:number){
    b.addOwned(new CylinderGeometry(top,base,height,12),tint,[x,y+offset,z]);
  }
  turn(cap,-.582,.026,.032,.973);
  turn(bronze,-.163,.041,.034,.046);
  turn(cap,-.119,.122,.047,.059);
  turn(bronze,-.082,.118,.118,.015);
  turn(bedGlass,.006,.102,.089,.166);
  for(let j=0;j<6;j++){
    const c=Math.cos(j*Math.PI/3),s=Math.sin(j*Math.PI/3);
    b.span(cap,[x+c*.089,y-.077,z+s*.089],[x+c*.106,y+.089,z+s*.106],.011);
  }
  turn(bronze,.09,.203,.205,.014);
  turn(cap,.134,.071,.204,.082);
  turn(bronze,.179,.069,.07,.012);
  turn(cap,.204,.028,.048,.042);
}

// Keep light under the copper lip. The adjacent plants, retaining
// stones and lawn all sample this falloff in house coordinates.
export const bedLight=`
  const vec3 bedBulb=vec3(${bulb.x},${bulb.y},${bulb.z});
  float bedPool(vec3 p){
    vec3 d=vec3(abs(p.x),p.yz)-bedBulb;
    float r=dot(d,d);
    float cover=1.-smoothstep(.0,.1+.23*sqrt(r),d.y);
    return cover*(1.-smoothstep(1.7,6.25,r))/(.32+r);
  }
`;
