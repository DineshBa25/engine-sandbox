import * as T from "three";
import {pendingCanvasMap} from "../../aircraft/geometry";
import {ring,type Builder} from "../highlands/interiors/decor";
import {gold,ivory} from "./kit";

type V=[number,number,number];

// A different suspended sculpture in each of the four families of towers.
export function luminaire(b:Builder,lit:Builder,index:number,x:number,z:number) {
  const main=!x,r=main ? 1.76:.895,base=main ? 3.696:2.38;
  const cable=(u:number,y:number,v:number)=>b.box(gold,[u,(y+5.23)/2,v],.014,5.23-y,.014);
  ring(b,gold,[x,5.102,z],r,.046);
  if(index===3) {
    for(let j=0;j<3;j++){
      const arc=new T.TorusGeometry(r*(.83+.08*j),.045,7,44);
      arc.rotateX(1.28+j*.284).rotateY(j*.95);
      const y=base+.165+j*.371;
      lit.add(arc,"#d3f5ff",[x,y,z]);
      cable(x,y,z);
      for(let k=0;k<3;k++){
        const i=Math.floor(k*44/3)*3;
        cable(x+arc.attributes.position.array[i],y+arc.attributes.position.array[i+1],z+arc.attributes.position.array[i+2]);
      }
    }
    return;
  }
  // model.add copies the source geometry before applying each placement.
  const socket=index===2 ? undefined : index===1 ? new T.CylinderGeometry(.049,.049,.208,9) :
    new T.CylinderGeometry(.051,.112,.252,9);
  const bulb=index===1 ? new T.CylinderGeometry(.051,.051,.602,9) :
    index===2 ? new T.OctahedronGeometry(.192).scale(1,1.478,1) : new T.SphereGeometry(.133,8,6);
  const color=index===1 ? "#ddf5e8":index===2 ? "#ffdba4":ivory;
  const offset=index===1 ? .405:index===2 ? .295:.164;
  const count=main ? 34:13;
  for(let j=0;j<count;j++) {
    const t=j/count;
    const a=index===1 ? 4*Math.PI*t:2.4*j,d=r*(index===1 ? .84:.26+.74*t);
    const u=x+d*Math.cos(a),v=z+d*Math.sin(a);
    const y=base+(index===1 ? .53+t*.856:.49+.62*t+.32*Math.sin(a*2+index));
    cable(u,y,v);
    if(socket)b.add(socket,gold,[u,y,v]);
    else b.box(gold,[u,y,v],.133,.29,.133);
    lit.add(bulb,color,[u,y-offset,v]);
  }
}

// Each city owns one set of immutable prints. Templates collect the pages
// they use. Their clones share the same queue and the same finished maps.
type Painter=(c:CanvasRenderingContext2D)=>void;
type Artwork={map:T.Texture;paint?:()=>void};
export type LobbyPrints=(key:string,width:number,height:number,draw:Painter)=>T.Texture;

export function lobbyPrints() {
  const maps=new Map<string,Artwork>();
  function page(key:string,width:number,height:number,draw:Painter) {
    const previous=maps.get(key);
    if(previous)return previous;
    const map=pendingCanvasMap();
    const item:Artwork={map,paint:()=>{
      const canvas:HTMLCanvasElement=map.image;
      canvas.width=width;
      canvas.height=height;
      draw(canvas.getContext("2d")!);
      map.needsUpdate=true;
      item.paint=undefined;
    }};
    maps.set(key,item);
    return item;
  }

  // Standalone builds and penthouses already open at the player's location.
  const print:LobbyPrints=(...args)=>{
    const item=page(...args);
    item.paint?.();
    return item.map;
  };
  function forRoom() {
    const waiting:Artwork[]=[];
    const print:LobbyPrints=(...args)=>{
      const item=page(...args);
      if(item.paint)waiting.push(item);
      return item.map;
    };
    function prepare(all:boolean) {
      while(waiting.length) {
        const item=waiting.pop()!;
        if(!item.paint)continue;
        item.paint();
        if(!all)return true;
      }
      return false;
    }
    return {print,prepare};
  }
  return {print,forRoom};
}

// Layered, backlit landscape print on the gallery wall opposite reception.
export function landscape(group:T.Group,b:Builder,lit:Builder,index:number,wallX:number,base:string,print:LobbyPrints) {
  const [sky,sun,hills,water,shade]=[
    ["#fbe1b8","#cb5032","#8b5647","#78ab9c","#173a44"],
    ["#b5cdc3","#ffe9be","#708e85","#42888c","#18323c"],
    ["#f8ccae","#fff6c2","#bf634e","#925153","#402f44"],
    ["#accfea","#fff7cd","#507291","#6999b1","#1e3046"],
  ][index];
  const map=print("gallery/"+index,1024,384,c=>{
    const disc=(x:number,y:number,r:number,color:string)=>{
      c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    };
    c.fillStyle=sky;c.fillRect(0,0,1024,384);
    const x=311+index*143;
    disc(x,112,84,sun);
    for(let layer=0;layer<3;layer++) {
      c.fillStyle=[hills,water,shade][layer];c.beginPath();c.moveTo(0,300);
      for(let i=0;i<=128;i++) {
        const t=i*.112+index+2*layer;
        c.lineTo(i*8,126+56*layer+57*Math.sin(t)+25*Math.sin(2.8*t)+8*Math.cos(4.3*t)-8*Math.sin(i*27));
      }
      c.lineTo(1024,310);c.lineTo(0,310);c.fill();
    }
    c.fillStyle=water;c.fillRect(0,278,1024,106);
    for(let i=0;i<37;i++){
      c.fillStyle=i%3 ? sky:sun;
      c.fillRect(x-61+Math.sin(i*753)*90,279+i*2.74,35+55*Math.cos(i),1.54);
    }
    for(let j=0;j<25;j++){
      const p=(j*763)%1024;
      if(Math.abs(p-x)<154)continue;
      const h=31+149*Math.cos(j*3.7)**2;
      for(let i=0;i<6;i++){
        c.fillStyle=shade;c.beginPath();c.moveTo(p,384-h+h*.119*i);
        c.lineTo(p+h*(.098+.011*i),384-h*.59+h*.119*i);
        c.lineTo(p-h*(.098+.011*i),384-h*.59+h*.119*i);
        c.fill();
      }
    }
  });
  const frame=new T.Mesh(new T.PlaneGeometry(7.187,2.696),new T.MeshBasicMaterial({map}));
  frame.name="Lobby landscape";
  frame.position.set(wallX+.38,2.642,13.793);
  frame.rotation.y=Math.PI/2;
  group.add(frame);
  const centre:V=[wallX+.19,2.642,13.793];
  b.box(base,centre,.304,3.224,7.746);
  b.box(gold,[wallX+.354,2.642,13.793],.045,2.808,7.302);
  for(const y of [1.104,4.191])lit.box(ivory,[wallX+.37,y,13.793],.086,.043,7.46);
}
