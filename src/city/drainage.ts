import {birchFront} from "./central";
import {blocks,halfRoad,type Pose} from "./plan";
import {lanes,type Lane} from "./junctions";
import type {JointHit} from "./forecourtRide";
import type {WheelStations} from "./weather/shelter";

// Metres. The grating is 610 by 500 mm. A 35 mm iron frame sits flush
// with the concrete gutter. Start eight metres beyond each corner.
export const inlet={setback:8,halfLength:.34,halfWidth:.285,centre:.345,gutter:.69};
export type Edge={pitch:number;left:boolean;right:boolean};
type Frame={x:number;z:number;hx:number;hz:number};
const tile=(x:number)=>Math.floor(x/32);
const key=(x:number,z:number)=>x*8192+z;

// The midpoints of actual blocks distinguish street edges from the open
// side of a perimeter road, a river span or a taxiway. The two directions
// of a road share a single set of stations, including across turn bays.
export function streetEdges(){
  // The apron perimeter is outside the lot grid. The public overlook
  // has a continuous curb on the field side of Birch Lane.
  const faces=new Set([key(birchFront.mid,birchFront.z)]);
  for(const b of blocks)for(const side of [-1,1]){
    faces.add(key(b.x+side*b.length/2,b.z));
    faces.add(key(b.x,b.z+side*b.width/2));
  }
  const profiles=new Map<Lane,Edge>();
  const cells=new Map<number,Frame[]>();
  const start=halfRoad+inlet.setback;
  for(const lane of lanes){
    const {from,dx,dz,length}=lane;
    if(dx<0 || dz<0 || length<=2*start)continue;
    const span=length-2*start,steps=Math.max(1,Math.round(span/44));
    const edge={pitch:span/steps,left:false,right:false};
    for(const side of [-1,1]){
      const across=side*halfRoad;
      if(!faces.has(key(from.x+dx*length/2-dz*across,from.z+dz*length/2+dx*across)))continue;
      if(side<0)edge.left=true;
      else edge.right=true;
      const offset=side*(halfRoad-inlet.centre);
      for(let i=0;i<=steps;i++){
        const d=start+i*edge.pitch;
        const x=from.x+dx*d-dz*offset,z=from.z+dz*d+dx*offset;
        const k=key(tile(x),tile(z));
        if(!cells.has(k))cells.set(k,[]);
        cells.get(k)!.push({x,z,hx:dx ? inlet.halfLength:inlet.halfWidth,hz:dx ? inlet.halfWidth:inlet.halfLength});
      }
    }
    profiles.set(lane,edge);
  }
  return {profiles,cells};
}

let layout:ReturnType<typeof streetEdges>|undefined;
export const drainage=()=>layout??=streetEdges();

// Sweep each contact patch centre against both edges of the iron frame.
// A single physics step can carry a wheel over the entire grate.
export function grateRide(axles:WheelStations){
  const wheels=[axles.front,axles.rear].flatMap((u,i)=>[-1,1].map(side=>({
    u,v:side*axles.half,side,front:i===0,x:0,z:0
  })));
  const hits:JointHit[]=[];
  let ready=false;
  return (driver:Pose,dt:number,speed:number)=>{
    hits.length=0;
    if(Math.abs(driver.height)>.4 || !(dt>0)){
      ready=false;
      return hits;
    }
    const c=Math.cos(driver.heading),s=Math.sin(driver.heading),step=Math.min(dt,.1);
    const limit=(.28+step*speed*1.6)**2;
    for(const wheel of wheels){
      const x=wheel.x,z=wheel.z;
      wheel.x=driver.x+c*wheel.u-s*wheel.v;
      wheel.z=driver.z+s*wheel.u+c*wheel.v;
      const dx=wheel.x-x,dz=wheel.z-z;
      if(!ready || speed<=.25 || dx*dx+dz*dz>limit)continue;
      const minX=tile(Math.min(x,wheel.x)-inlet.halfLength),maxX=tile(Math.max(x,wheel.x)+inlet.halfLength);
      const minZ=tile(Math.min(z,wheel.z)-inlet.halfLength),maxZ=tile(Math.max(z,wheel.z)+inlet.halfLength);
      for(let i=minX;i<=maxX;i++)for(let j=minZ;j<=maxZ;j++){
        const frames=drainage().cells.get(key(i,j));
        if(!frames)continue;
        for(const f of frames){
          const u=f.x-x,v=f.z-z;
          if(Math.abs(u)>f.hx+Math.abs(dx) || Math.abs(v)>f.hz+Math.abs(dz))continue;
          const ax=dx ? u/dx:-Infinity,az=dz ? v/dz:-Infinity;
          const rx=Math.abs(f.hx/dx),rz=Math.abs(f.hz/dz);
          const enterX=ax-rx,leaveX=dx ? ax+rx:Infinity;
          const enterZ=az-rz,leaveZ=dz ? az+rz:Infinity;
          const enter=Math.max(enterX,enterZ),leave=Math.min(leaveX,leaveZ);
          if(enter>=leave)continue;
          function hit(t:number,normal:number){
            if(t>0 && t<=1 && Math.abs(normal)>.25*step)
              hits.push({front:wheel.front,side:wheel.side,speed:Math.min(speed,Math.abs(normal)/step),
                delay:t*Math.min(.036,step),steel:true});
          }
          hit(enter,enterX>enterZ ? dx:dz);
          hit(leave,leaveX<leaveZ ? dx:dz);
        }
      }
    }
    ready=true;
    return hits;
  };
}
