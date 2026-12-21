import type {Pose} from "../../plan";
import type {Encounter} from "../../sidewalks";
import {kit} from "../kit";
import {spaLevel,spaCentre,villa} from "../sites";
import {tides,heater,lightPanel,spaPoint} from "./plan";
import {sanctuary} from "./sanctuary";
import {plunge} from "./water";
import {sauna} from "./sauna";
import {fitness} from "./fitness";
import {lanternCar} from "../arrival/car";
import {spaFace} from "../cabPlan";

export function wellness(){
  const k=kit(villa,spaLevel);
  const mural=sanctuary(k);
  const cabin=lanternCar(k.root,"#246965","#663828",2,2,true);
  cabin.root.position.z=spaFace;
  const surface=plunge(k,mural),steam=sauna(k),belts=fitness(k);
  const root=k.finish(`
    {
      vec3 p=deckPoint;
      float wood=step(diffuseColor.b*1.45,diffuseColor.r);
      float sauna=1.-smoothstep(-7.86,-7.32,p.x);
      float glow=exp(-1.71*max(0.,abs(p.x)-2.84))*smoothstep(.21,1.45,p.y);
      float walls=smoothstep(6.3,7.47,abs(p.x))*(1.-smoothstep(7.6,8.9,abs(p.x)));
      float edge=1.-smoothstep(0.,.77,abs(abs(p.x)-3.02));
      float deck=1.-smoothstep(.11,.48,p.y);
      vec3 tint=mix(vec3(.76,.76,.69),vec3(.89,.68,.48),sauna);
      diffuseColor.rgb*=tint*(.95+.06*wood*sin(p.y*145.+sin(p.z*4.+p.x)*3.9));
      diffuseColor.rgb*=1.-deck*(.27*walls+.23*edge);
      totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.09,.65,.54)*glow+vec3(1.,.71,.45)*.45*walls);
    }
  `);
  root.name="Glasshouse / thermal suite";
  root.position.x=spaCentre.x;root.position.z=spaCentre.z;
  let power=0,run=0;
  const controls=[
    {...spaPoint(tides.x,tides.z),name:"Mineral bath",line:"Underwater lighting",on:true,off:"Lights on",stop:"Lights off"},
    {...spaPoint(heater.x,heater.z),name:"Cedar sauna",line:"Eucalyptus over heated stones",on:false,off:"Start steam",stop:"Stop steam"},
    {...spaPoint(lightPanel.x,lightPanel.z),name:"Fitness / cardio",line:"Treadmill controls",on:false,off:"Start belts",stop:"Stop belts"},
  ];
  function prompt(p:Pose):Encounter|undefined {
    const button=controls.find(c=>Math.hypot(c.x-p.x,c.z-p.z)<1.446);
    if(!button)return;
    const {name,x,z,line,on}=button;
    return {name,x,z,line,action:on ? button.stop:button.off,reply:"",use:()=>{
      button.on=!button.on;
      return line+(button.on ? " / On":" / Off");
    }};
  }
  function update(time:number,dt:number,p:Pose){
    cabin.update(true,p.x-spaCentre.x,p.z-spaCentre.z-spaFace,dt);
    surface.clock.value=time;
    const t=1-Math.exp(-4*dt);
    surface.lamps.value+=t*(+controls[0].on-surface.lamps.value);
    power+=t*(+controls[1].on-power);
    steam(time,power);
    run+=t*(+controls[2].on-run);
    belts.position.x=-((dt*run*.969-belts.position.x)%.093);
  }
  function blocked(x:number,z:number,r:number){
    const u=x-spaCentre.x,d=z-spaCentre.z-spaFace;
    return d>-.181-r && Math.abs(u)<1.842+r && cabin.blocked(u,d,r);
  }
  return {root,update,prompt,blocked};
}
