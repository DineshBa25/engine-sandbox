/** Render the production airframes once, off the simulator's critical path. */
import * as T from "three";
import { createAirframe } from "../src/aircraft/airframe";
import { engineDisplay, newInspection } from "../src/aircraft/engineCycle";
import { newFlight } from "../src/aircraft/flight";
import { airliner } from "../src/aircraft/jet/airframe";
import { jetFlight } from "../src/aircraft/jet/flight";
import { studioEnvironment } from "../src/components/studioEnvironment";

const renderer = new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
renderer.setSize(480,240);
renderer.toneMapping = T.NeutralToneMapping;
renderer.toneMappingExposure = .94;
const scene = new T.Scene();
studioEnvironment(scene,renderer);
scene.environmentIntensity = .52;
const sun = new T.DirectionalLight("#fff4dc",2.1);
sun.position.set(-5,9,4);
const rim = new T.DirectionalLight("#a7d9ff",1.2);
rim.position.set(2,3,-6);
scene.add(sun,rim,new T.HemisphereLight("#ebf2ff","#919cb4",1.3));

function render(plane:T.Group, azimuth:number, elevation:number) {
  scene.add(plane);
  const camera=new T.OrthographicCamera(-2,2,1,-1,.05,300);
  camera.position.set(-azimuth,elevation,1).multiplyScalar(100);
  camera.lookAt(0,0,0);
  camera.updateMatrixWorld();
  scene.updateMatrixWorld();
  // Frame only visible parts, excluding engine components hidden by the cowling.
  const box=new T.Box3(), point=new T.Vector3(), local=new T.Matrix4();
  plane.traverseVisible(o=>{
    if (!(o instanceof T.Mesh)) return;
    const positions=o.geometry.getAttribute("position");
    local.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld);
    for(let i=0;i<positions.count;i++)
      box.expandByPoint(point.fromBufferAttribute(positions,i).applyMatrix4(local));
  });
  const center=box.getCenter(point);
  camera.translateX(center.x);
  camera.translateY(center.y);
  const size=box.getSize(point);
  camera.zoom=.95*Math.min(4/size.x,2/size.y);
  camera.updateProjectionMatrix();
  renderer.render(scene,camera);
  scene.remove(plane);
  return renderer.domElement.toDataURL("image/webp",.94);
}

const skyhawk=createAirframe();
const piston=newFlight();
piston.propAngle=.66;
skyhawk.update(piston,engineDisplay("exterior",newInspection()),false);
const jet=airliner();
jet.update({...jetFlight("city"),heading:0,pitch:.05});
export const pictures={
  "skyhawk":render(skyhawk.plane,.88,.18),
  "alder-air-738":render(jet.plane,.73,.25),
};
