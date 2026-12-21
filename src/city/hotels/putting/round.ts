import type {Point} from "../../plan";

export const green={x:9.25,z:2.5,y:.151,half:4.46,edge:1.49};
export const ballRadius=.078,cupRadius=.165;
type Island=Point & {r:number};
type Hole={name:string;par:number;tee:Point;pin:Point;islands:Island[]};
export const holes:Hole[]=[
  {name:"Beacon",par:2,tee:{x:-3.69,z:.22},pin:{x:3.65,z:-.36},
    islands:[{x:.2,z:-.98,r:.448},{x:1.79,z:1.07,r:.347}]},
  {name:"Twin Peaks",par:2,tee:{x:-3.7,z:.78},pin:{x:3.73,z:-.69},
    islands:[{x:-1.32,z:.4,r:.589},{x:1.74,z:-.6,r:.613}]},
  {name:"The Narrows",par:3,tee:{x:-3.7,z:0},pin:{x:3.68,z:.61},
    islands:[{x:-1.8,z:-.72,r:.723},{x:.18,z:.66,r:.769},{x:2.09,z:-.759,r:.694}]},
];

const drag=1.26,step=1/180,cap=6;
const xLimit=green.half-ballRadius,zLimit=green.edge-ballRadius;
const bounce=.821;
type Roll=Point & {vx:number;vz:number};
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
const speed=(p:Roll)=>Math.hypot(p.vx,p.vz);

// The aiming dots and the actual putt share the same fixed-step solver.
// No frame can skip a narrow rim, even on a long bank shot.
function roll(p:Roll,h:Hole){
  const v=speed(p),k=Math.max(0,1-drag*step/v);
  p.x+=p.vx*step*(1+k)/2;
  p.z+=p.vz*step*(1+k)/2;
  p.vx*=k;p.vz*=k;
  let bank=false;
  if(Math.abs(p.x)>xLimit){
    p.x=Math.sign(p.x)*xLimit;p.vx*=-bounce;bank=true;
  }
  if(Math.abs(p.z)>zLimit){
    p.z=Math.sign(p.z)*zLimit;p.vz*=-bounce;bank=true;
  }
  for(const rock of h.islands){
    const r=rock.r+ballRadius,d=distance(p,rock);
    if(d>=r)continue;
    const nx=(p.x-rock.x)/d,nz=(p.z-rock.z)/d;
    p.x=rock.x+r*nx;p.z=rock.z+r*nz;
    const dot=nx*p.vx+nz*p.vz;
    if(dot<0){
      p.vx-=nx*dot*(1+bounce);
      p.vz-=nz*dot*(1+bounce);
      bank=true;
    }
  }
  const d=distance(p,h.pin);
  if(d<cupRadius*.87){
    if(v<2.39 || d<cupRadius*.42 && v<3.3)return "sunk";
    if(d<cupRadius*.65)return "fast";
  }
  return !k ? "rest":bank ? "rail":"rolling";
}

export type Round=ReturnType<typeof round>;
export function round(){
  let hole=0,putts=0,best=Infinity;
  const scores:number[]=[];
  const sound={putts:0,rails:0,drops:0,won:0};
  const ball:Roll={...holes[0].tee,vx:0,vz:0};
  let moving=false,settled=false,fast=false,clock=0,fall=0,playing=false;
  let angle=0,power=0,revision=0;
  const active=()=>playing && !moving && !settled;
  const course=()=>holes[hole];
  const gap=()=>distance(ball,course().pin);
  const strength=(metres:number)=>Math.min(100,Math.max(6,Math.sqrt(metres/12)*100));
  function point(p:Point){
    angle=Math.atan2(p.z-ball.z,p.x-ball.x);
    power=strength(distance(p,ball)+.36);
    revision++;
  }
  point(course().pin);
  function place(){
    putts=fall=clock=0;
    settled=moving=fast=false;
    Object.assign(ball,course().tee,{vx:0,vz:0});
    point(course().pin);
  }
  function adjust(radians:number,percent=0){
    if(!active() || !(radians || percent))return;
    angle+=radians;
    power=Math.max(6,Math.min(100,power+percent));
    revision++;
  }
  function aim(x:number,z:number){
    if(active() && Math.hypot(x-ball.x,z-ball.z)>.1)point({x,z});
  }
  function launch(){
    const v=Math.sqrt(2*drag*12)*power/100;
    return {...ball,vx:v*Math.cos(angle),vz:v*Math.sin(angle)};
  }
  function guide(){
    const track:Point[]=[],p=launch();
    let banks=0;
    for(let i=0;i<920;i++){
      const state=roll(p,course());
      if(state==="rail" && ++banks===2)break;
      if(distance(p,track[track.length-1]??ball)>.202)track.push({x:p.x,z:p.z});
      if(state==="rest" || state==="sunk")break;
    }
    return track;
  }
  function shoot(){
    if(moving || !playing)return;
    if(settled){
      if(++hole===holes.length){hole=0;scores.length=0;}
      place();
      return;
    }
    Object.assign(ball,launch());
    putts++;sound.putts++;
    clock=0;fast=false;
    moving=true;
    revision++;
  }
  function advance(dt:number){
    if(!playing)return;
    if(fall>0)fall=Math.min(1,fall+4.5*dt);
    if(!moving)return;
    clock+=dt;
    while(clock>=step){
      clock-=step;
      const state=roll(ball,course());
      if(state==="rail" && speed(ball)>.2)sound.rails++;
      if(state==="fast")fast=true;
      if(state!=="rest" && state!=="sunk")continue;
      moving=false;
      if(state==="sunk"){
        Object.assign(ball,course().pin,{vx:0,vz:0});
        sound.drops++;fall=.01;
      }
      settled=state==="sunk" || putts>=cap;
      if(settled){
        scores.push(putts);
        if(scores.length===holes.length){
          best=Math.min(best,scores.reduce((a,b)=>a+b));
          sound.won++;
        }
      }
      point(course().pin);
      break;
    }
  }
  return {
    ball,scores,sound,adjust,aim,shoot,advance,guide,
    get playing(){return playing;},set playing(on:boolean){playing=on;revision++;},
    get moving(){return moving;},get settled(){return settled;},get revision(){return revision;},
    get hole(){return hole;},get putts(){return putts;},get fall(){return fall;},
    get angle(){return angle;},get power(){return Math.round(power);},
    get over(){return scores.length===holes.length;},get best(){return best;},
    get total(){return scores.reduce((a,b)=>a+b,0)+(settled ? 0:putts);},
    get message(){
      if(settled)return !fall ? "Six shot limit":putts===1 ? "Hole in one!":"Sunk in "+putts;
      return moving ? "Rolling":(fast ? "Ease off / ":"")+gap().toFixed(1)+" m to pin";
    },
    get action(){return !settled ? "Putt":scores.length===holes.length ? "Play again":"Next hole";},
  };
}
