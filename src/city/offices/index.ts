import type {City} from "../scenery";
import type {Pose} from "../plan";
import type {Encounter} from "../sidewalks";
import {lanternCar} from "../parking/arrival/car";
import {inLanding,lobbyFace} from "../parking/cabPlan";
import {interiorKit,palettes} from "../hotels/kit";
import {type Tower,landing,depth,inside,studios,subjects,point,upFace} from "./plan";
import {shell} from "./shell";
import {workplace} from "./workplace";
import {showpiece} from "./showpiece";
import {presentations} from "./briefing";
import {team} from "./team";

function studio(city:City,style:number){
  const surfaces:{x:number;z:number;l:number;w:number}[]=[];
  const colors=[palettes.amber,palettes.sea,palettes.rose,palettes.cloud][style];
  const k=interiorKit(city,studios[style],colors,(x,z,l,w)=>surfaces.push({x,z,l:l*.5,w:w*.5}));
  const {room}=k;
  room.name="Sky office / "+studios[style];
  shell(k,style);
  const lift=lanternCar(room,colors.velvet,colors.wood,1,1);
  lift.root.position.set(0,.063,upFace);
  workplace(k);
  const review=presentations(k,style);
  const staff=team(city,room,style);
  const rotate=showpiece(k,style);
  k.finish();
  function blocked(x:number,z:number,r:number){
    if(Math.abs(x)>15.79-r || z<.177+r || z>depth-.2-r)return true;
    if(Math.abs(x)<1.843+r && Math.abs(z-upFace-.648)<.827+r && lift.blocked(x,z-upFace,r))return true;
    return surfaces.some(a=>Math.abs(x-a.x)<a.l+r && Math.abs(z-a.z)<a.w+r);
  }
  return {room,lift,blocked,rotate,review,staff};
}

export function offices(city:City){
  const towers:Tower[]=[];
  const floors=new Map<number,ReturnType<typeof studio>>();
  const exhibits=new Map<Tower,{angle:number;playing:boolean}>();
  let active:Tower|undefined,room:ReturnType<typeof studio>|undefined;

  // Borrow one furnished interior per tenant rather than constructing a
  // furniture batch and a set of dynamic meshes for every downtown address.
  function add(o:Tower){
    towers.push(o);
    city.solids.add(o.x,o.face-o.side*depth/2,o.half*2,depth,o.floor+5.23,o.floor-.05,(x,z,r)=>{
      if(r>.61 || active!==o || !room)return true;
      return room.blocked((o.x-x)*o.side,(o.face-z)*o.side,r);
    });
  }
  function at(x:number,z:number,y:number){
    if(y<30)return;
    return towers.find(o=>inside(o,x,z,y));
  }
  function update(x:number,z:number,y:number,dt:number){
    const next=at(x,z,y);
    if(next!==active){
      if(room){
        room.lift.update(false,40,40,2);
        room.room.visible=false;
        room=undefined;
      }
      active=next;
      if(next){
        if(!floors.has(next.style))floors.set(next.style,studio(city,next.style));
        room=floors.get(next.style)!;
        room.room.position.set(next.x,next.floor,next.face);
        room.room.rotation.y=next.side<0 ? 0:Math.PI;
        room.review.open(next);
        room.room.visible=true;
      }
    }
    if(!active || !room)return;
    room.lift.update(true,(active.x-x)*active.side,(active.face-z)*active.side-upFace,dt);
    room.staff(dt);
    const exhibit=exhibits.get(active);
    if(exhibit?.playing)exhibit.angle+=dt*.43;
    room.rotate(exhibit?.angle??0);
  }
  function encounter(p:Pose):Encounter|undefined{
    const above=p.height>30;
    if(above && !active || !above && Math.abs(p.height)>.32)return;
    const o=above ? active:towers.find(a=>Math.abs(p.x-a.x)<1.75 && Math.abs((a.face-p.z)*a.side-lobbyFace)<3.09);
    if(!o || above && !inside(o,p.x,p.z,p.height))return;
    const u=(o.x-p.x)*o.side,d=(o.face-p.z)*o.side;
    const car=landing(o,above),v=d-(above ? upFace:lobbyFace);
    const name=studios[o.style];
    if(inLanding(u,v) || Math.hypot(u,v+1.234)<1.601){
      const target=above ? "Street lobby":name;
      return {...car,name,line:above ? "Express lift":subjects[o.style]+" / "+Math.round(o.floor)+" m",
        hotelLift:true,action:"Lift to "+target,reply:"",use:()=>{
          Object.assign(p,landing(o,!above));
          update(p.x,p.z,p.height,0);
          return above ? "Street lobby":name+" / "+subjects[o.style]+" on display";
        }};
    }
    if(!above || !room)return;
    if(Math.hypot(u,d-14.5)<3.26){
      const exhibit=exhibits.get(o)??{angle:0,playing:false};
      return {...point(o,0,14.5),name,line:subjects[o.style],action:exhibit.playing ? "Pause exhibit":"Rotate exhibit",
        reply:"",use:()=>{
          exhibit.playing=!exhibit.playing;
          exhibits.set(o,exhibit);
          return subjects[o.style]+(exhibit.playing ? " / Turntable on":" / Paused");
        }};
    }
    return room.review.seat(o,u,d);
  }
  return {add,update,at,encounter};
}
