import * as T from "three";
import {bagCount,bagPose,benches,belt,bridgePosition,circuit,columns,desks,luggage,pots,type Passenger} from "../../aircraft/jet/arrivals";
import {canvasMap} from "../../aircraft/geometry";
import {soft} from "../highlands/interiors/decor";
import {instances,model} from "../harbor/model";
import {luminous} from "./boardingBridge";
import {surface,type Batch} from "./bayPavement";

const navy="#172e44",teal="#077e86",steel="#879ca8",birch="#c69761",dark="#243439";
export function sign(root:T.Group,pos:[number,number,number],w:number,h:number,
  text:string,sub="",angle=-Math.PI/2,back="#102537"){
  const width=Math.round(w*256/h);
  const map=canvasMap(width,256,c=>{
    c.fillStyle=back;c.fillRect(0,0,width,256);
    c.fillStyle="#ffc54a";c.fillRect(0,0,13,256);
    c.font="bold "+(sub ? 107:134)+"px sans-serif";
    c.textBaseline="middle";c.textAlign="center";c.fillStyle="#fffaf0";
    c.fillText(text,width/2,sub ? 90:135,width-84);
    if(sub){
      c.font="bold 66px sans-serif";c.fillStyle="#ffd15e";
      c.fillText(sub,width/2,193,width-76);
    }
  });
  map.anisotropy=4;
  const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}));
  panel.rotation.y=angle;panel.position.set(...pos);root.add(panel);
}
function wayfinding(root:T.Group,b:Batch){
  for(const [x,label,sub] of [
    [333,"↑   Arrivals","Baggage claim    /    Exit"],
    [354,"↑   Baggage claim","1   ·   Port Alder"],
    [375,"↑   Exit","Taxis    /    Pick-up"]
  ] as const){
    b.box(navy,[x,3.87,0],.21,1.13,5.54);
    for(const s of [-1,1])b.box(dark,[x,7.39,s*2.13],.06,6.09,.06);
    sign(root,[x-.108,3.87,0],5.48,1.07,label,sub);
    sign(root,[x+.108,3.87,0],5.48,1.07,"↑   Gates B2 · B3","Alder Air",Math.PI/2);
  }
  sign(root,[397.759,3.31,0],4.23,.62,"↑   Ground transport");
  sign(root,[398.23,3.31,0],4.23,.62,"↑   Terminal B", "",Math.PI/2);
  sign(root,[330.24,3.31,0],4.23,.62,"B2   /   Alder Air","",Math.PI/2);
  sign(root,[356.18,2.6,6.35],4.5,1.63,"GANNET BAY","INTERNATIONAL",Math.PI/2,"#077080");

  for(const z of [-6,6]){
    b.box(navy,[403.7,2.96,z],1.22,.94,1.22);
    sign(root,[403.084,2.96,z],1.21,.93,"B   /   Taxi","PICK-UP");
    sign(root,[403.7,2.96,z+.616],1.21,.93,"B   /   Taxi","PICK-UP",0);
    sign(root,[403.7,2.96,z-.616],1.21,.93,"B   /   Taxi","PICK-UP",Math.PI);
  }
  sign(root,[379,2.63,6.76],5.64,.83,"Ground transport", "",Math.PI);

}

