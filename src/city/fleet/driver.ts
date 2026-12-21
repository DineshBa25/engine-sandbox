import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { driverAnchor } from "./interiors";
import type { RoadModel } from "./specs";

// The full Sierra cabin is in engine units; the other seats use metres.
export function seatedDriver(kind:RoadModel) {
  const driver=new T.Mesh(driverGeometry(),new T.MeshStandardMaterial({vertexColors:true,roughness:.78}));
  driver.name="Driver";
  if(kind==="sierra") {
    driver.position.set(.4,1.29,1.97);
    driver.scale.set(4.5,4.16,4.66);
  } else if(kind==="integra") {
    driver.position.set(.013,.526,.407);
    driver.scale.y=.88;
  } else {
    driver.position.set(...driverAnchor[kind]);
    if(kind==="miata") driver.scale.set(1.09,.986,1);
  }
  return driver;
}

// Local origin is the seat cushion. The cockpits have a 36-39 cm reach
// to the wheel; a small change in X scale puts the hands on the rim.
export function driverGeometry() {
  const parts:T.BufferGeometry[]=[];
  const skin="#c38258", lip="#914733", hair="#32272a", shades="#172736", belt="#171a24";
  const shirt="#27726f", seam="#174f53", denim="#344258";
  type P=[number,number,number];
  function tint(g:T.BufferGeometry,hex:string) {
    const geo=g.index ? g.toNonIndexed():g;
    const color=new T.Color(hex), n=geo.attributes.position.count;
    const values=new Float32Array(3*n);
    for(let i=0;i<n;i++) color.toArray(values,3*i);
    geo.deleteAttribute("uv");
    geo.setAttribute("color",new T.BufferAttribute(values,3));
    parts.push(geo);
  }
  function round(color:string,[x,y,z]:P,l:number,h:number,w:number) {
    tint(new T.DodecahedronGeometry(.5).scale(l,h,w).translate(x,y,z),color);
  }
  function link(color:string,a:P,b:P,r:number,end=r) {
    const v=new T.Vector3(...a), u=new T.Vector3(...b);
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),u.clone().sub(v).normalize());
    const g=new T.CylinderGeometry(end,r,u.distanceTo(v),8).applyQuaternion(q);
    tint(g.translate(...v.lerp(u,.5).toArray()),color);
  }
  link(shirt,[0,.05,0],[.06,.422,0],.15,.19);
  round(shirt,[.052,.414,0],.263,.221,.46);
  link(skin,[.06,.461,0],[.068,.603,0],.061);
  link(seam,[.058,.46,0],[.052,.508,0],.103,.078);
  round(skin,[.047,.672,0],.225,.284,.216);
  round(hair,[.076,.759,0],.244,.148,.234);
  round(hair,[.128,.683,0],.124,.201,.218);
  round(hair,[.161,.76,0],.105,.116,.116);
  round(skin,[-.069,.652,0],.052,.046,.04);
  round(lip,[-.06,.621,0],.01,.016,.057);
  link(shades,[-.075,.687,-.044],[-.075,.687,.044],.007);
  for(const s of [-1,1]) {
    round(skin,[.061,.646,.108*s],.051,.068,.03);
    round("#edc260",[.053,.621,.114*s],.018,.018,.017);
    round(shades,[-.062,.684,.054*s],.052,.065,.105);
    link(shades,[-.062,.699,.095*s],[.071,.682,.11*s],.009);
    link(denim,[.014,.073,.078*s],[-.323,.107,.102*s],.09,.071);
    link(denim,[-.323,.107,.102*s],[-.481,-.146,.11*s],.072,.052);
    link(shirt,[.048,.435,.164*s],[-.086,.244,.208*s],.075,.059);
    link(seam,[-.069,.268,.202*s],[-.086,.244,.208*s],.061);
    link(skin,[-.086,.241,.208*s],[-.346,.344,.161*s],.048,.031);
    round(skin,[-.363,.35,.157*s],.094,.103,.078);
    round(skin,[-.341,.37,.132*s],.06,.05,.036);
  }
  link(belt,[-.005,.482,.194],[-.14,.322,.044],.023);
  link(belt,[-.14,.322,.044],[-.11,.075,-.158],.023);
  return mergeGeometries(parts);
}
