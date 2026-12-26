import {inLanding,lobbyFace,suiteFace} from "../parking/cabPlan";
import {lanternCar} from "../parking/arrival/car";
import * as T from "three";
import type {Pose} from "../plan";
import type {City} from "../scenery";
import type {Encounter} from "../sidewalks";
import {hotelLift,type Hotel} from "../parking/hotels";
import {charcoal,gold,ivory} from "../parking/kit";
import {planter} from "../highlands/interiors/decor";
import {suiteKit,type Suite} from "./kit";
import type {LobbyPrints} from "../parking/salonArt";
import {salon,terrace} from "./salon";
import {bedroom,spa} from "./retreat";
import {cup} from "./cup";
import {putting} from "./putting";

function architecture(k:Suite) {
  const {b,lit,glass,solid,half:a,colors:{stone,wood,oak,dark},sign}=k;
  b.box(wood,[0,.018,14.5],2*a,.036,29);
  for(let i=0;i<24;i++){
    const c=[oak,"#aa7f52","#966949",oak,"#a57955"][i%5];
    b.box(c,[0,.043,.125+.237*i],2*a,.02,.229);
  }
  // Panoramic doors open onto a covered terrace. Keep both the entrance
  // and the entire view from the lift to the horizon unobstructed.
  for(const s of [-1,1]) {
    const span=a-2.36;
    const x=s*(a-span/2);
    glass.box(ivory,[x,2.58,5.7],span,5.1,.018);
    solid(x,5.7,span,.17);
    for(let i=0;i<=6;i++){
      const u=s*(2.36+span*i/6);
      b.box(charcoal,[u,2.6,5.7],.099,5.2,.196);
      b.box(gold,[u,2.6,5.803],.037,5.2,.019);
    }
    for(const z of [.11,5.7,28.88])b.box(wood,[s*(a-.14),2.6,z],.28,5.2,.28);
    glass.box(ivory,[s*(a-.11),2.64,14.5],.018,5.11,28.91);
    solid(s*(a-.11),14.5,.231,29);
    for(let i=0;i<8;i++)b.box(wood,[s*(a-.11),2.6,5.7+i*2.898],.213,5.2,.137);
    for(const z of [5.98,18.65,28.76]){
      planter(b,s*(a-1.1),z+ (z<8 ? 1.18:-1.24),.644,.057);
      solid(s*(a-1.1),z+(z<8 ? 1.18:-1.24),1.23,1.23,2.63);
    }
    // Fluted timber screen separates the bedroom and spa from the hall.
    const wing=a-4;
    b.box(stone,[s*(4+wing/2),2.6,18.65],wing,5.2,.31);
    solid(s*(4+wing/2),18.65,wing,.31);
    for(const [z,w] of [[19.86,2.49],[26.09,5.82]]) {
      b.box(wood,[s*4,2.6,z],.34,5.2,w);
      solid(s*4,z,.34,w);
      for(let i=0;i<w-.17;i+=.186)b.box(oak,[s*3.794,2.6,z-w/2+.11+i],.124,5.2,.096);
      for(const y of [.265,4.673])lit.box(ivory,[s*3.721,y,z],.048,.037,w);
    }
    b.box(wood,[s*4,4.39,22.14],.423,1.76,2.15);
    sign(s*3.774,3.967,22.14,1.814,.543,-s*Math.PI/2,s<0 ? "BEDROOM":"SPA");
    b.box(gold,[s*1.456,.068,15.76],.037,.013,19.018);
    b.box(wood,[s*1.532,.064,15.76],.078,.011,19.018);
    for(const z of [6.068,18.285,28.52]) {
      lit.box(ivory,[s*a/2,4.93,z],a-.2,.042,.052);
      b.box(wood,[s*a/2,5.078,z],a,.236,.346);
    }
    const panes=Math.floor((a-3)/1.22);
    for(let j=0;j<panes;j++){
      const w=(a-3)/panes;
      b.box(j%2 ? "#ddcbb2":"#e2d1bb",[s*(3+w*(j+.5)),.043,17.337],w-.012,.029,23.22);
      for(const z of [6.85,17.79,27.74])
        if(j%2)lit.add(new T.CylinderGeometry(.087,.087,.043,12),ivory,[s*(3+w*(j+.5)),5.149,z]);
    }
  }
  b.box("#e7d7bd",[0,.044,17.335],5.99,.03,23.23);
  b.box(wood,[0,2.6,28.9],a*2,5.2,.21);
  solid(0,28.9,a*2,.21);
  b.box("#eddfc9",[0,5.198,14.5],a*2,.055,29);
  for(let i=-8;i<=8;i++)b.box(oak,[.158*i,5.101,22.08],.102,.161,7.198);
  b.box(dark,[0,2.612,27.665],7.91,5.172,2.561);
  solid(0,27.665,7.91,2.561);
  b.box(dark,[0,4.142,25.674],7.91,2.112,1.359);
  for(const s of [-1,1]){
    b.box(dark,[s*2.812,1.586,25.686],2.285,3.122,1.398);
    solid(s*2.812,25.686,2.285,1.398);
    b.box(gold,[s*1.551,1.593,24.988],.283,3.093,.276);
    lit.box(ivory,[s*1.551,1.593,24.841],.056,2.988,.034);
    planter(b,s*2.69,24.15,.512,.06);
    solid(s*2.69,24.15,1.03,1.03,2.8);
  }
  sign(0,3.717,24.976,2.764,.679,Math.PI,"LOBBY  /  LIFT",k.hotel.name.toUpperCase());
  const n=Math.ceil(a/1.69);
  for(let j=-n;j<=n;j++)b.box(gold,[j*(a-.1)/n,.573,.09],.051,1.15,.054);
  glass.box(ivory,[0,.566,.09],a*2,1.09,.02);
  solid(0,.085,a*2,.188,1.21);
  b.box(wood,[0,1.155,.09],a*2,.078,.092);
  lit.box(ivory,[0,.105,.09],a*2,.021,.067);
}

