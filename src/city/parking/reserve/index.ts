import type {Group} from "three";
import type {Pose} from "../../plan";
import type {Encounter} from "../../sidewalks";
import {exchange,floorY,local,vault,worldPoint} from "../sites";
import {iris,stones,lockName,passage} from "./plan";
import {positionLock} from "./portal";
import {salon} from "./salon";

const height=floorY(exchange,exchange.levels);
export function reserve(){
  let open=false,travel=0,spin=0,active=true;
  let gallery:ReturnType<typeof salon>|undefined;
  const turn=stones.map(()=>0),angle=turn.slice();
  const at=(x:number,z:number)=>worldPoint(exchange,x+vault.entry,z+vault.centre);
  const here=(p:Pose)=>Math.abs(p.height-height)<.29;
  function update(floor:Group|undefined,p:Pose|undefined,time:number,dt:number){
    if(!floor) {
      gallery=undefined;
      travel=0;open=false;
      return;
    }
    if(!p)return;
    const lock=floor.getObjectByName(lockName) as Group;
    const {u,v}=local(exchange,p.x,p.z);
    const inside=here(p) && u>vault.entry+.521;
    const occupied=here(p) && Math.abs(u-vault.entry-.5)<1.686 && Math.abs(v-vault.centre)<1.767;
    const target=open || (occupied && travel>0);
    travel=Math.min(1,Math.max(0,travel+dt*(target ? .437:-.446)));
    positionLock(lock,travel);
    if((travel>0 || inside) && !gallery){
      gallery=salon();
      floor.add(gallery.root);
    }
    if(!gallery)return;
    gallery.root.visible=travel>0 || inside;
    if(!gallery.root.visible)return;
    if(active)spin+=dt*.393;
    turn.forEach((target,i)=>angle[i]=Math.min(target,angle[i]+dt*1.33));
    gallery.animate(time,spin,angle);
  }
  function blocked(x:number,z:number,y:number,r:number){
    if(Math.abs(y-height)>.41 || travel>.96)return false;
    const {u,v}=local(exchange,x,z);
    return Math.abs(u-vault.entry-.452)<.739+r && Math.abs(v-vault.centre)<passage+r;
  }
  function prompt(p:Pose):Encounter|undefined{
    if(!here(p))return;
    const {u,v}=local(exchange,p.x,p.z),x=u-vault.entry,z=v-vault.centre;
    if(x>=-3.11 && x<2.761 && Math.abs(z)<2.107) {
      return {...at(0,0),name:"Alder Reserve / B9",line:"The 1928 jewel room",
        action:open ? "Close vault":"Open vault",reply:"",use:()=>{
          open=!open;
          return open ? "The wheel turns and the steel door rolls aside.":"Door closes when the passage is clear.";
        }};
    }
    if(x<0)return;
    for(const [i,g] of stones.entries()){
      if(Math.hypot(x-g.x,z-g.z)>2.106)continue;
      return {...at(g.x,g.z),name:g.name,line:g.cut,action:"Turn gem",reply:"",use:()=>{
        turn[i]+=Math.PI*.493;
        return g.origin;
      }};
    }
    if(Math.hypot(x-iris.x,z)<3.291) {
      return {...at(iris.x,0),name:"The Iris / North Star",line:"Three brass rings around a tourmaline.",
        action:active ? "Stop orbits":"Start orbits",reply:"",use:()=>{
          active=!active;
          return active ? "The rings are turning.":"The mechanism is still.";
        }};
    }
  }
  return {update,blocked,prompt};
}
