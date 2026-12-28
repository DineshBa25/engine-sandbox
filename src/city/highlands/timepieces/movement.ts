import {SceneShader} from "../../../SceneShader";
import * as T from "three";
import {model} from "../../harbor/model";
import {soft,type Builder} from "../interiors/decor";
import {dial,moon} from "./dial";
import type {chronograph} from "./complications";
import {pieces,offset,tray,type Piece} from "./plan";

const ink="#19252c",pale="#fff3cc",amber="#f46927",tau=Math.PI*2;
function band(b:Builder,{strap,metal,type}:Piece) {
  for(const s of [-1,1]){
    soft(b,strap,[0,s*.059,-.007],.024,.079,.005,.002);
    for(const d of [-1,1]){
      b.span(metal,[d*.015,s*.018,-.002],[d*.014,s*.033,-.006],.005);
      b.box(metal,[d*.014,s*.028,-.004],.005,.004,.008);
      for(let j=0;j<18;j++){
        const y=s*(.032+.00365*j);
        b.box(type==="moon" ? "#e6a865":"#58616a",[d*.0094,y,-.00439],.0007,.0021,.00041);
      }
    }
    if(type==="race")for(let j=0;j<5;j++){
      b.add(new T.CircleGeometry(.003,16),"#130e10",[0,s*(.037+j*.012),-.0043]);
    }
    if(type==="diver")for(let j=0;j<8;j++){
      soft(b,metal,[0,s*(.034+j*.00836),-.003],.022,.008,.003,.0011);
      b.box("#7f979e",[0,s*(.034+j*.00836),-.00137],.011,.0079,.00052);
    }
    if(type==="moon")for(let j=0;j<12;j++)
      b.box("#5a2118",[0,s*(.033+j*.005),-.00445],.015,.00043,.00022);
  }
}
function casing(b:Builder,piece:Piece) {
  const {metal,type}=piece;
  for(const [r,y,z,c] of [[.027,.012,-.001,metal],[.0275,.003,.004,ink],[.026,.003,.0059,metal]] as const){
    b.add(new T.CylinderGeometry(r,r,y,64).rotateX(Math.PI/2),c,[0,0,z]);
  }
  b.add(new T.TorusGeometry(.0257,.00078,8,72),metal,[0,0,.00734]);
  b.add(new T.TorusGeometry(.0249,.0002,6,72),type==="moon" ? "#ffe9b8":"#acb7bc",[0,0,.00791]);
  const ridges=type==="moon" ? 0:72;
  for(let i=0;i<ridges;i++){
    const a=i*tau/ridges;
    b.add(new T.BoxGeometry(.0013,.00086,.0039).rotateZ(-a),metal,[Math.sin(a)*.02755,Math.cos(a)*.02755,.003]);
  }
  for(const s of type==="race" ? [-1,0,1]:[0]){
    b.add(new T.CylinderGeometry(.0032,.0032,.0057,18).rotateZ(Math.PI/2),metal,[.0275-.002*Math.abs(s),s*.011,0]);
    b.add(new T.CylinderGeometry(.00235,.00235,.0007,16).rotateZ(Math.PI/2),s ? amber:ink,[.0303-.002*Math.abs(s),s*.011,0]);
  }
}

function hand(length:number,width:number,metal:string,second=false){
  const b=model();
  b.box(metal,[0,(length-.005)/2,0],width,length+.005,.00043);
  if(!second)b.box(pale,[0,length*.632,.0003],width*.56,length*.558,.00027);
  else b.add(new T.CircleGeometry(.0014,12),metal,[0,-.005,.00025]);
  b.add(new T.CylinderGeometry(width*.62+.0006,width*.62+.0006,.0006,16).rotateX(Math.PI/2),metal,[0,0,.00026]);
  return b.finish();
}

function counters(watch:T.Group,material:T.Material){
  const scale=.02484/384;
  return [[-148,0],[148,0],[0,-147]].map(([x,y],i)=>{
    const b=model();
    b.box(amber,[0,.00112,0],.00064,.005,.00012);
    b.add(new T.CircleGeometry(.00069,12),pale,[0,0,.000085]);
    const needle=new T.Mesh(b.finish(),material);
    needle.name="Hillclimb / "+["30 minutes","12 hours","Small seconds"][i];
    needle.position.set(scale*x,scale*y,.00787);
    watch.add(needle);
    return needle;
  });
}

export function movements(parent:T.Group,timer:ReturnType<typeof chronograph>) {
  const polished=new T.MeshStandardMaterial({vertexColors:true,roughness:.23,metalness:.29,emissive:"#201916"});
  const crystal=new SceneShader({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 point;
      void main(){
        point=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 point;
      void main(){
        float rim=pow(length(point),14.);
        float t=point.x*.55+point.y;
        float light=.18*exp(-60.*pow(abs(t-.69),2.))+.065*exp(-200.*pow(abs(t-.42),2.));
        gl_FragColor=vec4(.80,.90,1.,light+.20*rim);
        #include <colorspace_fragment>
      }`
  });
  const hands=new T.MeshBasicMaterial({vertexColors:true});
  const needles=pieces.map((piece,i)=>{
    const b=model();
    band(b,piece);
    casing(b,piece);
    const watch=new T.Group();
    watch.rotation.set(-tray.tilt,-Math.PI/2,0,"YXZ");
    watch.position.set(tray.x,tray.y,tray.z+offset(i));
    const map=dial(piece);
    const enamel=new T.Mesh(new T.CircleGeometry(.02484,72),new T.MeshBasicMaterial({map}));
    enamel.position.z=.00767;
    const cover=new T.Mesh(new T.CircleGeometry(.02466,72),crystal);
    cover.position.z=.01113;
    watch.add(new T.Mesh(b.finish(),polished),enamel,cover);
    parent.add(watch);
    const color=piece.type==="race" ? ink:piece.metal;
    const pointers=[hand(.013,.0022,color),hand(.019,.0016,color),hand(.021,.00054,amber,true)];
    const sub=piece.type==="race" ? counters(watch,hands):undefined;
    const main=pointers.map((geo,j)=>{
      const obj=new T.Mesh(geo,hands);
      obj.name="Suite / "+piece.title+" / "+["Hour","Minute","Second"][j];
      obj.position.z=.0084+j*.00091;
      watch.add(obj);
      return obj;
    });
    return {main,sub,lunar:piece.type==="moon" ? map:undefined};
  });
  let previous=-1,hour=-1;
  return (time:number)=>{
    if(Math.floor(time*6)===previous)return;
    previous=Math.floor(time*6);
    const now=new Date();
    const t=now.getHours()*3600+now.getMinutes()*60+now.getSeconds()+now.getMilliseconds()/1000;
    const utcHour=Math.floor(now.getTime()/3600000);
    for(const {main:[h,m,s],sub,lunar} of needles){
      h.rotation.z=-tau*t/43200;
      m.rotation.z=-tau*t/3600;
      if(sub){
        const elapsed=timer.seconds();
        s.rotation.z=-tau*elapsed/60;
        sub[0].rotation.z=-tau*elapsed/1800;
        sub[1].rotation.z=-tau*elapsed/43200;
        sub[2].rotation.z=-tau*t/60;
      }else s.rotation.z=-tau*t/60;
      if(lunar && hour!==utcHour){
        moon(lunar.image.getContext("2d")!,now.getTime());
        lunar.needsUpdate=true;
        hour=utcHour;
      }
    }
  };
}
