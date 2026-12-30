import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import {model} from "../harbor/model";
import {lawnHeight} from "../paving";

export type Letterbox={x:number;z:number;side:number;number:string};
const hinge="#9fa8a3",rubber="#20252a",cedar="#a26841";
const rod=(r:number,w:number)=>new T.CylinderGeometry(r,r,w,12).rotateZ(Math.PI/2);
const floor=1.092-lawnHeight;

// The post sits in the grass behind the walk. +Z faces the road, with
// the bottom of the door 43 inches above the pavement on either side.
export function mailbox(raised:boolean){
  const m=model(),paint=raised ? "#aa4136":"#30445a",lip=raised ? "#823732":"#1e303f";
  m.box(cedar,[0,.442,-.115],.1,.884,.1);
  m.box("#514138",[0,.077,-.115],.116,.154,.116);
  m.span("#895239",[0,.59,-.109],[0,.89,.188],.068);
  m.box("#bc8255",[0,.92,-.014],.144,.08,.552);
  m.box("#684535",[0,.959,0],.237,.012,.469);
  const arch=(r:number,z:number,d:number,colour:string)=>{
    const shell=new T.CylinderGeometry(r,r,d,12,1,false,-Math.PI/2,Math.PI).rotateX(-Math.PI/2);
    m.addOwned(shell,colour,[0,floor+.163,z]);
    m.box(colour,[0,floor+.0815,z],2*r,.163,d);
  };
  arch(.14,0,.53,paint);
  arch(.147,.274,.018,lip);
  arch(.134,.286,.006,paint);
  arch(.144,-.27,.01,lip);
  m.addOwned(rod(.013,.306),hinge,[0,floor+.011,.287]);
  m.box(hinge,[0,floor+.267,.304],.04,.052,.034);
  m.box("#ccd1c7",[0,floor+.277,.328],.086,.019,.021);
  // A folded carrier flag rotates about the stud, clear of the number.
  m.addOwned(rod(.022,.024),hinge,[.149,floor+.135,.128]);
  const red="#ee5330";
  if(raised){
    m.box(red,[.158,floor+.276,.128],.012,.301,.024);
    m.box(red,[.158,floor+.39,.069],.013,.073,.094);
  }else{
    m.box(red,[.158,floor+.135,-.009],.012,.025,.277);
    m.box(red,[.158,floor+.184,-.113],.013,.074,.069);
  }
  return m.finish();
}

export function wheelCart(blue:boolean){
  const m=model(),skin=blue ? "#326483":"#3b6957",top=blue ? "#568cad":"#507a62";
  const body=new T.BoxGeometry(.577,.852,.617);
  const p=body.attributes.position;
  for(let i=0;i<p.count;i++)if(p.getY(i)<0)p.setXYZ(i,.79*p.getX(i),p.getY(i),.83*p.getZ(i));
  body.computeVertexNormals();
  m.addOwned(body,skin,[0,.46,0]);
  m.box(skin,[0,.019,.223],.432,.038,.048);
  m.addOwned(rod(.015,.602),rubber,[0,.107,-.227]);
  for(const s of [-1,1]){
    m.addOwned(rod(.107,.057),rubber,[s*.286,.107,-.227]);
    m.addOwned(rod(.061,.012),"#535b5b",[s*.318,.107,-.227]);
    m.addOwned(rod(.018,.013),hinge,[s*.328,.107,-.227]);
    m.span(skin,[s*.197,.077,.257],[s*.197,.881,.309],.026);
    m.span(skin,[s*.22,.791,-.289],[s*.22,.984,-.383],.041);
    m.box(top,[s*.188,.992,-.013],.028,.024,.46);
  }
  m.addOwned(rod(.023,.516),rubber,[0,.984,-.383]);
  m.box(top,[0,.884,0],.619,.062,.655);
  m.box(rubber,[0,.923,0],.616,.016,.643);
  m.box(skin,[0,.955,0],.635,.049,.666);
  m.box(top,[0,.938,.35],.233,.034,.046);
  m.box("#d6d7c6",[0,.736,.302],.123,.066,.018);
  return m.finish();
}

// Front and side enamel plates share one address atlas and one draw.
// Each face reads left-to-right from its own side of the street.
export function houseNumbers(posts:Letterbox[]){
  const cols=8,rows=Math.ceil(posts.length/cols);
  const xyz:number[]=[],uv:number[]=[],indices:number[]=[];
  const map=canvasMap(128*cols,52*rows,c=>{
    c.fillStyle="#f6efd3";c.fillRect(0,0,c.canvas.width,c.canvas.height);
    c.fillStyle="#152431";c.font="bold 42px sans-serif";c.textAlign="center";
    for(const [i,{x,z,side,number}] of posts.entries()){
      const col=i%cols,row=Math.floor(i/cols);
      c.fillText(number,128*col+64,52*row+41,110);
      function plate(nx:number,nz:number,d:number,y:number,w:number,h:number){
        const k=xyz.length/3;
        for(const v of [0,1])for(const u of [0,1]){
          const a=(u-.5)*w;
          xyz.push(x+nx*d+nz*a,lawnHeight+floor+y+v*h,z+nz*d-nx*a);
          uv.push((col+u)/cols,1-(row+1-v)/rows);
        }
        indices.push(k,k+1,k+2,k+2,k+1,k+3);
      }
      plate(0,side,.291,.074,.224,.093);
      for(const s of [-1,1])plate(s,0,.142,.009,.256,.102);
    }
  });
  const g=new T.BufferGeometry().setIndex(indices);
  g.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  const plates=new T.Mesh(g,new T.MeshLambertMaterial({map}));
  plates.name="Pine Avenue / house numbers";
  return plates;
}
