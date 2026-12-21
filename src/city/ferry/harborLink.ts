import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { model } from "../harbor/model";
import { seeded } from "../plan";
import { dock, gates } from "./docks";
import { entrance, halfBeam, passage, ports } from "./line";
import { vessel } from "./vessel";

function lettering(parent:T.Group) {
  const map=canvasMap(1024,128,c=>{
    c.fillStyle="#113248"; c.fillRect(0,0,1024,128);
    c.fillStyle="#ffeabd"; c.textAlign="center"; c.font="bold 76px Georgia, serif";
    c.fillText("P O R T   A L D E R",512,96);
    for(const u of [78,946]) {
      c.fillStyle="#e4a54e";
      c.fillRect(u-46,55,92,7); c.fillRect(u-32,73,64,7);
    }
  });
  const geometry=new T.PlaneGeometry(5.6,.55);
  const mat=new T.MeshBasicMaterial({map});
  for(const s of [-1,1]) {
    const side=new T.Mesh(geometry,mat);
    side.position.set(0,2.426,s*.071);
    side.rotation.y=s>0 ? 0:Math.PI;
    const end=side.clone();
    end.position.set(s*10.665,3.753,0);
    end.rotation.y=s*Math.PI/2;
    parent.add(side,end);
  }
}

function wash(world:T.Group) {
  const b=model(),random=seeded(4328);
  for(const s of [-1,1]) for(let i=0;i<164;i++) {
    const x=random()*48,u=s*((i%3 ? 4.2+x*.22:0)+random()*(i%3 ? 2.75:3.87));
    b.faces("#c9f7ee",[[-x,0,u],[-x-1.7,0,u-s*.39],[-x-4,0,u+s*.79]]);
  }
  const wake=new T.Mesh(b.finish(),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,
    transparent:true,depthWrite:false}));
  world.add(wake);
  return wake;
}

export function harborLink(world:T.Group) {
  const ship=new T.Group(),{body,lights}=vessel();
  ship.name="Port Alder ferry";
  const mesh=new T.Mesh(body,new T.MeshStandardMaterial({vertexColors:true,roughness:.58,side:T.DoubleSide}));
  mesh.castShadow=mesh.receiveShadow=true;
  ship.add(mesh,new T.Mesh(lights,new T.MeshBasicMaterial({vertexColors:true})));
  lettering(ship);
  const door=gates(ship,halfBeam-.12);
  const plank=new T.Mesh(new T.BoxGeometry(entrance*2,.09,1).translate(0,-.04,.5),
    new T.MeshStandardMaterial({color:"#849eac"}));
  plank.position.z=halfBeam;
  const radar=new T.Mesh(new T.BoxGeometry(2.56,.175,.21),new T.MeshStandardMaterial({color:"#fff9d9"}));
  radar.position.y=9.05;
  ship.add(plank,radar);
  world.add(ship);
  const wake=wash(world);
  const landings=ports.map((_,i)=>dock(world,i));
  return (time:number)=>{
    const boat=passage(time);
    for(const landing of landings) landing(boat);
    door(boat.gate);
    plank.visible=boat.plank>0;
    plank.scale.z=boat.plank;
    radar.rotation.y=time*1.36;
    ship.position.set(boat.x,boat.y,boat.z);
    const power=Math.abs(boat.speed)/9;
    wake.visible=power>.04;
    wake.material.opacity=power*(.63+.06*Math.sin(time*5.5));
    wake.scale.x=power;
    wake.rotation.y=boat.speed<0 ? Math.PI:0;
    wake.position.set(boat.x-18*Math.sign(boat.speed),-1.94,boat.z);
    return ship.position;
  };
}
