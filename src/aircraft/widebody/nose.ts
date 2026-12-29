import * as T from "three";
import {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {alloy,finish,type V} from "../jet/shape";
import {length} from "./dimensions";
import {exteriorGlass,spindle,wiperPair} from "./wipers";
import type {Windshield} from "./windshield";

// Horizontal sections of the forebody meet the first complete ellipse at
// 7.9 m. Heights and stations in metres. The flight deck eye is at 7.13 m.
// The forward pressure shell curves under the radome before reaching the
// gear bay. Use a vertical tangent at the tip instead of a tiny open ring.
const crown=10.42,keel=2.50,axis=6.46,beam=3.45,join=7.9;
const profile=[
  [keel,join,-15],[2.593,6.35,-11],[2.82,4.26,-6],[3.13,2.4,-4.4],
  [3.55,1.06,-2.34],[4.13,.255,-.81],[4.89,0,0],[5.47,.155,.58],
  [6.01,.711,1.72],[6.48,1.804,2.65],[6.73,2.36,.96],
  [7.61,2.89,.66],[8.12,3.31,.97],[8.88,4.13,1.26],[9.56,5.16,1.83],
  [10.09,6.36,3.14],[crown,join,6.6]
];
function front(y:number){
  if(y<=keel || y>=crown)return join;
  const i=profile.findIndex(([h])=>h>=y);
  const [h,x,m]=profile[i-1],[k,z,n]=profile[i],t=(y-h)/(k-h);
  return x+(z-x)*t*t*(3-2*t)+(k-h)*t*(1-t)*(m*(1-t)-n*t);
}

const steps=72,top=29,bottom=35;
const section=(y:number)=>Math.acos((y-axis)/3.96);
function arc(j:number){
  const a=section(7.61),b=section(6.73);
  if(j<=top)return a*j/top;
  if(j<=bottom)return a+(b-a)*(j-top)/(bottom-top);
  return b+(Math.PI-b)*(j-bottom)/(steps-bottom);
}
const angles=Array.from({length:steps+1},(_,j)=>arc(j));
// One shared trim boundary per pane. The side light tapers into the
// shoulder, while the centre screens meet at a narrow white mullion.
const spans=[0,.446,.718,.985,Math.PI/2];
const divisions=6;
const panes=3;
const perimeter=2*(divisions+bottom-top);
function station(i:number,j:number,side:number):V{
  const k=Math.floor(i/divisions),f=i/divisions-k;
  const theta=spans[k]+(spans[k+1]-spans[k])*f;
  const a=angles[j],height=axis+3.96*Math.cos(a);
  const amount=Math.sin(theta),edge=Math.max(0,1-Math.abs(height-7.16)/1.49);
  const taper=Math.max(0,(i/divisions-2.04)/.96);
  const drop=-.14*amount-.20*Math.min(1,taper)**2*Math.tanh((height-7.14)*4)
    +.084*Math.cos(Math.min(1,i/divisions)*Math.PI);
  const y=height+drop*edge*Math.min(1,(4-i/divisions));
  const x=front(height);
  return [x+(join-x)*(1-Math.cos(theta)),y,side*beam*Math.sin(a)*amount];
}
// Use exactly the same stations and meridians for the tail hardware as
// the painted loft. The exhaust starts at the last paint edge.
const aft=(x:number)=>{
  const d=x-66;
  return [x,8+.28*d/3,2.1-.24*d,2.08-.7*d/3];
};
const inletFront=aft(67.02),inletBack=aft(68.36);
const collar=[length-.51,8.51,.51,.54];
const high=9,low=18;
function ring([x,y,h,r]:number[],side:number){
  return angles.map((a):V=>[x,y+h*Math.cos(a),side*r*Math.sin(a)]);
}
export function tailEdges(){
  const inlet=[inletFront,inletBack].map(row=>ring(row,-1).slice(high,low+1));
  const outlet=ring(collar,-1).concat(ring(collar,1).reverse().slice(1));
  return {inlet,outlet};
}
const frames=[
  [join,axis,3.96,beam],[10.2,6.54,4.17,3.56],[12,6.545,4.205,3.57],[54,6.545,4.205,3.57],
  [57,6.65,4.07,3.53],[60,6.94,3.68,3.33],[62,7.27,3.16,3.02],
  [64,7.64,2.61,2.56],aft(66),inletFront,inletBack,aft(69),
  [71.6,8.47,.68,.71],collar
];

type Parts=ReturnType<typeof model>;
function surround(b:Parts,glass:Parts,side:number,at:number){
  // Reuse the exact skin boundary, including its intermediate vertices.
  // Connect successive inset rings to form the metal rebate, rubber seal
  // and blue-grey glass. No window triangles are laid on top of the skin.
  const rim:V[]=[];
  for(let i=0;i<divisions;i++)rim.push(station(at+i,top,side));
  for(let j=top;j<bottom;j++)rim.push(station(at+divisions,j,side));
  for(let i=divisions;i>0;i--)rim.push(station(at+i,bottom,side));
  for(let j=bottom;j>top;j--)rim.push(station(at,j,side));
  const centre=station(at+divisions/2,(top+bottom)/2,side);
  const normal=new T.Vector3(-Math.cos(spans[at/divisions]+.27),.43,side*Math.sin(spans[at/divisions]+.27)).normalize();
  function inset(p:V,amount:number,rise:number):V{
    return [p[0]+(centre[0]-p[0])*amount+normal.x*rise,p[1]+(centre[1]-p[1])*amount+normal.y*rise,
      p[2]+(centre[2]-p[2])*amount+normal.z*rise];
  }
  let prev=rim;
  for(const [ratio,rise,color] of [[.091,.012,"#eaf1f2"],[.117,.015,"#778c9c"],[.161,-.009,"#18232f"]] as const){
    const next=rim.map(p=>inset(p,ratio,rise));
    for(let i=0;i<rim.length;i++){
      const j=(i+1)%rim.length;
      b.faces(color,[prev[i],prev[j],next[j],prev[i],next[j],next[i]]);
    }
    prev=next;
  }
  const mid=inset(centre,0,-.009);
  for(let i=0;i<rim.length;i++)glass.faces("#1c3446",[mid,prev[i],prev[(i+1)%rim.length]]);
  if(at!==0)return;
  // Locate each blade section in the exact triangle fan used for the
  // screen. A flat rotating strip would pass through the curved pane.
  function point(u:number,v:number,h:number):V{
    const x=u*2-1,y=v*2-1,r=Math.max(Math.abs(x),Math.abs(y));
    const t=!r ? 0:y===r ? (1+x/r)*.5:x===r ? 1+(1-y/r)*.5:
      y===-r ? 2+(1-x/r)*.5:3+(1+y/r)*.5;
    const index=t*divisions,k=Math.floor(index),a=prev[k%perimeter],d=prev[(k+1)%perimeter];
    const p:V=[0,0,0];
    for(let i=0;i<3;i++)p[i]=mid[i]+r*(a[i]+(d[i]-a[i])*(index-k)-mid[i]);
    return [p[0]+normal.x*h,p[1]+normal.y*h,p[2]+normal.z*h];
  }
  b.addOwned(new T.SphereGeometry(.046,10,6),"#374657",spindle(point));
  return point;
}

export function forebody(parent:T.Group,parked=false){
  const trim=model(),glass=model();
  let left:ReturnType<typeof surround>;
  for(const side of [-1,1]){
    for(let k=0;k<panes;k++){
      const pane=surround(trim,glass,side,k*divisions);
      if(side>0 && k===0)left=pane;
    }
    for(const i of [0,1]){
      const anchor=station(15,42+i*2,side);
      const end:V=[anchor[0]-.23,anchor[1]-.05,anchor[2]+side*.108];
      trim.span("#8795a0",anchor,end,.049);
      trim.span("#52636b",end,[end[0]-.19,end[1],end[2]],.033);
    }
  }
  const frames=finish(parent,trim.finish(),alloy(.48,.156),"Window frames and probes");
  // Each pane reflects as a single sheet, including the bevel corners.
  const sheet=glass.finish(),normals=sheet.attributes.normal;
  const size=perimeter*3;
  for(let i=0;i<normals.count;i+=size){
    const face=new T.Vector3(),sum=new T.Vector3();
    for(let j=i;j<i+size;j++)sum.add(face.fromBufferAttribute(normals,j));
    sum.normalize();
    for(let j=i;j<i+size;j++)normals.setXYZ(j,sum.x,sum.y,sum.z);
  }
  const glazing=finish(parent,sheet,new T.MeshStandardMaterial({color:"#254356",roughness:.31,metalness:.22,side:T.DoubleSide}),"Flight deck glazing");
  glazing.castShadow=frames.castShadow=false;
  const move=wiperPair(parent,left!);
  const rain=parked ? undefined:exteriorGlass(sheet,glazing.material,divisions);
  return (s:Windshield["state"],time:number,night:number)=>{
    move(s.left,s.right);
    rain?.(s,time,night);
  };
}

export function skin(side:number){
  const rows=Array.from({length:4*divisions},(_,i)=>angles.map((_,j)=>station(i,j,side)));
  const inlet=side<0 ? rows.length+frames.indexOf(inletFront):-1;
  for(const frame of frames)rows.push(ring(frame,side));
  const g=loft(rows,([x,y])=>[x/length,(y-1)/10],side<0);
  const cells=g.index!.array;
  let n=0;
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<steps;j++){
    if(i<panes*divisions && j>=top && j<bottom)continue;
    if(i===inlet && j>=high && j<low)continue;
    const start=(i*steps+j)*6;
    // At either pole all the meridians end at one point. Only the
    // non-collapsed triangle of the last quad belongs in the mesh.
    const pole=i<4*divisions;
    for(let k=pole && j===steps-1 ? 3:0;k<(pole && j===0 ? 3:6);k++)cells[n++]=cells[start+k];
  }
  g.setIndex(new T.BufferAttribute(cells.slice(0,n),1));
  g.computeVertexNormals();
  // The port and starboard UV charts share the centreline. Average
  // coincident normals at the crown, keel and nose for smooth highlights.
  const normal=g.attributes.normal;
  for(let i=0;i<rows.length;i++)for(let j=0;j<=steps;j++){
    if(i && j!==0 && j!==steps)continue;
    const k=i*(steps+1)+j;
    if(i<=4*divisions && (j===0 || j===steps)){
      normal.setXYZ(k,j===0 ? -.135:-.045,j===0 ? .991:-.999,0);
    }else normal.setZ(k,0);
  }
  g.normalizeNormals();
  return g;
}
