import type {Group} from "three";
import type {Pose} from "../../plan";
import type {Encounter} from "../../sidewalks";
import type {City} from "../../scenery";
import {kit} from "../kit";
import {club,regent,local} from "../sites";
import {booths,stage,spot,jukebox,height} from "./plan";
import {salon} from "./architecture";
import {bandstand} from "./bandstand";
import {furniture} from "./lounge";
import {phrase,type Phrase} from "./score";
import {players} from "./players";

function build(city:City){
  const k=kit(regent,regent.levels);
  salon(k);
  const select=furniture(k),keys=bandstand(k),cast=players(city,k.root);
  const beat={value:0},waltz={value:0};
  const root=k.finish(`
    {
      vec3 p=deckPoint;
      vec2 d=vec2(1.49*(p.x-12.41),p.z);
      float stage=smoothstep(10.,11.3,p.x);
      vec3 wash=mix(vec3(.97,.14,.04),vec3(.094,.54,1.),waltz);
      float pools=exp(-.66*dot(d,d))+.72*exp(-1.07*(d.x*d.x+pow(abs(abs(d.y)-2.63),2.)));
      float bars=.5+.5*cos(p.z*2.99+.63*sin(p.y));
      float glow=(.08+.12*beat)*bars*stage;
      float runner=(1.-smoothstep(.03,.095,p.y))*(1.-smoothstep(1.45,1.47,abs(p.z)));
      float trellis=abs(cos(p.z*5.72)+cos(p.x*5.72));
      vec3 carpet=mix(vec3(.12,.009,.031),vec3(.51,.249,.087),.45*(1.-smoothstep(.012,.106,trellis)));
      diffuseColor.rgb=mix(diffuseColor.rgb,carpet,runner);
      vec2 lamp=vec2(mod(p.x+.197,3.347)-1.6735,abs(p.z)-2.017);
      float table=exp(-.95*dot(lamp,lamp));
      float drape=smoothstep(14.32,14.426,p.x)*(.25+.75*pow(abs(sin(p.z*18.06)),2.));
      float varnish=.5+.24*sin(4.5*p.x+.35*sin(51.*p.z));
      float deck=(1.-step(.36,p.y))*smoothstep(11.17,11.18,p.x);
      vec3 timber=mix(vec3(.045,.018,.014),vec3(.177,.063,.026),varnish);
      diffuseColor.rgb=mix(diffuseColor.rgb,timber,.72*deck);
      float lacquer=smoothstep(.1,.8,diffuseColor.g);
      float gold=.5+.5*cos(7.*p.y+2.77*p.z+2.*p.x);
      diffuseColor.rgb*=vec3(.52,.44,.51)*(.69+.31*table+.26*gold*lacquer+.5*pools)*(1.-.66*drape);
      totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.26,.19,.156)+vec3(.87,.669,.39)*(table+.83*pools)
        +wash*(glow*6.+.32*runner)+vec3(.68,.44,.23)*smoothstep(2.5,6.,abs(p.z)));
      totalEmissiveRadiance+=wash*(glow*.19+.065*pools*deck+.027*runner*pow(abs(p.z)/1.5,4.));
    }
  `,{beat,waltz});
  root.name="Regent Grand / Blue Note Room";
  root.rotation.y=0;
  root.position.set(club.entry,0,club.centre);
  function animate(t:number,q?:Phrase){
    beat.value=q ? Math.exp(-4*q.phase):0;
    waltz.value=q?.track??0;
    keys(q);
    cast(t,q);
    select(q ? q.track+1:0);
  }
  return {root,animate};
}

export function jazzRoom(city:City){
  let room:ReturnType<typeof build>|undefined;
  let track:number|undefined,start=0,time=0,music:Phrase|undefined;
  function update(floor?:Group,eye?:Pose,t=0){
    if(t<time)track=undefined;
    time=t;
    if(!floor)room=undefined;
    const here=!!floor && !!eye && Math.abs(eye.height-height)<.47;
    if(!here){
      track=music=undefined;
      if(room)room.root.visible=false;
      return;
    }
    if(!room){
      room=build(city);
      floor.add(room.root);
    }
    room.root.visible=true;
    music=track===undefined ? undefined:phrase(track,t-start);
    room.animate(t,music);
  }
  function prompt(p:Pose):Encounter|undefined{
    if(Math.abs(p.height-height)>.31)return;
    const {u,v}=local(regent,p.x,p.z);
    const x=u-club.entry,z=v-club.centre;
    if(x<.1 || x>stage)return;
    const box=x<3.355 && Math.hypot(x-jukebox.x,z-jukebox.z)<3.291;
    const name="Blue Note Room";
    function request(stoppable:boolean){
      const next=track===undefined ? 0:stoppable && track===1 ? undefined:1-track;
      const title=next===undefined ? undefined:phrase(next,0).name;
      return {line:music ? "Playing: "+music.name:"Choose the first number.",
        action:title ? "Play "+title:"Stop music",use:()=>{
          track=next;
          start=time;
          return title ? title+" / "+(track ? "A waltz in three.":"Swing in four."):"The trio takes a break.";
        }};
    }
    if(box || x>stage-2.27 && Math.abs(z)<2.66){
      const focus=box ? spot(jukebox.x,jukebox.z):spot(stage,0);
      return {...focus,name:name+(box ? " / Jukebox":" / Bandstand"),reply:"",...request(box)};
    }
    for(const a of booths)if(Math.abs(x-a)<1.6 && z< -1.056){
      const stool=spot(a-.916,-2.848);
      const heading=-Math.PI/2+Math.atan2(2.848,12.5-a+.916);
      return {...stool,name,action:"Take a booth",line:"Two covers by the aisle.",reply:"",
        place:{name,stool,heading,pitch:.064,service:()=>request(true),cup:{...spot(a-.295,-2.574),y:height+.965}}};
    }
  }
  return {prompt,update,get music(){return music;}};
}
