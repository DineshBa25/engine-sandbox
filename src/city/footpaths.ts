import { blocks, district, motors, paws, seeded, type Block, type Point } from "./plan";
import { dogPosition, type Resident } from "./people";
import type { RoadUser } from "./fleet/footprint";

// Parameterise by distance, including the corner arcs. Preserve the same
// period as a rectangular circuit so the population stays evenly staggered.
export function pedestrianRoute(t:number, length:number, width:number, radius=3.4) {
  const loop=2*(length+width);
  const r=Math.min(radius,length*.5,width*.5), arc=r*Math.PI/2;
  const l=length-2*r, w=width-2*r, half=l+w+arc*2;
  let u=((t%loop+loop)%loop)*2*half/loop;
  const sign=u>=half ? -1:1;
  if (sign<0) u-=half;
  const reverse=sign<0 ? Math.PI:0;
  if (u<l) return {x:sign*(u-l/2),z:-sign*width/2,facing:reverse};
  u-=l;
  if (u<arc) {
    const a=u/r;
    return {x:sign*(l/2+r*Math.sin(a)),z:-sign*(w/2+r*Math.cos(a)),facing:reverse+a};
  }
  u-=arc;
  if (u<w) return {x:sign*length/2,z:sign*(u-w/2),facing:reverse+Math.PI/2};
  const a=(u-w)/r;
  return {x:sign*(l/2+r*Math.cos(a)),z:sign*(w/2+r*Math.sin(a)),facing:reverse+Math.PI/2+a};
}

export function sidewalkRoutes() {
  const rand=seeded(13121);
  return blocks.flatMap((block,index)=>{
    const area=district(block.x,block.z);
    const count=area==="Container Port" ? 2 : area==="Pine Hills" ? 7 :
      area==="Market Street" || area==="Crown Center" || area===motors.name || area===paws.name ? 24:14;
    return [true,false].map(inner=>{
      const n=inner ? Math.ceil(count/2):Math.floor(count/2);
      const running=!inner && index%5===0;
      const speed=running ? 2.69:1.08+rand()*.46;
      const inset=inner ? 2.13:1.12;
      const length=block.length-2*inset,width=block.width-2*inset;
      const loop=2*(length+width);
      const people=Array.from({length:n},(_,i)=>({
        id:10000+index*32+2*i+Number(!inner),
        distance:(i+.56*rand())*loop/n,
        dog:inner && i%3===0,
        delay:0,
      }));
      return {block,inner,length,width,radius:5.5-inset,loop,people,speed,running,last:-1};
    });
  });
}

type Path=ReturnType<typeof sidewalkRoutes>[number];

export function personAt(path:Path,i:number,time:number):Resident {
  const {block,inner,length,width,radius,loop,running,people,speed}=path;
  const {id,distance,dog,delay}=people[i];
  const offset=distance+(time-delay)*speed;
  const p=pedestrianRoute(inner ? offset:-offset,length,width,radius);
  const stride=running ? .424:.302;
  const travelled=offset*(loop-(8-2*Math.PI)*radius)/loop;
  return {x:p.x+block.x,z:p.z+block.z,id,dog,walking:true,running,
    stridePhase:travelled*Math.PI/(2*stride),
    facing:p.facing+(inner ? 0:Math.PI),coffee:!dog && !running && id%5===0};
}

function closeTo(p:Point,b:Block,range:number) {
  return Math.abs(p.x-b.x)<b.length/2+range && Math.abs(p.z-b.z)<b.width/2+range;
}

// Preserve the time spent waiting, not just the current pose. Otherwise a
// stopped walker will snap through a car or sprint away when it moves.
export function walkers(paths:Path[],time:number,eye:Point,driver:RoadUser,walking:boolean,pet:number|undefined,
  appear:(p:Resident)=>void) {
  for(const path of paths) {
    if (!closeTo(eye,path.block,86)) continue;
    const {people,speed,loop}=path;
    const dt=time-path.last;
    path.last=time;
    if(dt<0 || dt>.4) for(const p of people) p.delay=0;
    // A car can pull up alongside someone already crossing. Do not trap
    // them inside its buffer when the next step takes them farther away.
    function clear(pos:Point,i:number,dog=false) {
      if(walking && Math.hypot(pos.x-eye.x,pos.z-eye.z)<=.81)return false;
      const x=pos.x-driver.x,z=pos.z-driver.z;
      if(x*x+z*z>25)return true;
      let px=driver.x,pz=driver.z,clearance=3.16;
      if(driver.footprint) {
        const {c,s,front,rear,radius}=driver.footprint;
        const along=Math.min(rear,Math.max(front,x*c+z*s));
        px+=along*c;
        pz+=along*s;
        clearance=radius+.4;
      }
      if(Math.hypot(pos.x-px,pos.z-pz)>clearance)return true;
      const last=personAt(path,i,time-dt);
      const before=dog ? dogPosition(last,time):last;
      const dx=pos.x-before.x,dz=pos.z-before.z;
      return dx*(before.x-px)+dz*(before.z-pz)>=0;
    }
    for(let i=0;i<people.length;i++) {
      const p=people[i],q=people[(i+1)%people.length];
      let person=personAt(path,i,time);
      if (dt>0 && dt<=.4) {
        const gap=q.distance-p.distance+(i===people.length-1 ? loop:0)+(p.delay-q.delay)*speed;
        if(gap<(p.dog ? 2.5:1.2) || p.id===pet || !clear(person,i) ||
            (p.dog && !clear(dogPosition(person,time),i,true))) {
          p.delay+=dt;
          person=personAt(path,i,time);
          person.walking=false;
        }
      }
      appear(person);
    }
  }
}
