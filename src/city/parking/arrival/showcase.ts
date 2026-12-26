import * as T from "three";
import type {LobbyPrints} from "../salonArt";
import {gold,ivory} from "../kit";
import {attraction,floorName,type Garage} from "../sites";
import {miniature,show} from "./exhibits";
import type {Builder} from "../../highlands/interiors/decor";

// The canopy, desk and window captions share one atlas and one draw.
export function showcase(room:T.Group,b:Builder,lit:Builder,g:Garage,print:LobbyPrints){
  const {base,tint,name,note}=show(g);
  const level=floorName(g,g.levels),label=attraction(g,g.levels)??"Parking";
  const title=level+"    /    "+label.toUpperCase();
  const map=print("garage/"+g.name,1024,512,c=>{
    c.fillStyle=base;c.fillRect(0,0,1024,512);
    c.textAlign="center";
    function line(text:string,y:number,px:number,style:string,ink:string){
      c.font="bold "+px+"px "+style;c.fillStyle=ink;
      c.fillText(text,512,y,894);
    }
    for(let j=0;j<4;j++){
      const y=j*128;
      for(const u of [17,1007]){
        c.fillStyle=tint;c.fillRect(u,y+18,3,93);
        c.fillRect(u+(u===17 ? 12:-12),y+34,3,61);
      }
    }
    line(g.name.toUpperCase().split("").join(" "),99,92,"Georgia,serif","#ffebcd");
    line(title,224,86,"sans-serif",tint);
    line(name,350,87,"Georgia,serif","#ffe9be");
    line(note,474,63,"Georgia,serif",tint);
  });
  const positions:number[]=[],indices:number[]=[],uv:number[]=[];
  function panel(x:number,y:number,z:number,w:number,h:number,i:number){
    const n=positions.length/3;
    for(const d of [-1,1])for(const s of [-1,1]){
      positions.push(x-s*w/2,y+d*h/2,z);
      uv.push(.5+s*.495,1-(i+.5-d*.48)/4);
    }
    indices.push(n,n+1,n+3,n+3,n+2,n);
  }
  const rim="#c58743";
  b.box(base,[0,4.525,-2.434],13.101,1.233,.448);
  panel(0,4.55,-2.678,7.45,.931,0);
  for(const d of [-1,1]){
    b.box(gold,[0,4.523+d*.572,-2.681],13.112,.037,.081);
    for(let j=0;j<4;j++)b.box(rim,[d*5.126,4.486+(j-1.5)*.181,-2.712],1.989-.252*Math.abs(j-1.5),.066,.064);
    lit.box(tint,[0,4.522+d*.499,-2.69],12.941,.031,.083);
    const x=d*5.062;
    // Reveal a deep niche with a gold arch, perforated back and luminous plinth.
    b.box(base,[x,2.09,-.241],2.768,3.544,.146);
    b.box(base,[x,.591,-.774],2.818,.514,1.141);
    b.box(base,[x,3.533,-.774],2.818,.564,1.141);
    b.box(rim,[x,.288,-.819],2.858,.109,1.216);
    for(const s of [-1,1]){
      b.box(base,[x+s*1.366,2.08,-.819],.126,3.491,1.046);
      b.box(gold,[x+s*1.346,2.08,-1.353],.063,3.562,.071);
      for(let j=0;j<2;j++){
        const u=x+s*(1.571+j*.251);
        b.box(base,[u,2.062,-.304],.211,3.546,.189);
        lit.box(tint,[u,2.062,-.414],.033,3.378,.027);
      }
    }
    for(let j=-7;j<=7;j++){
      const h=1.114+.731*Math.cos(.216*j);
      b.box(rim,[x+j*.154,1.929,-.328],.022,h,.02);
    }
    for(const r of [1.031,1.097]){
      lit.add(new T.TorusGeometry(r,.012,6,56),r>1.05 ? tint:ivory,[x,2.05,-.419]);
    }
    for(const y of [.843,3.223])lit.box(tint,[x,y,-.976],2.674,.023,.821);
    if(d>0){
      miniature(b,lit,g,x,2.073,-.876);
      panel(x,3.574,-1.372,2.528,.334,2);
      panel(x,.578,-1.372,2.548,.352,3);
    }else{
      panel(x,3.574,-1.372,2.528,.334,1);
      panel(x,.578,-1.372,2.548,.352,2);
      // Floor number against dark fluting, readable from the road.
      b.add(new T.CylinderGeometry(.938,.938,.036,48).rotateX(Math.PI/2),base,[x,2.05,-.467]);
      const digit=print("floor/"+g.name,384,384,c=>{
        c.fillStyle=base;c.fillRect(0,0,384,384);
        c.textAlign="center";c.fillStyle=ivory;
        c.font="bold 145px Georgia,serif";c.fillText(level,192,229,297);
        c.fillStyle=tint;c.font="bold 24px sans-serif";c.fillText("P A R K I N G",192,102);
        c.fillText("L I F T",192,294);
      });
      const disc=new T.Mesh(new T.CircleGeometry(.916,48),new T.MeshBasicMaterial({map:digit}));
      disc.rotation.y=Math.PI;disc.position.set(x,2.05,-.498);room.add(disc);
    }
  }
  // Carry the colour and destination into the lobby, above the desk.
  b.box(base,[5.131,4.105,15.434],3.984,.608,.234);
  panel(5.131,4.105,15.304,3.737,.473,1);
  for(const y of [3.823,4.383])b.box(gold,[5.131,y,15.29],3.954,.036,.061);
  const geo=new T.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  const fascia=new T.Mesh(geo,new T.MeshBasicMaterial({map}));
  fascia.name="Directory / "+title;
  room.add(fascia);
}
