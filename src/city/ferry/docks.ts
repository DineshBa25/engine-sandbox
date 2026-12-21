import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { model } from "../harbor/model";
import { pier } from "../plan";
import { entrance, notice, ports, quay, type Passage } from "./line";
import { ring } from "./vessel";

const paint="#125764",yellow="#fbb438",ivory="#fff5db", navy="#142f42";

export function gates(parent:T.Object3D,z:number) {
  const b=model();
  for(const y of [.16,.63,1.1]) b.box(y===1.1 ? yellow:paint,[0,y,0],entrance,.071,.076);
  for(let i=-2;i<=2;i++) b.box(paint,[i*entrance*.191,.63,0],.043,.94,.05);
  const geometry=b.finish(),material=new T.MeshStandardMaterial({vertexColors:true});
  const a=new T.Mesh(geometry,material),c=a.clone();
  parent.add(a,c);
  return (f:number)=>{
    a.position.set(-entrance*(.5+f),0,z);
    c.position.set(-a.position.x,0,z);
  };
}

export function dock(world:T.Group,index:number) {
  const port=ports[index],dest=ports[1-index];
  const pierHead=new T.Group(),b=model();
  pierHead.position.set(port.x,pier.deck,quay);
  pierHead.name=port.name+" ferry landing";
  world.add(pierHead);
  for(const side of [-1,1]) {
    b.box(paint,[side*entrance,1.855,.42],.18,3.71,.18);
    b.box(yellow,[side*entrance,.96,.42],.2,.81,.2);
    b.box(paint,[side*3.15,.6,.42],.11,1.22,.139);
    b.box(navy,[side*8,-1.57,-.32],.72,4.2,.64);
    b.box(ivory,[side*8,.31,-.32],.73,.34,.65);
    b.box("#292d33",[side*8,-1.2,-.728],1.19,2.28,.159);
    ring(b,side*4,.75,.62);
    for(let i=0;i<=7;i++) b.box(yellow,[side*(.26+i*.47),.012,1.14],.29,.023,.42);
  }
  b.box(navy,[0,3.03,.43],5,1.33,.27);
  b.box(yellow,[0,3.691,.43],5.22,.085,.47);
  b.box(paint,[0,3.753,.43],5.3,.076,.56);
  const mesh=new T.Mesh(b.finish(),new T.MeshStandardMaterial({vertexColors:true}));
  pierHead.add(mesh);
  const map=canvasMap(1024,256,()=>{});
  const board=new T.Mesh(new T.PlaneGeometry(4.89,1.24),new T.MeshBasicMaterial({map}));
  board.position.set(0,3.03,.57);
  const back=board.clone();
  back.rotation.y=Math.PI;
  back.position.z=.29;
  pierHead.add(board,back);
  const door=gates(pierHead,.32);
  let previous="";
  return (boat:Passage)=>{
    door(boat.from===port ? boat.gate:0);
    const status=notice(port,boat);
    if(previous===status) return;
    previous=status;
    const c=map.image.getContext("2d")!;
    c.fillStyle=navy;
    c.fillRect(0,0,1024,256);
    c.fillStyle=yellow;
    c.fillRect(23,24,116,116);
    c.fillStyle=navy;
    c.font="900 73px sans-serif";
    c.fillText("F1",33,109);
    c.fillStyle=ivory;
    c.font="bold 98px sans-serif";
    c.fillText(dest.name,179,117,799);
    c.fillStyle=boat.from===port && boat.open ? "#71f2ac":yellow;
    c.font="bold 64px monospace";
    c.fillText(status.toUpperCase(),177,221);
    map.needsUpdate=true;
  };
}
