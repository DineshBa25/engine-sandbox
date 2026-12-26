import * as T from "three";
import { canvasMap, pendingCanvasMap } from "../../aircraft/geometry";
import { model } from "../harbor/model";
import { turnCurvature, turnSignal } from "../mobility";
import type { Point } from "../plan";
import type { City } from "../scenery";
import { shopGlass } from "../weather/shopGlass";
import { arrival, doors, type Bus } from "./line";
import { axles, buildCoach, leafPosition, radius } from "./coach";

const ink="#10222e",cream="#fff5de",yellow="#ffc34c";
function paintDisplay(c:CanvasRenderingContext2D,title:string,sub?:string) {
  c.fillStyle=ink;
  c.fillRect(0,0,1024,160);
  c.fillStyle=yellow;
  c.fillRect(14,12,136,136);
  c.fillStyle=ink;
  c.font="900 114px sans-serif";
  c.fillText("7",50,121);
  if(sub) {
    c.fillStyle="#69f1d9";
    c.font="bold 40px monospace";
    c.fillText(sub,186,51);
  }
  c.fillStyle=sub ? cream:yellow;
  c.font=sub ? "bold 84px sans-serif":"bold 108px monospace";
  c.fillText(title,181,sub ? 134:117,810);
}

function display(title:string,sub?:string) {
  const map=canvasMap(1024,160,c=>paintDisplay(c,title,sub));
  return new T.MeshBasicMaterial({toneMapped:false,map});
}

// Keep a single attached texture for each coach so the scene can release it
// even after many changes of destination. Distant coaches need no pixels.
function stopDisplay(){
  const map=pendingCanvasMap();
  const material=new T.MeshBasicMaterial({toneMapped:false,map});
  let last:string|undefined,stopped=false;
  function update(title:string,here:boolean){
    if(last===title && stopped===here)return;
    const canvas:HTMLCanvasElement=map.image;
    if(last===undefined){canvas.width=1024;canvas.height=160;}
    paintDisplay(canvas.getContext("2d")!,title,here ? "NOW AT":"NEXT STOP");
    map.needsUpdate=true;
    last=title;
    stopped=here;
  }
  return {material,update};
}

function distant() {
  const m=model();
  m.box("#00747a",[0,.746,0],7.95,.933,2.35);
  m.box("#142c39",[0,1.884,0],7.928,1.413,2.34);
  m.box("#e0ebe8",[0,1.086,0],7.975,.215,2.37);
  m.box("#1c8688",[0,2.678,0],7.93,.188,2.35);
  m.box(cream,[-.28,2.896,0],5.86,.277,1.85);
  for(const x of axles) m.box(ink,[x,.267,0],.641,.534,2.328);
  return m.finish();
}

