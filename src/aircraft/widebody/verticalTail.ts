import * as T from "three";
import type {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {mint,navy,paint,shadow,signal,silver,steel,teal,type V} from "../jet/shape";
import {finPoint as point,rudderDegrees,rudderPanels,spar,top} from "./rudder";
import type {WingUV} from "./wingFinish";

type Batch=ReturnType<typeof model>;
type Point=[number,number];
const zero:V=[0,0,0];
const footLevel=-.0038;
const scale=.83/(.68*14.42);
const origin=new T.Vector3(...point(spar,0),0);
const axis=new T.Vector3(...point(spar,1),0).sub(origin).normalize();
const back=new T.Matrix4().makeTranslation(-origin.x,-origin.y,0);
function skin([x,y]:Point,side:number,moving:boolean):V{
  const t=scale*(71.12+1.3*(y-11.4)/11.55-x);
  // Allow for the swept corner of the blade as it passes the lip at
  // full rudder. Both sides taper linearly to the trailing-edge strip.
  return [x,y,side*(moving ? .012+.88*t:.03+t)];
}

// Clip the four emblem colours out of the actual skin. The trailing edge
// and the hinge are straight in X/Y, so work in metres even at the taper.
const badge:[string,Point[]][]=[
  [signal,[point(.336,.35),point(.69,.234),point(.477,.344)]],
  [paint,[point(.332,.66),point(.59,.32),point(.973,.23)]],
  [mint,[point(.377,.408),point(.894,.118),point(.55,.46)]],
  [teal,[point(.34,.15),point(.946,.02),point(.37,.85)]],
];
const area=(a:Point,b:Point,p:Point)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function markings(b:Batch,uv:WingUV,moving:boolean,low:number,high:number){
  const start=moving ? spar:.32,end=moving ? 1:spar;
  const first=b.vertices;
  function draw(poly:Point[],color:string){
    for(const side of [-1,1]){
      const tri:V[]=[];
      for(let i=2;i<poly.length;i++){
        if(Math.abs(area(poly[0],poly[i-1],poly[i]))<1e-9)continue;
        tri.push(skin(poly[0],side,moving),skin(poly[i-1],side,moving),skin(poly[i],side,moving));
      }
      if(tri.length)b.faces(color,side<0 ? tri.reverse():tri);
    }
  }
  // Each cut takes the inside forward to the next edge. Only the outside
  // is available to the remaining colours, including the navy base.
  function clip(poly:Point[],index:number){
    if(index===badge.length){draw(poly,navy);return;}
    const [color,triangle]=badge[index];
    for(let j=0;j<3;j++){
      const a=triangle[j],d=triangle[(j+1)%3];
      const inside:Point[]=[],outside:Point[]=[];
      for(let i=0;i<poly.length;i++){
        const p=poly[i],q=poly[(i+1)%poly.length],l=area(a,d,p),r=area(a,d,q);
        if(l>=0)inside.push(p);
        if(l<=0)outside.push(p);
        if(l*r<0){
          const mid:Point=[p[0]+(q[0]-p[0])*l/(l-r),p[1]+(q[1]-p[1])*l/(l-r)];
          inside.push(mid);outside.push(mid);
        }
      }
      if(outside.length>2)clip(outside,index+1);
      if(inside.length<3)return;
      poly=inside;
    }
    draw(poly,color);
  }
  clip([point(start,low),point(end,low),point(end,high),point(start,high)],0);
  // Project through the livery triangles without drawing a second
  // skin. Keep the rivet rows straight and parallel to the spar.
  const [x,y]=point(spar,low),[x1,y1]=point(spar,high);
  const chord=point(end,low)[0]-point(start,low)[0];
  uv.fin(first,b.vertices,x,y,(x1-x)/(y1-y),y1-y,moving ? chord:-chord);
}

function rib(v:number){
  const [x,y]=point(spar,v);
  const at=(u:number,side:number,moving=false)=>skin(point(u,v),side,moving);
  // An ellipse in this horizontal cut gives a circular leading edge in
  // the plane perpendicular to the swept hinge.
  const round=(moving:boolean)=>Array.from({length:19},(_,i):V=>{
    const a=i*Math.PI/18,r=at(spar,1,moving)[2];
    return [x-r*Math.sin(a)/axis.y,y,r*Math.cos(a)];
  });
  const nose=point(0,v)[0],w=at(.32,1)[2];
  const leading:V[]=[at(.32,-1),[nose+.74,y,-.68*w],[nose+.23,y,-.41*w],
    [nose+.046,y,-.183*w],[nose,y,0],[nose+.046,y,.183*w],[nose+.23,y,.41*w],
    [nose+.74,y,.68*w],at(.32,1)];
  return {at,leading,round};
}

function cap(b:Batch,ring:V[],col:string){
  const faces=T.ShapeUtils.triangulateShape(ring.map(([x,,z])=>new T.Vector2(x,z)),[]);
  b.faces(col,faces.flat().map(i=>ring[i]));
}

// Two rudder leaves share a swept hinge. Both have 30° of travel in
// either direction (FAA type certificate A58NM). Dimensions estimated.
export function verticalTail(b:Batch,uv:WingUV){
  const bottom=rib(footLevel),tip=rib(top);
  const foot:V[]=[[57.67,9,-1.04],[52.1,9,-.62],[51.7,9,-.38],[51.54,9,-.168],
    [51.5,9,0],[51.54,9,.168],[51.7,9,.38],[52.1,9,.62],[57.67,9,1.04],
    [67.11,9,.37],[70.85,9,.056],[70.85,9,-.056],[67.11,9,-.37],[57.67,9,-1.04]];
  const root:V[]=[...bottom.leading,bottom.at(spar,1),bottom.at(1,1),
    bottom.at(1,-1),bottom.at(spar,-1),bottom.leading[0]];
  b.addOwned(loft([foot,root]),navy,zero);
  cap(b,[...bottom.round(false),bottom.at(1,-1),bottom.at(1,1)],navy);
  b.addOwned(loft([bottom.leading,tip.leading]),navy,zero);
  b.addOwned(loft([bottom.round(false),tip.round(false)]),shadow,zero);
  markings(b,uv,false,footLevel,top);
  cap(b,[...tip.leading,...tip.round(false)],navy);

  const first=b.vertices;
  // A thin central strip follows the lower leaf. Its aft end lifts
  // clear of the fixed fillet as the rudder turns about the swept pin.
  const seal=point(1,footLevel)[0]-.02;
  b.addOwned(loft([bottom.leading[0][1]+.001,origin.y].map(y=>
    [[origin.x,y,.004],[seal,y,.004],[seal,y,-.004],[origin.x,y,-.004],[origin.x,y,.004]])),shadow,zero);
  // Recessed seal in the horizontal joint moves with both leaves.
  b.addOwned(loft([rudderPanels[0][1],rudderPanels[1][0]].map(v=>{
    const r=rib(v);
    return [r.at(spar,1,true),r.at(1,1,true),r.at(1,-1,true),r.at(spar,-1,true)]
      .map(([x,y,z]):V=>[x,y,.64*z]);
  })),shadow,zero);
  for(const [low,high] of rudderPanels){
    const from=rib(low),to=rib(high);
    markings(b,uv,true,low,high);
    b.addOwned(loft([from,to].map(r=>[r.at(1,1,true),r.at(1,-1,true)])),steel,zero);
    const bands:number[]=[low,high];
    for(const fraction of [.09,.36,.64,.91]){
      const at=low+(high-low)*fraction;
      bands.push(at-.006,at+.006);
    }
    bands.sort((a,d)=>a-d);
    for(let i=1;i<bands.length;i++){
      const rings=[bands[i-1],bands[i]].map(v=>rib(v).round(true));
      b.addOwned(loft(rings),i%2 ? "#304458":steel,zero);
    }
    for(const r of [from,to])cap(b,[...r.round(true),r.at(1,-1,true),r.at(1,1,true)],shadow);
    for(const t of [.32,.67,.95]){
      const [x,y]=point(1,low+(high-low)*t);
      b.span(silver,[x-.045,y,0],[x+.068,y,0],.028);
      b.span(shadow,[x+.068,y,0],[x+.286,y,0],.012);
    }
  }
  const rotation=new T.Matrix4();
  return {first,pose:(yaw:number)=>rotation.makeRotationAxis(axis,rudderDegrees(yaw)*Math.PI/180).setPosition(origin).multiply(back)};
}
