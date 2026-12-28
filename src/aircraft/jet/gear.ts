import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {model} from "../../city/harbor/model";
import {alloy,finish,place,steel,shadow,tire,silver,paint} from "./shape";
import {mainDoors,mainHeight,mainRake,mainRadius,braceHeight,braceSpan} from "./mainDoors";
import {stowedAngle} from "./mainWell";
import {noseGear} from "./noseGear";
import type {Jet} from "./flight";
import {mainOffset,mainStation} from "./taxi";

// Nominal 27 × 7.75 nose and 44.5 × 16.5 main sections. Keep the
// tread radii used by the axle and doors. Work in units of that radius.
function wheel(nose:boolean,lite:boolean){
  const b=model(),r=nose ? .343:mainRadius;
  const half=(nose ? 7.75:16.5)*.0254/(2*r);
  const rim=(nose ? 15:21)*.0254/(2*r);
  const seat=half*.878;
  const section=(rows:number[][],colour:string,n=lite ? 16:34)=>{
    b.addOwned(new T.LatheGeometry(rows.map(([x,z])=>new T.Vector2(x,z)),n)
      .rotateX(Math.PI/2),colour,[0,0,0]);
  };
  const wall=[[rim,seat],[rim+.06,half*.945],[.658,half],[.819,half],[.931,.853*half],
    [.986,.68*half],[1,.596*half]];
  const grooves:number[][]=[];
  if(!lite){
    // Four recessed circumferential grooves. Use the same section on
    // both halves so the centre rib has no seam.
    for(const z of [.453,.151]){
      grooves.push([1,(z+.041)*half],[.978,(z+.026)*half],
        [.978,(z-.026)*half],[1,(z-.041)*half]);
    }
  }
  const profile=wall.concat(grooves);
  section([...profile.map(([x,z])=>[x,-z]),...profile.reverse()],tire);
  section([[rim,-seat],[rim,seat]],shadow,22);
  for(const d of [-1,1]){
    const face=seat*d;
    section([[rim+.016,face-.009*d],[rim+.023,face+.021*d],[rim-.008,face+.032*d],
      [rim-.053,face+.032*d],[rim-.07,face+.008*d],[.17,face+.006*d],
      [.148,face+.039*d],[0,face+.039*d]],steel,26);
    if(lite)continue;
    const hardware=(rad:number,len:number,x:number,y:number,z:number,colour:string)=>{
      b.addOwned(new T.CylinderGeometry(rad,rad,len,8).rotateX(Math.PI/2),colour,[x,y,z*d]);
    };
    for(let j=0;j<10;j++){
      const a=j*Math.PI*.2,c=Math.cos(a),s=Math.sin(a);
      const circle=rim*.586;
      hardware(.056,.013,circle*c,circle*s,seat+.013,shadow);
      hardware(.023,.022,circle*c,circle*s,seat+.022,silver);
    }
    hardware(.097,.017,0,0,seat+.047,shadow);
    hardware(.058,.023,0,0,seat+.059,silver);
    for(const x of [.664,.808])section([[x-.006,half*d],[x,(half+.005)*d],[x+.006,half*d]],"#31363d",28);
    // A flush witness mark gives a visual reference for wheel rotation.
    const z=(half+.0014)*d;
    b.faces(paint,[[.671,-.019,z],[.793,-.023,z],[.793,.023,z],
      [.671,-.019,z],[.793,.023,z],[.671,.019,z]]);
    b.addOwned(new T.CircleGeometry(.019,12),"#c68b42",[.729,.086,z]);
  }
  return b.finish().scale(r,r,r);
}

// Order the shared wheel indices once. At full stow the outboard caps
// and tire carcasses occlude the interior hub hardware. Keep the complete
// rims, bolts, barrels and both sidewalls available as soon as a leg moves.
function stowedWheels(geometry:T.BufferGeometry){
  const p=geometry.getAttribute("position"),index=geometry.getIndex()!;
  const surface:number[]=[],hardware:number[]=[];
  const casing=(i:number)=>p.getX(i)**2+p.getY(i)**2>.286**2;
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
    const batch=casing(a) || casing(b) || casing(c) ? surface:hardware;
    batch.push(a,b,c);
  }
  geometry.setIndex(surface.concat(hardware));
  const visible=surface.length,total=index.count;
  return (stowed:boolean)=>geometry.setDrawRange(0,stowed ? visible:total);
}