// One soft contact layer under fixed furniture, independent of sun direction.
function contacts(root:T.Group){
  const map=canvasMap(1200,512,c=>{
    c.scale(16,16);c.translate(-330,16);
    c.fillStyle=c.shadowColor="#0b1d2c";
    c.shadowBlur=12;
    for(const [x,z,l,w] of [...benches,...desks])c.fillRect(x-l/2,z-w/2,l,w);
    for(const p of [...pots,...columns]){
      c.beginPath();c.arc(p.x,p.z,.54,0,2*Math.PI);c.fill();
    }
    for(const s of [-1,1]){
      c.fillRect(355.8,s*9.5-6.5,.4,13);
      c.fillRect(363,s*14-2,20,4);
      c.fillRect(330,s*16-.23,68,.46);
    }
    const {x,z,r,half}=belt;
    c.beginPath();c.roundRect(x-half-r,z-r,2*(half+r),2*r,r);c.fill();
  });
  const shade=new T.Mesh(new T.PlaneGeometry(75,32),new T.MeshBasicMaterial({
    map,opacity:.43,depthWrite:false,transparent:true}));
  shade.rotation.x=-Math.PI/2;shade.position.set(367.5,.018,0);
  root.add(shade);
}
function waiting(b:Batch,light:Batch){
  for(const [x,z] of benches){
    b.box(dark,[x,.29,z],1.07,.12,9.46);
    for(const dz of [-4.25,-1.5,1.5,4.25])b.box(steel,[x,.14,z+dz],1.08,.28,.09);
    for(const side of [-1,1])for(let i=0;i<14;i++){
      const at=z+(i-6.5)*.674;
      const fabric=i===0 || i===13 ? teal:"#2a485e";
      b.box(fabric,[x+.46*side,.436,at],.65,.13,.59);
      b.addOwned(new T.BoxGeometry(.125,.74,.59).rotateZ(.15*side),fabric,[x+.13*side,.801,at]);
      b.box(steel,[x+.41*side,.626,at+.329],.49,.056,.045);
      b.box(steel,[x+.21*side,.47,at+.329],.055,.32,.045);
    }
  }
  for(const [x,z,l,w] of desks){
    b.box(teal,[x,.49,z],l,.94,w);
    b.box(birch,[x,.981,z],l+.11,.082,w+.1);
    light.box("#ffe7af",[x,.81,z],l+.02,.042,w+.02);
    for(let j=-1;j<2;j++){
      b.box(navy,[x+j,.99,z],.072,.6,.13);
      b.box(dark,[x+j,1.348,z],.55,.39,.086);
      b.box("#37788b",[x+j,1.348,z-.05],.51,.32,.024);
    }
  }
  for(const {x,z} of pots){
    b.addOwned(new T.CylinderGeometry(.51,.383,.68,14),navy,[x,.34,z]);
    b.addOwned(new T.CylinderGeometry(.483,.49,.045,14),"#514734",[x,.69,z]);
    for(let i=0;i<15;i++){
      const a=i*2.4;
      const leaf=new T.SphereGeometry(.115,6,4).scale(1,4.5+.61*(i%4),.58)
        .rotateZ(.34+.26*(i%4)).rotateY(a);
      b.addOwned(leaf,["#377154","#518748","#779754"][i%3],[x-.21*Math.cos(a),1.14+.111*(i%4),z+.21*Math.sin(a)]);
    }
  }
  for(const s of [-1,1]){
    b.box(navy,[356,3.54,s*9.47],.28,7,13);
    for(let i=0;i<56;i++)b.box(birch,[356,3.54,s*(3.15+i*.231)],.34,7,.105);
    b.box(steel,[356,8.68,s*9.49],.46,3.25,13);
    b.box(navy,[373,1.18,s*14],20,2.36,3.9);
    for(let i=0;i<10;i++){
      b.box(i%2 ? "#cd9967":"#976946",[364+i*2,1.28,s*12.06],1.86,2.49,.15);
      light.box("#ffe4c9",[364+i*2,2.31,s*11.96],1.2,.05,.053);
    }
  }
  b.box(teal,[356,8.68,0],.47,3.25,6.15);
  b.box(navy,[379,2.28,6.9],5.76,1.65,.25);
}

