import * as T from "three";
import type {Pose} from "../../plan";
import type {Encounter} from "../../sidewalks";
import {instances} from "../../harbor/model";
import {kit} from "../kit";
import {tidewater,local,abyss} from "../sites";
import {height,seats,chair,consoleX,spot} from "./plan";
import {salon} from "./salon";
import {channel} from "./channel";
import {channels,type Listening} from "./sound";

const finish=`
  {
    vec3 p=deckPoint;
    float edge=abs(p.z);
    float rim=exp(-.69*abs(edge-6.76));
    float window=smoothstep(6.,14.,p.x);
    float pool=exp(-.158*dot(p.xz-vec2(5.,0.),p.xz-vec2(5.,0.)));
    float tide=sin(p.z*4.+p.x*3.+cos(p.x*4.-clock)+sin(p.z*2.5+clock));
    float beam=pow(.5+.5*cos(p.x*4.+sin(4.*p.z+clock)+tide),7.);
    float grain=sin(p.z*117.+p.x*81.+sin(p.y*12.)+cos(p.y*13.+p.z*59.));
    diffuseColor.rgb*=.88+.06*grain;
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.58,.24)*(.33+rim+pool);
    totalEmissiveRadiance+=vec3(.008,.31,.42)*(.162+.27*beam)*window;
  }
`;

function build(){
  const k=kit(tidewater,tidewater.levels),clock={value:0};
  salon(k);
  const root=k.finish(finish,{clock});
  root.name="Tidewater / Orca lounge";
  root.position.set(abyss.entry,0,abyss.centre);
  root.rotation.y=0;
  const ocean=channel(root,clock);
  const count=53;
  const trace=instances(root,new T.BoxGeometry(.009,1,.009),count*seats.length,new T.MeshBasicMaterial());
  trace.name="Hydrophone / Oscilloscopes";
  const o=new T.Matrix4();
  trace.frustumCulled=false;
  let tuned=channels.length-1,beat=0,cycle=0;
  function service(){
    const next=(tuned+1)%channels.length;
    const line=tuned===channels.length-1 ? "Select a hydrophone channel":"Listening / "+channels[tuned].name;
    return {line,action:channels[next].name,use(){
      tuned=next;
      beat=0;
      cycle++;
      return tuned===channels.length-1 ? "Hydrophone off":"Tuned to "+channels[tuned].name;
    }};
  }
  function tick(t:number,dt:number,distance:number):Listening|undefined {
    ocean(t);
    const {period,color}=channels[tuned];
    beat+=dt;
    if(beat>period){cycle++;beat-=period;}
    const on=tuned!==channels.length-1,ink=new T.Color(color);
    for(let i=0;i<count;i++){
      const a=i/(count-1);
      const w=beat*8-a*11;
      const wave=tuned===0 ? Math.sin(2.1*w)*Math.cos(w*3.9):
        tuned===1 ? Math.sin(w+Math.sin(2*w)):.84*Math.sin(w*3.3);
      const h=on ? wave*.094*Math.sin(Math.PI*a):0;
      for(const [j,z] of seats.entries()){
        const n=count*j+i;
        o.makeScale(1,.008+Math.abs(h),1).setPosition(consoleX-.168,.994+h*.5,z+.691*(a-.5));
        trace.setMatrixAt(n,o);
        trace.setColorAt(n,ink);
      }
    }
    trace.instanceMatrix.needsUpdate=trace.instanceColor!.needsUpdate=true;
    if(on && distance<6.68)return {cycle,channel:tuned,gain:Math.min(1,(6.68-distance)/4)};
  }
  return {root,service,tick};
}

export function orcaLounge(){
  let room:ReturnType<typeof build>|undefined;
  let listening:Listening|undefined;
  function update(floor:T.Group|undefined,p:Pose|undefined,t:number,dt:number){
    listening=undefined;
    if(!floor)room=undefined;
    if(!floor || !p || Math.abs(p.height-height)>.43){
      if(room)room.root.visible=false;
      return;
    }
    if(!room){
      room=build();
      floor.add(room.root);
    }
    room.root.visible=true;
    const {u,v}=local(tidewater,p.x,p.z);
    const distance=Math.hypot(u-abyss.entry-chair,Math.max(0,Math.abs(v-abyss.centre)-seats[2]));
    listening=room.tick(t,dt,distance);
  }
  function prompt(p:Pose):Encounter|undefined {
    if(!room || Math.abs(p.height-height)>.34)return;
    const {u,v}=local(tidewater,p.x,p.z);
    const x=u-abyss.entry,z=v-abyss.centre;
    if(x<chair-1.78 || x>consoleX+.28)return;
    const i=seats.findIndex(d=>Math.abs(d-z)<1.561);
    if(i<0)return;
    const stool=spot(chair,seats[i]);
    const name="Tidewater / Hydrophone 0"+(i+1);
    return {...stool,name,line:"Tune in to the channel",action:"Listen to pod",reply:"",
      place:{stool,name,pitch:.027,heading:abyss.heading,minHorizontalFov:73,
        cup:{...spot(consoleX-.2,seats[i]-.766),y:height+.924},service:room.service}};
  }
  return {update,prompt,get hydrophone(){return listening;}};
}
