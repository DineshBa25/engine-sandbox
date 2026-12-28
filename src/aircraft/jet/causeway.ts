import {clamp} from "./engines";
import {bay} from "../gannet";

// All stations use metres in the B2 walker's frame. West is +Z, north
// is -X. Keep the crossing outside the last approach-light bar of 09L.
export const island=bay.gate+15;
export const crossingZ=island+975,quayX=-932,pierZ=island-534;
export const laneWidth=3.66,curbZ=1;
const airport=468,radius=160,corner=crossingZ-radius;
const turnZ=pierZ-152,loopZ=-187,quayRadius=12,airportRadius=17.22;
const pi=Math.PI;
const smooth=(n:number)=>clamp(n)**2*(3-2*clamp(n));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export type Section="Terminal B"|"Airport Rd"|"West Viaduct"|"Sound Bridge"|"Quay St"|"Ferry Pier";
type Point={x:number;z:number;y:number;limit:number;section:Section;split:boolean};
type Sample=Point & {heading:number;pitch:number;d:number};
export type Track={points:Sample[];pier:number;length:number};

function build(){
  const out:Point[]=[],back:Point[]=[];
  function road(x:number,z:number,y:number,heading:number,limit:number,section:Section,spread=laneWidth/2){
    for(const side of [1,-1]){
      (side>0 ? out:back).push({x:x-side*Math.sin(heading)*spread,z:z+side*Math.cos(heading)*spread,
        y,section,limit,split:spread>laneWidth/2+.005});
    }
  }
  // The existing arrivals deck is one-way. Divide the two approaches
  // before the ramp, leaving a separate loop behind the taxi queue.
  function landside(z:number){
    const t=smooth((z-290)/368);
    const y=2.92-2.8*smooth((z-187)/112)+6.98*smooth((z-2310)/450);
    road(mix(424,airport,t),z,y,pi/2,z<220 ? 8:z<658 ? 14:z<2550 ? 21:16,
      z<322 ? "Terminal B":z<2350 ? "Airport Rd":"West Viaduct",mix(airportRadius,laneWidth/2,t));
  }
  for(let z=loopZ;z<=187;z+=4)landside(z);
  // Exact door and deck joints are needed for the curb, the turn and pickup.
  for(let z=187;z<corner;z+=6)landside(z);
  landside(corner);
  for(let i=1;i<=48;i++){
    const a=i*pi/96;
    road(airport-radius+radius*Math.cos(a),corner+radius*Math.sin(a),7.1,pi/2+a,16,"West Viaduct");
  }
  const span=airport-quayX-radius*2;
  for(let i=1;i<=180;i++){
    const x=airport-radius-span*i/180;
    road(x,crossingZ,7.1,pi,x>112 || x< -608 ? 16:21,x> -335 ? "West Viaduct":"Sound Bridge");
  }
  for(let i=1;i<=48;i++){
    const a=i*pi/96;
    road(quayX+radius-radius*Math.sin(a),corner+radius*Math.cos(a),7.1,pi+a,16,"Sound Bridge");
  }
  function town(z:number){
    const spread=mix(laneWidth/2,quayRadius,smooth((pierZ-82-z)/66));
    const y=1.65+5.45*smooth((z-2495)/397);
    road(quayX,z,y,1.5*pi,z>2470 ? 16:z>pierZ+158 ? 12:z>pierZ-35 ? 7:5,
      z<pierZ+145 ? "Ferry Pier":"Quay St",spread);
  }
  for(let z=corner-4;z>pierZ;z-=4)town(z);
  town(pierZ);
  for(let z=pierZ-4;z>=turnZ;z-=4)town(z);
  function turn(x:number,z:number,y:number,r:number,a:number,section:Section){
    const path:Point[]=[];
    for(let i=1;i<48;i++){
      const angle=a-i*pi/48;
      path.push({x:x-r*Math.sin(angle),z:z+r*Math.cos(angle),y,limit:4.65,section,split:true});
    }
    return path;
  }
  const raw=[...out,...turn(quayX,turnZ,1.65,quayRadius,1.5*pi,"Ferry Pier"),...back.reverse(),
    ...turn(424,loopZ,2.92,airportRadius,1.5*pi,"Terminal B")];
  const first=raw.findIndex(p=>Math.abs(p.z-curbZ)<.001);
  const loop=[...raw.slice(first),...raw.slice(0,first)];
  let length=0,pier=0;
  const points:Sample[]=[];
  for(let i=0;i<loop.length;i++){
    const a=loop[(i+loop.length-1)%loop.length],b=loop[i],c=loop[(i+1)%loop.length];
    if(i)length+=Math.hypot(b.x-a.x,b.z-a.z);
    if(!pier && b.x<0 && b.z===pierZ)pier=length;
    // The straight and the end loop share a tangent. A centred difference
    // across their unequal sample lengths skews the final cross-section
    // over the flat pickup deck at one edge and leaves a crack at the other.
    const tangent=b.section==="Terminal B" && b.z===loopZ || b.section==="Ferry Pier" && b.z===turnZ;
    const heading=tangent ? Math.sign(c.z-a.z)*pi/2:Math.atan2(c.z-a.z,c.x-a.x);
    const pitch=Math.atan2(c.y-a.y,Math.hypot(c.z-a.z,c.x-a.x));
    points.push({...b,d:length,heading,pitch});
  }
  length+=Math.hypot(loop[0].x-loop[loop.length-1].x,loop[0].z-loop[loop.length-1].z);
  points.push({...points[0],d:length});
  return {points,pier,length};
}

