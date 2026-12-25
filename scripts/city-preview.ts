/** Render the Port Alder skyline from our existing scenery, outside gameplay. */
import * as T from "three";
import { createCity } from "../src/city/world";
import { setTimeOfDay } from "../src/city/timeOfDay";
import { studioEnvironment } from "../src/components/studioEnvironment";

const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.toneMapping=T.NeutralToneMapping;
renderer.toneMappingExposure=.94;
const scene=new T.Scene();
studioEnvironment(scene,renderer);
scene.fog=new T.FogExp2("#c1d9ed",.00034);
const sky=new T.HemisphereLight(), sun=new T.DirectionalLight();
setTimeOfDay("Sunset");
const city=createCity("plane",new T.Group());
scene.add(city.world,sky,sun);

export function preview() {
  const camera=new T.PerspectiveCamera(45,1.6,.5,14000);
  renderer.setSize(1280,800);
  // Look toward Crown Center from the east side of the river.
  const x=-415, height=115, z=-1300;
  const tx=-1210, ty=86, tz=-685;
  camera.lookAt(tx-x,ty-height,tz-z);
  camera.updateMatrixWorld();
  city.world.position.set(-x,-height,-z);
  city.update({x,height,z,pitch:0,bank:0,heading:Math.atan2(z-tz,x-tx)},camera);
  city.light.illuminate(scene,sky,sun);
  renderer.render(scene,camera);
  return renderer.domElement.toDataURL("image/webp",.76);
}
