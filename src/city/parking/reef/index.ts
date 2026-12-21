import type {Group} from "three";
import type {Pose} from "../../plan";
import type {Encounter} from "../../sidewalks";
import {quay,reef,floorY,local,worldPoint} from "../sites";
import {kit} from "../kit";
import {galleryName,stations} from "./plan";
import {acrylic,tunnel} from "./tunnel";
import {garden} from "./garden";
import {shoals,currents} from "./shoals";

function passage(){
  const k=kit(quay,quay.levels);
  tunnel(k);
  const sea={clock:{value:0},dusk:{value:0}};
  const root=k.finish(`
    {
      vec2 p=deckPoint.xz;
      float grain=sin(127.4*p.x+.419*sin(p.y*8.)+sin(p.y*4.+13.*p.x));
      float rim=exp(-3.37*abs(abs(p.y)-1.54));
      float arch=.37+.63*pow(.5+.5*cos(2.*p.x),7.);
      vec2 uv=p*4.;
      uv+=.92*cos(uv.yx+.38*tide)+sin(.78*uv.yx+.51*tide);
      float caustic=1.-smoothstep(.01,.215,abs(sin(uv.x)+cos(uv.y)));
      float mask=1.-smoothstep(.03,.26,deckPoint.y);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.39,.62,.76)*(.95+.13*grain),mask)*mix(1.,.29,night);
      totalEmissiveRadiance+=mix(vec3(.074,.53,.68),vec3(.17,.074,.68),night)*mask*
        (.094*caustic+rim*arch*.82+.096*arch);
    }
  `,{tide:sea.clock,night:sea.dusk});
  root.position.set(reef.entry,0,reef.centre);
  root.rotation.y=0;
  root.name=galleryName;
  acrylic(root);
  garden(root,sea);
  const fish=shoals(root,sea),bubbles=currents(root);
  function animate(t:number,night:boolean,meal:number,dt:number){
    sea.clock.value=t;
    sea.dusk.value+=((night ? 1:0)-sea.dusk.value)*(1-Math.exp(-dt*2));
    fish(t,meal);
    bubbles(t,meal);
  }
  return {root,animate};
}

const height=floorY(quay,quay.levels);
export function aquarium() {
  let gallery:ReturnType<typeof passage>|undefined;
  let night=false,time=0,feedUntil=0;
  function update(floor:Group|undefined,p:Pose|undefined,t:number,dt:number){
    time=t;
    if(!floor){gallery=undefined;return;}
    const here=!!p && Math.abs(p.height-height)<.56;
    if(!here && !gallery)return;
    if(!gallery){
      gallery=passage();
      floor.add(gallery.root);
    }
    gallery.root.visible=here;
    if(here)gallery.animate(t,night,Math.max(0,feedUntil-time),dt);
  }
  function prompt(p:Pose):Encounter|undefined{
    if(Math.abs(p.height-height)>.32)return;
    const {u,v}=local(quay,p.x,p.z);
    for(const [i,station] of stations.entries()){
      const x=station.x+reef.entry,z=station.z+reef.centre;
      if(Math.hypot(u-x,v-z)>1.973)continue;
      const point={...worldPoint(quay,x,z),name:"Alder Reef / "+station.title,line:station.line};
      if(i===0){
        if(feedUntil>time)return {...point,action:"Watch shoal",reply:"The butterflyfish are gathering at the glass."};
        return {...point,action:station.action,reply:"",use:()=>{
          feedUntil=time+14;
          return "Plankton released. Watch the shoal ahead.";
        }};
      }
      return {...point,action:night ? "Day dive":station.action,reply:"",use:()=>{
        night=!night;
        return night ? "Blue light reveals the fluorescent reef.":"Sunlight returns to the lagoon.";
      }};
    }
  }
  return {update,prompt};
}
