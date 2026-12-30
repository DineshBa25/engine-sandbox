import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import type {Layout} from "./layout";
import type {Kit} from "./kit";
import {marketArtwork,marketSigns} from "./marketSigns";

// Bake all door plates on a level into one atlas. Names come from the
// actual interaction targets, so the room numbers match the action prompt.
export function wayfinding(root:T.Group,k:Kit,l:Layout){
  const panels=l.controls!.panels;
  if(!panels.length)return;
  const {ink,stone,gold,wood,rust}=l.palette;
  const plates=Math.ceil(panels.length/4)*96;
  const height=plates+(l.market ? 416:0);
  const map=canvasMap(1024,height,c=>{
    panels.forEach((p,i)=>{
      const x=i%4*256,y=Math.floor(i/4)*96;
      c.fillStyle=ink;c.fillRect(x,y,256,96);
      c.fillStyle=gold;c.fillRect(x+10,y+10,236,2);
      c.fillStyle=stone;c.textAlign="center";
      c.font="bold 32px Georgia";c.fillText(p.name,x+128,y+57,224);
      c.fillStyle=gold;c.fillRect(x+96,y+74,64,3);
    });
    if(l.market)marketArtwork(c,l,plates);
  });
  const g=new T.BufferGeometry();
  const pos:number[]=[],uv:number[]=[];
  for(const [i,p] of panels.entries()){
    const side=p.alongZ ? Math.sign(p.x):1;
    const yaw=p.alongZ ? -Math.PI/2:0;
    const u=-p.side*1.174;
    k.local(p.x,p.z,yaw);
    k.box(gold,u,1.488,.15*side,.53,.214,.079);
    k.box(ink,u,1.488,.156*side,.514,.191,.079);
    // The sign is on the latch side, outside the travel of the door.
    for(const j of [0,1,2,2,1,3]){
      const x=j%2,y=Math.floor(j/2),dx=u+side*(x-.5)*.49,dz=side*.197;
      pos.push(p.x+dx*Math.cos(yaw)+dz*Math.sin(yaw),1.488+(y-.5)*.174,
        p.z+dz*Math.cos(yaw)-dx*Math.sin(yaw));
      uv.push((i%4+x)/4,1-(Math.floor(i/4)+1-y)*96/height);
    }
    if(!p.alongZ)continue;
    k.box(wood,u,1.977,.146*side,.115,.49,.094);
    k.lit("#ffdf9e",u,1.977,.22*side,.091,.386,.052);
    for(const s of [-1,1])k.box(gold,u,1.977+s*.193,.211*side,.127,.043,.086);
    // Recessed mouldings and a small collection of framed prints.
    const center=-2.527;
    k.box(wood,center,1.451,side*.093,1.318,1.564,.065);
    k.box(stone,center,1.451,side*.136,1.237,1.484,.03);
    k.box(ink,center,1.451,side*.16,.954,1.205,.025);
    k.round(i%3 ? gold:rust,center+(i%2 ? .192:-.156),1.606,side*.187,.37,.027,.37,0,Math.PI/2);
    for(let j=0;j<3;j++){
      const a=center-.412+j*.304;
      k.box(j===1 ? gold:rust,a+.11,1.225+.084*Math.sin(i+j),side*(.203+j*.011),.333,.333,.024,0,0,.786);
    }
  }
  k.local();
  if(l.market)marketSigns(k,l,pos,uv,plates,height);
  g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  const signs=new T.Mesh(g,new T.MeshBasicMaterial({map,toneMapped:false}));
  if(l.market)signs.name="Interior / market signs";
  root.add(signs);
}
