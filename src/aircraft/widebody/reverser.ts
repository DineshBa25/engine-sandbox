import * as T from "three";
import {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {axis,finish,navy,shadow,silver,steel,tire,type V} from "../jet/shape";
import {sleeveTravel} from "./pylon";
import {hotSection} from "./turbine";

type Batch=ReturnType<typeof model>;
const origin:V=[0,0,0];
const cut=Math.PI/24;
export const caseRadius=(x:number)=>1.97+(x-2.45)*(x<2.45 ? .011/1.25:-.158/1.87);
const polar=(x:number,r:number,a:number):V=>[x,r*Math.sin(a),r*Math.cos(a)];

// Airbus AC A380 §2-12-0, Trent 900. The aft 2.35 m of the outer
// nacelle translates on the inboards. The hot nozzle and plug stay
// fixed. The two lips at the front of the sleeve straddle the cascade.
export function exhaust(b:Batch,at:V,sleeve?:Batch){
  const aft=sleeve??b;
  const band=(to:Batch,color:string,profile:[number,number][])=>to.addOwned(axis(profile),color,at);
  band(b,steel,[[2.966,caseRadius(2.966)],[3.01,caseRadius(3.01)],[3.01,1.59]]);
  // Leave a slot at twelve o'clock for the fixed pylon. Close the
  // two edges in axial section so they can slide past the support.
  const section:T.Vector2[]=[];
  function cowl(color:string,profile:[number,number][]){
    // axis() rotates the lathe from +Y to +X. Its crown is at −π/2.
    aft.addOwned(axis(profile,46,-Math.PI/2+cut,Math.PI*2-2*cut),color,at);
    for(const [x,r] of profile.slice(1))section.push(new T.Vector2(x,r));
  }
  const skin=aft.vertices;
  cowl(navy,[[3.01,caseRadius(3.01)],[4.32,1.812],[5.302,1.565]]);
  const end=aft.vertices;
  cowl(silver,[[5.302,1.565],[5.36,1.55],[5.36,1.48]]);
  cowl("#63676b",[[5.36,1.48],[4.75,1.492]]);
  cowl("#343a40",[[4.75,1.492],[3.037,1.571]]);
  if(sleeve){
    cowl("#2d3841",[[3.037,1.571],[3.037,1.584],[3.835,1.6],[3.835,1.735]]);
    cowl("#525e66",[[3.835,1.735],[3.02,1.839],[3.01,caseRadius(3.01)]]);
  }else section.push(new T.Vector2(3.01,caseRadius(3.01)));
  for(const sign of [-1,1]){
    aft.addOwned(new T.ShapeGeometry(new T.Shape(section)).rotateX(sign*cut),steel,at);
  }
  // Recessed bypass passage, inner core fairing and heat-stained
  // exhaust lip. The old flat annulus travelled through the core.
  band(b,"#101820",[[3.037,1.571],[3.01,1.59],[2.27,1.52],[2.27,1.075]]);
  // Swept outlet guide vanes sit upstream of the blocker door hinges.
  // Leave the pylon channel at twelve o'clock clear.
  for(let i=0;i<36;i++){
    if(i===9)continue;
    const a=i*Math.PI/18;
    const rows=[1.07,1.564].map(r=>{
      const off=a+(r-1.07)*.13;
      return [polar(2.36,r,off-.08),polar(2.53,r,off-.022),polar(2.75,r,off)];
    });
    b.addOwned(loft(rows),"#64676a",at);
  }
  hotSection(b,at);
  return [skin,end] as [number,number];
}

// Three synchronized screw actuators per half-cowl (A380 ETRAS).
// Split the vane rows at each drive so the rods have an open channel.
// Angles and bracket sizes are estimates within the model's annular gap.
const pitch=1.39/12;
const driveRadius=1.674;
function cascades(){
  const b=model();
  for(const centre of [0,Math.PI]){
    // Leave a latch beam at six o'clock and a gap for the pylon above.
    if(!centre)b.addOwned(axis([[3.012,1.708],[3.738,1.632],[3.738,1.717],[3.012,1.793]],
      5,1.412,Math.PI-2.824),"#444e57",origin);
    const rib=(a:number,x:number,r:number):V=>polar(x,r-(x-3.01)*.105,a);
    for(const [lo,hi] of [[-12,-8],[-8,0],[0,8],[8,12]]){
      const start=centre+lo*pitch+(lo===-12 ? 0:.063);
      const end=centre+hi*pitch-(hi===12 ? 0:.063);
      // axis() measures the angle down from +Z. Use the same rows of
      // vertices on each curved vane and its polished leading strip.
      const vane=(profile:[number,number][],color:string)=>b.addOwned(axis(
        profile.map(([x,r])=>[x,r-(x-3.01)*.105]),hi-lo,-end,end-start),color,origin);
      for(let j=0;j<8;j++){
        const x=3.035+j*.088;
        vane([[x+.063,1.692],[x+.045,1.726],[x,1.797]],"#73818a");
        vane([[x,1.797],[x+.012,1.802]],silver);
      }
      for(let i=lo;i<=hi;i++){
        const angle=start+(end-start)*(i-lo)/(hi-lo),frame=i===lo || i===hi;
        const width=frame ? .017:.0085;
        const section=(x:number)=>[rib(angle-width,x,1.69),rib(angle-width,x,1.815),
          rib(angle+width,x,1.815),rib(angle+width,x,1.69)];
        b.addOwned(loft([section(3.012),section(3.738)]),frame ? "#474e53":"#9aabb5",origin);
      }
    }
  }
  // Each fixed gland faces a pickup on the translating sleeve. Keep
  // these rings in the existing draw, separate from the blocker hinges.
  const moving:number[]=[];
  for(const centre of [0,Math.PI])for(const n of [-8,0,8]){
    const angle=centre+n*pitch,at=polar(0,driveRadius,angle);
    const ring=(paint:string,profile:[number,number][])=>b.addOwned(axis(profile,10),paint,at);
    ring(steel,[[3.01,.064],[3.061,.064],[3.082,.049],[3.136,.049]]);
    ring("#b49251",[[3.136,.049],[3.15,.049],[3.154,.042]]);
    ring(tire,[[3.154,.042],[3.164,.042],[3.164,.032]]);
    // Only the far vertices of the polished tube travel. All the
    // other moving vertices belong to the collar and its mounting shoe.
    const first=b.vertices;
    ring("#e2e5e8",[[3.164,.032],[3.223,.032]]);
    ring(shadow,[[3.223,.032],[3.223,.049],[3.242,.055]]);
    ring(steel,[[3.242,.055],[3.31,.055],[3.326,.04],[3.326,0]]);
    const shoe=(x:number)=>[polar(x,1.599,angle-.019),polar(x,1.634,angle-.019),
      polar(x,1.634,angle+.019),polar(x,1.599,angle+.019)];
    b.addOwned(loft([shoe(3.248),shoe(3.304)]),steel,origin);
    for(let i=first;i<b.vertices;i++)moving.push(i);
  }
  const geometry=b.finish(),p=geometry.getAttribute("position") as T.BufferAttribute;
  const indices=moving.filter(i=>p.getX(i)>3.2),rest=indices.map(i=>p.getX(i));
  let previous=-1;
  function move(open:number){
    if(previous===open)return;
    previous=open;
    for(let i=0;i<indices.length;i++)p.setX(indices[i],rest[i]+sleeveTravel*open);
    p.clearUpdateRanges();
    p.addUpdateRange(3*indices[0],3*(p.count-indices[0]));
    p.needsUpdate=true;
  }
  // Bound both stops before the first render. The front wall remains
  // fixed, so the fully deployed assembly encloses every intermediate.
  move(1);geometry.computeBoundingSphere();move(0);
  return {geometry,move};
}

const hingeX=3.074,hingeR=1.505,doorLength=.591;
const doorAngle=(open:number)=>.049+.711*open;

// A set of curved doors on each half rotates into the bypass stream.
// The free edges approach the core without passing inside it. Build
// the rings once, then rotate each vertex in its own axial plane.
function blockers(){
  const b=model();
  for(const centre of [0,Math.PI])for(let i=-2;i<=2;i++){
    const start=centre+i*.55-.267;
    const panel=(x:number,r:number)=>Array.from({length:6},(_,j)=>polar(x+hingeX,r+hingeR,start+j*.1068));
    b.addOwned(loft([panel(0,0),panel(doorLength,0)]),"#596570",origin);
    b.addOwned(loft([panel(doorLength,0),panel(doorLength,.035),panel(0,.035)]),steel,origin);
    for(const sign of [-1,1]){
      const a=start+.267+sign*.174;
      b.span(shadow,polar(hingeX+.05,hingeR+.035,a),polar(hingeX+.55,hingeR+.035,a),.025);
    }
  }
  const geometry=b.finish(),p=geometry.attributes.position;
  const rest=new Float32Array(4*p.count);
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),z=p.getZ(i),r=Math.hypot(y,z);
    rest.set([p.getX(i)-hingeX,r-hingeR,y/r,z/r],4*i);
  }
  // Use the furthest aft corners for the bounding volume even when
  // the camera first sees an already deployed unit.
  geometry.computeBoundingSphere();
  geometry.boundingSphere!.radius+=.08;
  let last=-1;
  function move(open:number){
    if(open===last)return;
    last=open;
    const angle=doorAngle(open),c=Math.cos(angle),s=Math.sin(angle);
    for(let i=0,j=0;i<p.count;i++,j+=4){
      const r=hingeR+rest[j+1]*c-rest[j]*s;
      p.setXYZ(i,hingeX+rest[j]*c+rest[j+1]*s,r*rest[j+2],r*rest[j+3]);
    }
    p.needsUpdate=true;
    geometry.computeVertexNormals();
  }
  return {geometry,move};
}

export function reverseAssembly(metal:T.Material){
  return (mount:T.Group,sleeve:T.Mesh)=>{
    // The drives can be at different positions during the same frame.
    const vanes=cascades(),doors=blockers();
    const fixed=finish(mount,vanes.geometry,metal,"Fixed cascade vanes");
    const moving=finish(sleeve,doors.geometry,metal,"Bypass blocker doors");
    fixed.visible=moving.visible=false;
    return (open:number)=>{
      sleeve.position.x=sleeveTravel*open;
      fixed.visible=moving.visible=open>0;
      vanes.move(open);doors.move(open);
    };
  };
}
