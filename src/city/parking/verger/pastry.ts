import * as T from "three";
import {model} from "../../harbor/model";
import {turn,ring,type Builder} from "../../highlands/interiors/decor";
import type {Kit} from "../kit";
import {counter,sweets} from "./plan";
import {wine,chalk,brass,petal,green,teak} from "./architecture";

const crust="#cc762e",cream="#fff1c3",chocolate="#5a211b",red="#e22b3b",lime="#81a634";
function pastry(b:Builder,type:number,x:number,y:number,z:number){
  if(type===0){
    turn(b,crust,[x,y,z],[[.119,0],[.132,.041],[.127,.061],[.117,.059],[0,.044]],14);
    for(let i=0;i<7;i++){
      const a=i*.611-1.88;
      b.add(new T.IcosahedronGeometry(1).scale(.033,.019,.071).rotateY(a),"#fdd68a",
        [x+.045*Math.sin(a),y+.059+.001*i,z+.045*Math.cos(a)]);
    }
    b.add(new T.IcosahedronGeometry(.026),red,[x,y+.078,z]);
    b.span(chocolate,[x+.064,y+.077,z-.043],[x-.018,y+.178,z-.067],.014);
  }else if(type===1){
    for(const [j,c] of [lime,cream,red,cream,petal].entries()){
      b.add(new T.CylinderGeometry(.109,.109,.027,10),c,[x,y+.014+j*.027,z]);
    }
    for(let i=0;i<3;i++){
      const a=i*Math.PI*2/3;
      b.add(new T.IcosahedronGeometry(.042).scale(1,1.279,1),red,[x+.045*Math.sin(a),y+.159,z+.045*Math.cos(a)]);
    }
    b.add(new T.IcosahedronGeometry(.039).scale(1.69,.37,.779).rotateZ(.676),lime,[x-.046,y+.189,z-.035]);
  }else{
    for(const [i,c] of ["#93437d","#ec8fa1","#efbb48"].entries()){
      const a=i*2.095;
      const u=x+.078*Math.cos(a),v=z+.078*Math.sin(a);
      turn(b,c,[u,y,v],[[.042,0],[.067,.02],[.067,.031],[.056,.034],[.067,.06],[.059,.079],[.044,.085],[0,.085]],10);
      b.add(new T.CylinderGeometry(.068,.068,.017,10),cream,[u,y+.046,v]);
    }
  }
}

function dish(b:Builder,x:number,y:number,z:number,r:number){
  turn(b,chalk,[x,y,z],[[.53*r,0],[r,.032],[r,.039],[.67*r,.019],[0,.018]],24);
  ring(b,brass,[x,y+.037,z],r*.962,.005);
}

export function pastryCart({b,root}:Kit){
  for(let i=0;i<3;i++)for(let t=0;t<2;t++)for(let j=-3;j<=3;j++){
    const x=counter+.419+.054*t,y=.723+t*.337,z=sweets[i].v+j*.314;
    pastry(b,i,x,y,z);
  }
  // A single, reusable plated serving. Keep the tarts in the display
  // case; bring out a fresh portion at the selected table.
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.45,emissive:"#402023"});
  const tray=sweets.map(({name},i)=>{
    const batch=model();
    dish(batch,0,0,0,.21);
    pastry(batch,i,0,.019,0);
    batch.box(brass,[.003,.011,-.239],.292,.013,.014);
    batch.box(teak,[.087,.016,-.239],.149,.019,.033);
    for(let j=-1;j<=1;j++)batch.box(brass,[-.163,.011,-.239+.014*j],.071,.011,.007);
    const plate=new T.Mesh(batch.finish(),material);
    plate.name="Le Verger / "+name;
    plate.visible=false;
    root.add(plate);
    return plate;
  });
  return (table?:{x:number;z:number},sweet=-1)=>{
    for(const [i,plate] of tray.entries()){
      plate.visible=!!table && i===sweet;
      if(plate.visible)plate.position.set(table!.x-.293,.836,table!.z);
    }
  };
}

export function china(b:Builder,x:number,z:number,s:number){
  const y=.834;
  dish(b,x,y,z,.144);
  turn(b,chalk,[x,y+.022,z],[[.061,0],[.088,.09],[.086,.124],[.079,.124],[.079,.091],[0,.091]]);
  ring(b,brass,[x,y+.136,z],.084,.005);
  b.add(new T.CylinderGeometry(.075,.075,.011,16),"#702912",[x,y+.127,z]);
  b.add(new T.TorusGeometry(.041,.008,5,11),wine,[x+.084*s,y+.096,z]);
}

export function teapot(b:Builder,x:number,y:number,z:number){
  turn(b,green,[x,y,z],[[.086,0],[.136,.055],[.141,.153],[.091,.216],[.101,.239],[0,.237]]);
  ring(b,brass,[x,y+.226,z],.1,.009);
  b.add(new T.IcosahedronGeometry(.031),brass,[x,y+.263,z]);
  b.add(new T.TorusGeometry(.086,.017,6,13).rotateY(Math.PI/2),brass,[x,y+.136,z-.146]);
  b.span(green,[x,y+.087,z+.08],[x,y+.237,z+.237],.051);
}
