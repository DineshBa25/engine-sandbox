import * as T from "three";
import {model} from "../../harbor/model";
import type {Encounter} from "../../sidewalks";
import type {Point} from "../../plan";
import {ink,white,type House} from "../houseKit";
import {lodge} from "../route";
import {upper as y} from "../floors";
import {ballRadius} from "../interiors/break";
import {match,tableX,tableZ,ballY} from "./match";
import {sight} from "./cue";
import {baize,contacts} from "./cloth";

export function poolTable(h:House,pendants:T.Group){
  const game=match(),shot=game.shot;
  const aim=sight(h,game);
  baize(h);
  const shadow=contacts(h);
  const enamel={roughness:.19,emissive:0x271703};
  const balls=new T.InstancedMesh(new T.SphereGeometry(ballRadius,20,12),new T.MeshStandardMaterial(enamel),16);
  const colors=[ink,"#ffc331","#1a50bc","#e12816","#913292","#ff7722","#287441","#8f1519"];
  const order=[0,1,10,7,9,8,3,4,5,13,12,2,11,6,15,14];
  order.forEach((n,i)=>balls.setColorAt(i,new T.Color(n===0 ? white:colors[n%8])));
  const caps=model();
  for(const s of [-1,1])caps.add(new T.SphereGeometry(ballRadius+.0006,20,5,0,Math.PI*2,0,.945).rotateX(s*Math.PI*.5),white,[0,0,0]);
  const stripes=new T.InstancedMesh(caps.finish(),new T.MeshStandardMaterial({...enamel,vertexColors:true}),7);
  balls.name="Billiards / break";stripes.name="Billiards / stripes";
  h.room.add(balls,stripes);
  const matrix=new T.Matrix4();
  const bounds=new T.Sphere(new T.Vector3(tableX,y+ballY,tableZ),2.1);
  balls.boundingSphere=stripes.boundingSphere=shadow.boundingSphere=bounds;
  let last=0;
  function update(time:number){
    pendants.visible=!game.playing;
    const changed=game.advance(time-last);
    last=time;
    aim();
    if(!changed)return;
    let j=0;
    shot.balls.forEach(({x,z,sunk},i)=>{
      matrix.makeRotationY(x*8+z*10).setPosition(tableX+x,y+(sunk ? .659:ballY),tableZ+z);
      balls.setMatrixAt(i,matrix);
      if(order[i]>8)stripes.setMatrixAt(j++,matrix);
      matrix.setPosition(tableX+x,y+(sunk ? .65:.875),tableZ+z);
      shadow.setMatrixAt(i,matrix);
    });
    balls.instanceMatrix.needsUpdate=stripes.instanceMatrix.needsUpdate=shadow.instanceMatrix.needsUpdate=true;
  }
  const floor=h.root.position.y+y;
  const stool={x:lodge.x+tableX,z:lodge.z+tableZ-1.61};
  const name="Billiard room";
  function seating(p:Point & {height?:number}):Encounter|undefined{
    if(Math.abs((p.height??0)-floor)>.28 ||
      Math.hypot(Math.max(0,Math.abs(p.x-stool.x)-1.72),Math.max(0,Math.abs(p.z-lodge.z-tableZ)-1))>1.11)return;
    return {...stool,name,line:game.strokes ? game.cleared+" / 15 sunk":"Clear the table in the fewest shots",
      action:game.strokes ? "Return to table":"Play pool",reply:"",
      place:{stool,name,pool:game,heading:-Math.PI/2,pitch:-.25,
        cup:{x:lodge.x+tableX-1.31,y:floor+.954,z:lodge.z+tableZ-1.01}}};
  }
  return {update,seating,sound:shot.sound};
}
