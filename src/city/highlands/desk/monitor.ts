import * as T from "three";
import {canvasMap} from "../../../aircraft/geometry";
import {upper} from "../floors";
import type {House} from "../houseKit";
import type {ChannelList} from "./zones";

export const deskX=6.534,deskZ=-8.619;
const cream="#fcf1d0",aqua="#86e1bb",amber="#f3c079";

function draw(c:CanvasRenderingContext2D,channels:ChannelList,current:number){
  c.fillStyle="#112d30";c.fillRect(0,0,1152,580);
  c.strokeStyle="#91c8b61e";c.lineWidth=1;
  for(let i=0;i<48;i++)for(let j=0;j<25;j++)c.strokeRect(i*24,j*24,24,24);
  c.fillStyle=amber;c.font="bold 24px sans-serif";c.fillText("G L A S S H O U S E      /      0 8",41,58);
  c.fillStyle=cream;c.font="58px Georgia,serif";c.fillText("Estate controls",37,137);
  const n=channels.filter(item=>item.device.active).length;
  c.fillStyle=aqua;c.font="28px monospace";c.fillText(n+" of "+channels.length+" on",906,119);
  for(const [i,{title,device}] of channels.entries()){
    const selected=current===i,x=39+548*Math.floor(i/5),y=174+74*(i%5);
    c.fillStyle=selected ? "#eec185":"#102327";c.fillRect(x,y,528,66);
    c.fillStyle=selected ? "#172e31":cream;
    c.font="29px sans-serif";c.fillText(title,x+63,y+44);
    c.fillStyle=selected ? "#172e31":device.active ? aqua:"#93a6a2";
    c.font="25px monospace";c.fillText(device.active ? "ON":"OFF",x+436,y+43);
    c.beginPath();c.arc(x+32,y+33,10,0,Math.PI*2);
    if(device.active)c.fill();
    else{c.lineWidth=3;c.strokeStyle=c.fillStyle;c.stroke();}
  }
}

export function monitor(h:House,channels:ChannelList){
  const map=canvasMap(1152,580,c=>draw(c,channels,0));
  const mesh=new T.Mesh(new T.PlaneGeometry(1.285,.647),new T.MeshBasicMaterial({map,toneMapped:false}));
  mesh.name="Library / estate controls";
  mesh.rotation.y=Math.PI;
  mesh.position.set(deskX,upper+1.445,deskZ+.187);
  h.room.add(mesh);
  let last=0;
  return (index:number)=>{
    let state=index;
    for(const {device} of channels)state=2*state+Number(device.active);
    if(last===state)return;
    last=state;
    draw(map.image.getContext("2d")!,channels,index);
    map.needsUpdate=true;
  };
}
