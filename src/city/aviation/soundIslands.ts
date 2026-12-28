import * as T from "three";
import {bay,islands} from "../../aircraft/gannet";
import {CityLayer} from "../cityLayer";
import {model} from "../harbor/model";
import {seeded} from "../plan";
import type {Lighting} from "../lighting";
import {lenses,type Lamp} from "./bayLights";
import {surface,type Batch} from "./bayPavement";

// Weld the rings and the summit. This keeps the silhouette at sea level and
// interpolates light and vegetation across the ridges instead of each facet.
function terrain(root:T.Group){
  const pos:number[]=[],rgb:number[]=[],index:number[]=[];
  const sand=new T.Color("#dfc89f"),scrub=new T.Color("#859454"),pine=new T.Color("#295442");
  const rock=new T.Color("#959183"),shade=new T.Color();
  const {smoothstep}=T.MathUtils;
  function island(u:number,v:number,a:number,r:number,h:number,seed:number){
    const large=h>=95,sections=large ? 80:24,rings=large ? 19:7;
    const start=pos.length/3;
    for(let k=0;k<=rings;k++){
      const t=k/rings;
      for(let i=0;i<(k ? sections:1);i++){
        const w=2*Math.PI*i/sections;
        const edge=.9+.12*Math.sin(w*3+seed)+.1*Math.cos(w*5+seed*2)+.055*Math.sin(11*w+seed)+.03*Math.cos(w*17);
        const x=Math.sin(w)*t*edge,z=Math.cos(w)*t*edge;
        // A broken spine, two offset high points and a gentle tidal shelf.
        const axis=x+.16*Math.sin(z*5+seed);
        const ridge=.51*Math.exp(-8*axis*axis)+.27+.12*Math.sin(z*8+seed)
          +.08*Math.cos(7*x+13*z+seed)+.06*Math.sin(x*21-z*15);
        const rise=(1-smoothstep(t,.11,1))*ridge*h;
        const y=k===rings ? -2:rise+1.2;
        pos.push(v+x*r,y,-u+z*a);
        const cover=.53+.25*Math.sin(z*12+x*7+seed)+.2*Math.sin(x*19-z*17);
        shade.copy(scrub).lerp(pine,cover).lerp(rock,smoothstep(y,340,530))
          .lerp(sand,1-smoothstep(y,-.3,Math.min(9,h*.13)));
        rgb.push(shade.r,shade.g,shade.b);
        if(!k)continue;
        const row=start+1+(k-1)*sections,cur=row+i,next=row+(i+1)%sections;
        if(k===1)index.push(start,cur,next);
        else index.push(cur-sections,cur,next,cur-sections,next,next-sections);
      }
    }
  }
  function finish(){
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    geo.setAttribute("color",new T.Float32BufferAttribute(rgb,3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    const mat=new T.MeshStandardMaterial({roughness:.98,vertexColors:true,
      polygonOffset:true,polygonOffsetUnits:-2,polygonOffsetFactor:-1});
    mat.onBeforeCompile=shader=>{
      shader.vertexShader="varying vec3 ridge;\n"+shader.vertexShader.replace("#include <begin_vertex>",
        "#include <begin_vertex>\nridge=position;");
      shader.fragmentShader=`varying vec3 ridge;
        float cell(vec2 p){
          vec3 n=fract(p.xyx*.1031);
          n+=dot(n,n.yzx+33.33);
          return fract((n.x+n.y)*n.z);
        }
        float patchCover(vec2 p){
          vec2 i=floor(p),f=smoothstep(0.,1.,fract(p));
          return mix(mix(cell(i),cell(i+vec2(1,0)),f.x),
            mix(cell(i+vec2(0,1)),cell(i+1.),f.x),f.y);
        }
      `+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
        vec2 p=ridge.xz+ridge.y*vec2(.18,.41);
        float m=patchCover(p*.006)+.59*patchCover(p*.029);
        float canopy=(patchCover(p*.123)-.5)*(1.-smoothstep(3.,14.,length(fwidth(p))));
        diffuseColor.rgb*=.63+.46*m+.62*canopy;
      `);
    };
    root.add(new T.Mesh(geo,mat));
  }
  return {island,finish};
}

function port(b:Batch,lamp:Lamp,r:number,side:number,rand:()=>number){
  const v=-r*side*.9;
  const quay="#8e9183";
  b.box(quay,[v,-.4,0],r*.38,4.8,r*.77);
  for(let i=0;i<12;i++){
    const z=(i-5.5)*r*.058;
    b.box("#606c68",[v-side*r*.056,2.06,z],r*.22,.12,4);
    for(let j=0;j<4;j++){
      const x=v-side*r*(.055+j*.028),h=5+rand()*9;
      b.box("#dad2b6",[x,2+h/2,z+12],15,h,16);
      b.box(j%2 ? "#975a40":"#465c62",[x,h+2,z+12],16,1.6,17);
    }
    if(i%3===0)b.box("#83786b",[v-side*r*.21,.4,z],r*.24,2,12);
    lamp(-z,v-side*r*.17,7,"#ffc675",1.8);
  }
  const x=v-side*r*.22;
  b.addOwned(new T.CylinderGeometry(3.5,6.5,27,10),"#fff2d9",[x,15,0]);
  b.addOwned(new T.CylinderGeometry(5,5,5,10),"#b14a32",[x,29,0]);
  lamp(0,x,32,"#ffe59d",3.6);
}

function freighter(b:Batch,u:number,v:number,lamp:Lamp){
  b.box("#253843",[v,3,-u],27,9,155);
  b.box("#a55638",[v,.5,-u],27.5,3,155.5);
  b.box("#efeee0",[v,14,-u+61],24,15,16);
  b.box("#33566d",[v,19,-u+61],27,3,17);
  const containers=["#994523","#1d7584","#bf8841","#495879"];
  for(let i=0;i<10;i++)for(let j=-2;j<=2;j++)
    b.box(containers[(11+i+j)%4],[v+j*4.85,10,-u+i*12-70],4.5,7,11);
  lamp(u+75,v,10,"#fffed4",1.8);
  lamp(u-61,v,23,"#fffed4",1.8);
}

export function seaPassage(parent:T.Group,light:Lighting){
  const sectors=islands.map(()=>new CityLayer());
  return (x:number,z:number)=>{
    islands.forEach(([km,v,a,r,h],i)=>{
      const root=sectors[i];
      const u=km*1000;
      const distance=Math.hypot(x-bay.x-v,z+u);
      root.visible=distance<12800+a;
      if(root.parent || distance>13800+a)return;
      root.name="Alder Sound · "+km+" km";
      root.position.set(bay.x+v,0,-u);
      const b=model(),{lamp,finish}=lenses(root,light);
      const random=seeded(u+31),side=Math.sign(v);
      const land=terrain(root);
      land.island(0,0,a,r,h,i+301);
      for(let j=0;j<4;j++){
        const radius=r*(.08+.14*random());
        land.island((random()-.5)*2.95*a,(j%2 ? 1:-1)*r*(1.03+random()*.35),
          radius*1.35,radius,radius*.21,i*12+j+100);
      }
      land.finish();
      if(i%3===1 || i===5)port(b,lamp,r,side,random);
      if(i%2===1)freighter(b,a*.48,-v+side*250,lamp);
      if(i%3===1 || i%2===1)surface(root,b);
      finish();
      parent.add(root);
    });
  };
}
