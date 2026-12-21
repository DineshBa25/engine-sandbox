import * as T from "three";
import {Reflector} from "three/addons/objects/Reflector.js";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import type {House} from "../houseKit";
import {vanity} from "./visibility";

// Both circles lie on the same wall: use one small reflection target.
// Limit its camera to the suite, not the traffic and full city beyond it.
export function lookingGlass(h:House) {
  const layer=12;
  const discs=mergeGeometries([-1,1].map(s=>new T.CircleGeometry(.759,48).translate(s*.937,0,0)));
  const mirror=new Reflector(discs,{textureWidth:640,textureHeight:416,multisample:0,color:0xabbab9});
  mirror.rotation.y=Math.PI;
  mirror.position.set(vanity.x,2.203,vanity.z);
  mirror.name="Suite / paired mirrors";
  const light=new T.HemisphereLight("#fff2dc","#977967",1.82);
  light.layers.set(layer);
  h.room.add(light,mirror);
  mirror.geometry.addEventListener("dispose",()=>mirror.getRenderTarget().dispose());
  const reflect=mirror.onBeforeRender;
  mirror.onBeforeRender=(renderer,scene,camera,geometry,material,group)=>{
    const view=mirror.getReflectionCamera(camera);
    view.layers.set(layer);
    reflect.call(mirror,renderer,scene,camera,geometry,material,group);
  };
  h.root.traverse(node=>{
    if(node!==mirror && node instanceof T.Mesh && (
      node.name.startsWith("Suite / ") || node.name.startsWith("Glasshouse / ") ||
      node.name==="Travertine & cedar" || node.name==="Smoked glass" || node.name==="Pendant lights"
    ))node.layers.enable(layer);
  });
  h.view.mirror(mirror);
}
