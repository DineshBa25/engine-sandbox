import type {Group} from "three";
import type {Pose} from "../../plan";
import type {Encounter} from "../../sidewalks";
import {circuit,villa} from "../sites";
import {kit} from "../kit";
import {trophyHall} from "./hall";
import {timeTrial} from "./race";
import {miniature} from "./circuit";
import {height,point,seat} from "./plan";

function room(){
  const k=kit(villa,1),trial=timeTrial();
  trophyHall(k);
  const animate=miniature(k,trial);
  const root=k.finish(`
    {
      vec3 p=deckPoint;
      float panel=smoothstep(10.,12.,p.x);
      float rim=smoothstep(3.9,5.1,abs(p.z));
      float pool=exp(-.21*dot(p.xz-vec2(6.17,0.),p.xz-vec2(6.17,0.)));
      float stripe=exp(-4.6*abs(abs(p.z)-2.32));
      totalEmissiveRadiance+=diffuseColor.rgb*(vec3(1.,.69,.31)*(.29+.56*panel+.54*rim)
        +vec3(.67,.8,1.)*1.122*pool)+vec3(.227,.174,.11)*stripe*step(p.y,.06);
    }
  `);
  root.name="Glasshouse / Hillclimb Club";
  root.position.set(circuit.entry,0,circuit.centre);
  animate();
  return {root,trial,animate};
}

export function hillclimbClub(){
  let club:ReturnType<typeof room>|undefined;
  const stool=point(seat,0);
  function update(floor:Group|undefined,p:Pose|undefined,_t:number,dt:number){
    if(!floor)club=undefined;
    if(!floor || !p || Math.abs(p.height-height)>.38)return;
    if(!club){
      club=room();
      floor.add(club.root);
    }
    // Leaving the controls pauses the current trial, including its clock.
    if(club.trial.race.running && Math.hypot(p.x-stool.x,p.z-stool.z)<.082){
      club.trial.advance(dt);
      club.animate();
    }
  }
  function prompt(p:Pose):Encounter|undefined{
    if(!club || Math.abs(p.height-height)>.327 || Math.hypot(p.x-stool.x,p.z-stool.z)>1.719)return;
    const name="Glasshouse / Hillclimb Club";
    return {...stool,name,action:"Race seat",reply:"",line:"Two laps on the miniature circuit",
      place:{stool,name,race:true,heading:Math.PI,pitch:-.358,service:club.trial.service,
        cup:{...point(5.15,-1.784),y:height+.949}}};
  }
  return {update,prompt};
}
