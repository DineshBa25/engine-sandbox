import * as T from "three";
import {buildCanvasMap} from "../../aircraft/geometry";
import {seeded} from "../plan";
import type {Lighting} from "../lighting";
import {lightCrops} from "./yardLamps";
import {rolls,roadsideHay} from "./hayMeadow";
import type {cityView} from "../visibility";

// Unroll the circumference across the top of the sheet. The lower
// squares hold two different spirals of cut straw.
function* straw(c:CanvasRenderingContext2D){
  const rand=seeded(46113);
  const straw=["#86572c","#ab783c","#c4954d","#dea654","#efc574","#ffe69b"];
  c.fillStyle="#ba8c48";c.fillRect(0,0,768,640);
  function stalk(x:number,y:number,angle:number,length:number,tint:string,w:number){
    c.lineWidth=w;c.strokeStyle=tint;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+length*Math.cos(angle),y+length*Math.sin(angle));c.stroke();
  }
  for(let j=0;j<8;j++){
    for(let i=0;i<1400;i++){
      const x=rand()*798-30,y=rand()*256;
      const turn=(rand()-.5)*.72+.1*Math.sin(y*.23);
      const band=.39*Math.sin(y*.263)+.24*Math.sin(y*.14+x*.024);
      const tone=Math.floor(3+band+4.54*(rand()-.5));
      stalk(x,y,turn,6+rand()*22,straw[tone],.65+rand()*1.48);
    }
    yield;
  }
  // The rope settles into the straw. Offset its shadow and twisted
  // highlight on the same surface to avoid flicker in a moving camera.
  for(const y of [32,91,165,224]){
    for(let i=0;i<768;i++){
      const h=y+1.2*Math.sin(i*.041+y)+.68*Math.sin(i*.074);
      stalk(i,h-2.9,Math.PI/2,7,"#734b2877",1.4);
      stalk(i,h-1.6,Math.PI/2,3.5,"#61452a",1.3);
      stalk(i,h-1.4,Math.PI/2,1.8,i%4<2 ? "#f7dab1":"#b19562",1.4);
    }
    yield;
  }
  for(let k=0;k<2;k++){
    const cx=192+384*k,cy=448;
    for(let layer=0;layer<6;layer++){
      for(let i=0;i<970;i++){
        const r=184*Math.sqrt(rand()),a=6.28*rand();
        const x=cx+r*Math.cos(a),y=cy+r*Math.sin(a);
        const wind=.53*r-a+.6*Math.sin(a*4+k)+.69*Math.cos(a*2+r*.08);
        const shade=.81*Math.sin(wind)+.19*Math.cos(wind*3)+3.93*(rand()-.5);
        const tone=Math.max(0,Math.floor(3+shade-.74*Math.exp(-r*.045)));
        stalk(x,y,a+Math.PI/2+(rand()-.5)*.95,3+16*rand(),straw[tone],.94+2.4*rand());
      }
      yield;
    }
  }
}

function roll(){
  const xyz:number[]=[],uv:number[]=[],index:number[]=[],color:number[]=[];
  const n=24,rand=seeded(2913);
  function vertex(x:number,y:number,z:number,u:number,v:number,value:number){
    // The field mesh is 90 mm below the level used by the yard. Compress
    // the bottom into a flat contact chord just below that surface.
    xyz.push(x,Math.max(-.766,y),z);
    uv.push(u/768,1-v/640);
    const light=value*(.43+.57*T.MathUtils.smoothstep(y,-.79,-.31));
    color.push(light,light,light);
  }
  // Roll axis is X. Put the UV seam underneath, with a slightly ragged
  // shoulder between the cut straw and the compacted outer wrap.
  const rings=[[-.8,.734,4],[-.744,.79,11],[.744,.79,245],[.8,.734,252]];
  for(let i=0;i<=n;i++){
    const angle=2*Math.PI*i/n,y=-Math.cos(angle),z=Math.sin(angle);
    for(const [j,[x,r,v]] of rings.entries()){
      const radius=r+.007*Math.sin(angle*5+j)+.004*Math.sin(angle*9-j);
      vertex(x,y*radius,z*radius,2+764*i/n,v,j===0 || j===3 ? .85:1);
      const a=4*i+j;
      if(i<n && j<3)index.push(a,a+1,a+4,a+1,a+5,a+4);
    }
  }
  for(const s of [-1,1]){
    const first=xyz.length/3,cx=s===1 ? 192:576;
    vertex(.782*s,0,0,cx,448,.71);
    for(let i=0;i<n;i++){
      const a=4*i+(s===1 ? 3:0),y=xyz[3*a+1],z=xyz[3*a+2];
      vertex(.8*s,y,z,cx+236*z,448+236*y,.98+.08*rand());
      const j=first+1+i,k=first+1+(i+1)%n;
      if(s===1)index.push(first,k,j);
      else index.push(first,j,k);
    }
  }
  const g=new T.BufferGeometry().setIndex(index);
  g.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
  g.setAttribute("color",new T.Float32BufferAttribute(color,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  return g;
}

// One shared roll and material. Each farm has its own camera bounds.
export function* hayBales(area:T.Group,rows:T.Vector3[][],light:Lighting,view?:ReturnType<typeof cityView>){
  const map=yield* buildCanvasMap(768,640,straw);
  map.anisotropy=4;
  const material=new T.MeshLambertMaterial({map,vertexColors:true}),shape=roll();
  lightCrops(material,light,"straw");
  const shades=["#fff0cc","#fffde7","#f0dfa9","#ffe4bd"].map(s=>new T.Color(s));
  let ridge;
  for(const crop of [rolls,roadsideHay]){
    const meadow=new T.InstancedMesh(shape,material,crop.length);
    meadow.name=crop===rolls ? "Orchard Farm / hay meadow":"Orchard Walk / hay ridge";
    for(const [i,{transform}] of crop.entries()){
      meadow.setMatrixAt(i,transform);
      meadow.setColorAt(i,shades[i%4]);
    }
    meadow.computeBoundingSphere();
    // These two stubble fields sit on different arms of a junction.
    if(view && crop===roadsideHay){
      ridge=view.batch(meadow,new Map(crop.map(({transform},i)=>[transform,shades[i%4]])));
      for(const {transform} of crop)ridge.candidates.push(transform);
    }
    area.add(meadow);
  }
  for(const row of rows){
    const mesh=new T.InstancedMesh(shape,material,row.length);
    mesh.name="South Inlet / round bales";
    for(const [i,p] of row.entries()){
      mesh.setMatrixAt(i,new T.Matrix4().makeRotationY(i%2 ? Math.PI:0).setPosition(p));
      mesh.setColorAt(i,shades[i%4]);
    }
    mesh.computeBoundingSphere();
    area.add(mesh);
  }
  return ridge;
}
