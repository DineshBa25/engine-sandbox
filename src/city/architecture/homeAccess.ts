import type {Address} from "../inside/addresses";
import type {Pose} from "../plan";
import {roadBodies,type RoadModel} from "../fleet/specs";
import {bodyOffset} from "../parked";

export type Entrance={
  x:number;z:number;side:number;garage:boolean;
  open:boolean;travel:number;draw:((t:number)=>void)[];
  set:(open:boolean)=>void;
};
export type HomeAction={title:string;blocked?:boolean;use:()=>void};
export type GarageAction=HomeAction & {address:string};

// One state per opening, not per panel. Only doors in motion write instance
// transforms. The safety beam includes the Sierra's offset rear bumper.
export function obstructed(e:Entrance,driver:Pose,kind:RoadModel,walker?:Pose){
  const half=e.garage ? 2.34:.82;
  if(walker && walker.height<2.85 && Math.abs(walker.x-e.x)<half+.29 && Math.abs(walker.z-e.z)<.47)return true;
  if(driver.height>2.85)return false;
  const c=Math.cos(driver.heading),s=Math.sin(driver.heading),size=roadBodies[kind];
  const dx=driver.x+c*bodyOffset(kind)-e.x,dz=driver.z+s*bodyOffset(kind)-e.z;
  const l=size.length/2+.16,w=size.width/2+.13;
  return Math.abs(dx)<half+l*Math.abs(c)+w*Math.abs(s) &&
    Math.abs(dz)<.15+l*Math.abs(s)+w*Math.abs(c) &&
    Math.abs(dx*c+dz*s)<l+half*Math.abs(c)+.15 &&
    Math.abs(dz*c-dx*s)<w+half*Math.abs(s)+.15;
}

export function homeAccess(){
  const moving=new Set<Entrance>();
  const bays=new Map<number,Address[]>();
  const gates=new Map<number,Entrance[]>();
  const key=(x:number,z:number)=>Math.floor(x/32)*1024+Math.floor(z/32);
  function opening(x:number,z:number,side:number,garage:boolean){
    const e:Entrance={
      x,z,side,garage,open:false,travel:0,draw:[],
      set(open){if(e.open!==open){e.open=open;moving.add(e);}},
    };
    return e;
  }
  function gate(x:number,z:number,side:number){
    const e=opening(x,z,side,false);
    const id=key(x,z);
    if(!gates.has(id))gates.set(id,[]);
    gates.get(id)!.push(e);
    return e;
  }
  function gateAction(p:Pose):HomeAction|undefined{
    if(p.height>2.4 || p.height<-.5)return;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const batch=gates.get(key(p.x+i*32,p.z+j*32));
      if(!batch)continue;
      for(const e of batch){
        const dx=Math.abs(p.x-e.x),dz=Math.abs(p.z-e.z);
        if(dx>1.68 || dz>2.1)continue;
        const blocked=e.open && dx<1.11 && dz<.47;
        return {title:blocked ? "Clear gate":e.open ? "Close garden gate":"Open garden gate",blocked,
          use(){if(!blocked)e.set(!e.open);}};
      }
    }
  }
  function register(a:Address,side:number){
    const garage=a.levels[0].use==="garage";
    const e=opening(a.x,a.z+side*(garage ? 4.04:7.56),side,garage);
    a.entrance=e;
    if(garage){
      const id=key(e.x,e.z);
      if(!bays.has(id))bays.set(id,[]);
      bays.get(id)!.push(a);
    }
    return e;
  }
  function nearby(p:Pose,onFoot=false){
    if(p.height>2.85 || p.height<-.5)return;
    let nearest:Address|undefined,dist=Infinity;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const addresses=bays.get(key(p.x+i*32,p.z+j*32));
      if(!addresses)continue;
      for(const a of addresses){
        const e=a.entrance!,u=Math.abs(p.x-e.x),v=(p.z-e.z)*e.side;
        if(v< -8 || v>(onFoot ? 5.5:17) || u>(v<0 ? 2.58:onFoot ? 3.45:4.5))continue;
        const d=u*u+v*v;
        if(d<dist){dist=d;nearest=a;}
      }
    }
    return nearest;
  }
  function step(dt:number,driver:Pose,kind:RoadModel,walker?:Pose){
    for(const e of moving){
      if(!e.open && obstructed(e,driver,kind,walker))e.open=true;
      const t=e.travel=Math.min(1,Math.max(0,e.travel+(e.open ? dt:-dt)/(e.garage ? 1.56:.49)));
      for(const draw of e.draw)draw(t*t*(3-2*t));
      if(t===Number(e.open))moving.delete(e);
    }
  }
  return {register,nearby,gate,gateAction,step,opening};
}

export function garageAction(a:Address,driver:Pose,kind:RoadModel,walker?:Pose):GarageAction{
  const e=a.entrance!;
  const blocked=e.open && obstructed(e,driver,kind,walker);
  return {address:a.number,title:blocked ? "Clear garage doorway":e.open ? "Close garage":"Open garage",blocked,
    use(){if(!blocked)e.set(!e.open);}};
}
