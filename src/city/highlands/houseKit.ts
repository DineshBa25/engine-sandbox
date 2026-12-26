import * as T from "three";
import type {City} from "../scenery";
import type {Encounter} from "../sidewalks";
import type {Point} from "../plan";
import {model} from "../harbor/model";
import {groundAt,lodge} from "./route";
import {roomLighting,lightingShader} from "./interiors/lighting";
import {planter} from "./interiors/decor";
import {roomArtwork} from "./interiors/artwork";
import {roomView} from "./interiors/visibility";

export const ink="#1a2329",brass="#ba8850",white="#f7f0df",linen="#cec0a7",oak="#9c6945",
  slate="#404952",walnut="#583726",teal="#347673",moss="#50734b";
type XYZ=[number,number,number];

export function houseKit(city:City) {
  const root=new T.Group(),room=new T.Group();
  const h=groundAt(lodge.x,lodge.z);
  root.position.set(lodge.x,h,lodge.z);
  root.name="Glasshouse / Alder Heights";
  root.add(room);
  city.world.add(root);
  const outside=model(),inside=model(),glass=model(),glow=model(),cloth=model();
  const lighting=roomLighting();
  const view=roomView(root);
  const artwork=roomArtwork(room);
  const matte=new T.MeshStandardMaterial({vertexColors:true,roughness:.74,side:T.DoubleSide});
  const fabric=new T.MeshStandardMaterial({vertexColors:true,roughness:.97,side:T.DoubleSide});
  matte.addEventListener("dispose",()=>{lighting.field.value?.dispose();lighting.field.value=null;});
  // Use the villa's own metre coordinates so grain continues across merged
  // boards and the fine detail fades before it can shimmer in the distance.
  function finishSurface(material:T.MeshStandardMaterial,textile:boolean) {
    material.customProgramCacheKey=()=>textile ? "villa-woven":"villa-grain";
    material.onBeforeCompile=shader=>{
      const vary="varying vec3 villaPos, villaNormal;\n";
      shader.vertexShader=vary+shader.vertexShader.replace("#include <begin_vertex>",
        "#include <begin_vertex>\nvillaPos=position; villaNormal=abs(normal);");
      shader.uniforms.interiorField=lighting.field;
      shader.uniforms.interiorPower=lighting.power;
      shader.uniforms.interiorNight=city.lamps;
      shader.fragmentShader=vary+"uniform sampler2D interiorField; uniform float interiorPower,interiorNight;\n"+
        shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
        vec2 st=villaNormal.y>.7 ? villaPos.xz : vec2(dot(villaNormal.zx,villaPos.xz),villaPos.y);
        float closeUp=1.-smoothstep(.016,.09,length(fwidth(st)));
        float speckle=fract(sin(dot(floor(st*260.),vec2(12.1,3.87)))*8423.52)-.5;
        ${textile ? `
        float weave=sin(421.*st.x+2.*sin(71.*st.y))*cos(319.*st.y);
        float fleck=(1.-smoothstep(.002,.014,length(fwidth(st))))*(.103*weave+.156*speckle);
        vec2 thread=vec2(st.x+st.y,st.x-st.y);
        float nap=.026*sin(117.*thread.x)*sin(99.*thread.y);
        diffuseColor.rgb*=1.+fleck+closeUp*nap;
        `:`
        float grain=sin(st.x*5.4+st.y*.91)+sin(st.x*11.74+st.y*6.2)*.4;
        float joint=abs(fract(st.y*4.2)-.5);
        float wood=step(1.46*diffuseColor.g,diffuseColor.r)*step(1.42*diffuseColor.b,diffuseColor.g);
        float veins=sin(137.*st.y+grain)*.062+sin(38.*st.y+.54*grain)*.049;
        float lines=1.-smoothstep(.005,.026,joint);
        diffuseColor.rgb*=1.+closeUp*(.065*speckle+wood*(veins-.23*lines));
        `}
        float occlusion=smoothstep(.04,.84,min(abs(villaPos.y-.06),abs(villaPos.y-4.48)));
        diffuseColor.rgb*=1.-.19*(1.-occlusion)*(1.-villaNormal.y);
        ${lightingShader}
      `);
    };
  }
  finishSurface(matte,false);
  finishSurface(fabric,true);
  function solid(x:number,z:number,l:number,w:number,top:number,base=-1) {
    lighting.contact(x,z,l,w,base);
    city.solids.add(lodge.x+x,lodge.z+z,l,w,h+top,h+base);
  }
  function pot(x:number,z:number,r=.31,base=.07) {
    planter(inside,x,z,r,base);
    solid(x,z,r*1.4,r*1.4,base+r*4,base);
  }
  function lamp(x:number,z:number,y:number,ceiling=3.9) {
    lighting.light(x,z,1.92,y);
    inside.box(ink,[x,(y+ceiling)/2,z],.021,ceiling-y,.021);
    inside.add(new T.CylinderGeometry(.087,.269,.188,18),brass,[x,y,z]);
    glow.add(new T.SphereGeometry(.153,10,6),"#ffdea4",[x,y-.079,z]);
  }
  const actions:{x:number;z:number;level:number;reach:number;label:string;off:string;on:string;
    active:boolean;switch:(on:boolean)=>string}[]=[];
  function action(x:number,z:number,reach:number,label:string,off:string,on:string,toggle:(on:boolean)=>string,level=0) {
    const item={x:x+lodge.x,z:z+lodge.z,level,reach,label,off,on,active:false,
      switch:(on:boolean)=>{item.active=on;return toggle(on);}};
    actions.push(item);
    return item;
  }
  function prompt(p:Point & {height?:number}):Encounter|undefined {
    let best=Infinity,nearest:typeof actions[number]|undefined;
    for(const a of actions) {
      if(Math.abs((p.height??h)-h-a.level)>1.2) continue;
      const d=Math.hypot(a.x-p.x,a.z-p.z);
      if(d<a.reach && d<best) { nearest=a;best=d; }
    }
    const a=nearest;
    if(!a) return;
    return {x:a.x,z:a.z,name:a.label,line:a.active ? "On":"Off",action:a.active ? a.on:a.off,reply:"",
      use:()=>a.switch(!a.active)};
  }
  function movable(parent:T.Group,shape:ReturnType<typeof model>,name:string,material:T.Material=matte) {
    const mesh=new T.Mesh(shape.finish(),material);
    mesh.name=name;
    mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  }
  function decor(shape:ReturnType<typeof model>,name:string,material?:T.Material) {
    return view.track(movable(room,shape,name,material));
  }
  function finish() {
    lighting.bake();
    movable(root,outside,"Travertine & cedar").castShadow=true;
    decor(inside,"Glasshouse / furnishings");
    decor(cloth,"Glasshouse / upholstery, textiles and bedding",fabric);
    movable(root,glass,"Smoked glass",new T.MeshStandardMaterial({
      vertexColors:true,transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide,roughness:.14}));
    const bulbs=new T.MeshBasicMaterial({vertexColors:true});
    decor(glow,"Pendant lights",bulbs);
    const lights=new T.PointLight(0xffdfb5,0,17);
    lights.visible=false;
    lights.position.set(9,3.8,0);
    room.add(lights);
    const switchPlate:XYZ=[.165,1.39,-1.95];
    const key=new T.Mesh(new T.BoxGeometry(.139,.285,.2),new T.MeshBasicMaterial({color:0x81e4d3}));
    key.position.set(...switchPlate);
    room.add(key);
    action(.89,-1.49,2.2,"Foyer / lighting","Lights on","Lights off",on=>{
      lighting.power.value=on ? 1:0;
      lights.visible=on;
      const scale=city.world.getWorldScale(new T.Vector3()).x;
      lights.distance=17*scale;
      lights.intensity=on ? 89*scale*scale:0;
      bulbs.color.set(on ? 0xfffffc:0xffdfac);
      return on ? "Lights on. Take the oak stairs to the sky lounge and viewing deck.":"Great room dimmed.";
    });
    bulbs.color.setHex(0xffdfac);
  }
  return {outside,inside,glass,glow,cloth,root,room,artwork,solid,pot,lamp,movable,decor,action,prompt,actions,finish,lamps:city.lamps,cut:city.cut,lighting,view};
}
export type House=ReturnType<typeof houseKit>;
