import * as T from "three";

export type ViewRenderer=Pick<T.WebGLRenderer,"compile"|"initTexture"|"render"> &
  Partial<Pick<T.WebGLRenderer,"getContext"|"info">>;

// A large canvas upload can block the UI behind queued shader work. Give
// the driver time to finish while the normal frame loop can still take Back.
function* waitForMaterials(renderer:ViewRenderer) {
  const gl=renderer.getContext?.();
  if(!gl || !("fenceSync" in gl))return;
  const pending=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  if(!pending)return;
  try {
    gl.flush();
    // Poll without blocking. A lost context, failed wait or stalled driver
    // must not keep the opening screen up indefinitely.
    const deadline=performance.now()+5000;
    while(performance.now()<deadline && gl.clientWaitSync(pending,0,0)===gl.TIMEOUT_EXPIRED)
      yield "materials" as const;
  } finally {
    gl.deleteSync(pending);
  }
}

/** Queue the shaders for the opening view before the texture uploads. Keep
 * the original parents, camera and scene lighting. The real draw still
 * handles dynamic objects, grouped materials and render targets normally. */
export function* drawFirstView(renderer:ViewRenderer,scene:T.Scene,camera:T.Camera) {
  scene.updateMatrixWorld();
  camera.updateWorldMatrix(true,false);
  const clip=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const frustum=new T.Frustum().setFromProjectionMatrix(clip);
  const visible=new T.Group();
  const maps=new Set<T.Texture>();
  scene.traverseVisible(object=>{
    if(!(object instanceof T.Mesh || object instanceof T.Points ||
        object instanceof T.Line || object instanceof T.Sprite))return;
    if(!camera.layers.test(object.layers) || object instanceof T.InstancedMesh && !object.count)return;
    if(object.frustumCulled && !(object instanceof T.Sprite
      ? frustum.intersectsSprite(object) : frustum.intersectsObject(object)))return;
    const material=object.material;
    if(Array.isArray(material) || !material.visible)return;
    // compile() descends through children, including hidden ones. Only submit
    // leaves and let the regular renderer handle the rest.
    if(!object.children.length)visible.children.push(object);
    for(const value of Object.values(material)) {
      if(value instanceof T.Texture && !value.isRenderTargetTexture && !(value instanceof T.VideoTexture) &&
         value.image && value.version>0)maps.add(value);
    }
  });
  renderer.compile(visible,camera,scene);
  yield* waitForMaterials(renderer);
  // Three checks shader logs and caches uniform and attribute locations
  // on first use. Spread those synchronous queries across loading frames.
  // Include programs from an interrupted attempt. Warm ones return immediately.
  let deadline=performance.now()+12;
  for(const program of renderer.info?.programs??[]) {
    program.getUniforms();
    if(performance.now()>=deadline) {
      yield "materials" as const;
      deadline=performance.now()+12;
    }
  }
  yield;
  deadline=performance.now()+12;
  for(const texture of maps) {
    renderer.initTexture(texture);
    if(performance.now()>=deadline) {
      yield;
      deadline=performance.now()+12;
    }
  }
  renderer.render(scene,camera);
}
