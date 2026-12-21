import * as T from "three";
import {model} from "../../harbor/model";
import type {City} from "../../scenery";
import {gold,ivory,charcoal} from "../kit";
import {landingBlocked} from "../cabPlan";
import {slidingDoors} from "../slidingDoors";
import {mountains} from "./mountains";

const brass="#f3cb83",midnight="#12273a",ebony="#271d22";

// The medallion is a backlit marquetry panel, not a mirrored text label.
// That lets each pair of hotel entrances share the same skyline.
function eclipse(b:ReturnType<typeof model>,lit:ReturnType<typeof model>,accent:string) {
  const y=1.877,z=1.202;
  for(const s of [-1,1]){
    for(let j=0;j<=11;j++){
      const a=.072+.122*j;
      const dx=Math.sin(a)*s,dy=Math.cos(a);
      const r=Math.min(.79/Math.abs(dx),.72/dy);
      b.span(j%3 ? gold:brass,[dx*.42,y+dy*.42,z],[dx*r,y+dy*r,z],.011);
    }
  }
  const medal=(r:number,depth:number,color:string,glowing=false)=>{
    (glowing ? lit:b).add(new T.CircleGeometry(r,48).rotateY(Math.PI),color,[0,y,z-depth]);
  };
  medal(.513,.009,gold);
  medal(.485,.012,midnight);
  medal(.422,.015,accent);
  medal(.37,.018,"#ffde91",true);
  const towers=[.138,.181,.275,.191,.23,.315,.405,.226,.351,.527,.255,.328,.201,.248,.165,.207,.085];
  for(let j=0;j<towers.length;j++){
    const x=(j-8)*.092,h=towers[j];
    b.box(j%2 ? charcoal:midnight,[x,y-.292+h/2,z-.037],.091,h,.02);
    if(h>.29)b.box(gold,[x,y-.252+h,z-.037],.009,.081,.008);
    for(let i=0;i<Math.floor(h*17);i++)if((j+i)%3)
      lit.box(i%2 ? brass:ivory,[x+(i%2 ? .021:-.022),y-.255+i*.056,z-.049],.018,.021,.007);
  }
  for(let i=0;i<8;i++){
    const x=Math.sin(i*1.94)*.14;
    b.box(i%2 ? gold:accent,[x,y-.314-i*.036,z-.04],1.28-i*.126,.015,.027);
  }
}

function lining(accent:string,wood:string,levels:number,level:number,estate:boolean) {
  const b=model(),lit=model(),root=new T.Group();
  b.box(wood,[0,1.524,1.306],3.577,3.048,.137);
  b.box(midnight,[0,1.818,1.23],1.696,1.736,.04);
  if(estate)mountains(b,lit);
  else eclipse(b,lit,accent);
  b.box(brass,[0,.892,1.131],2.086,.055,.038);
  b.box(wood,[0,2.945,.648],3.56,.162,1.321);
  lit.box(ivory,[0,2.842,.677],2.22,.052,1.033);
  b.box(ebony,[0,2.801,.677],1.81,.055,.807);
  for(let i=-4;i<=4;i++)b.box(gold,[.194*i,2.757,.677],.064,.034,.71);
  b.box(brass,[0,.021,.63],2.22,.042,1.283);
  b.box(ebony,[0,.047,.721],1.941,.018,.88);
  b.box("#e9ddc5",[0,.058,.721],1.861,.014,.808);
  for(const s of [-1,1]) {
    b.box(wood,[s*1.456,1.429,.777],.654,2.86,1.18);
    b.box(wood,[s*1.683,1.435,.088],.211,2.87,.22);
    b.box(wood,[s*1.108,1.512,-.025],.656,3.023,.092);
    b.box(brass,[s*.826,1.493,-.078],.068,2.986,.041);
    b.box(gold,[s*.948,1.441,1.184],.14,2.674,.103);
    lit.box(ivory,[s*.948,1.441,1.121],.074,2.624,.027);
    b.box(brass,[s*1.056,.892,.708],.051,.052,.881);
    for(let i=0;i<6;i++){
      b.box(i===2 ? brass:gold,[s*(.922+.056*i),1.49,-.082],.025,2.644-i*.122,.026);
      b.box(accent,[s*1.119,1.409,.316+i*.155],.023,2.514,.042);
    }
    b.box(gold,[s*.827,1.412,.234],.088,2.827,.069);
  }
  const extra=Math.max(0,Math.floor(levels/2)-4)*.119;
  b.box(charcoal,[-1.086,1.352-extra/2,.582],.094,.799+extra,.356);
  for(let n=0;n<=levels;n++) {
    const z=.586+(n%2 ? -.076:.076),y=1.582-.119*Math.floor(n/2);
    b.add(new T.CylinderGeometry(.045,.045,.024,12).rotateZ(Math.PI/2),gold,[-1.032,y,z]);
    (n!==level ? b:lit).add(new T.CylinderGeometry(.033,.033,.026,12).rotateZ(Math.PI/2),n!==level ? charcoal:"#aaffdb",[-1.025,y,z]);
  }
  root.add(new T.Mesh(b.finish(),new T.MeshStandardMaterial({vertexColors:true,roughness:.42,emissive:"#211616"})),
    new T.Mesh(lit.finish(),new T.MeshBasicMaterial({vertexColors:true})));
  return root;
}

// Keep moving doors independent while sharing the meshes for the cabin,
// inlaid skyline and buttons of matching street lifts in the same city.
const templates=new WeakMap<City,Map<string,T.Group>>();
export function lanternCar(parent:T.Group,accent:string,wood:string,levels:number,level=0,estate=false,city?:City) {
  let root:T.Group;
  if(city){
    let cache=templates.get(city);
    if(!cache)templates.set(city,cache=new Map());
    const key=[accent,wood,levels,level,estate].join("/");
    if(!cache.has(key))cache.set(key,lining(accent,wood,levels,level,estate));
    root=cache.get(key)!.clone();
  }else root=lining(accent,wood,levels,level,estate);
  root.name="Arrival / lantern lift";
  parent.add(root);
  const doors=new T.Group();
  doors.scale.y=1.15;
  root.add(doors);
  const motion=slidingDoors(doors);
  return {root,update:motion.update,blocked:(u:number,d:number,r:number)=>landingBlocked(u,d,r)||motion.blocked(u,d,r)};
}

export function streetCar(parent:T.Group,city:City,x:number,z:number,direction:number,y:number,
  accent:string,wood:string,levels:number) {
  const car=lanternCar(parent,accent,wood,levels,0,false,city);
  car.root.position.set(0,y,direction);
  const inward=parent.scale.z;
  city.solids.add(x,z+inward*.644,3.685,1.651,4.1,0,(px,pz,r)=>{
    const u=px-x,d=(pz-z)*inward;
    return car.blocked(u,d,r);
  });
  return (px:number,pz:number,height:number,dt:number)=>{
    car.update(Math.abs(height)<.44,px-x,(pz-z)*inward,dt);
  };
}
