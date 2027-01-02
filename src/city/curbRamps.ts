import * as T from "three";
import { model } from "./harbor/model";
import { driveHalf, driveway, houseLots } from "./architecture/driveway";
import { meadowGarden } from "./architecture/gardenTrees";
import { crossings, hasRamps, markedJunctions, pineAvenue, straightEastCurb } from "./junctions";
import { curbHeight as h, curbRamp, rampOffset, walkWidth } from "./paving";
import { airportAxis, halfRoad, type Block, type Point as Location } from "./plan";
import {splitWalk} from "./airportBays";
import type { City } from "./scenery";
import type { groundShade } from "./shade";
import { concreteFinish } from "./weather/concrete";
import type { WeatherFront } from "./weather/conditions";

// The residential blocks along Pine have a 2.5 m sidewalk on both axes.
// All dimensions start at the intersection of the two curb faces.
export {walkWidth};
const {run,flare,opening}=curbRamp,start=run+flare,end=start+opening,extent=end+flare;
export {extent as cornerExtent};
const corners=crossings.filter(hasRamps);
const ramped=[...corners,...markedJunctions];
const hasCorner=(x:number,z:number)=>ramped.some(n=>n.x===x && n.z===z);
const walk="#bbb8ab",lip="#a29d8f",concrete="#c7c4b8";
type Point=[number,number,number];

// When a parked car leaves the player on a corner, stand on the flat
// landing behind the two ramps. Leave the inside line to passing walkers.
export function rampLanding(p:Location){
  const offset=halfRoad+walkWidth-.1;
  for(const node of ramped){
    const {x,z}=node;
    if(straightEastCurb(node) && p.z<z)continue;
    const dx=p.x-x,dz=p.z-z;
    if(Math.abs(dz)<halfRoad || Math.abs(dz)>halfRoad+extent)continue;
    if(Math.abs(dx)>=halfRoad && Math.abs(dx)<=halfRoad+extent)
      return {x:x+Math.sign(dx)*offset,z:z+Math.sign(dz)*offset};
  }
}

export function placeCorner(city:City,x:number,z:number,sx:number,sz:number){
  const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.atan2(sx-sz,sx+sz));
  // This is the actual top surface of the block. It must remain present
  // even when the fasteners on the nearby poles are too small to draw.
  city.part("corner","#ffffff",x,0,z,1,1,1,false,q);
  const {add}=city.pavingTops;
  add(x+sx*run/2,z+sz*run/2,run,run,h);
  const middle=(run+walkWidth)/2;
  add(x+sx*middle,z+sz*middle,walkWidth-run,walkWidth-run,h);
  for(const alongX of [true,false]){
    const u=(walkWidth+extent)/2;
    if(alongX)add(x+sx*u,z+sz*middle,extent-walkWidth,walkWidth-run,h);
    else add(x+sx*middle,z+sz*u,walkWidth-run,extent-walkWidth,h);
    rampSurface(city,x,z,sx,sz,alongX);
  }
}

// The higher of the intersecting planes matches the diagonal crease of
// each flare. Both the corner castings and the straight curb use this cut.
function rampSurface(city:City,x:number,z:number,sx:number,sz:number,alongX:boolean){
  const {add}=city.pavingTops;
  function slab(a:number,b:number,along:number,inward:number){
    const u=(a+b)/2;
    if(alongX)add(x+sx*u,z+sz*run/2,b-a,run,h/2,sx*along,sz*inward);
    else add(x+sx*run/2,z+sz*u,run,b-a,h/2,sx*inward,sz*along);
  }
  slab(run,extent,0,h/run);
  slab(run,start,-h/flare,0);
  slab(end,extent,h/flare,0);
}

// The airfield side of a T is one uninterrupted sidewalk. Cut only the
// front 750 mm for each ramp, retaining a level route along the fence.
export {rampOffset};
export const rampWidth=extent-run;
export function straightRamp(city:City,center:number,z:number,side:number,depth:number){
  const x=center-side*rampOffset;
  const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),side<0 ? Math.PI:0);
  city.part("ramp","#ffffff",x,0,z,1,1,1,false,q);
  rampSurface(city,x,z,side,side,true);
  city.part("approach",walk,center,h-.09,z+side*(run+depth)/2,rampWidth,.18,depth-run);
}

