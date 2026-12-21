import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import type { City } from "../scenery";
import { streets, river } from "../plan";
import { line, stops, type Stop, other } from "./line";
import { shopGlass } from "../weather/shopGlass";

const {z,rail,deck}=line;
const dark="#172f40",teal="#047c82",silver="#98a8b1",yellow="#ffc441",steel="#435363";

function sign({world}:City,station:Stop) {
  const map=canvasMap(1024,224,c=>{
    c.fillStyle=dark; c.fillRect(0,0,1024,224);
    c.fillStyle="#32dbbf"; c.fillRect(0,212,1024,12);
    c.beginPath(); c.arc(107,106,84,0,2*Math.PI); c.fill();
    c.font="900 117px sans-serif"; c.fillStyle=dark; c.fillText("R",64,148);
    c.fillStyle="#f9f5e7"; c.font="bold 86px sans-serif";c.fillText(station.name,222,109,769);
    c.fillStyle=yellow; c.font="bold 44px sans-serif";c.fillText("River Line   /   to "+other(station).name,225,178,758);
  });
  const board=new T.PlaneGeometry(1,224/1024);
  const face=new T.MeshBasicMaterial({map,toneMapped:false});
  return (u:number,h:number,v:number,width:number,angle=0)=>{
    const label=new T.Mesh(board,face);
    label.position.set(u,h,v);
    label.rotation.y=angle;
    label.scale.setScalar(width);
    world.add(label);
  };
}

function platform(city:City,station:Stop) {
  const {x,z:entrance}=station;
  const {box,part,solids,world,shade}=city;
  const glass=shopGlass(new T.MeshPhysicalMaterial({color:"#a6deed",roughness:.16,side:T.DoubleSide,
    depthWrite:false,transparent:true,opacity:.18}),city.front);
  const label=sign(city,station);
  // Vertical access is behind both streams of through pedestrians.
  const center=z-6.48;
  const lift=new T.Mesh(new T.BoxGeometry(2.93,deck+3.16,2.21),glass);
  lift.position.set(x,(deck+3.16)/2,entrance);
  world.add(lift);
  solids.add(x,entrance,3.18,2.39,deck+3.38);
  box(steel,x,.207,entrance,3.1,.189,2.33);
  box(teal,x,deck+3.23,entrance,3.44,.26,2.55);
  for(const s of [-1,1]) {
    for(const t of [-1,1]) box(dark,x+s*1.5,(deck+3.13)/2,entrance+t*1.12,.17,deck+3.13,.17);
    const panel=x+s*.537;
    box(silver,panel,1.49,entrance+1.14,1.066,2.67,.115);
    box(steel,panel,1.781,entrance+1.204,.705,1.059,.026);
    box(dark,panel,1.781,entrance+1.22,.652,.996,.015);
    for(const offset of [-1,1]) city.beam("#77edd4",
      [panel+offset*.177,1.662,entrance+1.238],[panel,1.863,entrance+1.238],.054);
    box(teal,panel,.71,entrance+1.212,1.066,.22,.02);
    box(dark,x+s*1.172,1.49,entrance+1.15,.179,2.67,.134);
    part("light","#6dffe3",x+s*1.176,1.494,entrance+1.22,.046,2.371,.037,true);
    // Street-level blades point both ways along the sidewalk.
    box(dark,x+s*1.55,3.27,entrance-.493,.177,.84,3.21);
    label(x+s*1.65,3.27,entrance-.493,3.13,s*Math.PI/2);
  }
  box(dark,x,3.27,entrance+1.19,3.95,.893,.154);
  label(x,3.27,entrance+1.275,3.88);
  shade.pool(x,entrance+1,6,true);
  shade.building(x+1,center+1,38,9,5);
  box("#b7babb",x,deck-.34,center,38,.68,9.66);
  box(steel,x,deck-.69,center,38.14,.181,9.78);
  solids.add(x,center,38,9.7,deck,deck-.8);
  box(yellow,x,deck+.012,z-1.99,37.96,.02,.35,true);
  for(let i=-37;i<=37;i++) box("#fff5be",x+i*.5,deck+.029,z-1.99,.18,.02,.24,true);
  box(teal,x,deck+3.256,center,37.98,.338,9.91);
  solids.add(x,center,38,9.91,deck+3.443,deck+3.05);
  for(const sign of [-1,1]) {
    const sideZ=center+sign*3.41;
    part("light","#fff4cb",x,deck+3.06,sideZ,37.1,.063,.128,true);
    box(teal,x,deck-.372,center+sign*4.854,38,.46,.09);
    for(const i of [-16,-8,-2.7,2.7,8,16]) box(dark,x+i,deck+1.523,sideZ,.18,3.13,.213);
    for(const y of [.41,1.06]) box(steel,x+sign*18.78,deck+y,center,.094,.081,9.46);
    const sideX=x+sign*10.25;
    for(const y of [.41,1.06]) box(steel,sideX,deck+y,center-4.61,17.27,.081,.091);
    for(let i=0;i<8;i++) box(silver,x+sign*(2.21+2.29*i),deck+.527,center-4.61,.059,1.058,.062);
    for(let i=0;i<5;i++) box(silver,x+sign*18.78,deck+.527,center-4.41+2.18*i,.061,1.058,.062);
    box(dark,x+sign*10,deck+2.181,z-4.84,5.52,1.21,.119);
    label(x+sign*10,deck+2.181,z-4.771,5.49);
    label(x+sign*10,deck+2.181,z-4.909,5.49,Math.PI);
    for(const offset of [8,12]) box(dark,x+sign*offset,deck+2.98,z-4.84,.063,.424,.078);
    box("#ad7542",sideX,deck+.438,z-8.46,5,.092,.61);
    box("#ad7542",sideX,deck+.847,z-8.731,5,.372,.076);
    for(const i of [-2,0,2]) box(steel,sideX+i,deck+.22,z-8.47,.122,.44,.576);
    // Two station bents sit in the median, not in the parking lanes.
    box(steel,x+sign*12,9.06,center,1.2,.826,10.03);
    city.beam(steel,[x+sign*12,5.65,z],[x+sign*12,8.86,z-9.4],.78);
    solids.add(x+sign*12,z-4.7,1.22,9.84,9.5,5.3);
  }
}

