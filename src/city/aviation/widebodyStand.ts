import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {canvasMap} from "../../aircraft/geometry";
import * as T from "three";
import {model} from "../harbor/model";
import {alloy,finish,paint,place,shadow,silver,steel,teal,tire} from "../../aircraft/jet/shape";
import {galleries} from "../../aircraft/widebody/galleries";
import {b3,mainDoor,upperDoor,parkingNose} from "../../aircraft/widebody/dimensions";
import {widebody} from "../../aircraft/widebody/airframe";
import {parkedRubber,setParkedWheel} from "../../aircraft/widebody/wheel";
import {coveredDepth} from "../../aircraft/widebody/inspection";
import {wingMaterialName} from "../../aircraft/widebody/wingFinish";

const glazing="#558294",stripe="#f7be49";
// Two independent rotundas. Local x runs towards the runway, local z
// to port. All the moving parts rest behind the nose clearance line.
export function widebodyStand(parent:T.Group,visitor:boolean){
  const root=place(parent,[parkingNose,0,-b3.u],"B3 · double-deck boarding");
  root.rotation.y=Math.PI;
  const fixed=model(),metal=alloy(.55,.17);
  const bridges=[mainDoor,upperDoor].map(({x,y,z},deck)=>{
    const {reach}=galleries[deck];
    const travel=(reach-z)*.48;
    const wall=parkingNose-330;
    const len=x-wall,mid=(wall+x)*.5;
    fixed.box(glazing,[mid,y+1.17,reach],len,2.42,2.88);
    for(const side of [-1,1]){
      const a=reach+1.46*side;
      for(let i=0;i<len-1;i+=1.82){
        fixed.box(silver,[wall+i,y+1.15,a],.11,2.42,.12);
        fixed.span(steel,[wall+i,y,a],[wall+i+1.82,y+2.32,a],.076);
      }
      fixed.box(teal,[mid,y+.26,a],len,.48,.13);
    }
    for(const h of [-.16,2.48])fixed.box(paint,[mid,y+h,reach],len,.32,3.13);
    fixed.addOwned(new T.CylinderGeometry(.63,.81,y,12),steel,[x,y/2,reach]);
    fixed.addOwned(new T.CylinderGeometry(2.16,2.16,3.36,24),teal,[x,y+1.12,reach]);
    for(const h of [-.57,2.84])fixed.addOwned(new T.CylinderGeometry(2.24,2.24,.21,24),silver,[x,y+h,reach]);
    fixed.box(steel,[x,y+1.16,reach-travel*.5],3.13,2.96,travel);
    // A sleeve translates inside the fixed section, never scales its windows.
    const slider=model(),end=reach-z-travel+.57;
    // The floor, roof and side rail terminate in the end frames. Recess
    // the glazing between the frames in every extension position.
    slider.box(glazing,[0,1.13,end*.5],2.79,2.51,end-.12);
    for(const h of [-.22,2.48])slider.box(paint,[0,h,end*.5],2.93,.19,end);
    for(const s of [-1,1]){
      for(let k=0;k<end;k+=1.06)slider.box(silver,[s*1.403,1.16,k],.12,2.61,.096);
      slider.box(teal,[s*1.427,.24,end*.5],.11,.58,end-.06);
      slider.box(steel,[s*.79,-y*.52,1.69],.26,y-1.28,.47);
      slider.box(silver,[s*.79,-y*.28,1.69],.46,y*.47,.58);
      slider.box(stripe,[s*1.52,.4,.92],.06,.18,1.8);
      for(const d of [-1,1])slider.addOwned(new T.CylinderGeometry(.44,.44,.28,12).rotateZ(Math.PI/2),
        tire,[s*.89,-y+.44,1.69+d*.49]);
    }
    slider.box(shadow,[0,-y+.65,1.69],2.43,.38,1.57);
    slider.box(silver,[0,1.09,1.06],2.96,2.82,1.63);
    for(let i=0;i<7;i++)slider.box(i%2 ? shadow:tire,[0,1.16,i*.096],2.36-i*.043,2.93-i*.031,.116);
    const cab=finish(root,slider.finish(),metal,deck ? "U1 bridge":"M1 bridge");
    cab.position.set(x,y,z);
    return {cab,travel,z};
  });
  finish(root,fixed.finish(),metal,"B3 galleries");
  const parked=visitor ? visitorPlane(root):undefined;
  return {root,move:(extension:number,night:number)=>{
    parked?.(night);
    for(const {cab,travel,z} of bridges)cab.position.z=z+travel*(1-extension);
  }};
}

