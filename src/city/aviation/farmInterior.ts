import * as T from "three";
import {model} from "../harbor/model";
import type {Encounter} from "../sidewalks";
import type {Pose,obstacles} from "../plan";
import type {Lighting} from "../lighting";
import {surface} from "./bayPavement";
import {homesteads,type Homestead,downstairs,upstairs} from "./farmGround";
import {CityLayer} from "../cityLayer";
import {finishAt} from "./farmhouse";
import {farmFinishes} from "./farmFinishes";
import {farmGlass} from "./farmGlass";
import {orchardGlass} from "./orchardGlass";
import {envelope,hinge,panelDoor,type Barrier} from "./farmWalls";
import {deskX,furnish} from "./farmRooms";
import {roomFinish} from "./farmLighting";
import {brewer} from "./farmKitchen";
import type {FarmDetail} from "./farmDetail";

type Walker=Pick<Pose,"x"|"z"|"height">;
type Cottage={h:Homestead;angle:number;open:boolean;lit:boolean;fire:boolean};
function swingBlocked(angle:number,u:number,v:number,r:number){
  const x=u-hinge.x,z=v-hinge.z,cs=Math.cos(angle),sn=Math.sin(angle);
  const along=x*cs+z*sn;
  return Math.abs(z*cs-x*sn)<r+.061 && along> -r && along<hinge.length+r;
}

function activity(state:Cottage,p:Walker):Encounter|undefined{
  const {h}=state;
  const x=p.x-h.x,z=(p.z-h.z)*h.side;
  const pt=(a:number,d:number)=>({x:h.x+a,z:h.z+d*h.side});
  const at=(a:number,d:number,r:number)=>Math.hypot(x-a,z-d)<r;
  const name=h===homesteads[0] ? "Orchard Farm":"South Inlet";
  const seat=(a:number,d:number,heading:number,title:string,action:string,dx:number,dz:number,y:number):Encounter=>{
    const stool=pt(a,d);
    return {...stool,name,line:title,action,reply:"",
      place:{name:title,stool,heading:heading*h.side,pitch:-.163,picnic:true,
        cup:{...pt(dx,dz),y:h.level+y}}};
  };
  if(Math.abs(p.height-h.level-upstairs)<.061){
    if(at(deskX,-3.14,1.52))return seat(deskX,-3.14,Math.PI/2,"Window desk","Sit at desk",deskX+.368,-3.92,4.309);
    return;
  }
  if(Math.abs(p.height-h.level-downstairs)>.062)return;
  if(Math.abs(x)<1.387 && z>=-7.23 && z< -2.683){
    const inSwing=z>hinge.z-.37 && z<hinge.z+hinge.length+.37 && x<.99 && x> -1.025;
    if(!state.open || !inSwing){
      return {...pt(0,hinge.z),name,line:"Front door",reply:"",
        action:state.open ? "Close door":"Open door",use:()=>{
          state.open=!state.open;
          return state.open ? "Welcome in.":"Door closed.";
        }};
    }
  }
  if(at(-1.26,-2.03,1.28) && x> -1.35){
    return {...pt(-1.26,-2.03),name,line:"Hall switch",reply:"",action:state.lit ? "Lights off":"Lights on",
      use:()=>{state.lit=!state.lit;return state.lit ? "Lamps on.":"Lamps off.";}};
  }
  if(at(brewer.x,brewer.z,1.606)){
    return {...pt(brewer.x,brewer.z),name,line:"Grinder and espresso machine",cafe:"house",
      action:"Brew coffee",reply:"Fresh house roast."};
  }
  if(at(4.94,3.901,1.775)){
    return {...pt(4.94,3.9),name,line:"Parlor stove",action:state.fire ? "Put out fire":"Light fire",
      reply:"",use:()=>{state.fire=!state.fire;return state.fire ? "The fire catches.":"Fire out.";}};
  }
  if(at(4.69,-.29,1.476) && z>.21)
    return seat(4.69,-.19,-Math.PI/2,"By the fire","Sit on sofa",4.43,1.55,1.149);
  if(at(-3.71,-.14,1.427))
    return seat(-3.71,-.14,0,"Dining table","Sit at table",-4.215,.087,1.425);
}