export function penthouse(city:City,h:Hotel,length:number,depth:number,print:LobbyPrints) {
  const a=length/2,cx=h.x-9,face=h.z-32;
  // The skyline silhouette and its window frames stay visible from flight.
  for(const s of [-1,1]){
    for(const d of [.105,5.7,depth-.158])city.box(charcoal,cx+s*(a-.163),h.floor+2.6,face+d,.332,5.2,.332);
    city.box(charcoal,cx+s*(a-.105),h.floor+.288,face+depth/2,.211,.567,depth);
  }
  city.box(charcoal,cx,h.floor-.18,face+depth/2,length+.29,.384,depth+.236);
  city.box(charcoal,cx,h.floor+.228,face+.041,length,.409,.156);
  city.box(charcoal,cx,h.floor+2.55,face+depth-.032,length,5.14,.069);
  const lift=hotelLift(h,0);
  let interior:Suite|undefined,cabin:ReturnType<typeof lanternCar>|undefined,last=0,side=-1;
  let activity:((p:Pose)=>Encounter|undefined)|undefined;
  function update(x:number,z:number,y:number,time:number){
    const near=Math.abs(y-h.floor)<19 && Math.abs(x-cx)<64 && Math.abs(z-face)<58;
    if(near && !interior) {
      interior=suiteKit(city,h,a);
      architecture(interior);
      cabin=lanternCar(interior.room,interior.colors.velvet,interior.colors.wood,1,1);
      cabin.root.position.set(0,.063,suiteFace);
      const car=cabin;
      city.solids.add(cx,face+suiteFace+.644,3.685,1.651,h.floor+3.2,h.floor-.08,
        (px,pz,r)=>car.blocked(px-cx,pz-face-suiteFace,r));
      salon(interior,print);
      terrace(interior);
      if(h.style===1)activity=cup(interior);
      if(h.style===3)activity=putting(interior);
      bedroom(interior);
      spa(interior);
      interior.finish();
    }
    if(interior){
      interior.room.visible=near;
      const dt=Math.min(.12,Math.max(0,time-last));
      cabin?.update(near && Math.abs(y-h.floor)<.44,x-cx,z-face-suiteFace,dt);
      if(near)for(const effect of interior.effects)effect(time,dt);
    }
    last=time;
  }
  function prompt(p:Pose):Encounter|undefined {
    const upstairs=Math.abs(p.height-h.floor)<.38;
    if(!upstairs && Math.abs(p.height)>.32)return;
    const street=p.z<h.z ? -1:1;
    const point=upstairs ? lift:hotelLift(h,street);
    if(Math.hypot(p.x-point.x,p.z-point.z)>1.55) {
      if(upstairs){
        if(!inLanding(p.x-cx,p.z-face-suiteFace))return activity?.(p)??interior?.prompt(p.x,p.z);
      }else if(!inLanding(p.x-point.x,32-Math.abs(p.z-h.z)-lobbyFace))return;
    }
    const destination=upstairs ? "Street lobby":h.suite;
    return {...point,name:h.name,hotelLift:true,line:"Private lift",action:"Lift to "+destination,reply:"",
      use:()=>{
        if(!upstairs)side=street;
        Object.assign(p,upstairs ? hotelLift(h,side):lift,{pitch:0});
        return upstairs ? destination:h.suite+" / "+Math.round(h.floor)+" m above the street";
      }};
  }
  return {update,prompt};
}
