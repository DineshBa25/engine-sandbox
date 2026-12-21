import * as T from "three";
import {instances,model} from "../../harbor/model";
import {gold,ivory} from "../../parking/kit";
import {ring,soft,turn} from "../../highlands/interiors/decor";
import type {Pose} from "../../plan";
import type {Encounter} from "../../sidewalks";
import type {Suite} from "../kit";
import {caddie,lantern,moonGarden,pine,shrine} from "./garden";
import {green,ballRadius,cupRadius,holes,round} from "./round";

const cedar="#663a27",bronze="#b37846",honey="#ffc65e";
const {x,y,z,half,edge}=green;

function fairway(k:Suite){
  const {b,lit,solid,board}=k;
  solid(x,z,2*half+.439,2*edge+.514,.367);
  soft(b,cedar,[x,.096,z],half*2+.398,.081,edge*2+.391,.035);
  for(let j=0;j<16;j++){
    b.box(j%2 ? "#42805b":"#397854",[x+half*(j-7.5)/8,y-.02,z],half/8,.04,2*edge);
  }
  for(const s of [-1,1]){
    for(const [h,thick,c] of [[.215,.209,cedar],[.251,.035,gold],[.338,.069,bronze]] as const){
      soft(b,c,[x+s*(half+.091),h,z],.182,thick,edge*2+.349,.016);
      soft(b,c,[x,h,z+s*(edge+.091)],2*half,thick,.182,.016);
    }
    for(let j=-15;j<=15;j++){
      b.add(new T.BoxGeometry(.041,.013,.041).rotateY(Math.PI/4),j%4 ? gold:ivory,[x+j*.276,.374,z+s*(edge+.091)]);
    }
    lit.box(honey,[x,.115,z+s*(edge+.196)],2*half,.029,.016);
    b.box(cedar,[x+s*1.089,1.521,.317],.081,1.647,.096);
    b.box(gold,[x+s*1.089,2.18,.317],.094,.141,.104);
  }
  soft(b,gold,[x,2.325,.317],2.64,.711,.146,.068);
  return board(x,2.325,.394,2.528,.629,0,[
    {title:"CLOUD NINE",line:"THREE HOLES   /   PAR  7",tone:honey},
    ...holes.map((h,i)=>({title:"0"+(i+1)+"   "+h.name.toUpperCase(),line:"ARIA HOUSE   /   PAR  "+h.par,tone:honey})),
    {title:"ROUND COMPLETE",line:"ARIA HOUSE   /   CLOUD SUITE",tone:honey},
  ]);
}

// Each removable island shares its exact radius with the shot solver.
function course(index:number,material:T.Material){
  const h=holes[index],b=model();
  const pin=h.pin;
  b.add(new T.CircleGeometry(cupRadius,32).rotateX(-Math.PI/2),"#0d201b",[pin.x,.006,pin.z]);
  ring(b,ivory,[pin.x,.009,pin.z],cupRadius,.015);
  ring(b,"#b1d493",[h.tee.x,.004,h.tee.z],.16,.007);
  for(const [j,{x,z,r}] of h.islands.entries()){
    turn(b,"#685246",[x,.002,z],[[0,0],[r,0],[r,.123],[.817*r,.142],[0,.142]],32);
    ring(b,gold,[x,.087,z],r,.015);
    b.add(new T.CylinderGeometry(.78*r,.952*r,.088,28),"#82a455",[x,.162,z]);
    if(j===1)shrine(b,x,.2,z,.45);
    else if(index===1)lantern(b,b,x,.2,z,.151);
    else pine(b,x,.192,z,.551);
    for(let n=0;n<15;n++){
      const a=n*2.4;
      b.add(new T.IcosahedronGeometry(.07),["#c3cc78","#e5765f","#346844","#687f41"][n%4],
        [x+Math.sin(a)*r*.72,.177+.043*Math.cos(n),z+Math.cos(a)*r*.72]);
    }
  }
  const mesh=new T.Mesh(b.finish(),material);
  mesh.position.set(x,y,z);
  mesh.name="Cloud Nine / "+h.name;
  return mesh;
}

function flagstick(material:T.Material){
  const b=model();
  for(let i=0;i<8;i++)b.add(new T.CylinderGeometry(.017,.017,.16,10),i%2 ? "#cb3229":ivory,[0,.08+.16*i,0]);
  b.add(new T.SphereGeometry(.032,10,6),gold,[0,1.286,0]);
  for(let j=0;j<8;j++){
    const at=(n:number,t:number):[number,number,number]=>[-n*.052,1.12+t*(8-n)*.016,.036*Math.sin(n*1.07)];
    b.faces(j===2 ? ivory:"#ff4635",[at(j,1),at(j,-1),at(j+1,1),at(j,-1),at(j+1,-1),at(j+1,1)]);
  }
  return new T.Mesh(b.finish(),material);
}

export function putting(k:Suite){
  const {room,hotel:h}=k;
  moonGarden(k);
  caddie(k);
  const score=fairway(k);
  const game=round();
  const ink=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const maps=holes.map((_,i)=>course(i,ink)),flag=flagstick(ink);
  const golfBall=new T.Mesh(new T.SphereGeometry(ballRadius,20,12),new T.MeshStandardMaterial({
    color:"#fffced",emissive:"#c0bfa8",roughness:.59,
  }));
  const spot=new T.Mesh(new T.CircleGeometry(ballRadius*1.25,20).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:"#1d4937"}));
  const guide=instances(room,new T.SphereGeometry(.032,8,6),64,new T.MeshBasicMaterial({color:"#ffed99"}));
  guide.frustumCulled=false;
  const transform=new T.Matrix4();
  room.add(...maps,flag,golfBall,spot);
  let last=-1;
  k.effects.push((_,dt)=>{
    game.advance(dt);
    const ball=game.ball;
    golfBall.position.set(x+ball.x,y+.006+ballRadius*(1-game.fall),z+ball.z);
    golfBall.scale.setScalar(1-game.fall);
    spot.position.set(x+ball.x,y+.005,z+ball.z);
    spot.visible=!game.fall;
    if(last===game.revision)return;
    last=game.revision;
    score(!game.playing ? 0:game.over ? 4:1+game.hole);
    const pin=holes[game.hole].pin;
    maps.forEach((m,i)=>m.visible=i===game.hole);
    flag.position.set(x+pin.x,y,z+pin.z);
    flag.visible=!game.playing;
    guide.visible=game.playing && !game.moving && !game.settled;
    if(!guide.visible)return;
    const path=game.guide();
    guide.count=Math.min(64,path.length);
    for(let j=0;j<guide.count;j++){
      const p=path[j];
      guide.setMatrixAt(j,transform.makeTranslation(x+p.x,y+.038,z+p.z));
    }
    guide.instanceMatrix.needsUpdate=true;
  });
  const stool={x:h.x-9+3.823,z:h.z-32+z+.711},name="Cloud Nine";
  return (p:Pose):Encounter|undefined=>{
    if(p.z>h.z-32+5.6 || p.x<stool.x-1.887 || p.x>stool.x+10.981)return;
    return {...stool,name,line:"Cloud Suite / Three-hole garden",action:"Play golf",reply:"",
      place:{stool,name,heading:Math.PI,pitch:-.21,golf:game,cup:{...stool,y:h.floor+.11}}};
  };
}