function wheelCover(lite:boolean){
  const cap=model();
  const points=[[.001,.233],[.083,.233],[.216,.209],[.261,.202],[.286,.185],[.289,.171]];
  cap.addOwned(new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),lite ? 16:32).rotateX(Math.PI/2),paint,[0,0,0]);
  cap.addOwned(new T.CylinderGeometry(.041,.044,.018,12).rotateX(Math.PI/2),steel,[0,0,.235]);
  if(!lite)for(let j=0;j<6;j++){
    const a=j*Math.PI/3;
    cap.addOwned(new T.CylinderGeometry(.012,.012,.011,6).rotateX(Math.PI/2),shadow,[.23*Math.cos(a),.23*Math.sin(a),.209]);
  }
  return cap.finish();
}

// Two rigid links stop the axle rotating inside the cylinder. Their
// common hinge follows the forward intersection of equal-radius arcs.
function torqueLinks(pivot:T.Group,material:T.Material,l:number){
  const length=.394;
  const link=(upper:boolean)=>{
    const b=model();
    b.box(upper ? steel:shadow,[0,length/2,0],.042,length,.037);
    for(const y of upper ? [0,length]:[0]){
      b.addOwned(new T.CylinderGeometry(.025,.025,.059,10).rotateX(Math.PI/2),silver,[0,y,0]);
    }
    return finish(pivot,b.finish(),material,upper ? "Upper torsion link":"Lower torsion link");
  };
  const upper=link(true),lower=link(false);
  upper.position.set(-.426,.62-l,0);
  let last=NaN;
  return (compression:number)=>{
    if(compression===last)return;
    last=compression;
    lower.position.set(-.103-mainRake*compression/l,.085-l+compression,0);
    const x=upper.position.x-lower.position.x,y=upper.position.y-lower.position.y;
    const line=Math.atan2(-x,y),angle=Math.acos(Math.hypot(x,y)/(2*length));
    lower.rotation.z=line+angle;
    upper.rotation.z=line+Math.PI-angle;
  };
}

// Pose one complete mechanism in aircraft coordinates. Wheel rotation is
// independent on each side and stays on the original tire meshes.
export function mainLeg(material:T.Material,lite:boolean){
  const parent=new T.Group();
  const r=mainRadius,h=mainHeight;
  const pivot=place(parent,[mainStation,h,mainOffset],"Main trunnion");
  const strut=place(pivot,[0,r-h,0]);
  const doors=mainDoors(parent,pivot,material,lite);
  const b=model(),lower=model(),l=h-r;
  // Keep the wheelbase, but rake the top of the main leg forward into
  // the fixed spar. The trunnion stays put as the bogie swings inward.
  const rake=mainRake;
  const angle=Math.atan2(rake,l),stretch=Math.hypot(l,rake)/l;
  const rod=(part:ReturnType<typeof model>,y:number,radius:number,len:number,colour:string)=>{
    part.addOwned(new T.CylinderGeometry(radius,radius,len*stretch,14).rotateZ(angle),colour,[-rake*y/l,y,0]);
  };
  // Keep the lower piston between the two tire sidewalls. The
  // collars and brace pins sit above the fully compressed tire.
  rod(lower,l*.275,.035,l*.492,"#e1edf9");
  rod(b,l*.736,.134,l*.528,steel);
  for(const y of [.489,.54,.61,.893])rod(b,l*y,.144,.058,silver);
  lower.addOwned(new T.CylinderGeometry(r*.214,r*.218,r*1.107,14).rotateX(Math.PI/2),steel,[0,0,0]);
  // The lower eye follows the sliding axle. The upper eye is fixed
  // to the cylinder just below the side-brace pin.
  lower.span(steel,[-.075,.039,0],[-.103,.085,0],.055);
  b.span(steel,[-.361,.779,0],[-.426,.62,0],.053);
  const scissors=torqueLinks(pivot,material,l);
  const braces:(()=>void)[]=[];
  // In the folding leg's frame the upper fittings rotate the other
  // way. Keeping them on the spar prevents a brace sweeping upward
  // through the spoiler as the wheels enter the well.
  const brace=(x:number,z:number,at:number,width:number,colour:string)=>{
    const part=model();
    part.box(colour,[0,0,0],width,1,width);
    const bar=finish(pivot,part.finish(),material,"Main gear brace");
    const up=new T.Vector3(0,1,0),delta=new T.Vector3();
    braces.push(()=>{
      const angle=pivot.rotation.x;
      delta.set(x,z*Math.sin(angle),z*Math.cos(angle));
      bar.position.set(-rake*at,-l*(1-at),0);
      delta.sub(bar.position);
      bar.position.addScaledVector(delta,.5);
      bar.scale.y=delta.length();
      bar.quaternion.setFromUnitVectors(up,delta.normalize());
    });
  };
  brace(-rake,-braceSpan,braceHeight,.109,steel);
  brace(-.848,-.174,.68,.09,silver);
  b.add(new T.CylinderGeometry(.112,.112,.224,16).rotateZ(Math.PI/2),steel,[-rake,l,0]);
  finish(pivot,b.finish().translate(0,-l,0),material,"Main strut");
  finish(strut,lower.finish(),material,"Main piston");
  let gear=NaN,compression=NaN;
  function update(s:Jet){
    // Ignore the sub-micron tail of the exponential touchdown decay.
    const stroke=s.compression<1e-6 ? 0:s.compression;
    if(s.gear===gear && stroke===compression)return false;
    gear=s.gear;
    compression=stroke;
    // Slide the polished piston along the rake. The outer cylinder,
    // brace pins and the centre door stay on the trunnion.
    strut.position.set(-rake*stroke/l,r-h+stroke,0);
    const folded=(1-s.gear)*stowedAngle;
    pivot.rotation.x=folded;
    for(const pose of braces)pose();
    scissors(stroke);
    doors(s.gear);
    parent.updateMatrixWorld(true);
    return true;
  }
  return {parent,pivot,strut,update};
}

