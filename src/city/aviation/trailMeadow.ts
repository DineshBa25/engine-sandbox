import * as T from "three";
import {seeded} from "../plan";
import {apiary,hives,trailZ,trailLamps,trailScale} from "./meadowTrail";
import {fieldRise,footway} from "./farmGround";
import {sprays} from "./foliage";
import {cottageFlowers,type FlowerGroup} from "./farmFlowers";
import type {FarmDetail} from "./farmDetail";

// Keep the gravel and hive entrances clear. Use irregular drifts in
// the grass instead of a row of identical plants along both edges.
export function* trailMeadow(area:T.Group,leaves:T.Material,detail?:FarmDetail){
  const random=seeded(302904),grass=sprays();
  const roots:{x:number;z:number;h:number;walk:boolean}[]=[];
  function planted(x:number,z:number){
    if(Math.abs(z-trailZ(x))<1.37*trailScale(x))return false;
    if(Math.abs(x-apiary.x)<2 && Math.abs(z-apiary.z)<1.5)return false;
    if(hives.some(h=>Math.abs(h.x-x)<.61 && Math.abs(h.z-z)<.91))return false;
    return !trailLamps.some(l=>(l.x-x)**2+(l.z-z)**2<.135);
  }
  function tuft(x:number,z:number,h:number,flower:boolean,tint:string){
    grass.tuft(flower ? 5:4,x,fieldRise(x,z)-.118,z,.66+.52*random(),h,random()*Math.PI,tint,2);
  }
  for(let i=0;i<69;i++){
    const x=760+random()*58;
    const distance=9+random()*Math.min(31,7+(x-760)*.72);
    const z=footway(x)+distance;
    const a=.28+.66*random(),width=2.42+4*random(),size=1.75+2.33*random();
    const tone=["#ffce75","#fffbe9","#ffaf66","#f0dcff","#efedcf"][i%5];
    for(let k=0;k<32;k++){
      const t=k*2.4,r=Math.sqrt(random());
      const u=x+r*Math.cos(t)*width,v=z+r*Math.sin(t)*size;
      if(u<756.7 || u>822.5 || v<footway(u)+6.68 || v> -1093 || !planted(u,v))continue;
      const bloom=random()<.79;
      tuft(u,v,(.83+random()*.5)*(.96-r*.32)*a,bloom,bloom ? tone:"#ddd996");
    }
    if(i%17===0)yield;
  }
  // From the landing, sweep past the back of the apiary and up the
  // wooded bank. Leave patches of short grass between the seed heads.
  const bank=seeded(5401);
  for(let i=0;i<47;i++){
    const a=761+bank()*46;
    const b=trailZ(a)+2.8+bank()*(a<780 ? 10.4:16);
    const h=.41+bank()*.49;
    for(let j=0;j<20;j++){
      const r=Math.sqrt(bank()),t=j*2.4;
      const x=a+3.61*r*Math.cos(t),z=b+2.84*r*Math.sin(t);
      if(x<757.6 || z> -1094 || !planted(x,z))continue;
      const bloom=bank()<.52;
      grass.tuft(bloom ? 5:4,x,fieldRise(x,z)-.118,z,.74+.46*bank(),h*(1.18-.47*r),
        bank()*Math.PI,bloom ? i%2 ? "#f7d57e":"#fff1cd":"#e2d688",2);
    }
  }
  for(const s of [-1,1]){
    for(let x=757.7;x<853;x+=.276+random()*.162){
      if(Math.cos(x*.41+s)+.63*random()<-.38)continue;
      const z=trailZ(x)+s*trailScale(x)*(1.44+random()*.432);
      if(!planted(x,z))continue;
      tuft(x,z,.24+.43*random(),random()<.64,"#ffefce");
      if(random()<.29 && (x<824 || s<0 && z<trailZ(x)-1.51))
        roots.push({x,z,h:.63+.51*random(),walk:true});
    }
  }
  // Densest clumps stand beside the display, leaving a level space
  // in front for the full width of the moving shutters.
  for(const s of [-1,1])for(let i=0;i<11;i++){
    const x=apiary.x+s*(2.07+.37*(i%4)),z=apiary.z+.45-Math.floor(i/4)*.384;
    if(planted(x,z))roots.push({x,z,h:.83+.38*random(),walk:false});
  }
  const patch=new T.Mesh(grass.finish(),leaves);
  patch.name="Meadow Trail / flowering grass";
  area.add(patch);
  detail?.(patch,area,.12,5);
  yield;
  const groups:FlowerGroup[]=[];
  const flowers=new T.Mesh(cottageFlowers(true,groups,roots),leaves);
  flowers.name="Meadow Trail / lupines and poppies";
  flowers.receiveShadow=true;
  area.add(flowers);
  detail?.(flowers,area,0,groups);
}
