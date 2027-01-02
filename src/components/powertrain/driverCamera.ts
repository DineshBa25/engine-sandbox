import { lookGestures } from "../../controls/lookGestures";
import * as T from "three";
import { roads, river, harbor, bridges, district } from "../../city/plan";
import {currentStreet} from "../../city/streetNames";
import {toAirfield} from "../../city/aviation/visitorDrive";
import { mapRange, ridgeMap, ridgeReading } from "../../city/highlands/dashboard";
import { farmMap, farmReading } from "../../city/aviation/farmDashboard";
import { hayIsland,visitorBay } from "../../city/aviation/farmGround";
import { edge } from "../../city/highlands/route";
import { metric, type Guidance } from "../../city/navigation";
import { board } from "../../city/roadside/dispatch";
import { driverAnchor } from "../../city/fleet/interiors";
import type { DrivetrainTelemetry } from "../../engine";
import { gearLabel } from "./manual";
import { roadMph, travelCue } from "./driveReadings";
import { frameRear, rearView, type DriverCar } from "./integra/rearView";
import type { Indicators } from "./roadLights";
import { unitsPerMetre } from "./layout";
import { dashScreens, driverEye } from "./pickup/dashboard";
import { integraScreens } from "./integra/cockpit";
import { radioPanel } from "./radio";
import type { SetTime } from "../../city/festival/show";
import { clear, guidelines, left, observe, right, type Surroundings } from "./integra/assistance";

function display(interior:T.Object3D,x:number,y:number,z:number,width:number,height:number,tilt=.236,round=false) {
  const canvas=document.createElement("canvas");
  canvas.width=640;
  canvas.height=Math.round(canvas.width*height/width);
  const context=canvas.getContext("2d")!;
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  const lcd=new T.Mesh(round ? new T.CircleGeometry(width/2,32):new T.PlaneGeometry(width,height),
    new T.MeshBasicMaterial({map,toneMapped:false}));
  lcd.rotation.set(0,Math.PI/2,tilt,"ZYX");
  lcd.position.set(x,y,z);
  interior.add(lcd);
  return {context,map,lcd};
}

function instruments(c:CanvasRenderingContext2D,state:DrivetrainTelemetry,signals:Indicators,blind:number) {
  const {width,height}=c.canvas;
  c.fillStyle="#050a0f";
  c.fillRect(0,0,width,height);
  c.lineWidth=9;
  c.textAlign="center";
  const mph=roadMph(state);
  const direction=travelCue(state);
  const indicator=state.parkingBrake ? "PARK":state.brake>2 ? "BRAKE":gearLabel(state);
  if(height===width) {
    c.beginPath();
    c.arc(320,320,274,2.37,7.05);
    c.strokeStyle="#526b81";c.lineWidth=30;c.stroke();
    c.beginPath();c.arc(320,320,274,2.37,2.37+4.68*Math.min(1,state.engineRpm/7500));
    c.strokeStyle="#ff6233";c.stroke();
    c.fillStyle="#f3f8ff";c.font="bold 162px sans-serif";c.fillText(String(mph),320,301);
    c.fillStyle="#bbcfe7";c.font="bold 48px sans-serif";c.fillText("MPH",320,364);
    c.fillStyle=state.parkingBrake || state.brake>2 ? "#ff5542":"#85d8ff";
    c.fillText(indicator,320,132);
    if(direction) {
      c.fillStyle="#ffbe81";
      c.fillText(direction.toUpperCase(),320,438,370);
    }
    return;
  }
  if(height<150) {
    c.font=direction ? "bold 55px sans-serif":"bold 72px sans-serif";
    c.fillStyle=state.parkingBrake ? "#ff5542":direction ? "#ffbe81":"#a4faff";
    const suffix=direction ? "  "+direction.toUpperCase():"";
    c.fillText((state.parkingBrake ? "PARK":gearLabel(state))+"    "+mph+" MPH"+suffix,320,height*.79,604);
    return;
  }
  for (const [x,value,limit] of [[143,state.engineRpm,8000],[497,mph,160]]) {
    const cy=height/2;
    const min=2.37, sweep=4.68, angle=min+sweep*Math.min(1,value/limit);
    c.beginPath();c.arc(x,cy,100,min,min+sweep);
    c.strokeStyle="#4c6573";c.stroke();
    c.beginPath();c.arc(x,cy,100,min,angle);
    c.strokeStyle="#ef5742";c.stroke();
    for (let j=0;j<=8;j++) {
      const a=min+sweep*j/8;
      c.fillStyle="#dfe8f1";c.font="bold 20px sans-serif";
      c.fillText(String(limit===8000 ? j:j*20),x+80*Math.cos(a),cy+80*Math.sin(a)+7);
    }
    c.beginPath();c.moveTo(x,cy);c.lineTo(x+68*Math.cos(angle),cy+68*Math.sin(angle));
    c.strokeStyle="#ff482b";c.stroke();
  }
  c.fillStyle="#f5fcff";
  c.font="bold 68px sans-serif";c.fillText(String(mph),320,88);
  c.font="bold 21px sans-serif";c.fillText("MPH",320,115);
  c.fillStyle=state.parkingBrake || state.brake>2 ? "#ff5341":"#b4dedb";
  c.fillText(indicator,320,148);
  if(direction) {
    c.fillStyle="#ffbe81";
    c.fillText(direction.toUpperCase(),320,179,122);
  }
  c.fillStyle="#b8cadd";c.font="20px sans-serif";
  c.fillText("RPM x 1000",143,height-20);
  c.fillText(state.running ? "READY":"OFF",497,height-20);
  c.fillStyle="#51ff89";
  for(const side of [-1,1]) {
    const alert=blind & (side<0 ? left:right);
    const turning=side<0 ? signals.left:signals.right;
    if(!turning && !alert) continue;
    c.save();
    if(alert) c.fillStyle=turning ? "#ff3d27":"#ffb328";
    c.translate(320+side*43,39);
    c.scale(side,1);
    c.fillRect(-17,-6,23,12);
    c.beginPath();c.moveTo(5,-15);c.lineTo(22,0);c.lineTo(5,15);c.fill();
    c.restore();
  }
}

