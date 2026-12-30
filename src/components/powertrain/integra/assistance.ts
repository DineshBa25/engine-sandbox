import type { Point, Pose } from "../../../city/plan";
import type { Motorist } from "../../../city/mobility";
import { roadBodies, trafficBody, type RoadModel } from "../../../city/fleet/specs";
import { axle } from "./surfaces";

type Parked=Point & {kind:RoadModel;heading:number};
export type Surroundings={
  parked?:readonly Parked[]; height?:number;
  cars:readonly Motorist[]; people:readonly Point[]; dogs:readonly Point[];
};
export const reverseLens={x:2.35,y:.84,pitch:.32,fov:48,aspect:512/224};
export const left=1,right=2;
export const clear={blind:0,cross:0,close:false};

const reverseReach=2.6;

// Body centre and unit heading in the bumper frame. Test both rectangles'
// axes so an oblique car can miss the corner of an otherwise occupied strip.
function overlaps(x:number,z:number,vx:number,vz:number,length:number,width:number,reach:number,half:number) {
  const a=Math.abs(vx),b=Math.abs(vz);
  return Math.abs(x)<=reach+(a*length+b*width)/2 &&
    Math.abs(z)<=half+(b*length+a*width)/2 &&
    Math.abs(x*vx+z*vz)<=length/2+reach*a+half*b &&
    Math.abs(z*vx-x*vz)<=width/2+reach*b+half*a;
}

// Cover the extra area swept by the bumper as it turns. Each 10 cm
// interval uses a box in its midpoint frame. Pad by the maximum corner
// travel over the remaining 5 cm, so there are no gaps between boxes.
function inTurn(x:number,z:number,vx:number,vz:number,length:number,width:number,
  k:number,half:number,overhang:number) {
  if(!k)return false;
  const long=(Math.abs(vx)*length+Math.abs(vz)*width)/2;
  const wide=(Math.abs(vz)*length+Math.abs(vx)*width)/2;
  if(x+long<0 || x-long>reverseReach+half || Math.abs(z)-wide>reverseReach+half+overhang)return false;
  const steps=26, delta=reverseReach/(2*steps), angle=Math.abs(k)*delta;
  // Bound sin(a) by a and 1-cos(a) by a²/2 in bumperArc.
  const reach=delta+half*angle+overhang*angle*angle/2;
  const lateral=half+angle*(overhang+delta/2);
  for(let i=0;i<steps;i++){
    const yaw=k*(2*i+1)*delta,s=Math.sin(yaw),c=Math.cos(yaw);
    // Invert bumperArc around the rear axle, including the overhang.
    const along=(x+overhang)*c-z*s-overhang-s/k;
    const across=(x+overhang)*s+z*c+(c-1)/k;
    if(overlaps(along,across,vx*c-vz*s,vx*s+vz*c,length,width,reach,lateral))return true;
  }
  return false;
}

type DriverPose=Pick<Pose,"x"|"z"|"heading"> & {curvature?:number;rearAxle?:number};

