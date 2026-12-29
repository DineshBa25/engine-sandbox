import {feet} from "./flight";

const rad=Math.PI/180,nm=1852,locSetback=305;
export const slope=3*rad;

// FAA AIM 1-1-9. Project the receiver onto the selected front course.
// d is positive before the threshold. Full scale is two dots. A positive
// indication means fly right or up. Inbound is the cosine of track error.
export function frontCourse(runway:string,length:number,aim:number,d:number,offset:number,height:number,inbound:number){
  if(height<=0 || d< -length || d>18*nm || inbound<.5)return;
  const aerial=length+locSetback;
  const range=Math.hypot(d+aerial,offset);
  const azimuth=Math.atan2(offset,d+aerial);
  if(range>18*nm || Math.abs(azimuth)>(range>10*nm ? 10:35)*rad)return;
  // 700 ft course width at the threshold, 1.4° vertical beam. Reject
  // high-angle false slopes and retain lateral guidance over the runway.
  const loc=azimuth/Math.atan2(350/feet,aerial);
  const along=d+aim;
  const angle=Math.atan2(height,along);
  const glide=d>=0 && Math.hypot(along,offset)<=10*nm && Math.abs(Math.atan2(offset,along))<=8*rad &&
    angle<=slope*1.75 ? (slope-angle)/(.7*rad):undefined;
  return {runway,loc,glide,d,inbound};
}
export type LandingSignal=NonNullable<ReturnType<typeof frontCourse>>;