export function reclaim(root:T.Group,b:Batch){
  const {x,z,half,r}=belt;
  for(const [color,y,h,radius] of [[steel,.29,.58,r+.12],[dark,.599,.047,r+.145],[steel,.78,.39,r-.84]] as const){
    b.box(color,[x,y,z],half*2,h,radius*2);
    for(const s of [-1,1])b.addOwned(new T.CylinderGeometry(radius,radius,h-.002,40),color,[x+half*s,y,z]);
  }
  for(let i=0;i<160;i++){
    const p=bagPose(circuit*i/160);
    b.addOwned(new T.BoxGeometry(.015,.009,1).rotateY(p.turn),"#697275",
      [x+p.x-Math.sin(p.turn)*.35,.625,z+p.z-Math.cos(p.turn)*.35]);
  }
  for(const s of [-1,1])b.box(navy,[x+s*2,1.77,z-.16],.135,2.2,.15);
  b.box(navy,[x,2.92,z-.1],5.35,1.417,.18);
  const colors=["#f27d3d","#8e5991","#26958d","#c5464c","#485676","#609552"];
  const bag=model(),pose=new T.Matrix4();
  soft(bag,"#ffffff",[0,.18,0],.72,.34,.44,.07);
  const shell=instances(root,bag.finish(),bagCount,new T.MeshStandardMaterial({vertexColors:true,roughness:.58}));
  for(const dx of [-.21,.21])bag.box("#354153",[dx,.18,0],.04,.35,.447);
  bag.box(dark,[0,.18,.255],.175,.043,.037);
  for(const dx of [-.083,.083])bag.box(dark,[dx,.18,.234],.029,.044,.065);
  bag.box("#ffeac0",[.231,.36,.072],.119,.018,.213);
  bag.box(dark,[.242,.372,.101],.078,.007,.045);
  for(const dz of [-.15,.15])bag.box(dark,[.33,.062,dz],.14,.11,.082);
  const fittings=instances(root,bag.finish(),bagCount,new T.MeshStandardMaterial({vertexColors:true,roughness:.74}));
  const color=new T.Color();
  for(const group of [shell,fittings])group.boundingSphere=new T.Sphere(new T.Vector3(x,.81,z),half+r+.54);
  return (p:Passenger,time:number)=>{
    let count=0;
    for(let i=0;i<bagCount;i++){
      if(p.bag===i)continue;
      const t=luggage(i,time);
      pose.makeRotationY(t.turn).setPosition(t.x,.632,t.z);
      shell.setMatrixAt(count,pose);
      shell.setColorAt(count,color.set(colors[i%colors.length]));
      fittings.setMatrixAt(count++,pose);
    }
    shell.count=fittings.count=count;
    shell.instanceMatrix.needsUpdate=fittings.instanceMatrix.needsUpdate=true;
    shell.instanceColor!.needsUpdate=true;
  };
}

export function concourse(parent:T.Group){
  const root=new T.Group();
  parent.add(root);
  const b=model(),light=model();
  wayfinding(root,b);
  const claim=new T.Group(),circuit=new T.Group();
  root.add(claim,circuit);
  sign(claim,[373,2.92,-6.5],5.3,1.38,"01    Port Alder","ALDER AIR    •    B2",0);
  sign(circuit,[373,2.92,-6.5],5.3,1.38,"01    Gannet Bay","ALDER AIR    •    B3",0);
  const corner=new T.Group();
  root.add(corner);
  sign(corner,[0,2.406,-1.33],2.27,.51,"Arrivals   →","",0);
  sign(corner,[-1.271,2.406,0],2.27,.51,"←   Gate B2","",Math.PI/2);
  contacts(root);
  waiting(b,light);
  const bags=reclaim(root,b);
  const interior=surface(root,b);
  interior.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace("#include <emissivemap_fragment>",
      "totalEmissiveRadiance+=.21*diffuseColor.rgb;");
  };
  luminous(root,light);
  return (p:Passenger|undefined,time:number)=>{
    root.visible=!!p;
    if(p){
      claim.visible=!p.gallery;
      circuit.visible=!!p.gallery;
      corner.position.x=bridgePosition(p).x;
      bags(p,time);
    }
  };
}