// The eight plots are hundreds of metres apart. One room set and
// one hinged pivot serve the nearest plot. State belongs to
// each address, independent of which way the house faces.
export function farmInterior(root:T.Group,light:Lighting,solids:ReturnType<typeof obstacles>,detail?:FarmDetail){
  const room=new CityLayer(),pivot=new T.Group();
  room.name="South Inlet / occupied rooms";
  root.add(room);room.add(pivot);
  pivot.name="Farmhouse front door";
  pivot.position.set(hinge.x,0,hinge.z);
  const plain=surface(pivot,panelDoor()),orchard=surface(pivot,panelDoor(true));
  farmFinishes(plain,light,pivot.matrix);
  farmFinishes(orchard,light,pivot.matrix);
  const pane=farmGlass(light);
  const doorGlass=new T.Mesh(new T.BoxGeometry(.979,1.102,.012),pane);
  doorGlass.position.set(hinge.length*.5,2.175,0);
  plain.add(doorGlass);
  const walls=model(),glass=model(),blocks:Barrier[]=[];
  let built=false;
  const stop=(...s:Barrier)=>blocks.push(s);
  const shells=new Map<string,{near:T.Mesh;far:T.Mesh}>();
  const plots=homesteads.map(h=>{
    const palette=finishAt(h.x,h.z);
    let shell=shells.get(palette[0]);
    if(!shell){
      const structure=envelope(palette,false,built ? undefined:walls,built ? undefined:glass,built ? undefined:stop);
      built=true;
      const near=surface(room,structure),far=surface(new T.Group(),envelope(palette,true));
      farmFinishes(near,light,"fixed");farmFinishes(far,light,"fixed");
      shell={near,far};shells.set(palette[0],shell);
    }
    const far=shell.far.clone();
    far.position.set(h.x,h.level,h.z);
    far.scale.z=h.side;
    far.name="South Inlet / farmhouse facade";
    root.add(far);
    return {h,far,near:shell.near,angle:0,lit:true,open:false,fire:false};
  });
  room.add(new T.Mesh(glass.finish(),pane));
  furnish(walls,stop);
  const finish=roomFinish(walls,light);
  orchard.add(orchardGlass(light,finish.power));
  finish.mesh.name="Farmhouse / walls and furnishings";
  room.add(finish.mesh);
  detail?.(finish.mesh,room);
  for(const state of plots){
    const {h}=state;
    for(const [x,z,l,w,bottom,top] of blocks){
      solids.add(h.x+x,h.z+z*h.side,l,w,h.level+top,h.level+bottom);
    }
    solids.add(h.x,h.z+h.side*(hinge.z+.68),1.61,1.63,h.level+2.96,h.level+.51,
      (x,z,r)=>swingBlocked(state.angle,x-h.x,(z-h.z)*h.side,r));
  }
  let last=0;
  return (x:number,z:number,seconds:number,p?:Walker)=>{
    const step=Math.min(.18,Math.max(0,seconds-last))*2.8;
    last=seconds;
    let active:typeof plots[number]|undefined;
    for(const state of plots){
      const {h}=state;
      const near=(x-h.x)**2+(z-h.z)**2<72**2;
      state.far.visible=!near;
      if(near)active=state;
    }
    room.visible=!!active;
    if(!active)return;
    const {h}=active;
    orchard.visible=h===homesteads[0];
    plain.visible=!orchard.visible;
    for(const shell of shells.values())shell.near.visible=shell.near===active.near;
    room.position.set(h.x,h.level,h.z);
    room.scale.z=h.side;
    const next=T.MathUtils.clamp(active.angle+(active.open ? step:-step),0,Math.PI/2);
    if(!p || !swingBlocked(next,p.x-h.x,(p.z-h.z)*h.side,.294))active.angle=next;
    pivot.rotation.y=-active.angle;
    finish.clock.value=seconds;
    finish.fire.value=Number(active.fire);
    finish.power.value=Number(active.lit);
    if(p && Math.abs(p.x-h.x)<7.25 && Math.abs(p.z-h.z)<9.8)return activity(active,p);
  };
}
