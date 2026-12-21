import * as T from "three";
import {canvasMap} from "../../../aircraft/geometry";
import {gold,ivory,type Kit} from "../kit";

const name="Glasshouse / wall chronometer";
const tau=Math.PI*2;
function dial(c:CanvasRenderingContext2D){
  c.translate(512,512);
  const face=c.createRadialGradient(0,-59,68,0,0,507);
  face.addColorStop(0,"#24545a");
  face.addColorStop(.92,"#0a252e");
  face.addColorStop(1,"#04101c");
  c.fillStyle=face;c.fillRect(-512,-512,1024,1024);
  c.textAlign="center";c.textBaseline="middle";
  for(let i=0;i<60;i++) {
    const angle=i*tau/60;
    c.save();c.rotate(angle);
    c.fillStyle=i%5 ? ivory:"#ffdca1";
    c.fillRect(i%5 ? -2:-7,-488,i%5 ? 4:14,i%5 ? 31:63);
    c.restore();
    if(i%5)continue;
    c.fillStyle=ivory;c.font="bold 71px serif";
    c.fillText(String(i/5||12),Math.sin(angle)*370,-Math.cos(angle)*370);
  }
  c.fillStyle="#ecbe7e";c.font="bold 49px serif";
  c.fillText("G L A S S H O U S E",0,-166,408);
  c.font="bold 21px sans-serif";
  c.fillText("A L D E R    H E I G H T S",0,179);
  c.font="bold 46px serif";c.fillText("08",0,126);
  for(const r of [67,298,417]){
    c.beginPath();c.arc(0,0,r,0,tau);
    c.strokeStyle="#d0a365";c.lineWidth=2;c.stroke();
  }
}

export function clock({b,root}:Kit,end:number) {
  const wall=new T.Group();
  wall.name=name;
  wall.rotation.y=-Math.PI/2;
  wall.position.set(end-.672,1.985,0);
  root.add(wall);
  b.add(new T.CylinderGeometry(1.812,1.812,.121,64).rotateZ(Math.PI/2),"#192732",[end-.603,1.985,0]);
  b.add(new T.TorusGeometry(1.78,.071,7,80).rotateY(Math.PI/2),gold,[end-.676,1.985,0]);
  b.add(new T.CylinderGeometry(.082,.096,.13,16).rotateZ(Math.PI/2),gold,[end-.777,1.985,0]);
  const print=new T.Mesh(new T.CircleGeometry(1.746,72),new T.MeshBasicMaterial({map:canvasMap(1024,1024,dial)}));
  wall.add(print);
  for(const [i,length] of [.923,1.383,1.621].entries()) {
    const geo=new T.BoxGeometry([.073,.047,.016][i],length+.278,.021);
    geo.translate(0,(length-.278)*.5,.025+.028*i);
    const material=new T.MeshBasicMaterial({color:[gold,ivory,"#ff6a42"][i]});
    wall.add(new T.Mesh(geo,material));
  }
  let previous=-1;
  return (seconds:number)=>{
    if(Math.floor(seconds)===previous)return;
    previous=Math.floor(seconds);
    const now=new Date();
    const local=now.getHours()*3600+now.getMinutes()*60+now.getSeconds();
    wall.children[1].rotation.z=-tau*local/43200;
    wall.children[2].rotation.z=-tau*local/3600;
    wall.children[3].rotation.z=-tau*local/60;
  };
}
