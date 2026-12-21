import * as T from "three";
import {model} from "../../harbor/model";
import type {House} from "../houseKit";
import {groundAt} from "../route";
import {at,track,cable,towers,boarding,period,travel,hanger} from "./line";
import {alignment,boardwalk,terminus} from "./station";
import {cabin,cream,steel,dark,gold,wine,glow} from "./cabin";

function ropes(route:T.Group,material:T.Material,lamps:T.Material){
  const b=model(),lit=model();
  for(let j=1;j<towers.length;j++){
    const [from]=towers[j-1],[s,y]=towers[j];
    const pieces=Math.ceil((s-from)/3.1);
    for(let i=0;i<pieces;i++){
      const a=from+(s-from)*i/pieces,d=from+(s-from)*(i+1)/pieces;
      for(const v of [-track,track])b.span(dark,[a,cable(a),v],[d,cable(d),v],.088);
    }
    if(j===towers.length-1)continue;
    const p=at(s,0),base=groundAt(p.x,p.z)-1.2;
    const bottom=Math.max(base+1.5,9.531);
    b.box(steel,[s,(bottom+base)*.5,0],2.359,bottom-base,2.043);
    b.add(new T.CylinderGeometry(.318,.597,y-bottom+1,10),steel,[s,(bottom+y+1)*.5,0]);
    b.box(cream,[s,y+.764,0],1.264,.352,6.935);
    for(const a of [-1,1]){
      b.span(steel,[s,y-1.396,0],[s,y+.632,a*1.137],.202);
      b.box(wine,[s,y+.44,track*a],2.021,.382,.39);
      lit.box(glow,[s,y+.925,a*3.36],.312,.222,.214);
      for(const k of [-1,0,1]){
        b.add(new T.CylinderGeometry(.226,.226,.248,12).rotateX(Math.PI/2),dark,[s+.634*k,y+.263,a*track]);
        b.add(new T.CylinderGeometry(.107,.107,.309,8).rotateX(Math.PI/2),gold,[s+.634*k,y+.263,a*track]);
      }
    }
    if(base<9){
      b.box(wine,[s,10.263,0],1.247,.639,1.251);
      b.box(cream,[s,10.612,0],1.279,.22,1.283);
    }
  }
  route.add(new T.Mesh(b.finish(),material),new T.Mesh(lit.finish(),lamps));
}

export function express(h:House,world:T.Group){
  const route=alignment();
  route.name="Alder Express / mountain line";
  world.add(route);
  boardwalk(h);
  const matte=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const lamps=new T.MeshBasicMaterial({vertexColors:true});
  ropes(route,matte,lamps);
  terminus(route,true,matte,lamps);
  terminus(route,false,matte,lamps);
  const up=cabin(),down=up.clone();
  up.name="Alder Express / lake cabin";
  down.name="Alder Express / summit cabin";
  route.add(up,down);
  function place(t:number){
    const {s,y,opposite}=travel(t);
    up.position.set(s,y-hanger,-track);
    down.position.set(opposite,cable(opposite)-hanger,track);
  }
  let clock=0,last=-1;
  function update(time:number,d:number,p:{x:number;z:number}){
    route.visible=d<1800;
    if(time<last || last<0)clock=T.MathUtils.euclideanModulo(time+8,period);
    else clock=(clock+time-last)%period;
    last=time;
    if(!route.visible)return;
    // Hold the private car at its berth when a guest walks out on the jetty.
    if(Math.hypot(p.x-boarding.x,p.z-boarding.z)<18)clock=0;
    place(clock);
  }
  function liftCar(elapsed?:number){
    if(elapsed!==undefined)place(clock=elapsed);
  }
  return {update,liftCar};
}
