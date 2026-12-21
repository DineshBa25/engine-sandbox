import type {Group} from "three";
import type {Pose} from "../../plan";
import type {Encounter} from "../../sidewalks";
import {kit} from "../kit";
import {local,rialto,alley} from "../sites";
import {lanes,height,spot,seat} from "./plan";
import {hall} from "./hall";
import {machines} from "./machines";

function build(){
  const k=kit(rialto,rialto.levels);
  hall(k);
  const bowling=machines(k);
  const root=k.finish(`
    {
      vec2 uv=deckPoint.xz;
      float strip=abs(mod(uv.y+1.96,3.92)-1.96);
      float runner=1.-smoothstep(.887,.938,strip);
      float rail=exp(-5.*abs(strip-1.19));
      vec3 hue=uv.y<-1.96 ? vec3(1.,.11,.18):uv.y>1.96 ? vec3(.95,.45,.065):vec3(.07,.82,.81);
      float grain=sin(493.*uv.y+1.69*sin(9.*uv.y+.68*uv.x)+.87*sin(4.*uv.x));
      float beam=pow(.5+.5*cos(uv.x*5.6),3.);
      if(deckPoint.y<.178 && uv.x>4.8){
        diffuseColor.rgb*=(.81+.06*grain)*(1.-.44*smoothstep(12.12,12.45,uv.x));
        totalEmissiveRadiance+=hue*((.273+.214*beam)*rail+.044*runner);
      } else if(deckPoint.y<.03) {
        float grid=abs(fract(1.34*uv.x+abs(fract(1.6*uv.y)-.5))-.5);
        float carpet=smoothstep(.04,.09,grid);
        float shadow=smoothstep(.48,1.05,length(vec2(uv.x-3.29,strip)));
        diffuseColor.rgb*=shadow;
        totalEmissiveRadiance+=hue*shadow*(.025+.144*(1.-carpet));
      }
      totalEmissiveRadiance+=hue*.087*pow(.5+.5*cos(uv.x*1.67),2.);
    }
  `);
  root.position.set(alley.entry,0,alley.centre);
  root.rotation.y=0;
  root.name="Rialto / Duckpin";
  return {root,...bowling};
}

export function bowling(){
  let room:ReturnType<typeof build>|undefined;
  function update(floor:Group|undefined,p:Pose|undefined,_t:number,dt:number){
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
    room.update(dt);
  }
  function prompt(p:Pose):Encounter|undefined{
    if(!room || Math.abs(p.height-height)>.31)return;
    const {u,v}=local(rialto,p.x,p.z);
    const x=u-alley.entry,z=v-alley.centre;
    const i=lanes.findIndex(d=>Math.hypot(x-seat,z-d)<1.967);
    if(i<0)return;
    const name="Lane 0"+(i+1)+" / "+["Easy","Medium","Fast"][i];
    const stool=spot(seat,lanes[i]);
    return {...stool,name,line:"Three racks / Three rolls each",action:"Play duckpin",reply:"",
      place:{stool,name,pitch:-.33,heading:-Math.PI/2,minHorizontalFov:49,
        service:room.games[i].service,cup:{...spot(3.98,lanes[i]+1.186),y:height+.73}}};
  }
  return {update,prompt,get sound(){return room?.root.visible ? room.sound:undefined;}};
}