function streetMap(c:CanvasRenderingContext2D) {
  c.fillStyle="#1d536c";
  c.fillRect(-river.end,river.north,river.end-harbor,river.south-river.north);
  c.fillRect(-harbor,-3900,2600,6200);
  c.fillStyle="#9baeaf";
  for(const bridge of bridges) c.fillRect(-bridge-10,river.north,20,river.south-river.north);
  c.beginPath();
  for(const road of roads) {
    const x=road.alongX ? road.length/2:0,z=road.alongX ? 0:road.length/2;
    c.moveTo(-road.z-z,road.x-x);
    c.lineTo(-road.z+z,road.x+x);
  }
  c.moveTo(-toAirfield[0].z,toAirfield[0].x);
  for(const p of toAirfield)c.lineTo(-p.z,p.x);
  c.lineWidth=15;c.strokeStyle="#506570";c.stroke();
  c.lineWidth=1;c.strokeStyle="#263f47";c.stroke();
}

function navigation(c:CanvasRenderingContext2D,rig:T.Group,scale:number,guide?:Guidance) {
  const {width,height}=c.canvas;
  c.fillStyle="#132a2d";c.fillRect(0,0,width,height);
  c.save();
  c.translate(width/2,height*.6);
  c.rotate(rig.rotation.y);
  const x=rig.position.x/scale,z=rig.position.z/scale;
  // Keep both tight farm loops legible as the car approaches.
  const distance=Math.min(Math.hypot(x-visitorBay.x,z-visitorBay.z),Math.hypot(x-hayIsland.x,z-hayIsland.z));
  const zoom=1.63+2.2*(1-T.MathUtils.smoothstep(distance,38,116));
  c.scale(zoom,zoom);
  c.translate(z,-x);
  if(z<edge+mapRange)streetMap(c);
  farmMap(c,x,z,mapRange);
  ridgeMap(c,x,z,rig.rotation.y,zoom,guide?.points[guide.points.length-1]);
  if(guide?.points.length) {
    c.beginPath();
    for(const p of guide.points) c.lineTo(-p.z,p.x);
    c.lineJoin="round";c.lineWidth=7;c.strokeStyle="#51e7e0";c.stroke();
    const end=guide.points[guide.points.length-1];
    c.beginPath();c.arc(-end.z,end.x,10,0,Math.PI*2);
    c.fillStyle="#ff6551";c.fill();
  }
  const incident=board.current;
  if(incident && incident.status!=="Cleared") {
    c.translate(-incident.z,incident.x);
    c.rotate(-rig.rotation.y);
    c.beginPath();c.moveTo(0,-15);c.lineTo(15,12);c.lineTo(-15,12);c.closePath();
    c.fillStyle="#ff994c";c.fill();
    c.fillStyle="#18272e";c.fillRect(-2,-6,4,9);c.fillRect(-2,5,4,4);
  }
  c.restore();
  c.beginPath();c.moveTo(320,height*.6-35);c.lineTo(345,height*.6+21);
  c.lineTo(320,height*.6+12);c.lineTo(295,height*.6+21);c.closePath();
  c.fillStyle="#59cdff";c.fill();c.strokeStyle="white";c.lineWidth=4;c.stroke();
  c.fillStyle="#10181f";c.fillRect(0,0,width,48);
  c.fillStyle="#cae8f2";c.font="bold 29px sans-serif";
  const title=guide ? guide.instruction+(guide.next ? "  "+metric(guide.next):""):
    currentStreet(x,z,-rig.rotation.y)??district(x,z);
  c.fillText(title,16,34,331);
  c.fillStyle="#6ce7d9";c.font="bold 24px sans-serif";c.textAlign="right";
  c.fillText(guide?.street??guide?.destination??farmReading(x,z)??ridgeReading(x,z,rig.rotation.y)??"PORT ALDER",620,34,260);
  c.textAlign="left";
}

