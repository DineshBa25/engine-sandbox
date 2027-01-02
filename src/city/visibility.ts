import * as T from "three";
import {buildingScreen} from "./buildingScreen";

// Retain layer zero for shared geometry. Batches filtered separately
// for either lens use private layers. The suite reflector uses layer 12.
const forwardLayer=10, mirrorLayer=11;
const forwardBit=1<<forwardLayer;
export const mirrorBit=1<<mirrorLayer;

// Keep visibility in city metres: the car scales the world and the aircraft
// moves it under a stationary camera. This never filters the simulation.
export function cityView(world:T.Group) {
  const clip=new T.Matrix4(), next=new T.Matrix4();
  const frustum=new T.Frustum(), sphere=new T.Sphere();
  const rearClip=new T.Matrix4(), rear=new T.Frustum();
  const inverse=new T.Matrix4(), eye=new T.Vector3(), rearEye=new T.Vector3();
  const walls:T.Box3[]=[];
  const frontWalls=buildingScreen(walls,eye),rearWalls=buildingScreen(walls,rearEye);
  function solidWall(x:number,y:number,z:number,l:number,h:number,w:number){
    // Stay inside the actual float32 facade even at a grazing angle.
    walls.push(new T.Box3().setFromCenterAndSize(new T.Vector3(x,y,z),new T.Vector3(l,h,w)).expandByScalar(-.12));
  }
  // For a permanent, opaque sign facing ±Z. Put the rectangle inside
  // the timber backing so it works from either side, even without text.
  function solidBoard(x:number,y:number,z:number,width:number,height:number){
    const dx=width/2-.025,dy=height/2-.025;
    walls.push(new T.Box3(new T.Vector3(x-dx,y-dy,z),new T.Vector3(x+dx,y+dy,z)));
  }
  let frontScale=1,rearScale=1;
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
    if(mirror) {
      camera.layers.enable(forwardLayer);
      camera.layers.disable(mirrorLayer);
      mirror.layers.enable(mirrorLayer);
      mirror.layers.disable(forwardLayer);
    }
    const changed=project(camera,clip,frustum,active);
    const rearChanged=mirror ? project(mirror,rearClip,rear,mirrored) : mirrored;
    if(changed || rearChanged){
      revision++;
      inverse.copy(world.matrixWorld).invert();
      eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse);
      frontScale=lensScale(camera);
      frontWalls.project(camera,frustum);
      if(mirror){
        rearEye.setFromMatrixPosition(mirror.matrixWorld).applyMatrix4(inverse);
        rearScale=lensScale(mirror);
        rearWalls.project(mirror,rear);
      }
    }
    active=true;
    mirrored=!!mirror;
  }

  // Equivalent distance in the walker's 72° lens. A zoomed view keeps
  // fine detail farther away. Preserve full detail for orthographic views.
  function lensScale(camera:T.Camera){
    const p=camera.projectionMatrix.elements;
    return p[11]===0 ? 0:1/(Math.tan(Math.PI/5)*Math.abs(p[5]));
  }
  function detailDistance(box:T.Box3,mask:number){
    if(deferred || !active)return 0;
    const d=mask===mirrorBit ? Infinity:box.distanceToPoint(eye)*frontScale;
    return mask&mirrorBit ? Math.min(d,box.distanceToPoint(rearEye)*rearScale):d;
  }

  // Some sight lines depend on the eye position as well as the lens.
  // In particular a chase view can see over a bank that hides the river
  // at pavement level. Keep the full scene until the pose is known.
  function fromCamera(test:(position:T.Vector3)=>boolean) {
    return deferred || !active || test(eye) || (mirrored && test(rearEye));
  }

  // Grow the street detail radius with elevation instead of submitting
  // every fitting in town as soon as the camera climbs a hillside. Keep
  // the street grid under high viewpoints (about a 1:16 sight line).
  function streetRange() {
    if(deferred || !active)return Infinity;
    return Math.max(460,16*eye.y,mirrored ? 16*rearEye.y:0);
  }

  // Share one instance buffer across the windscreen and rear feed.
  // Do not repack between passes, even if only one lens needs a batch.
  function sphereMask(bounds:T.Sphere) {
    const front=frustum.intersectsSphere(bounds);
    if(!mirrored)return front ? 1:0;
    return (front ? forwardBit:0) | (rear.intersectsSphere(bounds) ? mirrorBit:0);
  }

  function sees(x:number,y:number,z:number,radius:number) {
    if(deferred || !active) return true;
    sphere.center.set(x,y,z);
    sphere.radius=radius;
    return !!sphereMask(sphere);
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
      let count=0, mask=0, changed=false;
      for(const m of candidates) {
        const passes=active ? sphereMask(bounds.copy(geometry.boundingSphere!).applyMatrix4(m)):1;
        if(!passes)continue;
        mask|=passes;
        if(selected[count]!==m) {
          mesh.setMatrixAt(count,m);
          if(colors)mesh.setColorAt(count,colors.get(m)!);
          selected[count]=m;
          changed=true;
        }
        count++;
      }
      mesh.count=count;
      mesh.layers.mask=mask;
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
  function boxMask(box:T.Box3,depth=Infinity) {
    if(deferred || !active)return 1;
    const front=frustum.intersectsBox(box) && within(box,clip,depth);
    if(!mirrored)return front ? 1:0;
    return (front ? forwardBit:0) | (rear.intersectsBox(box) && within(box,rearClip,depth) ? mirrorBit:0);
  }
  const intersects=(box:T.Box3,depth=Infinity)=>!!boxMask(box,depth);
  function streetMask(box:T.Box3,depth=Infinity){
    let mask=boxMask(box,depth);
    if(deferred || !active || !mask)return mask;
    if(mask!==mirrorBit && frontWalls.hides(box))mask&=mirrorBit;
    if((mask&mirrorBit) && rearWalls.hides(box))mask&=~mirrorBit;
    return mask;
  }
  return {defer,waitForCamera,prepare,sees,intersects,batch,fromCamera,streetRange,boxMask,detailDistance,solidWall,solidBoard,streetMask};
}

