import * as T from "three";
import {seeded} from "../plan";
import {fieldRise,frontFence,frontPier,gardenBox,swales,yards} from "./farmGround";
import type {sprays} from "./foliage";
import {hydrangeas} from "./hydrangeas";
import {grassFringe} from "./lawn";

// The backs of the beds sit just outside the pickets. Keep the mailbox
// clear on the short wing and leave room for the cider stand opposite.
function border(){
  const plants:{x:number;z:number;h:number;walk:boolean}[]=[];
  const random=seeded(35861);
  for(const side of [-1,1]){
    const {bays}=frontFence(side);
    for(let i=0;i<bays;i++){
      if(side===1 && i===1)continue;
      const start=frontPier.offset+2.85*i;
      const span=side<0 && !i ? Math.abs(gardenBox.x)+.79:start+.37;
      for(let j=0;j<3;j++){
        const x=side*T.MathUtils.lerp(span,start+2.48,(j+.43*random())/2.45);
        plants.push({x,z:frontPier.z-.49-.13*random(),h:.73+.45*random(),walk:false});
      }
    }
    for(let i=0;i<4;i++){
      plants.push({x:side*(1.49+.12*random()),z:-9.04-i*.736-.27*random(),
        h:.71+.24*random(),walk:true});
    }
  }
  return plants;
}
export const flowerRoots=border();
// Follow the scalloped front of the mulched beds with partially buried
// fieldstones. Leave the ground open in front of the mailbox and counter.
export const fieldstones=[
  [-10.09,-2.65],[1.47,4.08],[7.98,15.74]
].flatMap(([start,end])=>{
  const random=seeded(Math.round(10375+start*100));
  const stones=[];
  for(let edge=start;edge<end;){
    const r=.097+.112*random(),d=.084+.066*random(),x=edge+r;
    if(x+r>end)break;
    const z=-13.263+.097*Math.cos(x*1.67)+.044*Math.cos(x*3.31)+.052*(random()-.5);
    stones.push({x,z,r,d,h:.092+.08*random(),tilt:random(),tone:random()});
    if(random()<.56)stones.push({x:x-.047,z:z-d-.087,r:.042+.049*random(),
      d:.035+.044*random(),h:.041+.022*random(),tilt:random(),tone:random()});
    edge=x+r+.013+.056*random();
  }
  return stones;
});

// Dry lips of the two grassy drains, clear of the lamp and parking bay.
// Leave gaps along the channels for the existing patches of daisies.
export const drainRoots=swales.flatMap((line,i)=>{
  const r=seeded(3391+i);
  return [10.84,11.53,13.05,16.23,17.11,17.84,19.42,21.47,22.04,22.82,24.37,26.1].map((x,j)=>({
    x:x+.17*r(),z:line+.44*Math.cos(j*1.3+i),h:.52+.34*r(),walk:false
  }));
});

// Short companions form a continuous lower layer in the existing
// garden batch. Keep separate random streams for the food crops.
export function groundCover(tuft:ReturnType<typeof sprays>["tuft"]){
  const random=seeded(39014);
  for(const {x,z,walk} of flowerRoots){
    for(let i=0;i<11;i++){
      const u=x+(random()-.5)*(walk ? .28:.93);
      const v=z+(random()-.5)*(walk ? .84:.69)-.112;
      const h=.24+random()*.24;
      tuft(i%5 ? 4:5,u,-.095,v,.46+h*.42,h,random()*3,
        i%3===0 ? "#d7df9b":"#abcfa1",2);
    }
  }
}

// All three ranges reference the same vertices. Keep an entire group of
// flowers and its stalks together when a frustum or detail boundary moves.
type Range=Uint16Array|Uint32Array;
export type FlowerGroup={box:T.Box3;full:Range;middle:Range;far:Range};
export type BorderPoint=(x:number,y:number,z:number,tint:T.Color,tone:number,nx?:number,nz?:number)=>number;
export type BorderRun=()=>{middle:number[];far:number[]};

