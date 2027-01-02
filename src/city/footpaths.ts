import { airportAxis, blocks, district, halfRoad, motors, paws, seeded, type Block, type Point } from "./plan";
import { dogPosition, type Resident } from "./people";
import { pavilionDepth,stationBlock } from "./fuel";
import { marketCircuit } from "./park/marketCircuit";
import type { RoadUser } from "./fleet/footprint";
import type { City } from "./scenery";
import { openings, passengerWalk } from "./airportBays";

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
      const radius=5.5-inset;
      const visit=inner && block===stationBlock ? marketCircuit(length,width,radius,speed):undefined;
      const loop=visit?.loop??2*(length+width);
      const people=Array.from({length:n},(_,i)=>({
        id:10000+index*32+2*i+Number(!inner),
        distance:(i+.56*rand())*loop/n,
        dog:inner && i%3===0,
        delay:0, side:0, target:0, turn:0, extra:0,
      }));
      return {block,inner,length,width,radius,loop,people,speed,running,last:-1,visit};
    });
  });
}

type Path=ReturnType<typeof sidewalkRoutes>[number];

export function personAt(path:Path,i:number,time:number,side=path.people[i].side):Resident {
  const {block,inner,length,width,radius,loop,running,people,speed}=path;
  const {id,distance,dog,delay}=people[i];
  const offset=distance+(time-delay)*speed;
  const visit=path.visit?.sample(offset);
  const p=visit?.pos??pedestrianRoute(visit?.distance??(inner ? offset:-offset),length,width,radius);
  const stride=running ? .424:.302;
  const travelled=(visit?.walked??offset*(loop-(8-2*Math.PI)*radius)/loop)+people[i].extra;
  const facing=p.facing+(inner ? 0:Math.PI);
  if(side) {
    p.x-=side*Math.sin(facing);
    p.z+=side*Math.cos(facing);
  }
  const x=p.x+block.x;
  let z=p.z+block.z;
  if(block.z+block.width/2===airportAxis-halfRoad && z>airportAxis-halfRoad-3) {
    for(const r of openings){
      if(r.side>0)continue;
      const t=1-Math.min(1,Math.max(0,r.left-x,x-r.right)/5);
      if(t>0)z=Math.min(z,airportAxis-passengerWalk+.75*(1-t*t*(3-2*t)));
    }
  }
  return {x,z,id,dog,walking:!visit?.stopped,running,
    sheltered:!!visit?.pos && pavilionDepth(x,z)>.48,
    stridePhase:travelled*Math.PI/(2*stride),
    facing,coffee:!dog && !running && (visit ? id%4===0:id%5===0)};
}

type Passage={
  city:Pick<City,"solids"|"pavingTops">; nearby:Resident[];
  stop?:Point & {since:number};
};

// Test the whole width of the walker. The ordinary route has already
// been surveyed, but a side step can meet a post or a second walker.
function space(p:Resident,{city,nearby}:Passage) {
  return !city.solids.blocked(p.x,p.z,0,.3) &&
    (city.pavingTops.height(p.x,p.z)??0)>0 &&
    !nearby.some(other=>other.id!==p.id && (other.x-p.x)**2+(other.z-p.z)**2<.82**2);
}

// Positive offsets are to the walker's right. Keep the chosen side until
// the other person passes instead of flipping sides near the centreline.
function passTarget(path:Path,i:number,time:number,pos:Resident,eye:Point,passage:Passage){
  const p=path.people[i],c=Math.cos(pos.facing),s=Math.sin(pos.facing);
  const x=eye.x-pos.x,z=eye.z-pos.z;
  const ahead=x*c+z*s,side=p.side+z*c-x*s;
  if(ahead < -1.2 || ahead>5 || Math.abs(side)>1.5)return 0;
  if(p.target)return p.target;
  if(ahead<-.1 || Math.abs(side)>.87)return 0;
  // Both routes stay at least 32 cm inside a 2.5 m sidewalk.
  const market=path.visit && path.visit.sample(p.distance+(time-p.delay)*path.speed).pos;
  const min=market ? -1.28:path.inner ? -1.81:-1.06,max=market ? 1.28:path.inner ? .05:.8;
  const sign=side<=0 ? 1:-1;
  for(const direction of [sign,-sign]){
    const offset=Math.min(max,Math.max(min,side+direction*.97));
    if(Math.abs(offset-side)<.83)continue;
    let clear=true;
    for(let d=0;d<=2;d+=.4){
      if(!space(personAt(path,i,time+d/path.speed,offset),passage)){ clear=false; break; }
    }
    if(clear)return offset;
  }
  return 0;
}

// The driver can stop partway across a driveway and keep yielding to
// someone who has stopped at the bumper. Pass on the lot side, only
// after the car settles and only where the full detour is paved.
function aroundNose(path:Path,i:number,time:number,pos:Resident,driver:RoadUser,passage:Passage) {
  const body=driver.footprint;
  if(!body || !passage.stop || time-passage.stop.since<.55)return 0;
  const p=path.people[i],c=Math.cos(pos.facing),s=Math.sin(pos.facing);
  const inward=path.inner ? 1:-1;
  if(inward*(body.c*s-body.s*c)<.35)return 0;
  const dx=driver.x+body.front*body.c-pos.x,dz=driver.z+body.front*body.s-pos.z;
  const ahead=dx*c+dz*s,inside=inward*(p.side+dz*c-dx*s);
  const gap=body.radius+.4;
  if(ahead < -gap-.45 || ahead>4.5 || Math.abs(inside)>gap)return 0;
  if(p.target)return p.target;
  if(ahead<0)return 0;
  // Leave the opposite stream its own track when a wide apron allows it.
  const minimum=inside+gap+.12;
  for(const depth of [Math.max(minimum,path.inner ? 1:2.01),minimum]){
    const offset=inward*depth;
    let clear=true;
    for(let d=0;d<=ahead+gap+.5;d+=.32){
      const next=personAt(path,i,time+d/path.speed,offset);
      if(!space(next,passage)){clear=false;break;}
    }
    if(clear)return offset;
  }
  return 0;
}

