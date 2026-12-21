import * as T from "three";
import { pier } from "../plan";
import type { City } from "../scenery";
import { instances, model } from "./model";
import { suspension, wheel, wheelAngle } from "./ride";

const red="#c64230", navy="#193546", cream="#fff0cd";
function gondola() {
  const b=model();
  b.box(navy,[0,-2.81,0],3.42,.18,3.12);
  b.box("#ac6740",[0,-wheel.floorDrop-.03,0],3.25,.06,3);
  b.box(cream,[0,-.26,0],3.52,.17,3.17);
  b.box(navy,[0,-.15,0],3.3,.11,3.06);
  b.span(navy,[0,0,-2.52],[0,0,2.52],.18);
  for(const side of [-1,1]) {
    b.box(cream,[0,-1.85,side*1.49],3.3,.055,.075);
    b.box(navy,[0,-1.91,side*1.49],3.3,.07,.075);
    b.box(navy,[side*1.63,-1.69,0],.085,.095,3.04);
    b.box("#2f575b",[side*1.32,-2.28,0],.53,.16,2.67);
    b.box("#31505c",[side*1.56,-2.02,0],.11,.54,2.67);
    for(const end of [-1,1]) b.box(navy,[side*1.62,-1.49,end*1.48],.105,2.43,.105);
  }
  // Panel rather than a solid box: leave a real floor and benches inside.
  const panels=model();
  for(const s of [-1,1]) {
    panels.box("#ffffff",[s*1.625,-2.24,0],.105,.93,2.95);
    panels.box("#ffffff",[0,-2.47,s*1.47],3.35,.56,.095);
    panels.box("#ffffff",[0,-.38,s*1.55],3.54,.13,.1);
  }
  return [b.finish(),panels.finish()];
}

export function observationWheel(city:City) {
  const {beam,box,solids}=city;
  const {x,wheelZ:z}=pier;
  const {hub,radius,cabins}=wheel;
  const structure=new T.Group();
  structure.name="Alder Eye";
  city.world.add(structure);
  const rotor=new T.Group();
  rotor.position.set(x,hub,z);
  structure.add(rotor);
  const enamel=new T.MeshStandardMaterial({vertexColors:true,metalness:.22,roughness:.48});
  const frame=model(), lights=model();
  for (const side of [-1,1]) {
    const dz=side*2.45;
    for(const dir of [-1,1]) {
      const foot=x+dir*17;
      beam(red,[foot,0,z+side*6],[x,hub,z+side*3.4],1.45);
      beam(cream,[foot,0,z+side*6.9],[x,hub,z+side*4.25],.32);
      box(navy,foot,.84,z+side*6,3.15,1.62,3.7);
      solids.add(foot,z+side*6,3.15,3.7,3.1);
    }
    beam(red,[x-10,18,z+side*4.9],[x+10,18,z+side*4.9],.72);
    for (const r of [radius,radius-2.4]) frame.add(new T.TorusGeometry(r,.26,7,112),cream,[0,0,dz]);
    const ring=(a:number,r:number):[number,number,number]=>[Math.sin(a)*r,-Math.cos(a)*r,dz];
    for(let i=0;i<cabins;i++) {
      const a=i*2*Math.PI/cabins,half=Math.PI/cabins;
      const hanger=ring(a,radius);
      frame.span(cream,[0,0,dz*.6],hanger,.135);
      frame.span(cream,hanger,ring(a+half,radius-2.4),.16);
      frame.span(cream,hanger,ring(a-half,radius-2.4),.16);
      if(i%2===0) frame.span("#408091",ring(a,4),ring(a+half,radius-2.4),.09);
      for (let j=0;j<5;j++) {
        const lamp=ring(a+j*half*.4,radius);
        lamp[2]+=side*.26;
        lights.box(j===0 ? "#ffb348":"#fff4b8",lamp,.29,.29,.25);
      }
    }
    frame.add(new T.TorusGeometry(3.68,.35,8,40),red,[0,0,dz]);
  }
  frame.add(new T.CylinderGeometry(2.88,2.88,9.2,32).rotateX(Math.PI/2),navy,[0,0,0]);
  for (const s of [-1,1]) {
    frame.add(new T.TorusGeometry(2.47,.18,6,48),cream,[0,0,s*4.6]);
    for(let i=0;i<8;i++) frame.span("#ffc861",[0,0,s*4.62],
      [Math.sin(i*Math.PI/4)*1.82,Math.cos(i*Math.PI/4)*1.82,s*4.62],.32);
  }
  const spokes=new T.Mesh(frame.finish(),enamel);
  spokes.castShadow=true;
  rotor.add(spokes,new T.Mesh(lights.finish(),
    new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})));

  const [car,panels]=gondola();
  const fleet=instances(structure,car,cabins,enamel);
  const colors=instances(structure,panels,cabins,new T.MeshStandardMaterial({roughness:.34}));
  const sphere=new T.Sphere(new T.Vector3(x,hub,z),radius+5);
  for (const m of [fleet,colors]) {
    m.boundingSphere=sphere;
    m.castShadow=true;
  }
  const palette=[red,"#169698","#eda231","#166895"];
  for(let i=0;i<cabins;i++) colors.setColorAt(i,new T.Color(palette[i%4]));
  const transform=new T.Matrix4();
  function update(time:number) {
    rotor.rotation.z=wheelAngle(time);
    for(let i=0;i<cabins;i++) {
      const at=suspension(time,i);
      transform.makeTranslation(at.x,at.y,at.z);
      fleet.setMatrixAt(i,transform);
      colors.setMatrixAt(i,transform);
    }
    fleet.instanceMatrix.needsUpdate=colors.instanceMatrix.needsUpdate=true;
  }
  update(0);
  return update;
}
