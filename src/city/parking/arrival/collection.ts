import * as T from "three";
import type {Pose} from "../../plan";
import type {Encounter} from "../../sidewalks";
import {sculpture} from "./sculpture";

const works=[
  {title:"The Three Springs",action:"Raise the fountain jets",note:"Three stepped pools, carved from one block of pale stone."},
  {title:"The Sounding Line",action:"Turn the model",note:"A scale model of the schooner that charted Port Alder."},
  {title:"April Snow",action:"Stir the petals",note:"The lanterns mark the first night of cherry blossom season."},
  {title:"Celestial Atlas",action:"Spin the orrery",note:"Follow the six planets around a sun of blown glass."},
];

export const display={u:-5.19,d:13.571,r:1.69};

// Share meshes between lobbies. Only the motion and visitor trigger belong
// to an individual installation, including the two entrances of each hotel.
export function collection() {
  const models=new Map<number,T.Group>();
  function install(room:T.Group,index:number){
    if(!models.has(index))models.set(index,sculpture(index));
    const art=models.get(index)!.clone();
    const moving=art.getObjectByName("Kinetic")!;
    const {title,action,note}=works[index];
    const {u,d,r}=display;
    art.name="Lobby collection / "+title;
    art.position.set(u,0,d);
    room.add(art);
    const x=room.position.x+u,z=room.position.z+room.scale.z*d;
    let start=-Infinity,now=0;
    function update(time:number){
      now=time;
      const progress=Math.min(1,Math.max(0,(now-start)/10));
      const t=T.MathUtils.smoothstep(progress,0,1);
      const sweep=Math.sin(Math.PI*t);
      if(index===1)moving.rotation.y=Math.sin(time*.57)*.066+t*Math.PI*2;
      else if(index===0){
        moving.rotation.y=time*.233+t*Math.PI*2;
        moving.scale.y=1+sweep*(.8+.456*Math.cos(time*7));
        moving.position.y=.51*(1-moving.scale.y);
      }else {
        moving.rotation.y=time*.173+t*Math.PI*4;
        if(index===2)moving.position.y=sweep*.552+.065*Math.sin(time*2);
      }
    }
    function prompt(p:Pose):Encounter|undefined {
      if(Math.abs(p.x-x)>r+1.54 || Math.hypot(p.x-x,p.z-z)>r+1.54)return;
      if(now-start<10)return {x,z,name:title,line:"Lobby collection",action:"Read plaque",reply:note};
      return {x,z,name:title,line:"Lobby collection",action,reply:"",use:()=>{
        start=now;
        return note;
      }};
    }
    return {prompt,update};
  }
  return install;
}