function sideStep(path:Path,i:number,time:number,dt:number,passage:Passage,clear:(pos:Point,i:number)=>boolean){
  const p=path.people[i],step=path.speed*dt;
  const limit=Math.min(dt*1.08,step*.83);
  const lateral=Math.max(-limit,Math.min(limit,p.target-p.side));
  // Spend part of the stride moving sideways. Preserve travelled
  // distance for the gait even while slowing along the route.
  let advance=Math.sqrt(step*step-lateral*lateral);
  const side=p.side+lateral;
  let next=personAt(path,i,time-dt+advance/path.speed,side);
  if(!space(next,passage) || !clear(next,i)){
    // If the player moved closer, open the gap before moving forward.
    next=personAt(path,i,time-dt,side);
    advance=0;
    if(!lateral || !space(next,passage) || !clear(next,i)){
      p.target=0;
      p.delay+=dt;
      return {...personAt(path,i,time),walking:false};
    }
  }
  p.side=side;
  p.delay+=dt-advance/path.speed;
  p.extra+=Math.hypot(advance,lateral)-advance;
  p.turn+=(Math.atan2(lateral,advance)-p.turn)*Math.min(1,dt*8);
  next.facing+=p.turn;
  return next;
}

function closeTo(p:Point,b:Block,range:number) {
  return Math.abs(p.x-b.x)<b.length/2+range && Math.abs(p.z-b.z)<b.width/2+range;
}

// Preserve the time spent waiting, not just the current pose. Otherwise a
// stopped walker will snap through a car or sprint away when it moves.
export function walkers(paths:Path[],time:number,eye:Point,driver:RoadUser,walking:boolean,pet:number|undefined,
  appear:(p:Resident)=>void,passage?:Passage) {
  if(passage){
    const stop=passage.stop;
    if(walking || !driver.footprint)passage.stop=undefined;
    else if(!stop || time<stop.since || Math.hypot(driver.x-stop.x,driver.z-stop.z)>.035)
      passage.stop={x:driver.x,z:driver.z,since:time};
  }
  for(const path of paths) {
    if (!closeTo(eye,path.block,86)) continue;
    const {people,speed,loop}=path;
    const dt=time-path.last;
    path.last=time;
    const placing=dt<0 || dt>.4;
    if(placing) for(const p of people) p.delay=p.side=p.target=p.turn=p.extra=0;
    // A car can pull up alongside someone already crossing. Do not trap
    // them inside its buffer when the next step takes them farther away.
    function clear(pos:Point,i:number,dog=false) {
      if(walking) {
        const gap=(pos.x-eye.x)**2+(pos.z-eye.z)**2;
        if(gap<=.81**2){
          const last=personAt(path,i,time-dt);
          if(dog || gap<=(last.x-eye.x)**2+(last.z-eye.z)**2)return false;
        }
      }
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
      if(placing)return false;
      const last=personAt(path,i,time-dt);
      const before=dog ? dogPosition(last,time):last;
      const dx=pos.x-before.x,dz=pos.z-before.z;
      return dx*(before.x-px)+dz*(before.z-pz)>=0;
    }
    for(let i=0;i<people.length;i++) {
      const p=people[i],q=people[(i+1)%people.length];
      let person=personAt(path,i,time);
      // A restored car exists before this circuit's first frame. Start
      // short of its footprint instead of spawning inside and pushing the
      // car away. After that first frame only the usual stride can move us.
      if(placing && driver.footprint && Math.hypot(person.x-driver.x,person.z-driver.z)<6.5){
        // Walk back in 30 Hz steps so the first normal stride meets
        // the stopped vehicle without leaving a visible forward jump.
        for(let j=0;j<300;j++){
          if(clear(person,i) && (!p.dog || clear(dogPosition(person,time),i,true)))break;
          p.delay+=1/30;
          person=personAt(path,i,time);
        }
      }
      if (dt>0 && dt<=.4) {
        let gap=q.distance-p.distance+(i===people.length-1 ? loop:0)+(p.delay-q.delay)*speed;
        if(path.visit && gap<10*speed){
          const u=p.distance+(time-p.delay)*speed;
          gap=path.visit.sample(u+gap).walked-path.visit.sample(u).walked;
        }
        const yielding=gap<(p.dog ? 2.5:1.2) || p.id===pet;
        if(passage && person.walking && !p.dog && !yielding && (p.side || p.target ||
          (walking || passage.stop) && Math.abs(person.x-eye.x)<6 && Math.abs(person.z-eye.z)<6)){
          p.target=walking ? passTarget(path,i,time,person,eye,passage):aroundNose(path,i,time,person,driver,passage);
          if(p.side || p.target){
            appear(sideStep(path,i,time,dt,passage,clear));
            continue;
          }
        }
        if(yielding || !clear(person,i) ||
            (p.dog && !clear(dogPosition(person,time),i,true))) {
          p.delay+=dt;
          person=personAt(path,i,time);
          person.walking=false;
        }
        if(p.turn){
          p.turn*=Math.max(0,1-dt*8);
          if(Math.abs(p.turn)<.001)p.turn=0;
          person.facing+=p.turn;
        }
      }
      appear(person);
    }
  }
}
