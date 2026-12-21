import * as T from "three";
import {model} from "../../harbor/model";
import {steamPlume} from "../../steam";
import {ink,brass,white,walnut,teal,type House} from "../houseKit";
import {ring,soft,turn,type Builder} from "../interiors/decor";
import {brochette,maize,lemon,salad} from "./food";
import {cookTime,grill} from "./plan";

function miseEnPlace(h:House,b:Builder){
  soft(b,"#914e28",[29.319,1.14,13.435],.88,.049,.661,.02);
  for(let i=0;i<8;i++)b.box(i%2 ? "#a25834":"#ab6339",[29.319,1.166,13.164+i*.077],.834,.006,.076);
  for(let i=0;i<4;i++)lemon(b,29.464+i*.039,1.182+i*.005,13.372,.14*i,.076);
  for(const s of [-1,1]){
    b.span("#b7c2bc",[29.039,1.184,13.208],[29.081+s*.074,1.196,13.641],.021);
    soft(b,ink,[29.081+s*.078,1.195,13.661],.052,.041,.134,.016,0,.18*s);
  }
  ring(b,brass,[29.039,1.184,13.201],.025,.01);
  for(const [i,col] of [teal,white].entries()){
    const z=13.267+.352*i;
    turn(b,col,[26.985,1.117,z],[[.083,0],[.116,.035],[.151,.125],[.143,.136],[.108,.042],[0,.036]]);
    ring(b,brass,[26.985,1.249,z],.149,.004);
    if(i)salad(b,26.985,1.217,z,.135);
    else turn(b,"#aa2514",[26.985,1.217,z],[[0,0],[.13,0],[.131,.009],[0,.009]]);
  }
  salad(b,29.426,1.183,13.591,.091);
  h.lighting.light(grill.x,grill.z,2.443);
}

function pilot(h:House){
  const indicators=new T.InstancedMesh(new T.BoxGeometry(.036,.014,.008),
    new T.MeshBasicMaterial(),14);
  indicators.name="Cabana / temperature gauge";
  h.room.add(indicators);
  const mat=new T.Matrix4();
  for(let i=0;i<14;i++){
    indicators.setMatrixAt(i,mat.makeTranslation(27.691+.048*i,1.224,13.041));
    indicators.setColorAt(i,new T.Color(i<9 ? "#ec6836":i<13 ? "#ffbf44":"#a0ffad"));
  }
  indicators.computeBoundingSphere();
  indicators.count=0;
  return indicators;
}

