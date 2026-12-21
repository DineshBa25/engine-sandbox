import * as T from "three";
import type {House} from "../houseKit";
import {lodge} from "../route";
import {instances,model} from "../../harbor/model";
import type {Point} from "../../plan";
import type {Encounter} from "../../sidewalks";
import {soft} from "../interiors/decor";
import {titles,type Screening} from "./soundtrack";
import {projection} from "./films";

export const cinemaSeats=Array.from({length:6},(_,i)=>({x:1.054+i*1.18,z:-9.276}));
export type Remote={
  reel:number;playing:boolean;paused:boolean;
  select:(n:number)=>void;
  pause:()=>void;
  stop:()=>void;
};

function recline(h:House){
  const foot=model();
  soft(foot,"#542428",[0,-.147,.016],.792,.361,.163,.063);
  soft(foot,"#8d3d3e",[0,-.158,-.066],.74,.302,.041,.019);
  for(const x of [-.303,.303])foot.box("#ce9c54",[x,-.118,.071],.031,.282,.033);
  const rests=instances(h.room,foot.finish(),cinemaSeats.length,new T.MeshStandardMaterial({vertexColors:true}));
  rests.name="Screening room / powered footrests";
  const m=new T.Matrix4(),travel=cinemaSeats.map(()=>0);
  return (p:Point & {height?:number},dt:number)=>{
    let dirty=false;
    for(let i=0;i<cinemaSeats.length;i++){
      const {x,z}=cinemaSeats[i];
      const seated=Math.abs((p.height??0)-h.root.position.y)<.08 &&
        Math.hypot(p.x-lodge.x-x,p.z-lodge.z-z)<.05;
      const t=T.MathUtils.clamp(travel[i]+(seated ? 1:-1)*dt*1.71,0,1);
      if(travel[i]===t && rests.boundingSphere)continue;
      dirty=true;
      travel[i]=t;
      const tilt=t*t*(3-2*t);
      m.makeRotationX(-.163+tilt*1.733);
      rests.setMatrixAt(i,m.setPosition(x,.548,z-.668-.174*tilt));
    }
    if(dirty){
      rests.instanceMatrix.needsUpdate=true;
      rests.computeBoundingSphere();
    }
  };
}

export function screening(h:House,drapes:T.Mesh,lens:T.Mesh){
  const screen=projection(h);
  const rests=recline(h);
  let last=0;
  const score:Screening={time:0,reel:0,volume:0};
  screen.visible=drapes.visible=lens.visible=false;
  const projector=h.action(4,-6.505,2.1,"Cinema / projector","Play film","Stop film",on=>{
    if(on)remote.select(remote.reel);
    else remote.stop();
    return on ? "Now playing: "+titles[remote.reel]+".":"Projector off.";
  });
  const remote:Remote={
    reel:0,playing:false,paused:false,
    select(n){
      remote.reel=score.reel=screen.material.uniforms.reel.value=n;
      score.time=screen.material.uniforms.time.value=0;
      remote.paused=false;
      remote.playing=projector.active=screen.visible=drapes.visible=lens.visible=true;
    },
    pause(){if(remote.playing)remote.paused=!remote.paused;},
    stop(){
      remote.paused=remote.playing=projector.active=screen.visible=drapes.visible=lens.visible=false;
    },
  };
  function update(time:number,p:Point & {height?:number}):Screening|undefined{
    const dt=Math.max(0,time-last);
    last=time;
    rests(p,Math.min(.16,dt));
    if(!remote.playing || remote.paused)return;
    score.time+=dt;
    screen.material.uniforms.time.value=score.time;
    const d=Math.hypot(p.x-lodge.x-4,p.z-lodge.z+10.4,3*((p.height??h.root.position.y)-h.root.position.y));
    if(d>=10)return;
    score.volume=Math.min(1,(10-d)/6)**2;
    return score;
  }
  function service(){
    const n=remote.playing ? (remote.reel+1)%titles.length:remote.reel;
    return {line:titles[remote.reel],action:remote.playing ? "Next film":"Play film",use:()=>{
      remote.select(n);
      return "Now playing: "+titles[n]+".";
    }};
  }
  function seating(p:Point & {height?:number}):Encounter|undefined{
    if(Math.abs((p.height??0)-h.root.position.y)>.22 || Math.abs(p.z-lodge.z+9.276)>1.57)return;
    const i=Math.round((p.x-lodge.x-cinemaSeats[0].x)/1.18);
    const chair=cinemaSeats[i];
    if(!chair)return;
    const {x,z}=chair;
    const stool={x:lodge.x+x,z:lodge.z+z},name="Cinema / A"+(i+1);
    return {...stool,name,action:"Recline",reply:"",line:remote.playing ? titles[remote.reel]:"Private screening",
      place:{name,stool,heading:Math.atan2(z+14.563,x-4),pitch:.106,service,remote,
        cup:{x:stool.x-.495,y:h.root.position.y+.813,z:stool.z-.409}}};
  }
  return {update,seating};
}
