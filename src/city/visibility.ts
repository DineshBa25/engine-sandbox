import * as T from "three";

// Keep visibility in city metres: the car scales the world and the aircraft
// moves it under a stationary camera. This never filters the simulation.
export function cityView(world:T.Group) {
  const clip=new T.Matrix4(), next=new T.Matrix4();
  const frustum=new T.Frustum(), sphere=new T.Sphere();
  let active=false, revision=0;

  function prepare(camera?:T.Camera) {
    if(!camera) {
      if(active) revision++;
      active=false;
      return;
    }
    camera.updateWorldMatrix(true,false);
    world.updateWorldMatrix(true,false);
    next.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(world.matrixWorld);
    if(active && clip.equals(next)) return;
    active=true;
    revision++;
    frustum.setFromProjectionMatrix(clip.copy(next));
  }

  function sees(x:number,y:number,z:number,radius:number) {
    if(!active) return true;
    sphere.center.set(x,y,z);
    sphere.radius=radius;
    return frustum.intersectsSphere(sphere);
  }

  // Cache the distance pass for static props, but recheck the small nearby
  // list on camera turns. Upload only when the visible selection changes.
  function batch(mesh:T.InstancedMesh) {
    const candidates:T.Matrix4[]=[], selected:T.Matrix4[]=[];
    const bounds=new T.Sphere();
    const geometry=mesh.geometry;
    if(!geometry.boundingSphere) geometry.computeBoundingSphere();
    mesh.frustumCulled=false;
    mesh.count=0;
    let last=-1;
    function draw(refresh:boolean) {
      if(!refresh && last===revision) return;
      last=revision;
      let count=0, changed=false;
      for(const m of candidates) {
        if(active && !frustum.intersectsSphere(bounds.copy(geometry.boundingSphere!).applyMatrix4(m))) continue;
        if(selected[count]!==m) {
          mesh.setMatrixAt(count,m);
          selected[count]=m;
          changed=true;
        }
        count++;
      }
      mesh.count=count;
      selected.length=count;
      if(changed) {
        mesh.instanceMatrix.clearUpdateRanges();
        mesh.instanceMatrix.addUpdateRange(0,count*16);
        mesh.instanceMatrix.needsUpdate=true;
      }
    }
    return {candidates,draw};
  }
  const intersects=(box:T.Box3)=>!active || frustum.intersectsBox(box);
  return {prepare,sees,intersects,batch};
}
