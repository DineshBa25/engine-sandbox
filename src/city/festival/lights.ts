import * as T from "three";
import { stage, type SetTime } from "./show";
import type { City } from "../scenery";

export function footlights({world,lamps,part,box}:City) {
  const {x,z}=stage;
  const spots=[-7.4,-5,-2.4,2.4,5,7.4];
  const y=9.06;
  // Feather the cones toward the audience instead of adding real shadow
  // lights to every material in the city.
  const cone=new T.CylinderGeometry(.107,1.84,1,22,1,true).translate(0,-.5,0);
  const colors:number[]=[];
  const pos=cone.attributes.position;
  for(let i=0;i<pos.count;i++) colors.push(1,1,1,(pos.getY(i)+1)**2);
  cone.setAttribute("color",new T.Float32BufferAttribute(colors,4));
  const mat=new T.MeshBasicMaterial({vertexColors:true,blending:T.AdditiveBlending,
    transparent:true,depthWrite:false,toneMapped:false});
  const rays=new T.InstancedMesh(cone,mat,spots.length);
  rays.boundingSphere=new T.Sphere(new T.Vector3(0,-5,5),27);
  rays.position.set(x,y,z+4.02);
  rays.name="Sound Pier / stage lights";
  world.add(rays);
  const m=new T.Matrix4(),q=new T.Quaternion(),down=new T.Vector3(0,-1,0);
  const beam=new T.Vector3(),size=new T.Vector3(),base=new T.Vector3();
  const tint=new T.Color();
  for(const [i,u] of spots.entries()) {
    box("#141729",x+u,y+.514,z+4.02,.16,.64,.17,true);
    part("column","#24233d",x+u,y+.14,z+4.02,.53,.54,.53);
    part("light",i%2 ? "#ffe18b":"#83ffd7",x+u,y-.138,z+4.02,.408,.06,.408);
  }
  return (set:SetTime)=>{
    rays.visible=lamps.value>.03;
    if(!rays.visible) return;
    mat.opacity=.195*lamps.value;
    for(const [i,u] of spots.entries()) {
      const phase=set.beat*Math.PI/8+i*.847;
      beam.set(5.7*Math.sin(phase)-u*.38,-8.77,7.51+5.5*Math.cos(phase*.5));
      size.set(1,beam.length(),1);
      q.setFromUnitVectors(down,beam.normalize());
      rays.setMatrixAt(i,m.compose(base.set(u,-.15,0),q,size));
      rays.setColorAt(i,tint.set(i%2 ? "#ffa268":set.track.color));
    }
    rays.instanceMatrix.needsUpdate=rays.instanceColor!.needsUpdate=true;
  };
}
