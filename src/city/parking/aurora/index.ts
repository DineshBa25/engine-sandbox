import type {Group} from "three";
import type {Pose} from "../../plan";
import type {Encounter} from "../../sidewalks";
import {kit} from "../kit";
import {local,aurora,dome} from "../sites";
import {centre,height,plinth,radius,spot,recliners} from "./plan";
import {auditorium} from "./hall";
import {orrery} from "./orrery";
import {projection,programs} from "./sky";

const surface=`
  vec2 pos=deckPoint.xz;
  vec2 radial=pos-vec2(7.497,0.);
  float radius=length(radial);
  float theta=atan(radial.y,radial.x);
  float horizon=smoothstep(1.91,2.55,deckPoint.y);
  vec3 hue=mode<.5 ? vec3(.04,.55,.51):mode<1.5 ? vec3(.79,.42,.13):vec3(.31,.19,.55);
  float beam=.64+.26*sin(5.*theta+clock*.33);
  totalEmissiveRadiance+=hue*beam*(.28*horizon+.073*smoothstep(.54,1.58,deckPoint.y));
  if(deckPoint.y<.014){
    vec2 seat=abs(pos-vec2(6.12,0.))-vec2(1.5,2.4455);
    vec2 delta=max(vec2(0.),abs(vec2(seat.x,abs(seat.y)-.8345))-vec2(.86,.582));
    float shade=(1.-.813*exp(-dot(delta,delta)*5.))*smoothstep(.71,1.71,length(pos-vec2(10.782,0.)));
    float lattice=abs(sin(theta*24.+sin(radius*3.)*1.7));
    float dial=1.-smoothstep(.01,.034,abs(fract(radius*.778)-.5));
    float paint=.066*dial+.092*(1.-smoothstep(.018,.073,lattice));
    diffuseColor.rgb+=paint*vec3(.9,.565,.221);
    diffuseColor.rgb*=shade;
    totalEmissiveRadiance+=hue*(.032+.077*beam)*shade;
  }
  float sun=length(deckPoint-vec3(10.782,1.697,0.));
  totalEmissiveRadiance+=vec3(1.,.41,.04)*.117*exp(-sun*1.87);
`;

function build(){
  const k=kit(aurora,aurora.levels);
  const clock={value:0},mode={value:0};
  auditorium(k);
  const orbit=orrery(k);
  const root=k.finish(surface,{clock,mode});
  projection(root,clock,mode);
  root.name="Aurora Center / Planetarium";
  root.position.set(dome.entry,0,dome.centre);
  root.rotation.y=0;
  return {root,show(t:number,program:number,elapsed:number){
    clock.value=t;
    mode.value=program;
    orbit(elapsed);
  }};
}

export function planetarium(){
  let room:ReturnType<typeof build>|undefined;
  let program=0,elapsed=0,last=0,paused=false;
  function update(floor?:Group,p?:Pose,t=0){
    if(!floor)room=undefined;
    if(!floor || !p || Math.abs(p.height-height)>.48){
      if(room)room.root.visible=false;
      program=0;paused=false;elapsed=last=0;
      return;
    }
    if(!room){
      room=build();
      floor.add(room.root);
    }
    if(!paused)elapsed+=Math.max(0,Math.min(.15,t-last));
    last=t;
    room.root.visible=true;
    room.show(t,program,elapsed);
  }
  function service(){
    const next=(program+1)%programs.length;
    return {line:programs[program]+" / Look around the dome",action:"Watch "+programs[next],use:()=>{
      program=next;
      return "Now showing / "+programs[program];
    }};
  }
  function prompt(p:Pose):Encounter|undefined{
    if(Math.abs(p.height-height)>.31)return;
    const {u,v}=local(aurora,p.x,p.z),x=u-dome.entry,z=v-dome.centre;
    if(x<1 || Math.abs(z)>dome.half)return;
    if(Math.hypot(x-plinth,z)<2.23){
      return {...spot(plinth,0),name:"Solar orrery",line:"Mercury to Saturn / Six brass arms",
        action:paused ? "Resume orbits":"Pause orbits",reply:"",use:()=>{
          paused=!paused;
          return paused ? "Orrery paused":"Orrery in motion";
        }};
    }
    let distance=1.92,index=-1;
    for(const [i,a] of recliners.entries()){
      const d=Math.hypot(a.x-x,a.z-z);
      if(d<distance){distance=d;index=i;}
    }
    if(index===-1)return;
    const a=recliners[index],stool=spot(a.x-.25,a.z);
    const name="Aurora / Seat 0"+(index+1);
    // Sight the same point on the screen from all eight seats. Allow
    // extra width for the rings in the front row on portrait phones.
    const dx=centre+radius/Math.hypot(1,1.12)-(a.x-.25);
    const dy=2.436+radius*1.12/Math.hypot(1,1.12)-1.424;
    return {...stool,name,line:programs[program]+" / Choose a show from your seat",action:"Recline",reply:"",
      place:{stool,name,pitch:Math.atan2(dy,Math.hypot(dx,a.z)),heading:Math.atan2(-dx,-a.z),
        minHorizontalFov:a.x<6 ? 67:83,
        cup:{...spot(a.x+.377,a.z+.561),y:height+.905},service}};
  }
  return {update,prompt};
}
