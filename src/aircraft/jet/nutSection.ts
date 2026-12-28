import * as T from "three";
import {loft} from "../geometry";
import {model} from "../../city/harbor/model";
import {alloy,axis,finish,shadow,silver,steel,type V} from "./shape";
import {screwLead as lead} from "./highLift";
import {nutDatum,screwDrive,threadStart} from "./flapTracks";

// One full circuit between the return ports. Under the nut the thread
// phase is fixed: 140 mm initial travel minus the 18 mm thread start.
// At x = -26 mm the crest is at the top and the groove at the bottom.
const first=threadStart+4*lead-nutDatum,last=first+lead,r=.0166;
const tau=Math.PI*2;
const pipe=[
  [last,-r,0],[last,-.019,-.005],[last,-.025,-.004],[last,-.029,0],
  [last-.004,-.032,0],[first+.004,-.032,0],[first,-.029,0],
  [first,-.025,.004],[first,-.019,.005],[first,-r,0]
].map(p=>new T.Vector3(...p));

export function raceway(){
  const turns=Array.from({length:64},(_,i)=>{
    const u=i/64;
    return new T.Vector3(first+u*lead,-r*Math.cos(tau*u),-r*Math.sin(tau*u));
  });
  const circuit=new T.CatmullRomCurve3([...turns,...pipe.slice(0,-1)],true);
  circuit.arcLengthDivisions=512;
  const pitch=Math.hypot(tau*r,lead);
  // Half the screw surface speed in the load race. Use distance through
  // the bends to keep the balls apart on the return and through reversal.
  const ratio=pitch/(2*tau*circuit.getLength());
  return (angle:number,i:number,n:number,target:T.Vector3)=>{
    const phase=i/n+angle*ratio;
    return circuit.getPointAt(phase-Math.floor(phase),target);
  };
}

function cutHousing(){
  const b=model(),bronze="#b7803f",bore=.0197;
  // Remove the near half of the barrel and the front trunnion only.
  function half(a:number,c:number,inner:number,outer:number,color:string,slot=0){
    b.addOwned(axis([[a,inner],[a,outer],[c,outer],[c,inner],[a,inner]],
      32,Math.PI/2+slot,Math.PI-slot),color,[0,0,0]);
    for(const d of [-1,1]){
      const y=d*(inner+outer)/2;
      const tilt=d<0 ? slot:0;
      b.addOwned(new T.BoxGeometry(c-a,outer-inner,.0002).rotateX(tilt),color,
        [(a+c)/2,y*Math.cos(tilt),y*Math.sin(tilt)]);
    }
  }
  half(-.044,-.04,.0186,.021,shadow);
  half(-.04,-.035,.0186,.024,steel);
  // Leave a port at each end of the loaded track. The return curves
  // through the underside of the barrel, outside the thread crests.
  const w=.0045;
  half(-.035,first-w,bore,.023,bronze);
  half(first-w,first+w,bore,.023,bronze,.52);
  half(first+w,last-w,bore,.023,bronze);
  half(last-w,last+w,bore,.023,bronze,.52);
  half(last+w,.012,bore,.023,bronze);
  half(.012,.016,.0186,.024,steel);
  half(.016,.019,.0186,.021,shadow);
  // Keeper grooves in both end collars and their exposed clamp screws.
  for(const x of [-.0375,.014]){
    b.addOwned(axis([[x-.0006,.0241],[x+.0006,.0241]],32,Math.PI/2,Math.PI),shadow,[0,0,0]);
    for(const sign of [-1,1]){
      const y=sign*.0215;
      b.addOwned(new T.CylinderGeometry(.0016,.0016,.0004,16).rotateX(Math.PI/2),shadow,[x,y,.0002]);
      b.addOwned(new T.CylinderGeometry(.0012,.0012,.0009,6).rotateX(Math.PI/2),silver,[x,y,.00065]);
      b.box(shadow,[x,y,.00115],.00155,.00031,.0001);
    }
  }
  b.addOwned(axis([[-.029,.0231],[-.024,.0231]],32,Math.PI/2,Math.PI),"#f9c75a",[0,0,0]);
  // Split the return pipe along its centreline to expose the balls.
  const path=new T.CatmullRomCurve3(pipe);
  const points=Array.from({length:65},(_,i)=>path.getPoint(.176+.648*i/64));
  const cross=(radius:number)=>points.map((p,i)=>{
    const a=points[Math.max(0,i-1)],c=points[Math.min(64,i+1)];
    const tangent=c.clone().sub(a).normalize();
    const across=new T.Vector3(-tangent.y,tangent.x,0).normalize();
    const back=across.clone().cross(tangent);
    return Array.from({length:13},(_,k):V=>{
      const t=Math.PI*k/12;
      return p.clone().addScaledVector(across,radius*Math.cos(t)).addScaledVector(back,radius*Math.sin(t)).toArray();
    });
  });
  const outside=cross(.0037),inside=cross(.00299);
  b.addOwned(loft(outside),silver,[0,0,0]);
  b.addOwned(loft(inside),shadow,[0,0,0]);
  for(const end of [0,12])b.addOwned(loft(outside.map((row,i)=>[row[end],inside[i][end]])),steel,[0,0,0]);
  b.box(steel,[-.014,-.029,-.005],.009,.014,.004);
  b.box(shadow,[-.014,-.036,-.003],.009,.001,.008);
  b.addOwned(new T.CylinderGeometry(.009,.009,.017,24).rotateX(Math.PI/2),steel,[0,0,-.029]);
  return b.finish();
}

// A bench section aligned with the selected shaft. The working aircraft
// supplies the angle. The section has more radial samples at this scale.
export function nutSection(parent:T.Object3D){
  const root=new T.Group();
  root.position.y=4;
  parent.add(root);
  const drive=screwDrive(32);
  const shaft=finish(root,drive.geometry,drive.material,"Sectioned drive");
  const shell=finish(root,cutHousing(),alloy(.35,.46),"Split nut");
  shell.castShadow=shaft.castShadow=false;
  const roll=raceway(),count=28;
  const balls=new T.InstancedMesh(new T.SphereGeometry(.00236,16,12),
    new T.MeshStandardMaterial({roughness:.24,metalness:.56}),count);
  balls.name="Recirculating balls";
  balls.instanceMatrix.setUsage(T.DynamicDrawUsage);
  balls.boundingSphere=new T.Sphere(new T.Vector3(-.014,0,0),.05);
  for(let i=0;i<count;i++)balls.setColorAt(i,new T.Color(i===14 ? "#ff8b37":"#d2e2f2"));
  root.add(balls);
  const m=new T.Matrix4(),point=new T.Vector3();
  let lastAngle=NaN;
  function update(link:T.Mesh){
    const angle=link.rotation.x;
    if(angle===lastAngle)return;
    lastAngle=angle;
    shaft.rotation.x=angle;
    shaft.position.x=-nutDatum+angle*lead/tau;
    for(let i=0;i<count;i++){
      roll(angle,i,count,point);
      balls.setMatrixAt(i,m.makeTranslation(point));
    }
    balls.instanceMatrix.needsUpdate=true;
  }
  return {root,update};
}
