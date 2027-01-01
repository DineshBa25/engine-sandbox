import * as T from "three";

// The road sun follows the walker. Its shadow camera can still cover the
// entire vehicle behind them, including every part of the cabin. Only skip
// a caster if a plane separates the view from it AND its whole shadow.
export function parkedShadows(sun:T.DirectionalLight) {
  const clip=new T.Matrix4(),view=new T.Frustum(),light=new T.Vector3();
  const bounds=new T.Box3(),corner=new T.Vector3();
  const planes:T.Plane[]=[],skipped:T.Mesh[]=[];

  function test(part:T.Object3D){
    if(!part.castShadow || !(part instanceof T.Mesh) || !part.frustumCulled ||
       part instanceof T.SkinnedMesh || part instanceof T.InstancedMesh ||
       part instanceof T.BatchedMesh || part.morphTargetInfluences || part.customDepthMaterial)return;
    const geometry=part.geometry;
    if(geometry.attributes.position?.usage!==T.StaticDrawUsage)return;
    if(!geometry.boundingBox)geometry.computeBoundingBox();
    const box=geometry.boundingBox;
    if(!box || box.isEmpty())return;
    bounds.copy(box).applyMatrix4(part.matrixWorld);
    for(const plane of planes){
      const n=plane.normal,{min,max}=bounds;
      corner.set(n.x>0 ? max.x:min.x,n.y>0 ? max.y:min.y,n.z>0 ? max.z:min.z);
      // Allow six texels of the 64-unit, 1024 px map for PCF and normal bias.
      if(plane.distanceToPoint(corner)<-.375){
        part.castShadow=false;
        skipped.push(part);
        break;
      }
    }
  }
  function limit(rig:T.Group,camera:T.Camera){
    // Beyond the local shadow camera, leave rejection to Three's light pass.
    if(rig.position.distanceToSquared(sun.target.position)>80*80)return;
    camera.updateWorldMatrix(true,false);
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    view.setFromProjectionMatrix(clip);
    light.subVectors(sun.position,sun.target.position);
    planes.length=0;
    // Inside is positive. A ray away from the sun can never enter through
    // one of these planes, even at dusk or on sloping ground.
    for(const p of view.planes)if(p.normal.dot(light)>=0)planes.push(p);
    rig.updateWorldMatrix(true,true);
    rig.traverseVisible(test);
  }
  function restore(){
    for(const part of skipped)part.castShadow=true;
    skipped.length=0;
  }
  return {limit,restore};
}
