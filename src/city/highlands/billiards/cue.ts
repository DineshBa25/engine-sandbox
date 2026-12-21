import * as T from "three";
import {model} from "../../harbor/model";
import {walnut,brass,white,type House} from "../houseKit";
import {ballRadius} from "../interiors/break";
import {upper} from "../floors";
import {tableX,tableZ,ballY,type Match} from "./match";

function stick(h:House){
  const b=model();
  let offset=0;
  function part(len:number,c:string,r0:number,r1=r0){
    b.add(new T.CylinderGeometry(r0,r1,len,12).rotateZ(-Math.PI/2),c,[-offset-len*.5,0,0]);
    offset+=len;
  }
  part(.017,"#4796a2",.011);
  part(.042,white,.011);
  part(.802,"#e6bd77",.011,.018);
  part(.022,brass,.018);
  part(.215,walnut,.018,.021);
  part(.011,brass,.021);
  part(.383,"#1e3031",.021,.024);
  part(.028,brass,.024);
  part(.032,walnut,.024);
  return h.movable(h.room,b,"Billiards / inlaid cue",
    new T.MeshBasicMaterial({vertexColors:true}));
}

export function sight(h:House,game:Match){
  const cue=stick(h);
  const geometry=new T.BufferGeometry();
  const line=new T.LineSegments(geometry,new T.LineBasicMaterial({vertexColors:true}));
  const n=53;
  const vertices=new T.BufferAttribute(new Float32Array(6*n),3);
  const colors=new T.BufferAttribute(new Float32Array(6*n),3);
  geometry.setAttribute("position",vertices);
  geometry.setAttribute("color",colors);
  const correct=new T.Color("#ffce77"),chalk=new T.Color("#ecffff");
  for(let i=0;i<2*n;i++){
    const c=i>=64 ? correct:chalk;
    colors.setXYZ(i,c.r,c.g,c.b);
  }
  line.position.set(tableX,upper+ballY,tableZ);
  line.name="Billiards / first contact";
  line.frustumCulled=false;
  h.room.add(line);
  let oldAngle=NaN,oldPower=0;
  return ()=>{
    const active=game.playing && !game.shot.running && game.cleared<15;
    cue.visible=line.visible=active;
    if(!active){oldAngle=NaN;return;}
    if(oldAngle===game.angle && oldPower===game.power)return;
    oldAngle=game.angle;oldPower=game.power;
    const {x,z}=game.shot.balls[0],a=game.angle,dx=Math.cos(a),dz=Math.sin(a);
    const gap=ballRadius+.018+oldPower*.00148;
    cue.position.set(tableX+x-gap*dx,upper+ballY+.028,tableZ+z-gap*dz);
    cue.rotation.set(0,-a,-.074,"YXZ");
    const target=game.guide();
    let j=0;
    function segment(u:number,v:number,s:number,t:number){
      vertices.setXYZ(j++,u,0,v);vertices.setXYZ(j++,s,0,t);
    }
    for(let i=0;i<32;i++){
      const start=(i+.24)*target.d/32,end=(i+.77)*target.d/32;
      segment(x+dx*start,z+dz*start,x+dx*end,z+dz*end);
    }
    const {x:u,z:v,hit}=target;
    for(let i=0;i<20;i++){
      const b=i*2*Math.PI/20,c=(i+1)*2*Math.PI/20;
      segment(u+ballRadius*Math.cos(b),v+ballRadius*Math.sin(b),u+ballRadius*Math.cos(c),v+ballRadius*Math.sin(c));
    }
    if(hit){
      const a=Math.atan2(hit.z-v,hit.x-u);
      segment(hit.x,hit.z,hit.x+Math.cos(a)*.29,hit.z+Math.sin(a)*.29);
    }else segment(u,v,u,v);
    vertices.needsUpdate=true;
  };
}
