import * as T from "three";

export type ViewRenderer=Pick<T.WebGLRenderer,"compile"|"initTexture"|"render">;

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
  yield;
  let deadline=performance.now()+12;
  for(const texture of maps) {
    renderer.initTexture(texture);
    if(performance.now()>=deadline) {
      yield;
      deadline=performance.now()+12;
    }
  }
  renderer.render(scene,camera);
}
