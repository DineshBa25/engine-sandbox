import * as T from "three";
import { line, samples, sides, surface, type Body, type Point } from "./surfaces";
import { upholstery } from "./assembly";
import { panelMotion } from "./panelMotion";

// Angle around Z, measured from the latched position at the cowl.
export const hoodAngle=-1.17;

export function openHoodClip() {
  const frames=[0,.1,.32,.72,.96,1];
  const angles=frames.flatMap(t=>{
    const half=hoodAngle*t/2;
    return [0,0,Math.sin(half),Math.cos(half)];
  });
  return new T.AnimationClip("OpenHood",.85,[
    new T.QuaternionKeyframeTrack("Hood.quaternion",[0,.16,.31,.54,.74,.85],angles),
  ]);
}

export function hoodMotion(body:T.Object3D,clip=openHoodClip()) {
  if(!body.getObjectByName("Hood")) return;
  const bay=body.getObjectByName("EngineBay");
  if(bay) bay.visible=false;
  return panelMotion(body,clip,time=>{if(bay) bay.visible=time>0;});
}

export function frameHood(camera:T.PerspectiveCamera,target:T.Vector3,scale=1,ground=0) {
  target.set(-1.57*scale,ground+.84*scale,0);
  const distance=Math.max(2.8,4/camera.aspect)*scale;
  camera.position.set(-1,1.12,.085).setLength(distance).add(target);
}

export function bonnet({skin,detail,m}:Body,point:(t:number,u:number)=>Point) {
  const hood=new T.Group();
  hood.name="Hood";
  const front=.137, back=.887;
  const hingeX=-.935,hingeY=.906;
  const half=(t:number)=>.954-.056*t;
  const edge=(t:number,u:number,depth=0):Point=>{
    const [x,y,z]=point(t,u*half(t));
    return [x,y-depth,z];
  };
  const rows=samples(front,back,40,t=>t), spans=samples(-1,1,76,u=>u);
  // The opening and lid share the exact same boundary vertices, even across
  // the bulges in the stamping. Only the center section rotates.
  for(const [a,b] of [[0,front],[back,1]]) {
    surface(skin,m.paint,samples(a,b,8,t=>[
      ...samples(-1,-half(t),6,u=>point(t,u)).slice(0,-1),
      ...spans.map(u=>edge(t,u)),
      ...samples(half(t),1,6,u=>point(t,u)).slice(1),
    ]));
  }
  for(const s of sides) {
    surface(skin,m.paint,rows.map(t=>samples(s*half(t),s,6,u=>point(t,u))));
    surface(detail,m.paint,rows.map(t=>[edge(t,s),edge(t,s,.034),edge(t,s*.814,.061)]));
    line(detail,m.seal,rows.map(t=>edge(t,s,.001)),.0032);
    surface(hood,m.paint,rows.map(t=>[edge(t,s),edge(t,s,.009)]));
  }
  for(const t of [front,back]) {
    line(detail,m.seal,spans.map(u=>edge(t,u,.001)),.0032);
    surface(hood,m.paint,spans.map(u=>[edge(t,u),edge(t,u,.009)]));
    surface(detail,m.trim,spans.map(u=>[edge(t,u),edge(t,u,.074)]));
  }
  surface(hood,m.paint,rows.map(t=>spans.map(u=>edge(t,u))));
  surface(hood,m.lining,rows.map(t=>spans.map(u=>edge(t,u,.009))));
  // Acoustic blanket, stamped ribs, bump stops and the latch loop.
  surface(hood,m.black,samples(.218,.817,20,t=>samples(-1,1,48,u=>
    edge(t,u*(.69+.112*Math.sin(5.24*(t-.218))),.014))));
  for(const s of sides) {
    // Offset hinges join the rear corners to the pivot under the cowl.
    const pin=new T.Mesh(new T.CylinderGeometry(.013,.013,.046,12),m.alloy);
    pin.rotation.x=Math.PI/2;
    pin.position.set(hingeX,hingeY,s*.641);
    detail.add(pin);
    line(detail,m.alloy,[[-1.025,.879,s*.641],[-.964,.887,s*.641],[hingeX,hingeY,s*.641]],.011);
    line(hood,m.satin,[[hingeX,hingeY,s*.641],[-.985,.912,s*.641],[-1.065,.918,s*.641],[-1.119,.932,s*.641]],.009);
    line(hood,m.paint,samples(.178,.854,40,t=>edge(t,.89*s,.014)),.013);
    line(hood,m.trim,samples(.276,.736,30,t=>edge(t,s*(.12+.98*(t-.276)),.018)),.014);
    for(const t of [.22,.46,.71,.82]) {
      const pin=new T.Mesh(new T.CylinderGeometry(.011,.011,.013,10),m.satin);
      pin.position.set(...edge(t,.885*s,.025));
      hood.add(pin);
    }
  }
  line(hood,m.paint,samples(-.86,.86,58,u=>edge(.183,u,.015)),.012);
  line(hood,m.chrome,[[.18,-.024,.01],[.18,-.021,.045],[.18,.021,.045],[.18,.024,.01]]
    .map(([t,u,d])=>edge(t,u,d)),.004);
  upholstery(hood);
  hood.position.set(hingeX,hingeY,0);
  for(const child of hood.children) child.position.sub(hood.position);
  skin.add(hood);
  return hood;
}
