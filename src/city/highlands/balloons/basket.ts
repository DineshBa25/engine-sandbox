import * as T from "three";
import {canvasMap} from "../../../aircraft/geometry";
import {model} from "../../harbor/model";
import {brass,ink,walnut,oak,type House} from "../houseKit";
import {ring,turn,soft,type Builder} from "../interiors/decor";

const hide="#603323",honey="#c18945";
function weave(b:Builder){
  b.box(hide,[0,-.085,0],1.829,.162,2.429);
  for(let i=0;i<12;i++)b.box(i%3 ? oak:honey,[-.825+i*.15,.004,0],.147,.014,2.37);
  for(const s of [-1,1])for(const lateral of [false,true]){
    const across=lateral ? 1.17:.866,half=lateral ? .876:1.169;
    function board(color:string,v:number,y:number,d:number,l:number,t:number,w:number){
      if(lateral)b.box(color,[v,y,s*(across+d)],l,t,w);
      else b.box(color,[s*(across+d),y,v],w,t,l);
    }
    board(walnut,0,.448,0,2*half,.896,.074);
    for(let i=0;i<23;i++){
      const c=[honey,"#bd7936","#dba870","#b2773f"][i%4];
      board(c,0,.022+i*.037,0,2*half,.034,.108);
    }
    const n=lateral ? 10:14;
    for(let j=0;j<n;j++){
      const v=((j+.5)*2/n-1)*half;
      board(j%2 ? oak:"#a85f26",v,.45,0,.024,.876,.114);
      if(j%3!==1)continue;
      board(hide,v,.45,0,.076,.876,.119);
      for(const a of [.126,.741])board(brass,v,a,0,.037,.037,.124);
    }
    soft(b,hide,lateral ? [0,.906,s*across]:[s*across,.906,0],
      lateral ? 1.857:.166,.156,lateral ? .166:2.487,.059);
    board("#ddae72",0,.904,-.082,2*half,.008,.006);
  }
}

function burners(b:Builder,lit:Builder){
  for(const s of [-1,1]){
    b.box(ink,[s*.521,2.509,0],.096,.096,1.306);
    b.box(ink,[0,2.509,s*.613],1.119,.096,.092);
    const z=.237*s;
    turn(b,ink,[0,2.291,z],[[0,0],[.113,.03],[.14,.226],[.167,.418],[0,.418]]);
    for(let j=0;j<6;j++)ring(b,j%2 ? brass:walnut,[0,2.537+j*.029,z],.169,.013);
    ring(lit,"#ffd874",[0,2.731,z],.147,.026);
    b.span(hide,[0,2.272,z],[.594,2.272,z],.056);
    b.span(ink,[.594,2.272,z],[.594,1.104,z],.035);
    b.box("#d85d34",[.243,2.272,z],.27,.078,.078);
    for(const t of [-1,1]){
      b.span(ink,[.806*s,.754,1.074*t],[.519*s,2.514,.61*t],.058);
      b.span(hide,[.794*s,.87,1.044*t],[.589*s,2.131,.715*t],.086);
      for(let j=0;j<5;j++){
        const a=.58*j*Math.PI/4;
        b.span("#d3b790",[.519*s,2.514,.61*t],[s*1.38*Math.cos(a+.059),3.44,t*1.38*Math.sin(a+.059)],.015);
      }
    }
  }
}

function altimeter(basket:T.Group){
  const map=canvasMap(512,512,c=>{
    c.translate(256,256);
    c.fillStyle="#132330";c.fillRect(-256,-256,512,512);
    c.textAlign="center";c.font="bold 32px sans-serif";
    for(let j=0;j<=50;j++){
      const a=-2.39+j*4.78/50;
      c.save();c.rotate(a);
      c.fillStyle=j>=45 ? "#ffad4c":"#fff5c4";
      c.fillRect(-3,-238,6,j%5===0 ? 41:18);
      c.restore();
      if(j%5===0){
        c.fillStyle="#fff5c4";
        c.fillText(String(j*2),165*Math.sin(a),13-165*Math.cos(a));
      }
    }
    c.fillStyle="#e9c587";c.font="italic 53px Georgia,serif";c.fillText("Solstice",0,122);
    c.font="bold 28px sans-serif";c.fillText("ALDER   /   M",0,171);
  });
  const mount=new T.Group();
  mount.position.set(-.787,1.047,.55);
  mount.rotation.order="YXZ";mount.rotation.set(-.613,2.12,0);
  basket.add(mount);
  const face=new T.Mesh(new T.CircleGeometry(.124,36),new T.MeshBasicMaterial({map}));
  const pointer=new T.Mesh(new T.BoxGeometry(.008,.118,.008).translate(0,.036,.009),
    new T.MeshBasicMaterial({color:"#fc7339"}));
  mount.add(new T.Mesh(new T.CylinderGeometry(.135,.138,.096,32).rotateX(Math.PI/2).translate(0,0,-.049),
    new T.MeshStandardMaterial({color:brass,metalness:.502})),face,pointer);
  return (height:number)=>{pointer.rotation.z=2.39-height*.0478;};
}

export function wicker(h:House,craft:T.Group){
  const fine=new T.Group(),b=model(),lit=model();
  craft.add(fine);
  const gauge=altimeter(fine);
  weave(b);
  burners(b,lit);
  h.movable(fine,b,"Solstice / wickerwork",new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}));
  h.movable(fine,lit,"Solstice / jet collars",new T.MeshBasicMaterial({vertexColors:true}));
  const fire=model();
  for(const s of [-1,1]){
    fire.add(new T.ConeGeometry(.135,1,12),"#ffa029",[0,.5,s*.237]);
    fire.add(new T.ConeGeometry(.161,.593,12),"#fff7c8",[0,.296,s*.237]);
  }
  const flames=h.movable(craft,fire,"Solstice / burners",new T.MeshBasicMaterial({vertexColors:true}));
  flames.position.y=2.73;
  return (height:number,heat:number,near:boolean)=>{
    gauge(height);
    fine.visible=near;
    flames.scale.y=.101+heat*1.724;
  };
}