// Model the tips in metres. Each whorl consists of small folded flowers,
// so the top and side of a spike both read from the porch and the lane.
// Use a narrow portion of the opaque grain on the garden sheet.
export function cottageFlowers(drains=false,groups:FlowerGroup[]=[],meadow?:typeof drainRoots){
  const rng=seeded(612413);
  const xyz:number[]=[],rgb:number[]=[],uv:number[]=[],normals:number[]=[],indices:number[]=[];
  const runs:{start:number;middle:number[];far:number[]}[]=[];
  let middle:number[],far:number[];
  const purples=["#655aca","#9362c7","#5c74d1","#aea0e4","#c56496"].map(c=>new T.Color(c));
  const gold=["#ff8a16","#ffc426","#ffad15","#fff5bc"].map(c=>new T.Color(c));
  const leaf=new T.Color("#76ac73"),stem=new T.Color("#6d9950"),heart=new T.Color("#ffdd36");
  function point(x:number,y:number,z:number,tint:T.Color,tone:number,nx=0,nz=0){
    const index=xyz.length/3;
    xyz.push(x,y,z);
    rgb.push(tint.r*tone,tint.g*tone,tint.b*tone);
    normals.push(nx,.95,nz);
    uv.push(.852+.027*nx,.079+.051*nz);
    return index;
  }
  function stalk(x:number,z:number,dx:number,dz:number,h:number,r:number,leaflet=false){
    const start=xyz.length/3;
    for(let k=0;k<3;k++){
      const c=Math.cos(k*2.0944),s=Math.sin(k*2.0944);
      point(x+c*r,-.111,z+s*r,stem,.46,c,s);
      point(x+dx+c*.6*r,h,z+dz+s*.6*r,stem,1,c,s);
      const a=start+2*k,b=start+2*((k+1)%3);
      indices.push(a,b,a+1,a+1,b,b+1);
      // Two faces of the triangular stem cover every viewing angle.
      if(k!==2)middle.push(a,b,a+1,a+1,b,b+1);
      if(!leaflet && k!==2)far.push(a,b,a+1,a+1,b,b+1);
    }
  }
  // A folded leaflet or a cupped petal, with a crease along its radius.
  function fan(x:number,y:number,z:number,a:number,r:number,w:number,lift:number,
    color:T.Color,light:number,round=false){
    const c=Math.cos(a),s=Math.sin(a);
    function v(t:number,side:number,h:number,tone:number){
      return point(x+c*r*t-s*w*side,y+h,z+s*r*t+c*w*side,color,light*tone,
        .32*(t*c-side*s),.32*(t*s+side*c));
    }
    const root=v(0,0,0,.54),left=v(.72,-1,lift*.91,.99),
      tip=v(1,0,lift,1.33),right=v(.72,1,lift*.88,1.11);
    if(round){
      const centre=v(.58,0,lift*.31,1.12);
      indices.push(root,left,centre,left,tip,centre,centre,tip,right,root,centre,right);
    }else indices.push(root,left,tip,root,tip,right);
    return root;
  }
  function group(){
    const middle:number[]=[],far:number[]=[];
    runs.push({start:indices.length,middle,far});
    return {middle,far};
  }
  for(const {x,z,h,walk} of meadow??(drains ? drainRoots:flowerRoots)){
    ({middle,far}=group());
    const color=purples[Math.floor(rng()*purples.length)];
    for(let i=0;i<(drains ? 3:6);i++){
      const a=2.4*i,r=.126+.085*rng(),dx=r*Math.cos(a),dz=r*Math.sin(a);
      const y=h*(.257+.21*rng());
      stalk(x,z,dx,dz,y,.003,true);
      for(let j=0;j<8;j++){
        const b=a+.7854*j;
        const root=fan(x+dx,y,z+dz,b,.083+.037*rng(),.015,.012+.047*rng(),leaf,.85+.36*rng());
        middle.push(root,root+1,root+3);
      }
    }
    const count=walk || drains ? 1:2;
    for(let i=0;i<count;i++){
      const dx=i ? .17+rng()*.096:-.102*rng(),dz=.19*(rng()-.5);
      const top=h*(i ? .73+.17*rng():1);
      const head=Math.min(.394,.398*top);
      stalk(x,z,dx,dz,top,.009);
      const tips:number[]=[];
      let base=0;
      for(let k=0;k<11;k++){
        const t=k/10,y=top-head*(1-t),f=(y+.111)/(top+.111);
        const r=.052-.029*t*t;
        for(let j=0;j<5;j++){
          const a=k*.62+1.257*j+top*11;
          const lift=.032+.008*rng(),u=x+dx*f,v=z+dz*f;
          const root=fan(u,y,v,a,r,r*.59,lift,color,.82+.5*t);
          if(j===0 && k%3===0)base=root;
          tips[j]=root+2;
          // A pale standard rises above the wings of the open flowers.
          if(k<8){
            const c=Math.cos(a)*r,s=Math.sin(a)*r;
            const n=point(u+.37*c,y+lift*.37,v+.37*s,gold[3],.62,c,s);
            point(u+.68*c-.16*s,y+lift*1.05,v+.68*s+.16*c,gold[3],1.14,c,s);
            point(u+.68*c+.16*s,y+lift*1.05,v+.68*s-.16*c,gold[3],.97,c,s);
            indices.push(n,n+1,n+2);
            if((k+j)%3===0)middle.push(n,n+1,n+2);
          }
        }
        // Use the real tips of each whorl for the smaller silhouette.
        // In the distance retain four tiers, from root to terminal bud.
        for(let j=0;j<5;j++){
          const next=tips[(j+1)%5];
          middle.push(tips[0]-2,tips[j],next);
          if(k%3===2 || k===10)far.push(base,tips[j],next);
        }
      }
    }
    // Low poppies lean toward the open side of the bed. Four overlapping
    // petals surround a bright centre on an independently angled stem.
    for(let i=0;i<(drains ? 5:8);i++){
      const lateral=walk ? .091:.422;
      const u=x+lateral*(2*rng()-1),v=z+(walk || drains ? .55*(rng()-.5):-.14-.28*rng());
      const dx=.152*(rng()-.5),dz=.14*(rng()-.5),y=.337+.248*rng();
      const tint=gold[Math.floor(rng()*gold.length)],phase=rng()*6.28;
      stalk(u,v,dx,dz,y,.003);
      const ax=u+dx,az=v+dz;
      const centre=xyz.length/3;
      for(let k=0;k<4;k++){
        const root=fan(ax,y,az,phase+k*1.571,.041,.034,.024+.021*rng(),tint,1.08,true);
        middle.push(centre,root+1,root+2,centre,root+2,root+3);
        // Each petal has five vertices. Join the four outer lips into
        // a single open cup once the creases are smaller than a pixel.
        far.push(centre,root+1,centre+5*((k+1)%4)+1);
      }
      const a=point(ax-.013,y+.013,az,heart,1.1);
      point(ax,y+.018,az-.014,heart,1.6);
      point(ax+.013,y+.013,az,heart,1.4);
      point(ax,y+.016,az+.014,heart,1.2);
      indices.push(a,a+1,a+2,a,a+2,a+3);
      middle.push(a,a+1,a+2,a,a+2,a+3);
    }
  }
  if(!drains && !meadow){
    hydrangeas(group,point,indices);
    grassFringe(group,point,indices);
  }
  if(drains){
    const yard=meadow ? {x:0,z:0,level:0}:yards[0];
    for(let i=0;i<xyz.length;i+=3)
      xyz[i+1]+=fieldRise(xyz[i]+yard.x,xyz[i+2]+yard.z)-yard.level;
  }
  const Indices=xyz.length/3<65535 ? Uint16Array:Uint32Array;
  const source=new Indices(indices);
  const g=new T.BufferGeometry().setIndex(new T.BufferAttribute(source,1));
  for(const [name,data,size] of [["position",xyz,3],["uv",uv,2],["color",rgb,3],["normal",normals,3]] as const)
    g.setAttribute(name,new T.Float32BufferAttribute(data,size));
  const pointOnPlant=new T.Vector3(),positions=g.attributes.position;
  for(let i=0;i<runs.length;i++){
    const {start,middle,far}=runs[i];
    const full=source.subarray(start,runs[i+1]?.start ?? source.length);
    const box=new T.Box3();
    for(const v of full)box.expandByPoint(pointOnPlant.fromBufferAttribute(positions,v));
    groups.push({box,full,middle:new Indices(middle),far:new Indices(far)});
  }
  g.computeBoundingSphere();
  return g;
}
