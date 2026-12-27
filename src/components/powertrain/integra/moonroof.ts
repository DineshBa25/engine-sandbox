import * as T from "three";
import { box } from "../bodyGeometry";
import { assemble } from "./assembly";
import { panelMotion } from "./panelMotion";
import { line, ramp, samples, sides, surface, type Body, type Point } from "./surfaces";

export const opening={front:.012,back:.559,edge:.705};
const {front,back,edge}=opening;
const centre=new T.Vector3(front,1.385,0);
const slide=.378;
const duration=1.65;

// Glass travel, including a partial reversal or an automatic rain closure.
export function openFraction(pane?:T.Object3D) {
  return pane ? T.MathUtils.clamp((pane.position.x-front)/slide,0,1):0;
}
type Roof=(x:number,u:number,offset?:number)=>Point;

// First unseat the glass, then follow the falling roofline into the pocket.
// Use rigid transforms in metres so a stock glTF player can play it too.
export function openRoofClip() {
  const times=samples(0,duration,40,t=>t);
  const positions:number[]=[],angles:number[]=[],deflection:number[]=[];
  for(const time of times) {
    const drop=ramp(time,0,.358),travel=ramp(time,.3,duration);
    const half=-.054*travel;
    positions.push(centre.x+slide*travel,centre.y-.022*drop,0);
    angles.push(0,0,Math.sin(half),Math.cos(half));
    const flap=.48*ramp(travel,.28,.44);
    deflection.push(0,0,Math.sin(flap),Math.cos(flap));
  }
  return new T.AnimationClip("OpenRoof",duration,[
    new T.VectorKeyframeTrack("Moonroof.position",times,positions),
    new T.QuaternionKeyframeTrack("Moonroof.quaternion",times,angles),
    new T.QuaternionKeyframeTrack("WindDeflector.quaternion",times,deflection),
  ]);
}

export function roofMotion(body:T.Object3D,clip=openRoofClip()) {
  if(body.getObjectByName("Moonroof")) return panelMotion(body,clip);
}

export function frameRoof(camera:T.PerspectiveCamera,target:T.Vector3,scale=1,ground=0) {
  target.set(.274*scale,ground+1.296*scale,0);
  camera.position.set(-.422,1,.273).setLength(Math.max(3.65,4.22/camera.aspect)*scale).add(target);
}

export function moonroof({skin,detail,m}:Body,roof:Roof) {
  const pane=new T.Group(),flap=new T.Group();
  pane.name="Moonroof";
  flap.name="WindDeflector";
  skin.add(pane);
  detail.add(flap);
  const across=(x:number,d=0)=>samples(-edge,edge,32,u=>roof(x,u,d));
  const along=samples(front,back,26,x=>x);
  const glass=surface(pane,m.glass,along.map(x=>across(x)));
  glass.name="RoofGlass";
  // Negative V identifies the unwiped glass in the rain shader.
  const pos=glass.geometry.getAttribute("position");
  const uv=new T.BufferAttribute(new Float32Array(pos.count*2),2);
  for(let i=0;i<pos.count;i++) uv.setXY(i,.5+pos.getZ(i)/1.6,-pos.getX(i)/.84);
  glass.geometry.setAttribute("uv",uv);
  for(const s of sides) {
    surface(skin,m.paint,along.map(x=>samples(edge,1,18,u=>roof(x,s*u))));
    const rim=(x:number,d=0)=>roof(x,s*edge,d);
    // The outer seal belongs to the body. The black frit travels with the glass.
    line(detail,m.trim,along.map(x=>rim(x)),.005);
    surface(pane,m.trim,along.map(x=>[rim(x,-.001),roof(x,s*(edge-.031),-.001)]));
    surface(detail,m.lining,along.map(x=>[
      rim(x),roof(x,s*(edge+.015),-.029),roof(x,s*(edge+.005),-.058),
      roof(x,s*(edge-.024),-.059),roof(x,s*(edge-.024),-.047),roof(x,s*(edge+.012),-.047),
    ]));
    line(detail,m.satin,along.map(x=>roof(x,s*(edge-.012),-.044)),.003);
    for(const x of [.115,.295,.476]) {
      const [a,b,c]=rim(x,-.042);
      box(detail,m.black,[a,b,c],[.026,.012,.025],.003);
    }
  }
  for(const x of [front,back]) {
    line(detail,m.trim,across(x),.005);
    surface(pane,m.trim,[across(x,-.001),across(x+(x===front ? .021:-.021),-.001)]);
  }
  surface(detail,m.lining,[across(front),across(front,-.039),across(front+.018,-.045)]);
  surface(detail,m.seal,[across(back),across(back,-.009),across(back+.025,-.009)]);
  // Leave a real cavity between the outer steel and the fabric headliner.
  surface(detail,m.lining,[across(back-.012,-.074),across(back-.012,-.082),
    ...samples(back,.977,22,x=>across(x,-.082))]);
  for(const s of sides) {
    surface(detail,m.lining,samples(back,.977,22,x=>[
      roof(x,s*edge,-.082),roof(x,s*.877,-.046),roof(x,s*.984,-.027)
    ]));
  }
  flap.position.set(front+.009,1.346,0);
  // Bow the wind screen over the cabin and round its ends into the hinges.
  const bow=(x:number,z:number,d=0):Point=>[
    x*(1-.26*(z/.455)**10),-.09*z*z+.004*Math.sin(Math.PI*x/.084)+d,z
  ];
  surface(flap,m.trim,samples(-.455,.455,50,z=>samples(.003,.084,8,x=>bow(x,z))));
  for(const x of [.003,.084]) line(flap,m.trim,samples(-.455,.455,48,z=>bow(x,z)),.004);
  for(const s of sides) {
    const z=s*.454;
    line(flap,m.trim,[bow(.001,z),bow(.045,z),bow(.084,z)],.006);
    box(detail,m.trim,[front+.011,1.33,z],[.024,.017,.025],.006);
  }
  for(let i=0;i<4;i++) line(flap,m.trim,samples(-.43,.43,24,z=>bow(.026+i*.012,z,.0005)),.0015);
  assemble(flap);
  assemble(pane);
  pane.position.copy(centre);
  for(const child of pane.children) child.position.sub(centre);
}
