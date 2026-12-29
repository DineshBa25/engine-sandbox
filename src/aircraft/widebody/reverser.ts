import * as T from "three";
import {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {axis,finish,navy,shadow,silver,steel,tire,type V} from "../jet/shape";

type Batch=ReturnType<typeof model>;
const origin:V=[0,0,0];
const travel=.73;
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
  cowl(shadow,[[5.36,1.48],[4.75,1.492],[3.037,1.571]]);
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
  band(b,"#414952",[[2.27,1.075],[4.65,1.075],[5.45,1.01]]);
  band(b,"#888782",[[5.45,1.01],[5.86,.96],[6.35,.867]]);
  band(b,"#595852",[[6.35,.867],[6.49,.829]]);
  band(b,"#acaaa1",[[6.49,.829],[6.56,.82],[6.56,.773]]);
  band(b,"#221f1b",[[6.56,.773],[5.87,.746],[5.87,.535]]);
  band(b,"#696259",[[5.87,.535],[6.28,.522],[6.36,.5]]);
  band(b,"#45403b",[[6.36,.5],[6.415,.493]]);
  band(b,"#948777",[[6.415,.493],[6.6,.461],[6.84,.37],[7.23,.136],[7.39,.022]]);
  band(b,tire,[[7.39,.022],[7.39,0]]);
  return [skin,end] as [number,number];
}

// Both engines use the same vane geometry. Separate channels accommodate
// the upper pylon and the lower latches. Turning vanes curve outwards and
// forward. The ribs sit between the two sleeve lips throughout travel.
function cascades(){
  const b=model();
  for(const side of [-1,1]){
    const start=(side>0 ? 0:Math.PI)-1.39,arc=2.78;
    // A latch beam at six o'clock and the pylon at twelve o'clock.
    if(side>0)b.addOwned(axis([[3.012,1.708],[3.738,1.632],[3.738,1.717],[3.012,1.793]],
      5,start+arc+.022,Math.PI-arc-.044),"#444e57",origin);
    const rib=(a:number,x:number,r:number):V=>polar(x,r-(x-3.01)*.105,a);
    for(let j=0;j<8;j++){
      const x=3.035+j*.088;
      b.addOwned(axis([[x+.063,1.692],[x+.045,1.726],[x,1.797]].map(([a,r])=>
        [a,r-(a-3.01)*.105]),24,start,arc),"#73818a",origin);
      b.addOwned(axis([[x,1.797],[x+.012,1.802]].map(([a,r])=>
        [a,r-(a-3.01)*.105]),24,start,arc),silver,origin);
    }
    for(let i=0;i<=24;i++){
      const angle=start+i*arc/24,frame=i%6===0;
      const width=frame ? .022:.0085;
      const section=(x:number)=>[rib(angle-width,x,1.69),rib(angle-width,x,1.815),
        rib(angle+width,x,1.815),rib(angle+width,x,1.69)];
      b.addOwned(loft([section(3.012),section(3.738)]),frame ? "#474e53":"#9aabb5",origin);
    }
  }
  return b.finish();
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
  const vanes=cascades(),doors=blockers();
  return (mount:T.Group,sleeve:T.Mesh)=>{
    const fixed=finish(mount,vanes,metal,"Fixed cascade vanes");
    const moving=finish(sleeve,doors.geometry,metal,"Bypass blocker doors");
    fixed.visible=moving.visible=false;
    return (open:number)=>{
      sleeve.position.x=travel*open;
      fixed.visible=moving.visible=open>0;
      doors.move(open);
    };
  };
}
