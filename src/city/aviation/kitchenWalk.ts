import * as T from "three";
import {seeded} from "../plan";
import {waterButt} from "./farmGround";
import type {Batch} from "./bayPavement";
import type {sprays} from "./foliage";

type Point=[number,number,number];
const {x,z}=waterButt;

// Local metres from the farmhouse. Follow the edge of the service spur,
// pass outside both trellises and finish within arm's reach of the tap.
const curve=new T.CatmullRomCurve3([
  [-15.58,3.28],[-12,3.38],[-10,4.28],[-9.55,7.36],[-8.96,10.11],
  [-7.31,11.61],[-5.56,12.02],[x+.54,z+1.79]
].map(([u,v])=>new T.Vector3(u,0,v)));
export const kitchenWalk=curve.getSpacedPoints(30).map(({x,z},i)=>{
  const tangent=curve.getTangentAt(i/30);
  return {x,z,dx:tangent.x,dz:tangent.z};
});
export const slate=["#a69b87","#b9b1a0","#a5a29a","#9e998e","#c4b49c"];
export const pathLights=[[-11.7,2.4],[-8.19,5.93],[-7.58,10.29],[-1.62,11.31]];

// The pool and the lamp use the same coordinates in both the stone
// and grass shaders, including houses facing the opposite way.
export const pathGlow=`
  float pool(vec2 d) {
    float r=dot(d,d);
    return (1.-smoothstep(1.,7.,r))/(.55+1.47*r);
  }
  vec3 kitchenLight(vec2 p){
    float light=${pathLights.map(([a,b])=>"pool(p-vec2("+a+","+b+"))").join("+")};
    return vec3(1.35,.78,.34)*light;
  }
`;

// Clip each corner individually. The two ends of a flag are normal to
// the route at adjacent stations so the inside edges never cross on bends.
export function pathStones(b:Batch){
  const rng=seeded(4491);
  // Bring the aggregate up from the recessed grass to just beneath
  // the bevel, with sloping shoulders that taper under the plants.
  const fill=seeded(804);
  const bed=kitchenWalk.map(({x,z,dx,dz},i)=>{
    const end=i===0 || i===kitchenWalk.length-1;
    return [-.716,-.51,.51,.716].map((d,j):Point=>{
      const edge=j===0 || j===3;
      const v=d+(fill()-.5)*(edge ? .109:.056);
      return [x-dz*v,edge || end ? -.109:-.023,z+dx*v];
    });
  });
  for(let i=1;i<kitchenWalk.length;i++){
    const here=kitchenWalk[i-1],next=kitchenWalk[i];
    for(let j=0;j<3;j++){
      const a=bed[i-1],c=bed[i];
      b.faces(j===1 ? "#594930":"#726144",[a[j],a[j+1],c[j],c[j],a[j+1],c[j+1]]);
    }
    const at=(along:number,across:number):Point=>{
      const {x,z,dx,dz}=along<0 ? here:next;
      const gap=along<0 ? .031:-.031;
      return [x-dz*across+dx*gap,0,z+dx*across+dz*gap];
    };
    const split=rng()*.36-.18;
    const width=.48+rng()*.078;
    const slabs=i%3 ? [[-width,split-.017],[split+.017,width]]:[[-width,width]];
    for(const [l,r] of slabs){
      const four=[at(-1,l),at(-1,r),at(1,r),at(1,l)];
      const rim:Point[]=[];
      for(let j=0;j<4;j++)for(const side of [-1,1]){
        const [u,,v]=four[j],[a,,c]=four[(j+4+side)%4],t=.05+.182*rng();
        rim.push([u+t*(a-u),-.018,v+t*(c-v)]);
      }
      const centre:Point=[(four[0][0]+four[2][0])/2,.003,(four[0][2]+four[2][2])/2];
      const color=slate[Math.floor(rng()*slate.length)];
      const top:Point[]=rim.map(([u,,v])=>[u*.945+centre[0]*.055,.003,v*.945+centre[2]*.055]);
      const edge:Point[]=rim.map(([u,,v])=>[u,-.118,v]);
      for(let j=0;j<rim.length;j++){
        const k=(j+1)%rim.length;
        b.faces(color,[centre,top[j],top[k],top[j],rim[j],rim[k],rim[k],top[k],top[j]]);
        b.faces("#6c6052",[rim[j],edge[j],edge[k],edge[k],rim[k],rim[j]]);
      }
    }
  }
  const iron="#293c39";
  for(const [u,v] of pathLights){
    b.box("#765138",[u,.188,v],.137,.564,.137);
    b.box(iron,[u,.031,v],.151,.187,.151);
    b.box(iron,[u,.462,v],.185,.05,.185);
    b.box("#ffd688",[u,.547,v],.121,.12,.121);
    for(const s of [-1,1])for(const t of [-1,1])
      b.box(iron,[u+s*.067,.546,v+t*.067],.019,.127,.019);
    b.box(iron,[u,.62,v],.23,.03,.23);
    b.addOwned(new T.ConeGeometry(.156,.084,4).rotateY(Math.PI/4),iron,[u,.677,v]);
  }
}

export function walkFlowers(brush:ReturnType<typeof sprays>){
  const rand=seeded(77463);
  // Keep the border below the two side window sills.
  for(let i=0;i<26;i++){
    const z=-4.58+i*.359;
    const h=.56+.27*Math.cos(i*.52)+rand()*.32;
    brush.tuft(2,-8.04,-.112,z,.92,h,rand()*3,"#b7d6a6");
    if(i%3!==1)brush.tuft(3,-8.168,h-.32,z,.53,.454,i*2.4,i%4 ? "#efbdff":"#fffeb9");
    brush.tuft(i%5 ? 4:5,-8.51,-.112,z,.713,.296+.21*rand(),rand()*3,"#ffe9be",2);
  }
  for(const [i,p] of kitchenWalk.entries()){
    if(i<2 || i>26)continue;
    for(const s of [-1,1])for(let j=0;j<4;j++){
      const u=(j-1.5)*.14,v=s*(.73+.13*rand());
      const x=p.x+p.dx*u-p.dz*v,z=p.z+p.dz*u+p.dx*v;
      if(s===-1 && z>9.46 && x> -6.86)continue;
      const high=s===1 && i>10 && i<21;
      const h=(high ? .32:.18)+rand()*(high ? .39:.16);
      brush.tuft(rand()<.245 ? 5:4,x,-.108,z,.462,h,rand()*3,"#fff1c8",2);
    }
  }
}