function screens(car:DriverCar) {
  if("sierra" in car && car.sierra) return {
    cluster:display(car.detail,...dashScreens.cluster),
    nav:display(car.detail,...dashScreens.nav),
  };
  if(!("kind" in car)) return {
    cluster:display(car.detail,...integraScreens.cluster),
    nav:display(car.detail,...integraScreens.nav),
  };
  const {root,kind}=car;
  const [x,,z]=driverAnchor[kind];
  switch(kind) {
    case "runner": return {
      cluster:display(root,-.568,1.17,z,.308,.122,0),
      nav:display(root,-.513,1.105,0,.178,.104,0),
    };
    case "carrera": return {
      cluster:display(root,-.376,.780,z,.098,.098,.217,true),
      nav:display(root,-.410,.652,0,.196,.106,.178),
    };
    case "pickup": return {
      cluster:display(root,-.842,1.279,z,.331,.13,0),
      nav:display(root,-.843,1.211,0,.297,.179,0),
    };
    case "mini": return {
      cluster:display(root,x-.433,.846,z,.154,.154,.127,true),
      nav:display(root,-.324,.758,0,.232,.11,.127),
    };
    case "miata": return {
      cluster:display(root,-.215,.771,z,.111,.111,.236,true),
      nav:display(root,-.328,.832,0,.177,.091,0),
    };
    case "prius": return {
      cluster:display(root,-.651,.906,0,.456,.058,0),
      nav:display(root,-.389,.718,0,.194,.107,0),
    };
    default: {
      const [dial,tablet]={camry:[.849,.911],sienna:[.984,1.082],
        bronco:[1.166,1.122],mustang:[.836,.73]}[kind];
      return {
        cluster:display(root,x-.418,dial,z,.34,.142,0),
        nav:display(root,x-.455,tablet,0,.283,.153,-.15),
      };
    }
  }
}

