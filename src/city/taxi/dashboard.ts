import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import {roadAt,type Cab} from "../../aircraft/jet/causeway";
import { lanes } from "../junctions";
import { fare, type Trip } from "./service";

// Both instruments attach to the existing console surfaces on just the
// booked Prius. They draw the same lane graph that feeds its steering.
function consoleMount(world:T.Group) {
  const mount=new T.Group();
  mount.visible=false;
  world.add(mount);
  function display(x:number,y:number,z:number,w:number,h:number) {
    const map=canvasMap(512,256,()=>{});
    const c=(map.image as HTMLCanvasElement).getContext("2d")!;
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}));
    mesh.rotation.y=Math.PI/2;
    mesh.position.set(x,y,z);
    mount.add(mesh);
    return {map,c};
  }
  const speed=display(-.646,.919,0,.497,.059);
  const nav=display(-.391,.719,0,.224,.11);
  return {mount,speed,nav};
}

export function dashboard(world:T.Group) {
  const {mount,speed,nav}=consoleMount(world);
  let redraw=0;
  function instruments(trip:Trip) {
    const {car,to,path,index}=trip;
    const s=speed.c;
    s.fillStyle="#091419";
    s.fillRect(0,0,512,256);
    s.fillStyle="#cefcff";
    s.font="bold 184px monospace";
    s.fillText(String(Math.round(car.speed*2.23694)),21,194,130);
    s.font="bold 93px sans-serif";
    s.fillText("MPH",167,193,85);
    s.fillStyle="#8bffc7";
    s.fillText("D",270,193,32);
    s.fillText(fare(car.odometer),333,193,164);
    for(let i=0;i<14;i++) {
      s.fillStyle=i<car.speed ? "#67dbf2":"#234757";
      s.fillRect(177+i*9,45,7,42);
    }
    speed.map.needsUpdate=true;

    const c=nav.c;
    c.fillStyle="#15232c";
    c.fillRect(0,0,512,256);
    c.save();
    c.translate(256,158);
    c.rotate(Math.PI-car.heading);
    c.scale(1.54,1.54);
    c.translate(car.z,-car.x);
    c.strokeStyle="#455566";
    c.lineWidth=10;
    c.beginPath();
    for(const {from,to} of lanes) {
      if(Math.abs(car.x-from.x)>400 || Math.abs(car.z-from.z)>400) continue;
      c.moveTo(-from.z,from.x);
      c.lineTo(-to.z,to.x);
    }
    c.stroke();
    c.strokeStyle="#f8bd38";
    c.lineWidth=7;
    c.beginPath();
    c.moveTo(-car.z,car.x);
    for(let i=index;i<path.length-1;i++) c.lineTo(-path[i].to.z,path[i].to.x);
    c.lineTo(-to.z,to.x);
    c.stroke();
    c.fillStyle="#ff835a";
    c.beginPath();
    c.arc(-to.z,to.x,11,0,2*Math.PI);
    c.fill();
    c.restore();
    c.fillStyle="#b1f9fa";
    c.beginPath();
    c.moveTo(256,136); c.lineTo(237,176); c.lineTo(256,169); c.lineTo(275,176); c.fill();
    c.fillStyle="#092029";
    c.fillRect(0,0,512,52);
    c.fillStyle="#fff9e3";
    c.font="bold 31px sans-serif";
    c.fillText(to.name,17,38,275);
    c.fillText(Math.ceil(trip.metres-car.odometer)+" m",376,38,120);
    nav.map.needsUpdate=true;
  }
  return (trip:Trip|undefined,time:number)=>{
    mount.visible=!!trip;
    if(!trip) {redraw=0;return;}
    mount.position.set(trip.car.x,.009,trip.car.z);
    mount.rotation.y=Math.PI-trip.car.heading;
    if(time>=redraw) {
      instruments(trip);
      redraw=time+.12;
    }
  };
}

// Reuse the XW50 instrument surfaces, with directions along the Gannet
// road rather than Port Alder's dispatch network.
export function airportCab(world:T.Group,island:number){
  const {mount,speed,nav}=consoleMount(world);
  let last=-1;
  return (ride:Cab|undefined,time:number)=>{
    mount.visible=!!ride?.inside;
    if(!ride?.inside){last=-1;return;}
    const {x,y,z,heading,pitch}=ride.pose;
    mount.position.set(x,y+.009,z-island);
    mount.rotation.set(0,Math.PI-heading,-pitch,"YXZ");
    if(time>=last && time-last<.12)return;
    last=time;
    const s=speed.c;
    s.fillStyle="#0a171d";s.fillRect(0,0,512,256);
    s.fillStyle="#defaff";s.font="bold 192px monospace";
    s.fillText(String(Math.round(ride.speed*2.237)),18,195,130);
    s.font="bold 91px sans-serif";s.fillText("MPH",168,191,83);
    s.fillStyle="#9af2cd";s.fillText("D",264,191,35);
    s.fillText(((ride.end-ride.d)/1000).toFixed(1)+" km",329,194,163);
    for(let i=0;i<14;i++){
      s.fillStyle=i<ride.speed*.62 ? "#63dbe9":"#204858";
      s.fillRect(175+i*10,44,8,46);
    }
    speed.map.needsUpdate=true;
    const c=nav.c;
    c.fillStyle="#172831";c.fillRect(0,0,512,256);
    c.save();c.translate(256,194);c.rotate(-heading);
    c.lineWidth=10;c.strokeStyle="#f4c368";c.beginPath();c.moveTo(0,0);
    for(let d=2;d<=190;d+=2){
      const a=roadAt(Math.min(ride.end,ride.d+d));
      c.lineTo(a.z-z,x-a.x);
    }
    c.stroke();c.restore();
    c.fillStyle="#adf0f9";c.beginPath();c.arc(256,194,12,0,Math.PI*2);c.fill();
    c.font="bold 35px sans-serif";c.fillText(ride.home ? "Terminal B":"Ferry Pier",17,45);
    nav.map.needsUpdate=true;
  };
}