// Project actual road users onto the vehicle axes, not screen space. Positive
// X is behind the hatch, positive Z is on the driver's left. Traffic headings
// point along the road; the player model faces its local negative X axis.
export function observe(p:DriverPose,near:Surroundings,reverse:boolean,
  bumper=reverseLens.x,half=roadBodies.integra.width/2) {
  const c=Math.cos(p.heading),s=Math.sin(p.heading);
  const k=p.curvature??0,overhang=bumper-(p.rearAxle??axle);
  let blind=0,cross=0,close=false;
  function inspect(car:Motorist|Parked) {
    const parked="kind" in car;
    const {length,width,height}=parked ? roadBodies[car.kind]:trafficBody(car);
    // Compare with the moving car's road level on the grade. Parked
    // bodies have already been filtered against the active deck.
    const floor=(near.height??0)-(parked ? 0:car.floor??0);
    if(!parked && (floor<=-1.4 || floor>=height))return;
    const dx=car.x-p.x,dz=car.z-p.z;
    const x=dx*c+dz*s,z=dz*c-dx*s;
    const side=z>0 ? left:right;
    const angle=car.heading-p.heading;
    const vx=Math.cos(angle),vz=Math.sin(angle);
    const extent=(Math.abs(vx)*length+Math.abs(vz)*width)/2;
    if(!parked && x+extent>-.2 && x-extent<5 && Math.abs(z)>1.3 && Math.abs(z)<5.3 && vx<-.6) blind|=side;
    if(!reverse) return;
    // Keep the direct proximity warning even when steering away.
    if(!close)close=overlaps(x-bumper-reverseReach/2,z,vx,vz,length,width,reverseReach/2,half) ||
      inTurn(x-bumper,z,vx,vz,length,width,k,half,overhang);
    if(parked || car.speed<.5 || Math.abs(vz)<.5 || vz*z>=0) return;
    const eta=-z/(car.speed*vz);
    const crossing=x+vx*car.speed*eta;
    if(eta<3 && crossing>bumper-.75 && crossing<bumper+6.25) cross|=side;
  }
  for(const car of near.cars)inspect(car);
  if(reverse && !close && near.parked)for(const car of near.parked) {
    inspect(car);
    if(close)break;
  }
  if(reverse) for(const group of [near.people,near.dogs]) for(const person of group) {
    const dx=person.x-p.x,dz=person.z-p.z;
    const x=dx*c+dz*s,z=dz*c-dx*s;
    if(x<bumper || x>bumper+5.5) continue;
    if(Math.abs(z)<1.55 || inTurn(x-bumper,z,1,0,.6,.6,k,half,overhang)) close=true;
    else if(Math.abs(z)<4.25) cross|=z>0 ? left:right;
  }
  return {blind,cross,close};
}

// Follow a point on the rear bumper through the same rear-axle arc as
// roadMotion. Curvature is per metre, not per renderer unit.
export function bumperArc(out:Point,k:number,distance:number,side:number,overhang:number) {
  const yaw=k*distance,s=Math.sin(yaw),c=Math.cos(yaw);
  out.x=(k ? s/k:distance)+overhang*(c-1)+side*s;
  out.z=(k ? (c-1)/k:0)-overhang*s+side*c;
  return out;
}

export function guidePoint(k:number,distance:number,side:number) {
  const {x,z}=bumperArc({x:0,z:0},k,distance,side,reverseLens.x-axle);
  const {pitch,y,fov,aspect}=reverseLens;
  const depth=x*Math.cos(pitch)+y*Math.sin(pitch);
  const height=2*depth*Math.tan(fov*Math.PI/360);
  return {x,z,u:.5-z/(height*aspect),v:.5+(y*Math.cos(pitch)-x*Math.sin(pitch))/height};
}

export function guidelines(ctx:CanvasRenderingContext2D,k:number,warning:typeof clear) {
  const {width:w,height:h}=ctx.canvas;
  ctx.clearRect(0,0,w,h);
  ctx.lineWidth=5;ctx.lineJoin="round";
  function point(distance:number,side:number) {
    const {u,v}=guidePoint(k,distance,side);
    ctx.lineTo(w*u,h*v);
  }
  for(const [a,b,color] of [[.65,1.4,"#ff4533"],[1.4,2.9,"#ffdc41"],[2.9,5.6,"#42ffa4"]] as const) {
    ctx.strokeStyle=color;
    for(const side of [-.95,.95]) {
      ctx.beginPath();
      point(b,side*.59);
      for(let i=0;i<=20;i++) point(b-(b-a)*i/20,side);
      ctx.stroke();
    }
  }
  for(const side of [-1,1]) {
    if(!(warning.cross & (side<0 ? left:right))) continue;
    const x=w*(.5+side*.38),y=h*.46;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+side*42,y+29);ctx.lineTo(x+side*42,y-29);
    ctx.fillStyle="#ff4333";ctx.fill();
  }
  if(warning.cross || warning.close) {
    ctx.fillStyle="#a1170f";ctx.fillRect(w*.24,8,w*.52,52);
    ctx.fillStyle="#fff";ctx.font="bold 32px sans-serif";ctx.textAlign="center";
    ctx.fillText(warning.close ? "CHECK REAR":"CROSS TRAFFIC",w/2,46);
  }
}