export function driverCamera(car:DriverCar,camera:T.PerspectiveCamera,canvas:HTMLCanvasElement) {
  const {cluster,nav}=screens(car);
  const rear=rearView(car);
  const eye=new T.Vector3(.074,1.145,.409);
  const sierra="sierra" in car && car.sierra;
  const integra=!("kind" in car) && !sierra;
  const markers=integra ? [left,right].map(side=>{
    const light=new T.Mesh(new T.PlaneGeometry(.024,.016),
      new T.MeshBasicMaterial({color:0xffac16,toneMapped:false}));
    light.rotation.y=Math.PI/2;
    light.position.set(-.52,1.035,(side===left ? 1:-1)*1.018);
    light.visible=false;
    car.detail.add(light);
    return {light,side};
  }) : [];
  // The reversing feed is mirrored, but annotations must remain legible.
  const overlay=integra ? display(car.detail,...integraScreens.nav):undefined;
  if(overlay) {
    overlay.lcd.material.transparent=true;
    overlay.lcd.material.depthWrite=false;
    overlay.lcd.translateZ(.0006);
    overlay.lcd.visible=false;
  }
  if(sierra) eye.set(...driverEye);
  const glass=new Map<T.MeshStandardMaterial,number[]>();
  function remember(m:T.MeshStandardMaterial) { glass.set(m,[m.opacity,m.envMapIntensity]); }
  if("kind" in car) {
    const [x,y,z]=driverAnchor[car.kind];
    eye.set(x+.018,y+.685,z);
    car.root.traverse(part=>{
      if(part instanceof T.Mesh && part.material.transparent && part.material instanceof T.MeshStandardMaterial)
        remember(part.material);
    });
  } else remember(car.m.glass);
  if("kind" in car || sierra) cluster.lcd.visible=nav.lcd.visible=false;
  let active=false, backing=false, yaw=0, pitch=0, lastUpdate=-Infinity;
  const normalField=()=>camera.aspect<1 ? 84:"kind" in car ? 78:sierra ? 76:72;
  let field = 1;
  function center() { yaw=pitch=0; field=1; }
  const gestures = lookGestures(canvas,{
    active:()=>active && !backing, field:()=>field*normalField(), reset:center,
    zoom:value=>{ field=T.MathUtils.clamp(value/normalField(),.4,1); },
    pan(dx,dy) {
      yaw=T.MathUtils.clamp(yaw-dx*.004*field,-1.51,1.51);
      pitch=T.MathUtils.clamp(pitch-dy*.004*field,-.73,integra ? 1.735:.49);
    },
  });

  function setRear(on:boolean) {
    if(backing===on) return;
    backing=on;
    canvas.classList.toggle("rear-camera",on);
    gestures.clear();
    lastUpdate=-Infinity;
  }

  function setActive(on:boolean) {
    if(active===on) return;
    active=on;
    setRear(false);
    lastUpdate=-Infinity;
    rear.show(on);
    nav.lcd.material.map=nav.map;
    nav.lcd.scale.x=1;
    if(overlay) overlay.lcd.visible=false;
    for(const {light} of markers) light.visible=false;
    if("kind" in car || sierra) cluster.lcd.visible=nav.lcd.visible=on;
    glass.forEach(([opacity,reflection],m)=>{
      m.opacity=on ? .095:opacity;
      m.envMapIntensity=on ? .02:reflection;
    });
    gestures.clear();
    center();
  }

  const bodyRotation=new T.Quaternion();
  // Place both lenses before the city selects visible objects. Refresh
  // the screens later, once the simulation has updated nearby traffic.
  function pose(rig:T.Group,reverse:boolean,wideRear:boolean) {
    if(!active) return;
    setRear(wideRear);
    // Reuse the main camera. The hidden mirrors and instruments need no
    // separate render while backing. Preserve the driver's look and zoom.
    if(backing) {
      frameRear(car,camera,bodyRotation);
      return;
    }
    const fov=field*normalField();
    if (camera.near!==.056 || camera.fov!==fov) {
      camera.near=.056;
      camera.fov=fov;
      camera.updateProjectionMatrix();
    }
    camera.position.copy(eye);
    car.root.localToWorld(camera.position);
    camera.rotation.set(pitch-("kind" in car ? .235:.19),Math.PI/2+yaw,0,"YXZ");
    camera.quaternion.premultiply(car.root.getWorldQuaternion(bodyRotation));
    // A clear view keeps the exact seat pose and look gestures. Skip
    // the hidden mirror pass and refresh the dash as soon as it returns.
    if(!rig.visible) {
      lastUpdate=-Infinity;
      return;
    }
    return rear.pose(rig,reverse);
  }
  function update(rig:T.Group,state:DrivetrainTelemetry,time:number,renderer:T.WebGLRenderer,scene:T.Scene,
    signals:Indicators,near?:Surroundings,curvature=0,guide?:Guidance,station?:SetTime) {
    if(!active || backing || !rig.visible || time-lastUpdate<80) return;
    lastUpdate=time;
    const reverse=state.transmission==="R";
    const warning=integra && near ? observe({x:rig.position.x/unitsPerMetre,
      z:rig.position.z/unitsPerMetre,heading:-rig.rotation.y,curvature},near,reverse) : clear;
    for(const {light,side} of markers) {
      const turning=side===left ? signals.left:signals.right;
      light.visible=!!(warning.blind & side);
      light.material.color.setHex(turning ? 0xff3222:0xffac16);
    }
    instruments(cluster.context,state,signals,warning.blind);
    cluster.map.needsUpdate=true;
    if(overlay) {
      overlay.lcd.visible=reverse;
      if(reverse) {
        guidelines(overlay.context,curvature,warning);
        overlay.map.needsUpdate=true;
      }
    }
    rear.render(rig,renderer,scene);
    nav.lcd.material.map=reverse ? rear.texture:nav.map;
    nav.lcd.scale.x=reverse ? -1:1;
    if(!reverse) {
      if(station && !guide) radioPanel(nav.context,station);
      else navigation(nav.context,rig,unitsPerMetre,guide);
      nav.map.needsUpdate=true;
    }
  }
  function dispose() {
    setActive(false);
    rear.dispose();
    gestures.dispose();
  }
  return {setActive,pose,update,dispose};
}