let built:Track|undefined;
export const causeway=()=>built??=build();
const angle=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
export function roadAt(distance:number){
  const {length,points}=causeway();
  const d=(distance%length+length)%length;
  let lo=0,hi=points.length-1;
  while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(points[mid].d<=d)lo=mid;else hi=mid;
  }
  const a=points[lo],b=points[hi],t=(d-a.d)/(b.d-a.d);
  const delta=angle(b.heading-a.heading);
  return {x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),z:mix(a.z,b.z,t),
    heading:a.heading+t*delta,pitch:mix(a.pitch,b.pitch,t),bend:delta/(b.d-a.d),
    section:a.section,limit:a.limit};
}

export function cab(home:boolean){
  const {pier,length}=causeway();
  const d=home ? pier:0;
  return {home,d,end:home ? length:pier,pose:roadAt(d),speed:0,accel:0,
    yaw:0,offset:0,steer:0,auto:true,fast:false,inside:false,look:0,tilt:0};
}
export type Cab=ReturnType<typeof cab>;
export type TaxiInput={drive:number;brake:number;turn:number};

function tick(c:Cab,dt:number,key:TaxiInput,grip:number){
  const {pitch,limit,bend}=c.pose;
  const left=c.end-c.d;
  // Look far enough ahead to brake for both loops and the passenger stops.
  let target=Math.min(limit,Math.sqrt(3.6*left),left*1.7+.16);
  for(let look=5;look<135 && look<left;look+=5){
    const ahead=roadAt(c.d+look);
    target=Math.min(target,Math.sqrt(ahead.limit**2+3.3*grip*Math.max(0,look-6)));
  }
  const grade=9.81*Math.sin(pitch);
  const drag=c.speed>0 ? .135+.00031*c.speed**2:0;
  const stopping=left<50 ? Math.sqrt(2*1.6*grip*Math.max(0,left-.025)):Infinity;
  const desired=c.auto || left<9 ? clamp(Math.min((target-c.speed)*1.67,
    (stopping-c.speed)*3-1.6*grip),-3.25*grip,2.22-grade-drag):
    Math.min((target+.65-c.speed)*2,key.drive*2.85-key.brake*6.7*grip-grade-drag);
  c.accel+=clamp(desired-c.accel,-8*dt,5*dt);
  const v=Math.max(0,c.speed+dt*c.accel);
  const travel=.5*(v+c.speed)*dt;
  c.speed=v;
  // Bicycle model relative to the road tangent. Retain an edge assist in
  // manual mode and centre on the last nine metres to meet the kerb.
  const maxSteer=Math.min(.48,Math.atan(2.7*6.2*grip/Math.max(1,v*v)));
  const assist=c.auto ? -c.yaw*1.13-c.offset*.26:0;
  const command=(c.auto ? assist:key.turn*maxSteer)+Math.atan(2.7*bend);
  c.steer+=(clamp(command,-.52,.52)-c.steer)*Math.min(1,dt*8);
  const ds=travel*Math.cos(c.yaw)/Math.max(.9,1-bend*c.offset);
  c.d=Math.min(c.end,c.d+ds);
  const road=roadAt(c.d);
  c.yaw=clamp(c.yaw+travel*Math.tan(c.steer)/2.7-angle(road.heading-c.pose.heading+c.yaw),-.28,.28);
  c.offset+=Math.sin(c.yaw)*travel;
  const width=.8*clamp((c.end-c.d)/9);
  if(Math.abs(c.offset)>width){
    c.offset=clamp(c.offset,-width,width);
    if(c.offset*c.yaw>0)c.yaw*=Math.exp(-dt*12);
  }
  road.x-=c.offset*Math.sin(road.heading);
  road.z+=c.offset*Math.cos(road.heading);
  road.heading+=c.yaw;
  c.pose=road;
}
export function driveCab(c:Cab,dt:number,key:TaxiInput,grip=1){
  // Small steps keep the curbs and tight turnarounds stable at 4x.
  const n=Math.ceil(dt*60);
  for(let i=0;i<n && c.end-c.d>.05;i++)tick(c,dt/n,key,grip);
  return c.end-c.d<=.05;
}
