// Compare the same resident Port Alder graph with stock Three.js traversal.
// Canvas drawing, WebGL and the two asynchronously loaded traffic models are excluded.
import {Group, Scene} from "three";

const brush=new Proxy({},{get:()=>()=>brush});
Object.assign(globalThis,{
  document:{createElement:()=>({getContext:()=>brush})},
  window:{addEventListener(){},removeEventListener(){}},
  Path2D:class{},location:{search:""},BroadcastChannel:undefined,
  fetch:()=>new Promise(()=>{}),
});
const {createCity}=await import("../src/city/world");
const field=createCity("plane",new Group());
const {world}=field;
const outside=world.children[0];
const scene=new Scene().add(world);
const normal=Group.prototype.updateMatrixWorld;
const cityUpdate=world.updateMatrixWorld, outdoorUpdate=outside.updateMatrixWorld;

let nodes=0, outdoors=0;
world.traverse(()=>nodes++);
outside.traverse(()=>outdoors++);
console.log(JSON.stringify({nodes,outdoors}));

function sample(view:"city"|"studio"|"basement") {
  world.visible=view!=="studio";
  outside.visible=view!=="basement";
  const reference:number[]=[], current:number[]=[];
  // Alternate order after each pair. Keep setup and switches out of timing.
  function time(stock:boolean) {
    world.updateMatrixWorld=stock ? normal:cityUpdate;
    outside.updateMatrixWorld=stock ? normal:outdoorUpdate;
    outside.matrixWorldAutoUpdate=!stock || outside.visible;
    const start=performance.now();
    scene.updateMatrixWorld();
    return performance.now()-start;
  }
  for(let i=-10;i<51;i++) {
    const a=time(i%2===0), b=time(i%2!==0);
    if(i<0)continue;
    reference.push(i%2===0 ? a:b);
    current.push(i%2===0 ? b:a);
  }
  const median=(values:number[])=>+values.sort((a,b)=>a-b)[25].toFixed(4);
  console.log(JSON.stringify({view,standard_ms:median(reference),current_ms:median(current)}));
}

sample("studio");
sample("basement");
sample("city");
field.dispose();
