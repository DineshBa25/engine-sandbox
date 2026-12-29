import * as T from "three";
import {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {finish,shadow,silver,steel,wing,type V} from "../jet/shape";
import {verticalTail} from "./verticalTail";
import type {Actuators} from "./actuators";
import {elevatorChord,elevatorPanels,tailHinge,trimPivot} from "./elevators";
import {WingUV} from "./wingFinish";

type Batch=ReturnType<typeof model>;
const zero:V=[0,0,0];
const rad=Math.PI/180;
const pivot=new T.Vector3(trimPivot.x,trimPivot.y,0);
const trimBack=new T.Matrix4().makeTranslation(-pivot.x,-pivot.y,0);
const {sweep,rise}=tailHinge,tip=15.144;
const origin=new T.Vector3(tailHinge.x,tailHinge.y,0);
const aft=new T.Vector3(1,0,-sweep).normalize();
const axis=new T.Vector3(sweep,rise,1).normalize();
const up=new T.Vector3().crossVectors(axis,aft);

// Sections through the hinge are perpendicular to the swept pin axis.
// The whole elevator rotates as one rigid part, including its end ribs.
function station(z:number,side:number){
  const x=origin.x+sweep*z,y=origin.y+rise*z;
  const at=(u:number,v:number):V=>[x+u*aft.x+v*up.x,y+v*up.y,side*(z+u*aft.z+v*up.z)];
  const r=.446-.0228*z,chord=elevatorChord(z);
  const arc=(radius:number,start=0,end=Math.PI)=>Array.from({length:11},(_,i)=>{
    const a=start+i*(end-start)/10;
    return at(-radius*Math.sin(a),Math.abs(radius)*Math.cos(a));
  });
  const reach=arc(r);
  const top=(sign:number)=>[at(0,sign*r),at(chord*.19,sign*r*.94),
    at(chord*.77,sign*r*.36),at(chord*.957,sign*r*.103),at(chord,sign*.012)];
  return {z,r,chord,at,arc,reach,top};
}
type Rib=ReturnType<typeof station>;

function close(b:Batch,path:V[],color=steel,bore:V[]=[]){
  const point=([x,y]:V)=>new T.Vector2(x,y);
  const tris=T.ShapeUtils.triangulateShape(path.map(point),bore.length ? [bore.map(point)]:[]);
  const vertices=path.concat(bore);
  b.faces(color,tris.flat().map(i=>vertices[i]));
}

// Both hinges and the aircraft trim pivot stay fixed in the local frame
// of the horizontal stabilizer. The cove runs continuously behind the skin.
function stabilizer(b:Batch,side:number,uv:WingUV){
  const seams=[3.67,5.91,8.57,10.74,12.76,14.52];
  const spans=[.95,2.72,...seams.flatMap(z=>[z,z+.024]),14.97,tip];
  const box=spans.map(z=>{
    const {r,at,arc}=station(z,side);
    // Retract the top lip further than the bottom. The elevator passes
    // 30 degrees up but only 20 down. Leave room for the chord behind it.
    const cove=arc(r+.027,.24,Math.PI-.14);
    const lead=57.2+.627*z+.099*Math.max(0,z-6)+.6*Math.max(0,z-14.52);
    const height=8.38+rise*z;
    const point=(t:number,h:number):V=>{
      const [x,y]=at(0,0);
      return [lead+(x-lead)*t,height+(y-height)*t+r*h,side*z];
    };
    const sideSkin=(d:number)=>[point(0,0),point(.006,.436*d),point(.029,.855*d),
      point(.099,1.44*d),point(.107,1.49*d),point(.36,1.86*d),point(.69,1.69*d),
      point(.704,1.68*d),point(.89,1.36*d),d>0 ? cove[0]:cove[10]];
    return {z,top:sideSkin(1),bottom:sideSkin(-1),cove};
  });
  for(const key of ["top","bottom"] as const){
    const flip=(side>0)===(key==="top");
    for(let i=1;i<box.length;i++){
      const seam=seams.includes(box[i-1].z),pair=[box[i-1][key],box[i][key]];
      for(const [a,end,color] of [[0,3,silver],[3,4,"#889aa9"],[4,6,wing],[6,7,"#9aaab5"],[7,9,"#b4c1ca"]] as const){
        // Lay out access panels between the physical lap joints.
        // Keep the metal nose, trim fillet and end caps unpainted.
        if(a===4 && !seam && box[i].z<=14.52){
          const bay=seams.indexOf(box[i].z);
          const face=key==="bottom" ? "tank":bay===5 ? "tip":bay===1 || bay===3 ? "service":"walk";
          uv.skin(b.vertices,face,[box[i-1].z,box[i].z],[.107,.36,.69]);
        }
        b.addOwned(loft(pair.map(p=>p.slice(a,end+1)),undefined,flip),seam ? "#8c9ca9":color,zero);
      }
    }
  }
  b.addOwned(loft(box.map(r=>r.cove),undefined,side>0),"#48596b",zero);
  const last=box[box.length-1];
  close(b,[...last.top,...last.cove.slice(1),...last.bottom.slice(1,-1).reverse()]);
  const endcap=[15.015,tip].map(z=>{
    const {top,reach}=station(z,side);
    return [...top(1),...top(-1).reverse(),...reach.slice(1,-1).reverse()];
  });
  b.addOwned(loft(endcap.map(row=>row.concat([row[0]])),undefined,side>0),silver,zero);
  for(const row of endcap)close(b,row);
  // The inboard fairing ends before the first hinge. Keep the aft
  // edge inside the local tail contour and clear of the APU outlet.
  const fillet=[1.46,2.67].map(z=>station(z,side));
  for(const sign of [1,-1])b.addOwned(loft(fillet.map(r=>r.top(sign)),undefined,sign===side),silver,zero);
  b.addOwned(loft(fillet.map(r=>r.reach),undefined,side<0),steel,zero);
  b.addOwned(loft(fillet.map(r=>[r.top(1)[4],r.top(-1)[4]])),steel,zero);
  const outer=fillet[1];
  close(b,[...outer.top(1),...outer.top(-1).reverse(),...outer.reach.slice(1,-1).reverse()]);
}

function ring(s:Rib,radius:number){
  return Array.from({length:8},(_,i)=>s.at(radius*s.r*Math.cos(i*Math.PI/4),radius*s.r*Math.sin(i*Math.PI/4)));
}
// Four knuckles per leaf. A shoulder at each end supports a short
// exposed pin. A notch in the rotating nose clears the stationary lug.
function fittings(b:Batch,side:number,a:number,end:number){
  return [.083,.354,.637,.925].map(t=>{
    const z=a+(end-a)*t,w=.056+.135*station(z,side).r;
    const [l,p,q,r]=[-1,-.48,.48,1].map(d=>station(z+d*w,side));
    const rim=(s:Rib)=>{
      const row=ring(s,.148);
      return row.concat([row[0]]);
    };
    for(const pair of [[station(l.z-.005,side),p],[q,station(r.z+.005,side)]])
      b.addOwned(loft(pair.map(rim)),"#ad8954",zero);
    const fork=[p,q].map(({at,r})=>[at(-r-.036,.19*r),at(0,.315*r),at(.34*r,0),
      at(0,-.315*r),at(-r-.036,-.19*r)]);
    b.addOwned(loft(fork),steel,zero);
    for(const cheek of fork)close(b,cheek);
    return [l,r];
  });
}

function elevator(b:Batch,side:number,a:number,end:number,slots:Rib[][],uv:WingUV){
  const ribs=[station(a,side),...slots.flat(),station(end,side)];
  // Centre each hinge cover over its own fork. The atlas already has
  // a four-pin surface, including the lower access panels.
  const span=[0];
  for(const [i,[l,r]] of slots.entries()){
    const centre=[28,113,241,332][i],width=180*(r.z-l.z)/(end-a);
    span.push(centre-width,centre+width);
  }
  span.push(360);
  for(const sign of [1,-1]){
    const row=ribs.map(s=>s.top(sign));
    uv.skin(b.vertices,sign>0 ? "primary":"underside",span,[0,.19,.77,.957],side>0);
    for(const [k,last,color] of [[0,3,"#afbec9"],[3,4,silver]] as const)
      b.addOwned(loft(row.map(p=>p.slice(k,last+1)),undefined,sign===side),color,zero);
  }
  b.addOwned(loft(ribs.map(r=>[r.top(1)[4],r.top(-1)[4]]),undefined,side>0),steel,zero);
  for(const r of [ribs[0],ribs[ribs.length-1]])
    close(b,[...r.top(1),...r.top(-1).reverse(),...r.reach.slice(1,-1).reverse()]);
  for(let i=1;i<ribs.length;i++){
    const slot=i%2===0;
    const row=[ribs[i-1],ribs[i]].map(r=>{
      if(!slot)return r.reach;
      const cut=r.arc(-.66*r.r);
      close(b,r.reach.concat(cut.slice().reverse()),steel,ring(r,.174));
      return [r.reach[0],...cut,r.reach[10]];
    });
    b.addOwned(loft(row,undefined,side<0),slot ? shadow:steel,zero);
  }
  // Static dischargers travel with the outboard trailing edge.
  if(end>10)for(const z of [12.8,13.69,14.48]){
    const r=station(z,side),[x,y,w]=r.at(r.chord,0);
    b.span(steel,[x-.055,y,w],[x+.055,y,w],.035);
    b.span(shadow,[x+.055,y,w],[x+.32,y,w],.014);
  }
}

export function empennage(root:T.Group,metal:T.Material){
  const b=model(),uv=new WingUV(),rudder=verticalTail(b,uv);
  const first=b.vertices;
  const leaves=[-1,1].map(side=>{
    stabilizer(b,side,uv);
    return elevatorPanels.map(({start,end})=>{
      const slots=fittings(b,side,start,end);
      return ()=>elevator(b,side,start,end,slots,uv);
    });
  });
  const firstElevator=b.vertices;
  const split=leaves.map(pair=>pair.map(build=>{
    const start=b.vertices;
    build();
    return [start,b.vertices];
  }));
  const g=uv.apply(b.finish());
  finish(root,g,metal,"Stabilizers");
  const {position:p,normal:n}=g.attributes;
  const pos=p.array.slice(),norm=n.array.slice();
  // The camera can be close to a fully trimmed tail.
  g.computeBoundingSphere();g.boundingSphere!.radius+=2;
  const trim=new T.Matrix4(),hinge=new T.Matrix4();
  const back=new T.Matrix4().makeTranslation(-origin.x,-origin.y,0);
  const mirrored=axis.clone();mirrored.z*=-1;
  function pose(from:number,to:number,m:T.Matrix4){
    const e=m.elements;
    for(let j=from*3;j<to*3;j+=3){
      const x=pos[j],y=pos[j+1],z=pos[j+2],nx=norm[j],ny=norm[j+1],nz=norm[j+2];
      for(let k=0;k<3;k++){
        p.array[j+k]=x*e[k]+y*e[k+4]+z*e[k+8]+e[k+12];
        n.array[j+k]=nx*e[k]+ny*e[k+4]+nz*e[k+8];
      }
    }
  }
  let last=0,yaw=0;
  const angles=[0,0];
  return (s:Actuators)=>{
    const turned=yaw!==s.yaw,baseMoved=last!==s.stabilizer,drives=s.elevators.drives;
    const deflected=baseMoved || angles[0]!==drives[0].angle || angles[1]!==drives[1].angle;
    if(!turned && !deflected)return;
    if(turned){
      yaw=s.yaw;
      pose(rudder.first,first,rudder.pose(yaw));
    }
    if(baseMoved){
      last=s.stabilizer;
      trim.makeRotationZ(last*rad).setPosition(pivot).multiply(trimBack);
      pose(first,firstElevator,trim);
    }
    if(deflected){
      for(let j=0;j<drives.length;j++){
        if(!baseMoved && angles[j]===drives[j].angle)continue;
        angles[j]=drives[j].angle;
        const angle=angles[j]*rad;
        for(let i=0;i<2;i++){
          hinge.makeRotationAxis(i ? axis:mirrored,i ? angle:-angle).setPosition(origin).multiply(back).premultiply(trim);
          const [from,to]=split[i][j];
          pose(from,to,hinge);
        }
      }
    }
    for(const attribute of [p,n]){
      if(attribute instanceof T.BufferAttribute){
        // Keep pending changes on a culled tail until a renderer sees it.
        let from=3*(turned ? rudder.first:baseMoved ? first:firstElevator);
        let to=3*(deflected ? attribute.count:first);
        for(const range of attribute.updateRanges){
          from=Math.min(from,range.start);
          to=Math.max(to,range.start+range.count);
        }
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(from,to-from);
      }
      attribute.needsUpdate=true;
    }
  };
}
