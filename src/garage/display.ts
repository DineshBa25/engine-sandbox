import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { studioEnvironment } from "../components/studioEnvironment";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { driverAnchor } from "../city/fleet/interiors";
import type { VehicleModel } from "../components/powertrain/vehicles";
import { inspection, isPanelView, panelViews } from "../components/powertrain/integra/inspection";
import { panelMotion } from "../components/powertrain/integra/panelMotion";

export const views=["Overview","Side","Rear","Cabin","Doors","Hatch","Hood","Roof"] as const;
export type View=typeof views[number];
export type GalleryModel=VehicleModel|import("../city/fleet/specs").StreetModel|"bus";
export type Stats={length:number;width:number;height:number;base:number};

function release(model:T.Object3D) {
  const surfaces=new Set<T.Material>();
  model.traverse(obj=>{
    if(obj instanceof T.Mesh) {
      obj.geometry.dispose();
      surfaces.add(obj.material);
    }
  });
  for(const mat of surfaces) mat.dispose();
}

export function display(node:HTMLElement) {
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(29,1,.01,80);
  const renderer=new T.WebGLRenderer({logarithmicDepthBuffer:true,alpha:true,antialias:true});
  renderer.toneMapping=T.NeutralToneMapping;
  renderer.toneMappingExposure=.92;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
  node.appendChild(renderer.domElement);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.enablePan=false;
  const environment=studioEnvironment(scene,renderer);
  scene.environmentIntensity=.83;

  const key=new T.DirectionalLight(0xfff2dd,2.6);
  key.position.set(-6,8,5);
  const rim=new T.DirectionalLight(0xcadfff,3.2);
  rim.position.set(4,5,-2);
  scene.add(key,rim,new T.HemisphereLight(0xe4edff,0x91776a,1.13));
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=256;
  const pen=canvas.getContext("2d")!;
  const fade=pen.createRadialGradient(128,128,0,128,128,128);
  fade.addColorStop(0,"#010515");
  fade.addColorStop(.56,"#030916bf");
  fade.addColorStop(1,"#07090f00");
  pen.fillStyle=fade;
  pen.fillRect(0,0,256,256);
  const map=new T.CanvasTexture(canvas);
  const floor=new T.Group();
  scene.add(floor);
  function contact(x:number,z:number,l:number,w:number) {
    const plane=new T.Mesh(new T.PlaneGeometry(l,w),
      new T.MeshBasicMaterial({transparent:true,map,depthWrite:false}));
    plane.rotation.x=-Math.PI/2;
    plane.position.set(x,-.008,z);
    floor.add(plane);
  }

  let model:T.Group|undefined, kind:GalleryModel, stats:Stats, view:View="Overview",request=0;
  let paints:T.MeshStandardMaterial[]=[];
  let original=new T.Color();
  const render=()=>renderer.render(scene,camera);
  renderer.domElement.addEventListener("webglcontextrestored",render);
  let move:ReturnType<typeof inspection>, animation=0;
  let roofOpen=false;
  function animatePanels() {
    cancelAnimationFrame(animation);
    if(!move) return;
    let last=performance.now();
    const tick=(now:number)=>{
      const dt=Math.max(0,now-last)/1000;
      const moving=move?.(view,dt,roofOpen);
      last=now;
      render();
      if(moving) animation=requestAnimationFrame(tick);
    };
    animation=requestAnimationFrame(tick);
  }
  function frame(next:View) {
    if(next!=="Cabin") roofOpen=next==="Roof";
    view=next;
    if(!model) return;
    animatePanels();
    const inside=view==="Cabin";
    camera.fov=inside ? 82:29;
    camera.updateProjectionMatrix();
    controls.enableZoom=!inside;
    controls.minDistance=inside ? .001:1.06;
    controls.maxDistance=inside ? .002:30;
    controls.maxPolarAngle=inside ? Math.PI-.1:Math.PI*.515;
    controls.minPolarAngle=.04;
    controls.rotateSpeed=inside ? -.31:.71;
    if(kind==="bus" && view==="Doors") {
      controls.target.set(2.721,1.37,1.081);
      const range=Math.max(5.66,6/camera.aspect);
      controls.maxDistance=range*2;
      camera.position.set(.365,.124,1).setLength(range).add(controls.target);
    } else if(isPanelView(view)) {
      panelViews[view](camera,controls.target);
      controls.maxDistance=Math.max(30,camera.position.distanceTo(controls.target)*1.5);
    } else if(inside) {
      if(kind==="bus") {
        controls.target.set(-2.86,1.837,0);
        camera.position.copy(controls.target).add(new T.Vector3(-.0017,.00018,0));
      } else {
        const [x,y,z]=driverAnchor[kind];
        controls.target.set(x-.064,y+.66,z);
        camera.position.copy(controls.target).add(new T.Vector3(.0016,.00094,.00058));
      }
    } else {
      const direction=new T.Vector3(...(view==="Rear" ? [1,.29,1]:view==="Side" ? [0,.108,1]:[-.944,.24,1])).normalize();
      if(kind==="bus") direction.x*=-1;
      const right=new T.Vector3().crossVectors(camera.up,direction).normalize();
      const up=new T.Vector3().crossVectors(direction,right);
      const tan=Math.tan(camera.fov*Math.PI/360);
      const fovX=tan*camera.aspect;
      const centre=direction.x*direction.z*.86;
      controls.target.set(centre,stats.height*.5,0);
      const v=new T.Vector3();
      let dist=0;
      // Account for the projected shape, not the empty space at box corners.
      model.traverse(part=>{
        if(!(part instanceof T.Mesh)) return;
        const p=part.geometry.attributes.position;
        for(let i=0;i<p.count;i++) {
          v.fromBufferAttribute(p,i).applyMatrix4(part.matrixWorld).sub(controls.target);
          dist=Math.max(dist,v.dot(direction)+Math.max(Math.abs(v.dot(right))/(fovX*.92),Math.abs(v.dot(up))/(tan*.85)));
        }
      });
      controls.maxDistance=Math.max(30,dist*1.25);
      camera.position.copy(controls.target).addScaledVector(direction,dist);
    }
    controls.update();
    render();
  }
  function resize() {
    const w=Math.max(node.clientWidth,1),h=Math.max(node.clientHeight,1);
    renderer.setSize(w,h);
    camera.aspect=w/h;
    frame(view);
  }
  const observer=new ResizeObserver(resize);
  observer.observe(node);
  resize();
  controls.addEventListener("change",render);
  async function show(name:GalleryModel,url:string) {
    const token=++request;
    const {scene:car,animations}=await new GLTFLoader().loadAsync(url);
    if(request!==token) { release(car); return; }
    if(model) { scene.remove(model); release(model); }
    release(floor);
    floor.clear();
    kind=name;
    model=car;
    const clip=animations.find(a=>a.name==="OpenBusDoors");
    if(clip) {
      const animate=panelMotion(model,clip);
      move=(view,dt)=>animate(view==="Doors",dt);
    } else move=inspection(model,animations);
    scene.add(model);
    paints=[];
    const wheels:number[]=[];
    model.traverse(part=>{
      if(part instanceof T.Mesh && part.material.name==="paint") paints.push(part.material);
      if(/^(Front|Rear)(Right|Left)Wheel$/.test(part.name)) {
        const hub=part.getWorldPosition(new T.Vector3());
        wheels.push(hub.x);
        contact(hub.x,hub.z,1.12,.69);
      }
    });
    if(paints.length) original=paints[0].color.clone();
    const size=new T.Box3().setFromObject(model,true).getSize(new T.Vector3());
    stats={length:size.x,width:size.z,height:size.y,base:Math.max(...wheels)-Math.min(...wheels)};
    contact(0,0,size.x*1.35,size.z*1.55);
    frame("Overview");
    return stats;
  }
  function recolor(hex?:string) {
    for(const m of paints) m.color.set(hex??original);
    render();
  }
  function dispose() {
    cancelAnimationFrame(animation);
    request++;
    observer.disconnect();
    controls.dispose();
    release(scene);
    environment.dispose();
    map.dispose();
    renderer.domElement.removeEventListener("webglcontextrestored",render);
    renderer.dispose();
    renderer.domElement.remove();
  }
  return {frame,show,recolor,dispose};
}