export function* buildMotorPool(city:City,buses:Bus[]) {
  const shape=yield* buildCoach();
  yield;
  const far=distant();
  const paint=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.51});
  const trim=new T.MeshStandardMaterial({vertexColors:true,roughness:.79,emissive:"#151e27"});
  const glass=shopGlass(new T.MeshPhysicalMaterial({color:"#90bdd3",roughness:.14,transparent:true,
    opacity:.188,depthWrite:false,side:T.DoubleSide}),city.front);
  const bulb=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const dark=bulb.clone();
  dark.color.setScalar(.22);
  const panel=new T.PlaneGeometry(1,160/1024);
  const name=display("MARKET LOOP");
  const logo=display("Alder Transit","100% ELECTRIC");
  const poster=new T.MeshBasicMaterial({toneMapped:false,map:canvasMap(768,368,c=>{
    c.fillStyle="#15304b";c.fillRect(0,0,768,368);
    c.fillStyle="#ffb15d";c.beginPath();c.arc(129,208,101,0,2*Math.PI);c.fill();
    c.fillStyle=cream;c.font="900 76px sans-serif";c.fillText("SOUND PIER",226,131,508);
    c.fillStyle="#ffc49e";c.font="bold 43px monospace";c.fillText("LIVE / 94.7 FM",275,199);
    for(let i=0;i<3;i++) {
      c.fillStyle=["#23b3ab","#0f737f","#103359"][i];
      c.beginPath();
      for(let x=0;x<=768;x+=4) c.lineTo(x,253+36*i+25*Math.sin(x*.016+i));
      c.lineTo(768,368);c.lineTo(0,368);c.fill();
    }
  })});
  yield;
  const proxy=new T.PlaneGeometry(9.82,3.83).rotateX(-Math.PI/2);
  const shade=new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.49,
    map:canvasMap(128,64,c=>{
      c.fillStyle="#080d14";
      c.filter="blur(5px)";
      c.fillRect(11,11,106,42);
    })});
  const fleet=buses.map((bus,i)=>{
    const root=new T.Group(),close=new T.Group(),low=new T.Mesh(far,paint);
    const hull=new T.Mesh(shape.shell,paint);
    const cabin=new T.Mesh(shape.cabin,trim);
    const brake=new T.Mesh(shape.brakes,bulb);
    const shadow=new T.Mesh(proxy,shade);
    shadow.position.y=.09;
    hull.castShadow=true;
    root.name="Alder Transit / 7 / EV "+(41+i);
    root.add(low,close);
    close.add(hull,cabin,brake,shadow,new T.Mesh(shape.windows,glass),new T.Mesh(shape.running,bulb));
    function sign(material:T.MeshBasicMaterial,x:number,y:number,z:number,yaw:number,width:number,height=width*160/1024) {
      const mesh=new T.Mesh(panel,material);
      mesh.rotation.y=yaw;
      mesh.position.set(x,y,z);
      mesh.scale.set(width,height*1024/160,1);
      close.add(mesh);
      return mesh;
    }
    sign(name,3.971,2.504,0,Math.PI/2,1.943);
    sign(name,-3.977,2.298,0,-Math.PI/2,1.865);
    sign(poster,-3.986,1.493,0,-Math.PI/2,1.408,.674);
    const next=stopDisplay();
    sign(next.material,2.579,2.373,0,-Math.PI/2,1.706).name="Market Loop / stop display";
    const sides=[-1,1].map(s=>{
      sign(logo,-1.038,.638,1.193*s,s===1 ? 0:Math.PI,1.436);
      const indicator=new T.Mesh(shape.signal,bulb);
      indicator.scale.z=s;
      const door=new T.Mesh(shape.leaf,paint);
      door.add(new T.Mesh(shape.pane,glass));
      close.add(indicator,door);
      const tires=axles.map(x=>{
        const tire=new T.Mesh(shape.wheel,paint);
        tire.scale.z=s;
        tire.position.set(x,radius,s*1.012);
        close.add(tire);
        return tire;
      });
      return {door,tires,indicator,s};
    });
    city.world.add(root);
    return (eye:Point,time:number)=>{
      const distance=Math.hypot(bus.x-eye.x,bus.z-eye.z);
      root.position.set(bus.x,0,bus.z);
      root.rotation.y=-bus.heading;
      low.visible=distance>125;
      close.visible=!low.visible;
      if(low.visible) return;
      cabin.visible=distance<70;
      const {stop,here}=arrival(bus);
      next.update(stop.name,here);
      const open=doors(bus.bus.elapsed),flash=turnSignal(bus,time);
      brake.material=bus.braking ? bulb:dark;
      const curvature=turnCurvature(bus);
      for(const {door,tires,indicator,s} of sides) {
        indicator.material=s*flash>0 ? bulb:dark;
        door.position.set(...leafPosition(s,open));
        tires[1].rotation.y=-Math.atan((axles[1]-axles[0])*curvature/(1-s*curvature));
        for(const tire of tires) tire.rotation.z=-bus.odometer/radius;
      }
    };
  });
  return (eye:Point,time:number)=>{for(const draw of fleet) draw(eye,time);};
}