export function rotisserie(h:House,b:Builder){
  miseEnPlace(h,b);
  const steel="#afbfbc";
  const {x,z,axis}=grill;
  for(let j=0;j<31;j++)b.box("#6c6a69",[x+(j-15)*.048,1.268,z],.014,.017,.683);
  b.box(ink,[x,1.224,13.048],.722,.034,.011);
  for(let j=0;j<5;j++){
    const u=x+(j-2)*.29;
    b.add(new T.CylinderGeometry(.061,.069,.016,16).rotateX(Math.PI/2),ink,[u,1.143,13.046]);
    b.add(new T.CylinderGeometry(.051,.057,.065,16).rotateX(Math.PI/2),steel,[u,1.143,13.011]);
    b.box(ink,[u,1.175,12.976],.006,.028,.006);
    for(let i=-2;i<=2;i++)b.box(white,[u+.073*Math.sin(i),1.143+.073*Math.cos(i),13.049],.008,.008,.005);
  }
  const lid=model();
  soft(lid,"#506067",[0,.176,-.389],1.589,.352,.782,.117);
  soft(lid,ink,[0,.054,-.389],1.594,.116,.788,.047);
  soft(lid,"#3a3531",[0,0,-.389],1.517,.026,.734,.013);
  for(let i=0;i<8;i++)soft(lid,"#191f21",[0,-.016,-.083-i*.083],1.427,.021,.037,.01);
  for(const d of [-1,1]){
    lid.box(steel,[.654*d,.101,-.82],.043,.047,.196);
    lid.box(steel,[.654*d,.102,-.923],.108,.059,.051);
    lid.box(steel,[.423*d,.279,-.391],.014,.013,.711);
  }
  soft(lid,walnut,[0,.102,-.923],1.255,.054,.061,.023);
  lid.add(new T.CylinderGeometry(.106,.101,.019,18),brass,[0,.354,-.397]);
  lid.add(new T.CylinderGeometry(.087,.087,.022,18),white,[0,.356,-.397]);
  lid.span("#b32116",[0,.371,-.397],[-.046,.371,-.452],.007);
  const hinged=h.movable(h.room,lid,"Cabana / barbecue lid");
  hinged.position.set(x,1.29,13.846);
  const coals=new T.Mesh(new T.BoxGeometry(1.42,.018,.618),new T.MeshBasicMaterial({color:"#ff652c"}));
  coals.position.set(x,1.244,z);coals.visible=false;h.room.add(coals);
  const gauge=pilot(h);

  const shaft=new T.Group();
  shaft.name="Cabana / spit rack";
  h.room.add(shaft);shaft.visible=false;
  const racks=model();
  for(const s of [-1,1]){
    racks.box(steel,[0,-.052,s*.294],1.377,.084,.033);
    for(const d of [-1,1])racks.box(ink,[d*.646,-.086,s*.294],.048,.064,.043);
    for(const u of [-.537,-.295,0,.295,.537]){
      racks.add(new T.TorusGeometry(.018,.008,5,12),brass,[u,0,s*.294]);
      racks.box(steel,[u,-.014,s*.294],.053,.018,.032);
    }
  }
  const vegetables=model();
  for(const d of [-1,1]){
    maize(vegetables,d*.537,0,0);
    vegetables.add(new T.CylinderGeometry(.009,.009,.667,7).rotateX(Math.PI/2),steel,[d*.537,0,0]);
  }
  const corn=h.movable(shaft,vegetables,"Cabana / corn");
  h.movable(shaft,racks,"Cabana / brackets");
  const pieces=model();
  brochette(pieces,0,0,0);
  pieces.add(new T.CylinderGeometry(.008,.008,.68,7).rotateX(Math.PI/2),steel,[0,0,0]);
  for(const s of [-1,1])pieces.add(new T.CylinderGeometry(.018,.018,.083,9).rotateX(Math.PI/2),walnut,[0,0,s*.364]);
  const spit=new T.InstancedMesh(pieces.finish(),new T.MeshStandardMaterial({vertexColors:true,roughness:.557}),3);
  spit.name="Cabana / skewers";
  shaft.add(spit);
  const matrix=new T.Matrix4();
  const mist=steamPlume(1.282);
  mist.position.set(x,axis+.056,z);
  mist.name="Cabana / smoke";mist.visible=false;
  h.room.add(mist);
  return (time:number,dt:number,active:boolean,elapsed:number)=>{
    hinged.rotation.x=T.MathUtils.damp(hinged.rotation.x,active ? 1.783:0,7,dt);
    coals.visible=active;
    if(!active){
      gauge.count=0;
      shaft.visible=mist.visible=false;
      return;
    }
    const t=elapsed/cookTime;
    gauge.count=1+Math.floor(13*t);
    shaft.visible=hinged.rotation.x>1.24;
    if(!shaft.visible)return;
    shaft.position.set(x,axis+.226*(1.-T.MathUtils.smoothstep(elapsed,.18,.628)),z);
    const angle=Math.PI*4*t;
    corn.rotation.x=angle;
    for(let i=0;i<3;i++){
      matrix.makeRotationZ(angle).setPosition((i-1)*.295,0,0);
      spit.setMatrixAt(i,matrix);
    }
    spit.instanceMatrix.needsUpdate=true;
    if(!spit.boundingSphere){spit.computeBoundingSphere();spit.boundingSphere!.radius+=.1;}
    const hot=t===1 ? 0:.58+.226*Math.sin(time*3.7)+.068*Math.cos(time*19);
    coals.material.color.setRGB(.45+.49*hot,.047+.071*hot,.008);
    spit.material.color.setRGB(1.25-.37*t,1.48-.52*t,1.62-.75*t);
    mist.material.uniforms.seconds.value=time;
    mist.material.uniforms.heat.value=.21+.813*hot;
    mist.visible=true;
  };
}
