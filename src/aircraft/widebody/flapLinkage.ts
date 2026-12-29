import {fullFlap} from "./highLift";
import {fowler,rearPin,trackDrop,travelScale,type Section} from "./wingPlan";

// In units of the local half-thickness. Contact is normal to the rail,
// so the centre height includes the cosine of the rail inclination.
export const railHeight=-.687,slope=Math.hypot(1,trackDrop);
export const rollerRadius=.068;
export const rollerStations=[-.428,-.199];
export const rollerHeight=(u:number)=>railHeight+rollerRadius*slope-u*trackDrop;
export const wheelTurn=(distance:number,t:number)=>-distance*slope/(rollerRadius*t);

const radians=fullFlap*Math.PI/180;

// The rotating lever and the leading-edge clevis are connected by a
// rigid drive strut. Solve the two circles on the lower branch, in the
// plane of the support. All dimensions are relative to this station.
export function driveGeometry(s:Section){
  const t=s[4],run=travelScale(s[0]),ax=-1.16*t,ay=.126*t;
  const radius=.235*t+.39*run,length=.625*t+.46*run;
  const lugX=-.562*t,lugY=-.179*t;
  const lever={x:ax,y:ay,angle:0},rod={x:0,y:0,angle:0};
  const flap={x:0,y:0,angle:0},carriage={x:0,y:0,angle:0};
  const rear={x:rearPin.foot*run,y:rearPin.base*run,angle:0};
  const aftX=rearPin.lug*run,aftY=rearPin.depth*run;
  let previous=-1;
  function position(f:number){
    if(f===previous)return;
    previous=f;
    const a=-f*radians,c=Math.cos(a),h=Math.sin(a),travel=fowler(f)*run;
    flap.x=carriage.x=travel;
    flap.y=carriage.y=-travel*trackDrop;
    flap.angle=a;
    rod.x=travel+lugX*c-lugY*h;
    rod.y=flap.y+lugX*h+lugY*c;
    const dx=rod.x-ax,dy=rod.y-ay,d=Math.hypot(dx,dy);
    const cos=(radius*radius+d*d-length*length)/(2*radius*d);
    lever.angle=Math.atan2(dy,dx)-Math.acos(Math.max(-1,Math.min(1,cos)));
    rod.angle=Math.atan2(radius*Math.sin(lever.angle)-dy,radius*Math.cos(lever.angle)-dx);
    rear.angle=Math.atan2(flap.y+aftX*h+aftY*c-rear.y,travel+aftX*c-aftY*h-rear.x);
  }
  return {position,lever,rod,flap,carriage,rear,radius,length,lugX,lugY,aftX,aftY};
}
