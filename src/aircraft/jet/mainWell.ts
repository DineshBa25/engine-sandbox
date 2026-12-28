import * as T from "three";
import type {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {navy,steel,type V} from "./shape";

type Builder=ReturnType<typeof model>;

// The two outboard wheel faces form part of the lower fairing in cruise.
// Work in plan coordinates with +z outboard on both sides.
const axleX=1.67,wellZ=1.35,opening=.66,segments=28;
const front=.706,back=1.856,inner=1.668,outer=3.06,roof=2.361;
export const stowedAngle=1.39;
type Plane=[number,number,number,number];
const ceiling:Plane=[0,1,0,roof];
const wheel:Plane[]=[ceiling,...Array.from({length:segments},(_,i):Plane=>{
  const a=(i+.5)*2*Math.PI/segments,x=Math.cos(a),z=Math.sin(a);
  return [x,0,z,axleX*x+wellZ*z+opening*Math.cos(Math.PI/segments)];
})];
const channel:Plane[]=[ceiling,[1,0,0,back],[-1,0,0,-front],[0,0,1,outer],[0,0,-1,-inner]];

// Subtract convex openings once during assembly. Retain all untouched
// indexed triangles and interpolate normals and livery UVs at cut edges.
// Both layers of the fuselage and the lower root must clear the tires.
function cut(geo:T.BufferGeometry,side:number,holes:Plane[][]){
  const attributes=[geo.getAttribute("position"),geo.getAttribute("normal"),geo.getAttribute("uv")].filter(Boolean);
  const arrays=attributes.map(a=>Array.from(a.array));
  const xyz=arrays[0];
  let indices=Array.from(geo.getIndex()!.array);
  const above=(i:number)=>xyz[i*3+1]>=roof;
  for(const planes of holes){
    const output:number[]=[];
    const corners=new Map<number,number>();
    const distance=(p:Plane,i:number)=>p[0]*xyz[i*3]+p[1]*xyz[i*3+1]+p[2]*side*xyz[i*3+2]-p[3];
    const crossing=(a:number,b:number,t:number,k:number)=>{
      if(t<1e-8)return a;
      if(t>1-1e-8)return b;
      const key=(Math.min(a,b)*65536+Math.max(a,b))*32+k;
      const old=corners.get(key);
      if(old!==undefined)return old;
      const index=xyz.length/3;
      corners.set(key,index);
      for(const [j,values] of arrays.entries()){
        const n=attributes[j].itemSize;
        for(let d=0;d<n;d++){
          const v=values[a*n+d];
          values.push(v+t*(values[b*n+d]-v));
        }
      }
      return index;
    };
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i],b=indices[i+1],c=indices[i+2];
      if((above(a)&&above(b)&&above(c)) || planes.some(p=>
        distance(p,a)>=0 && distance(p,b)>=0 && distance(p,c)>=0)){
        output.push(a,b,c);continue;
      }
      let poly=[a,b,c];
      for(let k=0;k<planes.length && poly.length>2;k++){
        const inside:number[]=[],outside:number[]=[];
        const p=planes[k];
        let prev=poly[poly.length-1],u=distance(p,prev);
        for(const v of poly){
          const d=distance(p,v);
          if((u<0)!==(d<0)){
            const point=crossing(prev,v,u/(u-d),k);
            inside.push(point);outside.push(point);
          }
          (d>=0 ? outside:inside).push(v);
          prev=v;u=d;
        }
        for(let j=2;j<outside.length;j++){
          const [x,y,z]=[outside[0],outside[j-1],outside[j]];
          if(x!==y && y!==z && z!==x)output.push(x,y,z);
        }
        poly=inside;
      }
    }
    indices=output;
  }
  for(const [j,name] of ["position","normal","uv"].entries()){
    if(arrays[j])geo.setAttribute(name,new T.Float32BufferAttribute(arrays[j],attributes[j].itemSize));
  }
  geo.setIndex(indices);
  geo.normalizeNormals();
  return geo;
}

export function mainOpenings(geo:T.BufferGeometry,side:number,includeLeg=true){
  return cut(geo,side,includeLeg ? [channel,wheel]:[wheel]);
}

const liner="#3b4959",rubber="#19212c";
function belly(x:number,z:number){
  const t=(x-.325)/(3.401-.325);
  const w=2.201-.041*t;
  return 1.9+.034*t-(.659-.03*t)*Math.sqrt(Math.max(0,1-(z/w)**2));
}

// Share the same plan and contour with the three moving doors.
export const mainChannel={front,back,inner,outer,wellZ,opening};
export const doorHinges=[.912,1.652],wingPin={height:2.031,span:3.04};
function channelLip(x:number,z:number){
  const t=Math.max(0,(z-1.986)/(outer-1.986));
  return belly(x,Math.min(z,1.986))*(1-t)+2.06*t;
}

// The circular tyre seal meets the narrower leg channel under the wing.
// Cut each lining back to the other opening so there is no internal wall
// between the wheel and its supporting leg.
export function mainWells(b:Builder,lite:boolean){
  for(const side of [-1,1]){
    const ring=(colour:string,profile:[number,number][])=>{
      const rows=Array.from({length:segments+1},(_,i)=>{
        const a=i*2*Math.PI/segments;
        return profile.map(([r,h]):V=>{
          const x=axleX+r*Math.cos(a),z=wellZ+r*Math.sin(a);
          return [x,h===roof ? roof:belly(x,z)+h,z*side];
        });
      });
      b.addOwned(cut(loft(rows),side,[channel]),colour,[0,0,0]);
    };
    ring(liner,[[opening,roof],[opening,0]]);
    ring(rubber,[[opening,.055],[opening-.008,-.011],[opening+.014,-.028],[opening+.042,-.017],[opening+.05,.018]]);
    if(!lite)ring(steel,[[opening+.029,-.025],[opening+.041,-.021]]);
    b.addOwned(new T.CylinderGeometry(opening+.006,opening+.006,.012,segments),liner,[axleX,roof,side*wellZ]);
    b.box(liner,[(front+back)/2,roof+.002,side*(inner+outer)/2],back-front,.013,outer-inner);
    for(const x of doorHinges){
      for(const d of [-1,1]){
        const at=x+.067*d;
        b.span(steel,[at,wingPin.height,side*wingPin.span],[at,2.096,side*3.046],.019);
      }
      b.box(liner,[x,2.112,side*3.043],.189,.05,.04);
    }
    // Seal the perimeter without bridging the gap to the moving leg.
    b.box(rubber,[(front+back)/2,2.073,side*3.041],back-front,.011,.039);
    if(!lite)for(const x of [.791,1.775]){
      b.box("#546474",[x,roof-.021,side*2.433],.053,.04,1.152);
      for(const z of [2.043,2.796])b.box(steel,[x,roof-.048,side*z],.061,.024,.036);
    }
    const ends=[[front,inner],[front,outer],[back,outer],[back,inner],[front,inner]];
    const path:V[][]=[];
    for(let i=0;i<4;i++){
      const [x,z]=ends[i],[u,v]=ends[i+1];
      const n=z===v ? 4:12;
      for(let j=0;j<n;j++){
        const a=x+(u-x)*j/n,d=z+(v-z)*j/n;
        path.push([[a,channelLip(a,d)-.013,side*d],[a,roof,side*d]]);
      }
    }
    path.push(path[0]);
    b.addOwned(cut(loft(path),side,[wheel]),navy,[0,0,0]);
  }
}
