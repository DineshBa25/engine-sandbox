import * as T from "three";
import type {model} from "../../city/harbor/model";
import {canvasMap} from "../geometry";
import {mint,navy,paint,silver,teal,type V} from "../jet/shape";
import {fairingHeight,fairingScale,fairingV,paintFairing} from "./fairing";

// Unwrap one side of the case in metres from the inlet lip and from
// the horizontal centreline. Both halves share one mipmapped finish.
const width=5.4,arc=1.96*Math.PI;
const barrel=864,height=barrel+fairingHeight;
export function cowlPaint(){
  return canvasMap(768,height,c=>{
    paintFairing(c,barrel);
    c.scale(768/width,barrel/arc);c.translate(0,arc/2);c.scale(1,-1);
    c.fillStyle=navy;c.fillRect(0,-arc/2,width,arc);
    // Constant UV for unpainted parts in the same batch.
    c.fillStyle="#fff";c.fillRect(0,-arc/2,.14,arc);
    const recess="#061224",rim="#51687d",alloy="#9baab4";
    const stripe=(x:number,y:number,w:number,h:number,color:string)=>{
      c.fillStyle=color;c.fillRect(x,y,w,h);
    };
    const plate=(x:number,y:number,w:number,h:number,r:number,fill:string,edge:string)=>{
      c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);
      c.fillStyle=fill;c.fill();c.strokeStyle=edge;c.lineWidth=.011;c.stroke();
    };
    // The intake, fan cowl doors and translating sleeve each have
    // their own rim. Rows of flush fasteners follow the joint.
    stripe(.47,-arc/2,.075,arc,teal);
    for(const x of [.35,1.452,2.944,3.042,5.29]){
      stripe(x-.011,-arc/2,.022,arc,recess);
      stripe(x+.011,-arc/2,.009,arc,rim);
      const row=x+((x===2.944 || x===5.29) ? -.04:.046);
      for(let y=-3;y<3;y+=.093)stripe(row,y,.012,.012,alloy);
    }
    // The crest is paint on the fan doors, including on the parked
    // aircraft. No second surface to interfere with the cowl at range.
    for(const [color,x,top,bottom] of [[teal,2.88,.75,-.45],[mint,2.59,.22,-.56],[paint,2.34,-.15,-.63]] as const){
      c.fillStyle=color;c.beginPath();c.moveTo(1.66,top);
      c.lineTo(x,bottom);c.lineTo(1.66,top-.165);c.fill();
    }
    // Fan door hinge rail, service hatch, inspection port and catches.
    for(const y of [2.63,-2.94]){
      stripe(1.47,y,1.473,.018,recess);stripe(1.47,y+.018,1.473,.01,rim);
      for(let i=0;i<4;i++)plate(1.65+i*.367,y,.159,.064,.016,rim,recess);
    }
    plate(2.476,1.01,.482,.338,.068,"#102c49",recess);
    plate(2.476,1.01,.455,.31,.056,navy,rim);
    stripe(2.397,.887,.158,.029,alloy);
    for(const x of [2.32,2.545])stripe(x,1.14,.087,.031,rim);
    plate(1.83,-1.12,.262,.224,.057,navy,rim);
    plate(1.83,-1.12,.114,.114,.057,recess,alloy);
    for(let i=0;i<5;i++)plate(.647+i*.119,-2.65,.046,.123,.022,recess,rim);
    // Intake hazard pictogram and locator arrow. No mirrored lettering.
    plate(1.153,-.895,.216,.216,.108,"#e8ebdf","#e44535");
    plate(1.153,-.841,.028,.028,.014,recess,recess);
    stripe(1.139,-.913,.028,.044,recess);
    stripe(1.115,-.881,.076,.012,recess);
    for(const x of [1.13,1.16])stripe(x,-.963,.015,.061,recess);
    c.save();c.translate(1.153,-.895);c.rotate(.78);
    stripe(-.011,-.102,.022,.204,"#bb3226");c.restore();
    stripe(1.317,-.905,.084,.021,paint);
    c.fillStyle=paint;c.beginPath();c.moveTo(1.3,-.895);c.lineTo(1.34,-.865);c.lineTo(1.34,-.925);c.fill();
    // The sleeve markings stay on the translating skin through reverse.
    for(const y of [2.46,-2.55]){
      stripe(3.05,y,2.22,.022,recess);stripe(3.05,y+.022,2.22,.009,rim);
    }
    plate(3.48,-.63,.382,.242,.059,navy,rim);
    stripe(3.37,-.665,.19,.042,rim);
    for(let i=0;i<3;i++){
      const x=3.425+i*.595;
      plate(x,-2.71,.198,.116,.023,recess,rim);
      stripe(x-.071,-2.738,.134,.049,alloy);
    }
  });
}