export function residentialWalk(city:City,block:Block,homes=false) {
  const {x,z,length:l,width:w}=block;
  const edgeX=(s:number)=>x+s*l/2,edgeZ=(s:number)=>z+s*w/2;
  const cut=(a:number,b:number)=>hasCorner(edgeX(a)+a*halfRoad,edgeZ(b)+b*halfRoad);
  function slab(left:number,right:number,near:number,far:number,trimmed:boolean){
    city.part(trimmed ? "approach":"sidewalk",walk,(left+right)/2,h-.12,(near+far)/2,right-left,.24,far-near);
  }
  for(const s of [-1,1]){
    const a=cut(-1,s),b=cut(1,s),c=cut(s,-1),d=cut(s,1);
    const u=edgeX(s)-s*walkWidth/2,v=edgeZ(s)-s*walkWidth/2;
    let start=edgeX(-1)+(a ? extent:0);
    const axis=edgeZ(s)+s*halfRoad;
    const pine=axis===pineAvenue;
    const drives=homes && (pine || meadowGarden(x,axis)) ? houseLots(block).map(lot=>lot.garage):[];
    if(pine){
      const {gardens}=city.pine.block(edgeX(-1),edgeX(1),-s,drives,a,b);
      for(const centre of gardens)city.planting.island(centre,-s);
    }
    for(const garage of drives){
      slab(start,garage-driveHalf,v-walkWidth/2,v+walkWidth/2,true);
      driveway(city,garage,edgeZ(s),-s);
      start=garage+driveHalf;
    }
    const finish=edgeX(1)-(b ? extent:0);
    if(axis===airportAxis && s===1){
      splitWalk(start,finish,-1,(p,q,inset)=>slab(p,q,v-walkWidth/2,v+walkWidth/2-inset,true));
    }else slab(start,finish,v-walkWidth/2,v+walkWidth/2,a||b||!!drives.length);
    slab(u-walkWidth/2,u+walkWidth/2,edgeZ(-1)+(c ? extent:walkWidth),edgeZ(1)-(d ? extent:walkWidth),c||d);
    if(a)placeCorner(city,edgeX(-1),edgeZ(s),1,-s);
    if(b)placeCorner(city,edgeX(1),edgeZ(s),-1,-s);
  }
}

// Downtown paving can fill a whole block or stop at a garage entrance.
// Trim only the ends that touch a signal. The two bands follow the
// L-shaped casting and leave the entire depth of the garage lane open.
export function downtownWalk(city:City,left:number,right:number,near:number,far:number){
  function slab(x0:number,x1:number,z0:number,z1:number,cut:boolean){
    city.part(cut ? "approach":"sidewalk",walk,(x0+x1)/2,h-.12,(z0+z1)/2,x1-x0,.24,z1-z0);
  }
  function end(z:number,sign:number){
    const street=z-sign*halfRoad;
    const a=hasCorner(left-halfRoad,street),b=hasCorner(right+halfRoad,street);
    const airport=street===airportAxis && sign===-1;
    if(!a && !b && !airport)return z;
    if(a)placeCorner(city,left,z,1,sign);
    if(b)placeCorner(city,right,z,-1,sign);
    const middle=z+sign*walkWidth,inside=z+sign*extent;
    const start=left+(a ? extent:0),end=right-(b ? extent:0);
    if(airport){
      splitWalk(start,end,-1,(p,q,inset)=>slab(p,q,middle,z-inset,true));
      if(!a && !b)return middle;
    }else slab(start,end,Math.min(z,middle),Math.max(z,middle),true);
    slab(left+(a ? walkWidth:0),right-(b ? walkWidth:0),Math.min(middle,inside),Math.max(middle,inside),true);
    return inside;
  }
  const a=end(near,1),b=end(far,-1);
  slab(left,right,a,b,a!==near || b!==far);
}

// Attach hardware to the actual shaft, which may stand beyond the
// crossing. Batch just the fasteners close enough to see from the street.
export function signalBases(world:T.Group){
  const m=model();
  m.box("#424c50",[0,.814,0],.429,.035,.429);
  for(const a of [-.165,.165])for(const b of [-.165,.165]){
    m.addOwned(new T.CylinderGeometry(.037,.037,.013,8),"#263444",[a,.837,b]);
    m.addOwned(new T.CylinderGeometry(.025,.025,.048,6),"#99a5a6",[a,.864,b]);
  }
  const mesh=new T.InstancedMesh(m.finish(),new T.MeshStandardMaterial({vertexColors:true,roughness:.72}),corners.length*4);
  mesh.name="Traffic signal anchors";
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;
  mesh.count=0;
  world.add(mesh);
  const points:Location[]=[],matrix=new T.Matrix4();
  function add(x:number,z:number){points.push({x,z});}
  function update(x:number,z:number,height:number){
    mesh.count=0;
    for(const p of points){
      if((p.x-x)**2+(p.z-z)**2+height*height>70**2)continue;
      mesh.setMatrixAt(mesh.count++,matrix.makeTranslation(p.x,0,p.z));
    }
    mesh.visible=mesh.count>0;
    if(mesh.visible)mesh.instanceMatrix.needsUpdate=true;
  }
  return {add,update};
}

// One L-shaped casting, rotated to all four corners. Each flare meets
// the run on a diagonal. The two runs share the level turning area.
export function cornerGeometry(straight=false){
  const m=model();
  const flat=(x:number,z:number,w:number,d:number)=>
    m.box(walk,[x+w/2,h-.12,z+d/2],w,.24,d);
  if(!straight){
    flat(0,0,run,run);
    flat(run,run,walkWidth-run,walkWidth-run);
    flat(walkWidth,run,extent-walkWidth,walkWidth-run);
    flat(run,walkWidth,walkWidth-run,extent-walkWidth);
  }
  for(const alongX of straight ? [true]:[true,false]){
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

export function cornerMaterial(shade:ReturnType<typeof groundShade>,front:WeatherFront){
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.94});
  shade.receive(material,1,true);
  concreteFinish(material,front);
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
