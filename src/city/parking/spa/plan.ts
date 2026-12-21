import {inSpa,spaCentre,spaY} from "../sites";
import {spaFace,landingBlocked} from "../cabPlan";

// Local +z points back toward the private lift. Two portals on each side
// of the long bath leave a continuous loop through the sauna and gym.
export const hall={x:13,z:12,divider:7.6};
export const bath={x:0,z:-1.22,length:5.82,width:14.34,surface:.271};
export const rail={x:0,z:7.589};
export const tides={x:2.93,z:7.33};
export const heater={x:-9.45,z:-4.049};
export const lightPanel={x:9.01,z:1.97};
export const lounges=[-6.976,-1.31,2.83];
export const tableZ=(z:number)=>z<-6 ? z-.912:z+2.07;
export const stations=[-7.26,-2.66,2.02];
export const columns=[6.82,2.84,-1.24,-5.32,-10.13];
export const colonnade=3.523,daybed=6.04;
export const spaPoint=(x:number,z:number)=>({x:spaCentre.x+x,z:spaCentre.z+z});
export const mineralBath={...bath,...spaPoint(bath.x,bath.z),height:spaY,
  ladder:spaPoint(rail.x,rail.z),entry:spaPoint(0,4.65),heading:Math.PI/2,
  name:"Glasshouse / mineral bath",line:"Swim beneath the brass canopy."};

export function spaBlocked(x:number,z:number,y:number,r:number) {
  if(!inSpa(x,z,y))return;
  const v=z-spaCentre.z,u=x-spaCentre.x,a=Math.abs(u);
  if(r>.6 || a>hall.x-.35-r || Math.abs(v)>hall.z-.32-r)return true;
  if(Math.abs(a-hall.divider)<r+.183 && Math.abs(Math.abs(v)-5.44)>1.21-r)return true;
  if(a<hall.divider){
    if(v>spaFace-.181-r && a<1.842+r)return landingBlocked(u,v-spaFace,r);
    if(a<bath.length/2+.31+r && Math.abs(v-bath.z)<bath.width/2+.31+r)return true;
    if(a<.48+r && v>5.69 && v<6.94+r)return true;
    if(Math.abs(a-daybed)<1.24+r && lounges.some(c=>Math.abs(v-c)<.62+r))return true;
    if(Math.abs(a-daybed-.162)<.321+r && lounges.some(c=>Math.abs(v-tableZ(c))<.321+r))return true;
    if(Math.abs(a-colonnade)<.351+r && columns.some(c=>Math.abs(v-c)<.354+r))return true;
    if(Math.abs(u-tides.x)<.36+r && Math.abs(v-tides.z)<.362+r)return true;
    if(v< -9.951+r || v< -8.25+r && a>4.851-r)return true;
    if(v>10.61-r && a>1.52-r || v>8.89-r && a>5.46-r)return true;
    return false;
  }
  if(u>0) {
    if(v< -10.56+r || v>10.63-r || u>11.91-r)return true;
    if(Math.abs(u-10.37)<1.28+r && stations.some(c=>Math.abs(v-c)<.584+r))return true;
    if(Math.abs(u-10.473)<.663+r && Math.abs(v-7.7)<1.196+r)return true;
    if(u<7.928+r && Math.abs(v-lightPanel.z)<.516+r)return true;
    return false;
  }
  if(v< -10.18+r || v>10.59-r || u< -10.89+r)return true;
  if(Math.abs(u+8.58)<.702+r && Math.abs(v+2.97)<.712+r)return true;
  if(Math.abs(u+9.32)<.581+r && Math.abs(v-8.47)<1.334+r)return true;
  return false;
}
