import * as T from "three";

// Keep visibility in city metres: the car scales the world and the aircraft
// moves it under a stationary camera. This never filters the simulation.
export function cityView(world:T.Group) {
  const clip=new T.Matrix4(), next=new T.Matrix4();
  const frustum=new T.Frustum(), sphere=new T.Sphere();
  const rearClip=new T.Matrix4(), rear=new T.Frustum();
  const inverse=new T.Matrix4(), eye=new T.Vector3(), rearEye=new T.Vector3();
  let mirrored=false;
  const pending:(()=>void)[]=[];
  let active=false, deferred=false, revision=0;

  // The walking camera depends on the simulation step. Gather nearby
  // props now, then filter them once the final pose and lens are known.
  function defer() {
    deferred=true;
  }

  function waitForCamera(draw:()=>void) {
    if(!deferred) return false;
    pending.push(draw);
    return true;
  }

  function prepare(camera?:T.Camera, mirror?:T.Camera) {
    setCamera(camera,mirror);
    if(!deferred) return;
    deferred=false;
    for(const flush of pending) flush();
    pending.length=0;
  }

  function project(camera:T.Camera, saved:T.Matrix4, lens:T.Frustum, current:boolean) {
    camera.updateWorldMatrix(true,false);
    next.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(world.matrixWorld);
    if(current && saved.equals(next))return false;
    lens.setFromProjectionMatrix(saved.copy(next));
    return true;
  }

  function setCamera(camera?:T.Camera, mirror?:T.Camera) {
    if(!camera) {
      if(active) revision++;
      active=mirrored=false;
      return;
    }
    world.updateWorldMatrix(true,false);
    const changed=project(camera,clip,frustum,active);
    const rearChanged=mirror ? project(mirror,rearClip,rear,mirrored) : mirrored;
    if(changed || rearChanged){
      revision++;
      inverse.copy(world.matrixWorld).invert();
      eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse);
      if(mirror)rearEye.setFromMatrixPosition(mirror.matrixWorld).applyMatrix4(inverse);
    }
    active=true;
    mirrored=!!mirror;
  }

  // Some sight lines depend on the eye position as well as the lens.
  // In particular a chase view can see over a bank that hides the river
  // at pavement level. Keep the full scene until the pose is known.
  function fromCamera(test:(position:T.Vector3)=>boolean) {
    return deferred || !active || test(eye) || (mirrored && test(rearEye));
  }

  // Share one set of instances across both passes. The display crops and
  // both side mirrors all use the same wide rear camera.
  function inView(bounds:T.Sphere) {
    return frustum.intersectsSphere(bounds) || (mirrored && rear.intersectsSphere(bounds));
  }

  function sees(x:number,y:number,z:number,radius:number) {
    if(deferred || !active) return true;
    sphere.center.set(x,y,z);
    sphere.radius=radius;
    return inView(sphere);
  }

  // Cache the distance pass for static props, but recheck the small nearby
  // list on camera turns. Upload only when the visible selection changes.
  function batch(mesh:T.InstancedMesh, colors?:ReadonlyMap<T.Matrix4,T.Color>) {
    if(colors)mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count*3),3)
      .setUsage(T.DynamicDrawUsage);
    const candidates:T.Matrix4[]=[], selected:T.Matrix4[]=[];
    const bounds=new T.Sphere();
    const geometry=mesh.geometry;
    if(!geometry.boundingSphere) geometry.computeBoundingSphere();
    mesh.frustumCulled=false;
    mesh.count=0;
    let last=-1,queued=false;
    function draw(refresh:boolean) {
      if(refresh) last=-1;
      if(queued) return;
      queued=waitForCamera(flush);
      if(!queued) flush();
    }
    function flush() {
      queued=false;
      if(last===revision) return;
      last=revision;
      let count=0, changed=false;
      for(const m of candidates) {
        if(active && !inView(bounds.copy(geometry.boundingSphere!).applyMatrix4(m))) continue;
        if(selected[count]!==m) {
          mesh.setMatrixAt(count,m);
          if(colors)mesh.setColorAt(count,colors.get(m)!);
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
        if(colors){
          mesh.instanceColor!.clearUpdateRanges();
          mesh.instanceColor!.addUpdateRange(0,count*3);
          mesh.instanceColor!.needsUpdate=true;
        }
      }
    }
    return {candidates,draw};
  }
  // FogExp2 uses forward depth, not distance from the driver. For a
  // perspective camera clip W is that depth. Test the nearest corner of
  // each tile, accounting for the car's world scale and the mirror pose.
  function within(box:T.Box3,matrix:T.Matrix4,depth:number) {
    if(!Number.isFinite(depth))return true;
    const m=matrix.elements,x=m[3],y=m[7],z=m[11];
    const scale=Math.sqrt(x*x+y*y+z*z);
    if(!scale)return true;
    const {min,max}=box;
    return m[15]+x*(x<0 ? max.x:min.x)+y*(y<0 ? max.y:min.y)+z*(z<0 ? max.z:min.z)<=depth*scale;
  }
  const intersects=(box:T.Box3,depth=Infinity)=>deferred || !active ||
    (frustum.intersectsBox(box) && within(box,clip,depth)) ||
    (mirrored && rear.intersectsBox(box) && within(box,rearClip,depth));
  return {defer,waitForCamera,prepare,sees,intersects,batch,fromCamera};
}
