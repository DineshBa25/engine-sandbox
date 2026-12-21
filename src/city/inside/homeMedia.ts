import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import {model,instances} from "../harbor/model";
import type {Layout,Bay} from "./layout";
import type {Switches} from "./residence";

// One mesh for a whole school. Work in the cabinet's local coordinates so
// the fish stay inside the glass on either side of the mirrored floor plan.
function aquarium(root:T.Group,b:Bay){
  const fish=model();
  fish.add(new T.SphereGeometry(1,10,7).scale(.139,.067,.066),"#ffe9ab",[0,0,0]);
  fish.add(new T.ConeGeometry(.083,.109,6).rotateZ(-Math.PI/2),"#ff8c38",[-.147,0,0]);
  for(const s of [-1,1])fish.add(new T.SphereGeometry(.014,6,4),"#152634",[.076,.015,s*.052]);
  const school=instances(root,fish.finish(),8,new T.MeshBasicMaterial({vertexColors:true}));
  const pose=new T.Object3D();
  school.position.set(b.x,0,b.z);
  school.rotation.y=-b.turn*Math.PI/2;
  school.scale.set(b.turn ? b.d/3.4:b.w/3.4,1,Math.min((b.turn ? b.w:b.d)/2.6,1.17));
  school.boundingSphere=new T.Sphere(new T.Vector3(0,1.4,0),2);
  for(let i=0;i<school.count;i++)
    school.setColorAt(i,new T.Color(i%3===1 ? "#ff9452":"#fffdf1"));
  return (time:number)=>{
    for(let i=0;i<school.count;i++){
      const t=time*(.33+.024*i)+i*2.41;
      pose.position.set((1.29-.071*(i%3))*Math.sin(t),1.34+(i%4)*.087+.075*Math.sin(t*3),.49+.324*Math.cos(t));
      pose.rotation.y=Math.atan2(.32*Math.sin(t),Math.cos(t));
      pose.scale.setScalar(.74+.094*(i%4));
      pose.updateMatrix();
      school.setMatrixAt(i,pose.matrix);
    }
    school.instanceMatrix.needsUpdate=true;
  };
}

function television(root:T.Group,b:Bay,state:Switches){
  const map=canvasMap(768,432,c=>{
    const sky=c.createLinearGradient(0,0,0,432);
    sky.addColorStop(0,"#386397");sky.addColorStop(.64,"#ffbd7c");sky.addColorStop(1,"#394971");
    c.fillStyle=sky;c.fillRect(0,0,768,432);
    c.fillStyle="#fff0be";c.beginPath();c.arc(516,184,72,0,Math.PI*2);c.fill();
    for(let i=0;i<4;i++){
      c.fillStyle=["#ba7681","#815679","#563e68","#192a46"][i];
      c.beginPath();c.moveTo(0,432);
      for(let x=0;x<=784;x+=16)c.lineTo(x,202+i*48+45*Math.sin(.009*x+i)+14*Math.cos(.043*x+i));
      c.lineTo(768,432);c.fill();
    }
    c.fillStyle="#fff8e4";c.font="600 19px monospace";c.fillText("ALDER  /  07",42,52);
    c.font="italic 54px Georgia";c.fillText("Beyond the Pass",42,375);
  });
  const picture=new T.Mesh(new T.PlaneGeometry(b.w*.644,1.274),new T.MeshBasicMaterial({map,toneMapped:false}));
  picture.position.set(b.x,1.34,b.z-.392*b.d/2.6);
  root.add(picture);
  return ()=>{picture.visible=state.tv;};
}

export function homeMedia(root:T.Group,l:Layout,state:Switches){
  const screens=l.bays.filter(b=>b.kind==="media").map(b=>television(root,b,state));
  const schools=l.bays.filter(b=>b.kind==="aquarium").map(b=>aquarium(root,b));
  return (seconds:number)=>{
    for(const tick of schools)tick(seconds);
    for(const tick of screens)tick();
  };
}