export function viaduct(city:City) {
  const {box,solids}=city;
  const a=stops[1].x-22,b=stops[0].x+22,length=b-a,mid=(a+b)*.5;
  box("#657780",mid,rail-.649,z,length,.998,3.26);
  solids.add(mid,z,length,3.37,rail,rail-1.16);
  for(const s of [-1,1]) {
    box(dark,mid,rail-.579,z+s*1.648,length,.916,.112);
    box(teal,mid,rail-.231,z+s*1.706,length,.147,.065);
    box("#ccdfeb",mid,rail-.073,z+s*.718,length,.142,.125);
    const end=mid+s*(length/2-.73);
    box(dark,end,rail+.397,z,.732,.362,2.51);
    for(const side of [-1,1]) {
      box(steel,end,rail+.21,z+side*.71,.76,.52,.245);
      box("#e56432",end-s*.427,rail+.397,z+side*.72,.173,.285,.984);
      city.part("light","#fff7b4",end-s*.534,rail+.404,z+side*.86,.044,.155,.356);
      city.part("light","#ff4227",end-s*.407,rail+.649,z+side*1.04,.121,.126,.126);
    }
  }
  for(let i=a;i<b;i+=1.31) box(steel,i,rail-.19,z,.215,.16,2.31,true);
  city.shade.building(mid,z,length,2.9,8);
  function post(u:number) {
    box("#97a6a7",u,4.6,z,1.12,9.2,.977);
    box(steel,u,8.46,z,1.34,.51,3.298);
    box(dark,u,.56,z,1.46,1.12,1.18);
    for(const s of [-1,1]) box(yellow,u+s*.739,.847,z,.036,.179,1.069,true);
    solids.add(u,z,1.48,1.27,rail);
  }
  // The bridge's existing towers support the span above the red roadway.
  for(const dx of [-39,39]) {
    box(dark,(river.north+river.south)/2+dx,8.51,z,1.52,.656,17.76);
    solids.add((river.north+river.south)/2+dx,z,1.52,17.76,8.84,8.16);
  }
  for(const [i,u] of streets.entries()) {
    const v=streets[i+1];
    if(v===undefined || v<a || u>b || u===-780) continue;
    const from=Math.max(a+10,u+19),to=Math.min(b-10,v-19);
    if(from>to) continue;
    const gaps=Math.ceil((to-from)/39);
    for(let j=0;j<=gaps;j++) {
      const x=from+(to-from)*j/Math.max(1,gaps);
      if(!stops.some(s=>Math.abs(s.x-x)<20)) post(x);
    }
  }
  for(const s of stops) {
    platform(city,s);
    post(s.x-12);
    post(s.x+12);
  }
}