// All the struts, moving leaves, pushrods and hinge pins use one vertex
// colour material. Share one posed buffer across the two mirrored legs.
// Only gear travel or a change in shock compression dirties the buffer.
function pairedGear(parent:T.Group,rig:T.Group,material:T.Material){
  const parts:T.Mesh[]=[];
  rig.traverse(o=>{if(o instanceof T.Mesh)parts.push(o);});
  const g=mergeGeometries(parts.map(p=>p.geometry));
  const pos=g.getAttribute("position") as T.BufferAttribute;
  const normal=g.getAttribute("normal") as T.BufferAttribute;
  pos.setUsage(T.DynamicDrawUsage);
  normal.setUsage(T.DynamicDrawUsage);
  g.boundingSphere=new T.Sphere(new T.Vector3(1.35,1.48,2.51),1.92);
  for(const side of [-1,1])finish(parent,g,material,"Main leg and doors").scale.z=side;
  const v=new T.Vector3(),n=new T.Matrix3();
  return ()=>{
    let i=0;
    for(const part of parts){
      const p=part.geometry.attributes.position,a=part.geometry.attributes.normal;
      n.getNormalMatrix(part.matrixWorld);
      for(let j=0;j<p.count;j++,i++){
        v.fromBufferAttribute(p,j).applyMatrix4(part.matrixWorld);
        pos.setXYZ(i,v.x,v.y,v.z);
        v.fromBufferAttribute(a,j).applyNormalMatrix(n);
        normal.setXYZ(i,v.x,v.y,v.z);
      }
    }
    pos.needsUpdate=normal.needsUpdate=true;
  };
}

export function landingGear(parent:T.Group,lite=false){
  const material=alloy(.547,.241);
  const main=wheel(false,lite),front=wheel(true,lite),cap=wheelCover(lite);
  const limit=stowedWheels(main);
  const steer=noseGear(parent,material,front,lite);
  const leg=mainLeg(material,lite);
  const bake=pairedGear(parent,leg.parent,material);
  const legs=[-1,1].map(side=>{
    const pivot=place(parent,[mainStation,mainHeight,side*mainOffset],"Main bogie");
    const strut=place(pivot,[0,0,0]),r=mainRadius;
    const tires=[-1,1].map(d=>{
      const obj=finish(strut,main,material,"Tire");
      obj.position.z=d*.251;
      if(d===side)finish(obj,cap,material,"Outboard hubcap").scale.z=d;
      return obj;
    });
    return (s:Jet)=>{
      strut.position.copy(leg.strut.position);
      pivot.rotation.x=leg.pivot.rotation.x*side;
      for(const t of tires)t.rotation.z=(s.groundRoll+s.mainSpin.offset+(side*mainOffset+t.position.z)*s.groundYaw)/r;
    };
  });
  return (s:Jet,night=0)=>{
    if(leg.update(s))bake();
    limit(s.gear===0);
    steer(s,night);
    for(const update of legs)update(s);
  };
}