// The nozzle, duct, cut edges and sleeve interior retain vertex paint.
export function mapCowl(g:T.BufferGeometry,ranges:[number,number][],support?:number){
  const {position:p,color}=g.attributes;
  const uv=new T.BufferAttribute(new Float32Array(p.count*2),2);
  for(let i=0;i<p.count;i++)uv.setY(i,.5);
  for(const [first,end] of ranges)for(let i=first;i<end;i++){
    const v=.5-Math.atan2(p.getY(i),Math.abs(p.getZ(i)))/Math.PI;
    uv.setXY(i,p.getX(i)/width,1-v*barrel/height);
    color.setXYZ(i,1,1,1);
  }
  if(support!==undefined)for(let i=support;i<p.count;i++){
    uv.setXY(i,p.getX(i)*fairingScale/768,(fairingHeight-fairingV(p.getY(i),p.getZ(i)))/height);
    color.setXYZ(i,1,1,1);
  }
  // Share the position buffer in flight. When the airport bakes a
  // parked plane, only position is transformed into airframe space.
  return g.setAttribute("uv",uv).setAttribute("cowlStation",p);
}

// One swept strake on the fuselage-facing side of each intake. At
// 52.5 degrees the root follows a vertex row of the 48-sided barrel.
const stations=[[.598,.011,.017],[.657,.047,.048],[.838,.199,.06],
  [1.07,.342,.063],[1.2,.398,.064],[1.32,.419,.054],[1.37,.412,.046],
  [1.406,.023,.036],[1.423,.008,.012]];
function strakePoint([x,y,z]:V,a:number,h:number,t:number):V{
  const angle=7*Math.PI/24,s=Math.sin(angle),c=Math.cos(angle),side=-Math.sign(z);
  const r=1.959+(a-1.2)*(a<1.2 ? .075/.655:.011/1.25)+h;
  return [x+a,y+r*s+t*c,z+side*(r*c-t*s)];
}
export function strakeTip(at:V){
  const [a,h]=stations[6];
  return strakePoint(at,a,h,0);
}
export function strake(b:ReturnType<typeof model>,at:V){
  const point=(a:number,h:number,t:number)=>strakePoint(at,a,h,t);
  // Cross sections of the mounting shoe, thin airfoil and bright
  // leading edge, from the nose of the strake to its trailing edge.
  const rows=stations.map(([a,h,w])=>{
    const t=Math.min(w*.29,.016),foot=Math.min(.027,h*.55);
    return [point(a,-.012,-w),point(a,foot,-w*.76),point(a,foot+.002,-t),
      point(a,h,-t*.47),point(a,h,t*.47),point(a,foot+.002,t),
      point(a,foot,w*.76),point(a,-.012,w)];
  });
  const colors=["#44586c","#293e54",teal,silver,teal,"#293e54","#44586c"];
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],d=rows[i];
    for(let j=0;j<colors.length;j++)b.faces(colors[j],[a[j],d[j],d[j+1],a[j],d[j+1],a[j+1]]);
  }
  for(const ring of [rows[0],rows[rows.length-1]]){
    for(let j=1;j<ring.length-1;j++)b.faces(navy,[ring[0],ring[j],ring[j+1]]);
  }
}
