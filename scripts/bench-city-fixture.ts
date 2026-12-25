// Isolate the resident city graph from canvas painting, traffic downloads and
// cross-tab activity. Install browser shims before loading city modules.
import {Group} from "three";

const brush=new Proxy({},{get:()=>()=>brush});
Object.assign(globalThis,{
  document:{createElement:()=>({getContext:()=>brush})},
  window:{addEventListener(){},removeEventListener(){}},
  Path2D:class{},location:{search:""},BroadcastChannel:undefined,
  fetch:()=>new Promise(()=>{}),
});
const {createCity}=await import("../src/city/world");

export function buildCity() {
  return createCity("plane",new Group());
}
