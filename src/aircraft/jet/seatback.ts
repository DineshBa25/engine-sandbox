import {cabinFrame} from "./cabinFrame";
import {lampBit,seatBank,windowColumn} from "./readingLights";
import * as T from "three";
import {instances,model} from "../../city/harbor/model";
import {soft} from "../../city/highlands/interiors/decor";
import {canvasMap} from "../geometry";
import type {Jet} from "./flight";
import {drawPassengerMap} from "./passengerMap";
import {cabinRows,finish,ringX,silver,steel,type V} from "./shape";
import type {Seat} from "./views";

export const chairs=[.524,1.005,1.486];
const width=.222,height=width*9/16,incline=-.132;
const face=.448,centre=4.112;
const point=(d:number,h:number,z:number):V=>[face+d*Math.cos(incline)-h*Math.sin(incline),
  centre+h*Math.cos(incline)+d*Math.sin(incline),z];

// The occupied row looks at the preceding seat. Keep the eye behind the
// armrest and in front of the headrest when sitting back from the window.
export function passengerEye(seat:Seat):V{
  return [cabinRows[parseInt(seat)-1]+.026,4.126,seat.endsWith("A") ? chairs[2]:-chairs[2]];
}

export function screenAngles(aspect:number,h:number,hangar:boolean,narrow:boolean):V{
  const distance=cabinRows[1]-cabinRows[0]+.026;
  const edge=(y:number)=>{
    const p=point(.004,y,0);
    return Math.atan2(p[1]-4.126,distance-p[0]);
  };
  const top=hangar ? 8:narrow ? 90:52,bottom=hangar ? (h<540 ? 108:152):108;
  const {pitch,fov}=cabinFrame(h,top,bottom,edge(.069),edge(-.105),.128/aspect/(distance-face));
  return [0,pitch,fov];
}

// The ten-inch panel and its ports share a single instanced housing.
// The front is 1 mm behind the LCD.
export function seatHardware(b:ReturnType<typeof model>){
  const rim="#435268",black="#090f18";
  soft(b,rim,point(-.025,-.005,0),.043,.213,.293,.018,0,0,incline);
  soft(b,"#111c2c",point(-.012,-.005,0),.022,.204,.284,.01,0,0,incline);
  const plate=(color:string,d:number,y:number,z:number,h:number,w:number)=>{
    b.addOwned(new T.BoxGeometry(.001,h,w),color,point(d,y,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),incline));
  };
  plate(black,-.0006,0,0,.135,.232);
  plate(silver,.0002,.071,0,.001,.22);
  plate(rim,.0002,-.087,0,.002,.245);
  // USB socket, reading key, volume pair, headphone jack and status lamp.
  plate(steel,.0005,-.086,.105,.011,.021);
  plate(black,.0012,-.086,.105,.007,.017);
  plate("#648cb5",.002,-.085,.105,.002,.013);
  for(const z of [-.028,0,.028]){
    plate(black,.0005,-.086,z,.016,.024);
    plate(silver,.0012,-.086,z,.0014,.009);
    if(z===-.028)plate(silver,.0012,-.086,z,.009,.0014);
    if(z===0){
      plate(steel,.0013,-.086,z,.009,.012);
      plate(black,.002,-.086,z,.006,.009);
    }
  }
  b.addOwned(ringX(.004,.0012,12),steel,point(.001,-.086,-.104));
  plate(black,.001,-.086,-.104,.006,.006);
  plate("#87ead4",.001,-.086,-.083,.003,.005);
}

function welcome(c:CanvasRenderingContext2D){
  const sky=c.createLinearGradient(0,0,0,144);
  sky.addColorStop(0,"#124171");sky.addColorStop(.7,"#ffae7e");sky.addColorStop(1,"#122942");
  c.fillStyle=sky;c.fillRect(0,0,256,144);
  c.fillStyle="#ffedbf";c.beginPath();c.arc(184,98,24,0,2*Math.PI);c.fill();
  c.fillStyle="#365179";c.fill(new Path2D("M0 78L33 90 91 69 150 108 214 95 256 66 V144H0Z"));
  c.fillStyle="#102841";c.fill(new Path2D("M0 96L50 79 97 112 170 117 225 102 256 88 V144H0Z"));
  c.textAlign="center";c.fillStyle="white";c.font="bold 20px Arial";c.fillText("A L D E R   A I R",128,43);
}

export function displays(root:T.Group,total:number){
  const glass=new T.PlaneGeometry(width,height).rotateY(Math.PI/2).rotateZ(incline).translate(face,centre,0);
  const inactive=instances(root,glass,total,new T.MeshBasicMaterial({map:canvasMap(256,144,welcome)}));
  inactive.frustumCulled=false;
  inactive.name="Cabin welcome screens";
  const keyFace=new T.PlaneGeometry(.028,.026).rotateY(Math.PI/2).rotateZ(incline).translate(...point(.003,-.086,0));
  const icon=canvasMap(64,64,c=>{
    c.fillStyle="#101c2a";c.fillRect(0,0,64,64);c.strokeStyle="#fff";c.lineWidth=4;
    c.beginPath();c.arc(32,27,12,0,2*Math.PI);c.stroke();
    c.fillStyle="#fff";c.fillRect(25,42,14,4);c.fillRect(27,50,10,4);
    for(let i=-2;i<=2;i++){
      c.save();c.translate(32,27);c.rotate(i*.79);c.fillRect(-2,-24,4,6);c.restore();
    }
  });
  const key=finish(root,keyFace,new T.MeshBasicMaterial({map:icon}),"Reading key");
  const map=canvasMap(768,432,()=>{});
  const c=map.image.getContext("2d")!;
  const active=finish(root,glass,new T.MeshBasicMaterial({map}),"Passenger map");
  let last:Jet|undefined,chair:Seat|undefined,updated=-1,details=false;
  function update(s:Jet,seat:Seat,visible:boolean,night:number){
    key.visible=active.visible=visible;
    if(!visible)return;
    const chairChanged=chair!==seat || last!==s;
    if(chairChanged){
      chair=seat;last=s;details=false;
      active.position.set(cabinRows[parseInt(seat)-2],0,seat.endsWith("A") ? chairs[2]:-chairs[2]);
    }
    key.position.copy(active.position);
    key.material.color.set(s.reading&lampBit(seatBank(seat),windowColumn(seat)) ? "#ffbd4c":"#c0e5ea");
    active.material.color.setScalar(1-.27*night);
    // Never upload a moving texture in a window-only or exterior view.
    if(!chairChanged && updated>=0 && (s.start==="hangar" || s.elapsed-updated<.5))return;
    drawPassengerMap(c,s,seat,details);
    map.needsUpdate=true;
    updated=s.elapsed;
  }
  return {inactive,active,update,flip(){details=!details;updated=-1;}};
}

// Reading key just below the LCD. Keep a touch margin within the bezel
// and away from the map and the tray latch.
export function hitReadingKey(ray:T.Ray,seat:Seat){
  const key=new T.Vector3(...point(.002,-.086,seat.endsWith("A") ? chairs[2]:-chairs[2]));
  key.x+=cabinRows[parseInt(seat)-2];
  const normal=new T.Vector3(Math.cos(incline),Math.sin(incline),0);
  if(normal.dot(ray.direction)>=0)return false;
  const hit=ray.intersectPlane(new T.Plane().setFromNormalAndCoplanarPoint(normal,key),new T.Vector3());
  return !!hit && Math.abs(hit.z-key.z)<.021 && Math.abs(hit.y-key.y)<.019;
}
