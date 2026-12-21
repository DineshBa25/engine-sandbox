import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { fleet } from "./index";

const files={
  sierra:new URL("../../../models/traffic/sierra.glb",import.meta.url).href,
  integra:new URL("../../../models/traffic/integra.glb",import.meta.url).href,
};

// The showroom exports include the whole dashboard. Only stream the lighter
// road versions, and never add batches to an already-disposed world.
export function loadRoadCars(register:ReturnType<typeof fleet>["register"]) {
  const loader=new GLTFLoader();
  let active=true;
  for(const kind of Object.keys(files) as (keyof typeof files)[]) {
    loader.loadAsync(files[kind]).then(({scene})=>{
      const root=scene.children[0];
      if(active) register(kind,root);
    }).catch(error=>{
      if(active) console.warn("Using fallback traffic for "+kind,error);
    });
  }
  return ()=>{active=false;};
}
