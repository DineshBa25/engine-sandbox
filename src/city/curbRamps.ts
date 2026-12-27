import * as T from "three";
import { model } from "./harbor/model";
import { crossings, pineAvenue } from "./junctions";
import { curbHeight as h } from "./paving";
import { halfRoad, type Block, type Point as Location } from "./plan";
import type { City } from "./scenery";
import type { groundShade } from "./shade";

// The residential blocks along Pine have a 2.5 m sidewalk on both axes.
// All dimensions start at the intersection of the two curb faces.
export const walkWidth=2.5;
const run=.75,flare=.625,start=run+flare,end=start+1.4,extent=end+flare;
const corners=new Set(crossings.filter(n=>n.z===pineAvenue).map(n=>n.x));
const walk="#bbb8ab",lip="#a29d8f",concrete="#c7c4b8";
type Point=[number,number,number];

// When a parked car leaves the player on a corner, stand on the flat
// landing behind the two ramps. Leave the inside line to passing walkers.
export function pineLanding(p:Location){
  const dz=p.z-pineAvenue;
  if(Math.abs(dz)<halfRoad || Math.abs(dz)>halfRoad+extent)return;
  const offset=halfRoad+walkWidth-.1;
  for(const x of corners){
    const dx=p.x-x;
    if(Math.abs(dx)>=halfRoad && Math.abs(dx)<=halfRoad+extent)
      return {x:x+Math.sign(dx)*offset,z:pineAvenue+Math.sign(dz)*offset};
  }
}

function placeCorner(city:City,x:number,z:number,sx:number,sz:number){
  const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.atan2(sx-sz,sx+sz));
  city.part("corner","#ffffff",x,0,z,1,1,1,true,q);
  const {add}=city.pavingTops;
  add(x+sx*run/2,z+sz*run/2,run,run,h);
  const middle=(run+walkWidth)/2;
  add(x+sx*middle,z+sz*middle,walkWidth-run,walkWidth-run,h);
  for(const alongX of [true,false]){
    function slab(a:number,b:number,d:number,f:number,y:number,along=0,inward=0){
      const u=(a+b)/2,v=(d+f)/2;
      if(alongX)add(x+sx*u,z+sz*v,b-a,f-d,y,sx*along,sz*inward);
      else add(x+sx*v,z+sz*u,f-d,b-a,y,sx*inward,sz*along);
    }
    slab(walkWidth,extent,run,walkWidth,h);
    // The higher of the two intersecting planes gives the same diagonal
    // crease as the visible triangles, for walking and rolling tires.
    slab(run,extent,0,run,h/2,0,h/run);
    slab(run,start,0,run,h/2,-h/flare);
    slab(end,extent,0,run,h/2,h/flare);
  }
}

export function residentialWalk(city:City,{x,z,length:l,width:w}:Block) {
  const edgeX=(s:number)=>x+s*l/2,edgeZ=(s:number)=>z+s*w/2;
  const cut=(a:number,b:number)=>edgeZ(b)+b*halfRoad===pineAvenue && corners.has(edgeX(a)+a*halfRoad);
  function slab(left:number,right:number,near:number,far:number,trimmed:boolean){
    city.part(trimmed ? "approach":"sidewalk",walk,(left+right)/2,h-.12,(near+far)/2,right-left,.24,far-near);
  }
  for(const s of [-1,1]){
    const a=cut(-1,s),b=cut(1,s),c=cut(s,-1),d=cut(s,1);
    const u=edgeX(s)-s*walkWidth/2,v=edgeZ(s)-s*walkWidth/2;
    slab(edgeX(-1)+(a ? extent:0),edgeX(1)-(b ? extent:0),v-walkWidth/2,v+walkWidth/2,a||b);
    slab(u-walkWidth/2,u+walkWidth/2,edgeZ(-1)+(c ? extent:walkWidth),edgeZ(1)-(d ? extent:walkWidth),c||d);
    if(a)placeCorner(city,edgeX(-1),edgeZ(s),1,-s);
    if(b)placeCorner(city,edgeX(1),edgeZ(s),-1,-s);
  }
}

// One L-shaped casting, rotated to all four corners. Each flare meets
// the run on a diagonal. The two runs share the level turning area.
export function cornerGeometry(){
  const m=model();
  const flat=(x:number,z:number,w:number,d:number)=>
    m.box(walk,[x+w/2,h-.12,z+d/2],w,.24,d);
  flat(0,0,run,run);
  // Base plate and anchors at the foot of the signal shaft.
  m.box("#424c50",[.48,.814,.48],.429,.035,.429);
  for(const a of [.315,.645])for(const b of [.315,.645]){
    m.addOwned(new T.CylinderGeometry(.037,.037,.013,8),"#263444",[a,.837,b]);
    m.addOwned(new T.CylinderGeometry(.025,.025,.048,6),"#99a5a6",[a,.864,b]);
  }
  flat(run,run,walkWidth-run,walkWidth-run);
  for(const alongX of [true,false]){
    if(alongX) flat(walkWidth,run,extent-walkWidth,walkWidth-run);
    else flat(run,walkWidth,walkWidth-run,extent-walkWidth);
    function point(a:number,y:number,d:number):Point{return alongX ? [a,y,d]:[d,y,a];}
    function face(color:string,a:Point,b:Point,c:Point){
      m.faces(color,alongX ? [a,b,c]:[a,c,b]);
    }
    function section(a:number,b:number,l:number,r:number){
      const A=point(a,l,0),B=point(b,r,0),C=point(a,h,run),D=point(b,h,run);
      if(l>r){
        face(walk,A,C,B);
        face(concrete,B,C,D);
      }else{
        face(concrete,A,C,D);
        face(l<r ? walk:concrete,A,D,B);
      }
      const F=point(a,-.18,0),G=point(b,-.18,0);
      face(lip,F,A,B);
      face(lip,F,B,G);
    }
    section(run,start,h,0);
    section(start,end,0,0);
    section(end,extent,0,h);
  }
  return m.finish();
}

export function cornerMaterial(shade:ReturnType<typeof groundShade>){
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.94});
  shade.receive(material,1,true);
  const lit=material.onBeforeCompile;
  material.customProgramCacheKey=()=>"curb-ramps";
  material.onBeforeCompile=(s,renderer)=>{
    lit.call(material,s,renderer);
    const varying="varying vec2 corner;\n";
    s.vertexShader=varying+s.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\ncorner=position.xz;");
    s.fragmentShader=varying+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      float u=max(corner.x,corner.y), v=min(corner.x,corner.y);
      float aa=max(fwidth(u),fwidth(v))+.0001;
      float seam=abs(v-${run});
      if(v>${run})seam=min(seam,abs(u-${walkWidth}));
      // 610 mm deep. The 28 mm domes have a shaded lip and a flat top.
      vec2 pad=vec2(u-${start},v-.07);
      vec2 cell=fract(pad*vec2(20.,12./.61))-.5;
      if(min(pad.x,pad.y)>=0. && pad.x<1.4 && pad.y<.61) {
        float radius=length(cell);
        float shoulder=smoothstep(.11,.17,radius)*(1.-smoothstep(.24,.30,radius));
        float relief=shoulder*dot(cell,vec2(-1.8,2.6))*(1.-smoothstep(.006,.04,aa));
        float split=1.-smoothstep(.003,.008+aa,abs(pad.x-.7));
        diffuseColor.rgb*=vec3(1.39,.53,.075)*(1.+relief-.47*split);
      }else diffuseColor.rgb*=1.-.55*(1.-smoothstep(.008,.014+aa,seam))*(1.-smoothstep(.04,.2,aa));
    `);
  };
  return material;
}
