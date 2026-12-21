import {Color,type Group} from "three";
import type {Pose} from "../../plan";
import type {Encounter} from "../../sidewalks";
import {kit} from "../kit";
import {atelier,beacon,local} from "../sites";
import {carriesKeys} from "../keys";
import {height,spot,stage,pickup,models,swatches} from "./plan";
import {shell} from "./architecture";
import {displays} from "./samples";

function build(){
  const k=kit(beacon,beacon.levels);
  shell(k);
  const select=displays(k);
  const red={value:0},green={value:0},blue={value:0},angle={value:0};
  const root=k.finish(`
    {
      vec3 p=deckPoint;
      vec2 d=p.xz-vec2(${stage.x},0.);
      float r=length(d);
      vec3 hue=vec3(red,green,blue);
      float edge=exp(-3.1*abs(r-${stage.radius}));
      float deck=1.-step(.2,p.y);
      vec2 a=vec2(cos(angle),sin(angle));
      vec2 tyre=abs(vec2(dot(d,a),dot(d,vec2(-a.y,a.x))))-vec2(1.11,.37);
      float shade=length(max(tyre,0.));
      float pad=1.-smoothstep(3.05,3.16,r);
      float shadow=1.-.91*exp(-3.45*shade*shade)*pad;
      vec3 base=mix(vec3(.052,.084,.141),vec3(.34,.395,.492),pad);
      float sheen=.03+.31*exp(-2.4*abs(abs(p.z)-4.954))+.085*exp(-abs(r-2.16)*4.2);
      base+=vec3(.42,.74,1.)*sheen;
      vec3 stripe=vec3(.047,.14,.33)*exp(-.72*abs(abs(p.z)-6.37));
      float backing=smoothstep(13.75,14.1,p.x);
      float rail=exp(-5.*abs(p.y-.96))+exp(-3.*abs(p.y-3.0));
      diffuseColor.rgb=mix(diffuseColor.rgb,base*shadow,deck);
      totalEmissiveRadiance+=deck*shadow*(base*.53+edge*(hue*.69+vec3(.021,.16,.226)));
      totalEmissiveRadiance+=(1.-deck)*(.44*diffuseColor.rgb+stripe*rail*.83+
        backing*(.045+.09*pow(abs(cos(p.z*3.17)),4.))*hue);
    }
  `,{red,green,blue,angle});
  root.name="Beacon Square / Chroma";
  root.rotation.y=0;
  root.position.set(atelier.entry,0,atelier.centre);
  let last="";
  function update(paint:string,heading:number){
    angle.value=Math.PI/2-heading;
    if(paint===last)return;
    const c=new Color(paint);
    red.value=c.r;green.value=c.g;blue.value=c.b;
    select(paint);
    last=paint;
  }
  return {root,update};
}

export type PaintControls={
  select:(paint:string)=>void;
  change:(index:number)=>void;
  spinning:boolean;
};

export function paintStudio(){
  let room:ReturnType<typeof build>|undefined;
  const car={...spot(stage.x,0),display:models[0],paint:String(swatches[0][1]),floor:height+stage.height,heading:2.01,pickup};
  const controls:PaintControls={
    select(paint){if(swatches.some(s=>s[1]===paint))car.paint=paint;},
    change(index){if(models[index])car.display=models[index];},
    spinning:true,
  };
  function update(floor?:Group,p?:Pose,_time=0,dt=0){
    if(!floor)room=undefined;
    if(!floor || !p || Math.abs(p.height-height)>.47){
      if(room)room.root.visible=false;
      return;
    }
    if(!room){
      room=build();
      floor.add(room.root);
    }
    room.root.visible=true;
    if(controls.spinning && p.z>beacon.z+atelier.entry-12)car.heading=(car.heading+dt*.227)%(2*Math.PI);
    room.update(car.paint,car.heading);
  }
  function next(){
    const i=swatches.findIndex(([,paint])=>paint===car.paint);
    const [name,paint]=swatches[(i+1)%swatches.length];
    controls.select(paint);
    return name;
  }
  function prompt(p:Pose):Encounter|undefined{
    if(Math.abs(p.height-height)>.31)return;
    const {u,v}=local(beacon,p.x,p.z);
    if(u<atelier.entry+.4 || u>atelier.end || Math.abs(v-atelier.centre)>atelier.half)return;
    return {...spot(stage.x,0),name:"Chroma",action:"Next paint",line:"Pick a car and finish.",reply:"",
      use:next,fob:car,atelier:controls};
  }
  function checkOut(kind:string,paint:string){
    if(carriesKeys(car,kind,paint))next();
  }
  return {car,controls,prompt,update,checkOut};
}
