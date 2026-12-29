import {MathUtils,Vector3} from "three";
import type {Circuit} from "./circuit";
import {strakeTip} from "./cowl";
import {section,skin,WingBend} from "./wingPlan";
import {pylonFrame} from "./pylon";

export const strakeSamples=29;
const smooth=MathUtils.smoothstep;

// Short attached flow over the leading edge (DLR, elib 19155). Start
// on the nacelle, cross the droop nose or slat and dissipate above the
// wing box. The streamline shape and pressure envelope are estimates.
export function strakeWake(engine:{x:number;y:number;z:number},index:number){
  const {x,y,z}=engine;
  const [start,base,span]=strakeTip([x,y,z]);
  const rib=new WingBend(span);
  const profile=section(Math.abs(span)),[,lead,aft]=profile;
  const length=lead-start+.53*(aft-lead);
  const samples=Array.from({length:strakeSamples},(_,i)=>{
    const t=i/(strakeSamples-1),dx=length*t;
    const u=(start+dx-lead)/(aft-lead);
    // Clear the forward lip, then follow the camber of the upper skin.
    const climb=smooth(u,-.24,.095);
    const crown=skin(profile,Math.max(.14,u),1)[1]+.5;
    const expansion=smooth(u,-.14,.51);
    return {point:new Vector3(),x:start+dx,y:base+(crown-base)*climb,dx,
      transfer:smooth(t,0,.29),width:.083+.108*t+.205*expansion,
      strength:smooth(t,0,.045)*(1-smooth(u,.079,.53)),radius:0,alpha:0};
  });
  function update(s:Circuit){
    const bend=s.controls.tip(z),wing=rib.set(bend),mount=pylonFrame(z,bend,s.controls.mounts[index].pitch);
    const strength=s.wingWake.strakes*smooth(bend,.63,1.89)*
      (1-.78*s.controls.spoiler(z,Math.abs(z)<20 ? 3:6));
    if(strength<.008)return false;
    // The wing and mount both tilt the strake with the engine.
    // Blend the resulting offset out before the vortex reaches the slat.
    const source=mount.point(start,base),target=wing.point(start,base);
    const ax=source.x-target.x,ay=source.y+(span-z)*mount.sin-target.y;
    const az=source.z+(span-z)*mount.cos-target.z;
    for(const p of samples){
      const a=(s.wingWake.distance-p.dx)*.265+z;
      const curl=Math.sin(a)+.48*Math.sin(2.39*a);
      const h=wing.height(p.x,p.y);
      const drift=p.width*.21*p.transfer;
      const pin=1-p.transfer;
      p.point.set(wing.x(p.x,p.y)+pin*ax,wing.y(h)+pin*ay+drift*curl,
        wing.z(h)+pin*az+drift*Math.cos(1.79*a));
      p.radius=p.width*(1+.17*curl);
      p.alpha=strength*p.strength*(.794+.105*curl);
    }
    return true;
  }
  return {samples,update};
}