// Keep the wing, nacelle and tire atlases separate from the fan shader
// and the plain metal parts.
function visitorPlane(root:T.Group){
  const craft=widebody(true);
  craft.root.updateMatrixWorld(true);
  const batches=new Map<string,{pieces:T.BufferGeometry[],frozen:T.Mesh[]}>();
  craft.root.traverseVisible(node=>{
    if(!(node instanceof T.Mesh) || !node.material.vertexColors)return;
    const g=node.geometry;
    const wheel=node===craft.wheels.front || node===craft.wheels.main;
    const name=wheel ? "Parked wheels":g.hasAttribute("cowlStation") ? "Parked nacelles":
      g.hasAttribute("fanBlade") ? "Parked fans":
      node.material.name===wingMaterialName ? "Parked wings":"Parked 380";
    let batch=batches.get(name);
    if(!batch)batches.set(name,batch={pieces:[],frozen:[]});
    if(node instanceof T.InstancedMesh){
      const pose=new T.Matrix4();
      for(let i=0;i<node.count;i++){
        node.getMatrixAt(i,pose);
        const piece=g.clone();
        if(wheel)setParkedWheel(piece,i,node===craft.wheels.front);
        batch.pieces.push(piece.applyMatrix4(pose.premultiply(node.matrixWorld)));
      }
    }else batch.pieces.push(g.clone().applyMatrix4(node.matrixWorld));
    batch.frozen.push(node);
  });
  for(const [name,{pieces,frozen}] of batches){
    const body=mergeGeometries(pieces);
    const material=name==="Parked wheels" ? parkedRubber():frozen[0].material;
    if(body && !Array.isArray(material)){
      // The window trim supplies this batch's material, but the
      // shallow gear bay ceilings also end up in it.
      if(name==="Parked 380" || name==="Parked wheels")material.onBeforeCompile=coveredDepth;
      for(const piece of frozen)piece.removeFromParent();
      finish(craft.root,body,material,name);
    }
  }
  root.add(craft.root);
  // The neighbouring aircraft is outside the player's small shadow map.
  // Keep wheel contact and the plan shadow on the apron at that distance.
  const map=canvasMap(512,512,c=>{
    c.scale(512/90,512/90);
    c.translate(9,45);
    c.fillStyle="#101d2c";
    c.beginPath();
    c.ellipse(35,0,36,3.9,0,0,2*Math.PI);
    c.fill();
    for(const sign of [-1,1]){
      c.save();
      c.scale(1,sign);
      c.beginPath();c.moveTo(21,1);c.lineTo(47,39.8);
      c.lineTo(49,39.8);c.lineTo(44,14);c.lineTo(46,0);c.fill();
      c.beginPath();c.moveTo(57,1);c.lineTo(68,15);
      c.lineTo(71,15);c.lineTo(70,0);c.fill();
      c.fillRect(21,12.8,6.7,4);c.fillRect(29,23.7,7,4);
      c.restore();
    }
  });
  const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetUnits:-5,polygonOffsetFactor:-4});
  const shade=new T.Mesh(new T.PlaneGeometry(90,90).rotateX(-Math.PI/2),material);
  shade.position.set(35,.018,1.8);
  root.add(shade);
  return (night:number)=>{
    craft.windows(night);
    material.opacity=.48-.29*night;
  };
}
