import * as T from "three";
import {canvasMap} from "../geometry";
import {model} from "../../city/harbor/model";
import {alloy,finish,navy,paint,place,steel} from "./shape";

function concrete(){
  const map=canvasMap(2048,2048,c=>{
    c.fillStyle="#28313b";c.fillRect(0,0,2048,2048);
    c.translate(1024,1024);c.scale(24,24);
    c.strokeStyle="#1a242d";c.lineWidth=.055;
    for(let i=-9;i<=9;i++){
      c.beginPath();c.moveTo(-44,5*i);c.lineTo(44,5*i);c.stroke();
      c.beginPath();c.moveTo(5*i,-44);c.lineTo(5*i,44);c.stroke();
    }
    c.strokeStyle="#a2b3b889";c.lineWidth=.03;
    for(const r of [20,20.17]){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();}
    c.fillStyle="#e9b954";
    for(let i=0;i<144;i++){
      c.rotate(Math.PI/72);
      c.fillRect(20.22,-.03,i%6 ? .238:.566,.063);
    }
    for(const s of [-1,1]){
      c.fillRect(-23,21.773*s,46,.1);
      c.fillRect(-23,.877*s,10,.076);
      c.fillRect(-16,.879*s,.095,1.062*s);
      for(let i=0;i<14;i++)c.fillRect(-20+i*.402,.935*s,.156,.398*s);
      c.strokeStyle="#bbcad086";c.lineWidth=.035;
      c.setLineDash([.206,.108]);c.beginPath();c.arc(-3.1,s*5.72,3.74,0,Math.PI*2);c.stroke();
      c.setLineDash([]);
    }
    c.fillStyle="#acbfcb79";c.font="bold 1.18px monospace";c.textAlign="center";
    c.fillText("BAY    07",0,24.01);
  });
  return map;
}

export function hangar(){
  const root=new T.Group(),b=model(),lit=model();
  root.name="Maintenance hangar 07";
  const ground=finish(root,new T.PlaneGeometry(85.334,85.334).rotateX(-Math.PI/2),
    new T.MeshStandardMaterial({map:concrete(),roughness:.688,metalness:.117}));
  ground.castShadow=false;
  for(const s of [-1,1]){
    b.box("#334253",[s*39,10,0],.6,24,81);
    b.box("#334253",[0,10,s*39],81,24,.6);
    for(let i=-6;i<=6;i++){
      const u=i*6;
      b.box(navy,[u,9.62,s*38.32],.375,20.64,.721);
      b.box(navy,[s*38.32,9.62,u],.721,20.64,.375);
      b.box("#516172",[u,9.61,s*38.25],.102,19.32,.808);
      for(let j=0;j<6;j++){
        const h=5.984+j*1.523;
        const c=j%2 ? "#49607c":"#5b7492";
        lit.box(c,[u,h,s*38.66],5.52,1.382,.07);
        lit.box(c,[s*38.66,h,u],.07,1.382,5.52);
      }
      b.box("#24323f",[u,2.351,s*38.67],5.492,4.69,.13);
      b.box("#41505f",[s*38.51,2.351,u],.27,4.69,5.52);
      for(const y of [3.63,4.1,4.4]){
        b.box(steel,[u,y,s*38.407],5.482,.035,.152);
      }
      if(!(i%2)){
        b.box("#465a6b",[u,19,0],.327,.311,78);
        for(const z of [-19,0,19]){
          b.box(navy,[u,17.744,z],.904,.359,10.526);
          lit.box("#bed6f2",[u,17.519,z],.57,.117,10.412);
        }
      }
    }
    for(let i=-6;i<6;i++){
      const u=i*6;
      b.span("#263445",[u,15,s*38],[u+3,19.62,s*38],.237);
      b.span("#263445",[u+3,19.62,s*38],[u+6,15,s*38],.237);
      b.span("#263445",[s*38,15,u],[s*38,19.62,u+3],.237);
      b.span("#263445",[s*38,19.62,u+3],[s*38,15,u+6],.237);
    }
    for(const y of [.71,14.64,19.91]){
      b.box(y<1 ? "#eca550":navy,[0,y,s*38.034],78,.23,.15);
      b.box(y<1 ? "#eca550":navy,[s*38.034,y,0],.15,.23,78);
    }
    for(let i=0;i<7;i++){
      const x=-29+i*8.76;
      b.box("#273744",[x,.617,s*33],1.811,1.183,1.12);
      for(let j=0;j<6;j++)b.box(i%3 ? "#b7492d":"#497a92",[x,.276+j*.129,s*32.437],1.756,.114,.044);
      b.box(steel,[x,1.22,s*33],1.872,.086,1.221);
    }
  }
  b.box("#141e28",[0,20.821,0],81,.37,81);
  const walls=finish(root,b.finish(),alloy(.81,.126));
  walls.castShadow=false;
  finish(root,lit.finish(),new T.MeshBasicMaterial({vertexColors:true})).castShadow=false;
  const sign=canvasMap(1024,192,c=>{
    c.fillStyle="#152533";c.fillRect(0,0,1024,192);
    c.fillStyle="#efb058";c.fillRect(0,0,174,192);
    c.fillStyle="#162632";c.font="bold 111px monospace";c.fillText("07",18,128);
    c.fillStyle=paint;c.font="bold 73px sans-serif";c.fillText("ALDER  /  TECHNICAL",229,127,754);
  });
  for(const a of [0,Math.PI,Math.PI/2,-Math.PI/2]){
    const holder=place(root,[0,0,0]);holder.rotation.y=a;
    const board=finish(holder,new T.PlaneGeometry(11.7,2.194),new T.MeshBasicMaterial({map:sign}));
    board.position.set(0,2.569,-37.69);board.castShadow=false;
  }
  return root;
}