// A view back toward Port Alder from the fields can hit hundreds of
// canvas signs, including destination boards on moving trains. Avoid
// uploading a whole sign texture when its face spans a few pixels or
// less. Leave the buildings, lamps, large panels and skyline alone.
export function ruralSigns(world:T.Group){
  const faces:T.Mesh[]=[],hidden:T.Mesh[]=[];
  const inverse=new T.Matrix4(),frame=new T.Matrix4(),sphere=new T.Sphere();
  world.traverse(o=>{
    if(o instanceof T.Mesh && !(o instanceof T.InstancedMesh) && o.frustumCulled &&
        o.geometry instanceof T.PlaneGeometry && o.material instanceof T.MeshBasicMaterial &&
        o.material.map instanceof T.CanvasTexture){
      faces.push(o);
    }
  });
  let lastX=NaN,lastZ=NaN,next=0;
  return (x:number,z:number,seconds:number)=>{
    // Revisit moving displays once per second. Recheck immediately on
    // fast travel or a return to the city. The cutoff is at least 1.4 km.
    if(x>=780 && lastX>=780 && seconds<next && (x-lastX)**2+(z-lastZ)**2<32**2)return;
    lastX=x;lastZ=z;next=seconds+1;
    for(const face of hidden)if(!face.layers.mask)face.layers.mask=1;
    hidden.length=0;
    if(x<780)return;
    world.updateWorldMatrix(true,false);
    inverse.copy(world.matrixWorld).invert();
    for(const face of faces){
      if(!face.visible || face.layers.mask!==1 || !(face.geometry instanceof T.PlaneGeometry))continue;
      if(!face.geometry.boundingSphere)face.geometry.computeBoundingSphere();
      face.updateWorldMatrix(true,false);
      frame.multiplyMatrices(inverse,face.matrixWorld);
      sphere.copy(face.geometry.boundingSphere!).applyMatrix4(frame);
      const dx=x-sphere.center.x,dz=z-sphere.center.z;
      if(sphere.radius>8 || dx*dx+dz*dz<Math.max(1400,500*sphere.radius)**2)continue;
      face.layers.mask=0;
      hidden.push(face);
    }
  };
}
