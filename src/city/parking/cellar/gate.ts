import * as T from "three";
import {model} from "../../harbor/model";
import {charcoal,gold,ivory,cedar,type Kit} from "../kit";
import {cellar} from "../sites";
import {grilleName} from "./plan";

export function cellarDoor({b,lit,sign,root}:Kit){
  const {entry:x,centre:z,door:w}=cellar;
  b.box(charcoal,[x,3.66,z],.711,1.036,4.424);
  for(const s of [-1,1]){
    const u=x+.374*s;
    sign(u,3.594,z,3.219,.781,s*Math.PI/2,"THE CELLAR","08     /     PRIVATE RESERVE");
    b.box(cedar,[x,1.61,z+s*(w+.19)],.893,3.22,.544);
    lit.box("#ffd69e",[x-.469,1.61,z+s*(w+.203)],.083,3.09,.072);
    for(const j of [-1,1]){
      b.box(gold,[u+j*.107,1.61,z+s*(w-.023)],.042,3.104,.074);
      b.box(gold,[u+j*.107,3.05,z],.04,.081,3.241);
    }
    b.box(gold,[x,1.157,z+s*(w+.411)],1.049,.466,.156);
    lit.box("#7affd4",[x,1.209,z+s*(w+.412)],1.058,.13,.074);
  }
  const leaf=model();
  const width=w+.04;
  leaf.box("#452a24",[0,1.576,width/2],.142,3.152,width);
  for(let j=0;j<18;j++) {
    leaf.box(j%3 ? cedar:"#945e45",[0,1.567,.046+j*.093],.154,3.124,.077);
  }
  for(const s of [-1,1]) {
    for(const y of [.22,2.907])leaf.box(gold,[.077*s,y,width/2],.035,.061,width);
    for(const a of [.029,width-.052])leaf.box(gold,[.074*s,1.58,a],.051,3.106,.034);
    for(let j=0;j<5;j++) {
      const arc=new T.TorusGeometry(.655-.071*j,.016,6,40);
      leaf.add(arc.rotateY(Math.PI*.5),gold,[.094*s,1.56,width/2]);
    }
    for(const y of [1.083,2.01])leaf.box(gold,[.147*s,y,.163],.229,.036,.043);
    leaf.box(ivory,[.251*s,1.548,.163],.056,1.193,.058);
  }
  const door=new T.InstancedMesh(leaf.finish(),new T.MeshStandardMaterial({vertexColors:true,roughness:.44,metalness:.27}),2);
  door.name=grilleName;
  door.frustumCulled=false;
  door.position.set(x,0,z);
  root.add(door);
  poseDoor(door,0);
}

export function poseDoor(door:T.InstancedMesh,travel:number) {
  const gap=travel*(cellar.door+.23);
  const m=new T.Matrix4();
  door.setMatrixAt(0,m.makeTranslation(0,0,gap));
  door.setMatrixAt(1,m.makeRotationY(Math.PI).setPosition(0,0,-gap));
  door.instanceMatrix.needsUpdate=true;
}
