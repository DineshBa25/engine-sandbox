import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {buildCanvasMap} from "../../aircraft/geometry";
import {seeded} from "../plan";
import type {Lighting} from "../lighting";
import {trailhead} from "../orchardEntry";
import {apiary} from "./meadowTrail";

// A single painted sheet for both sides of the gateway, the nameplate
// under the gable and the two frames behind the observation window.
function* paint(c:CanvasRenderingContext2D){
  const rng=seeded(134752);
  function oval(x:number,y:number,w:number,h:number,color:string,angle=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fill();
  }
  function bee(x:number,y:number,scale:number,angle:number){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
    oval(2,0,7,3.25,"#f5b134");
    for(const x of [-2,1.3,4.2,6.9])oval(x,0,1.04,Math.sqrt(11-.212*(x-2)**2),"#412514");
    oval(-3.7,0,3.6,3.3,"#744322");oval(-7.45,0,2.16,2.29,"#281d17");
    for(const sign of [-1,1])oval(1.6,sign*3.28,5.68,2.12,"#f6f1d2cd",sign*.45);
    c.restore();
  }
  const labels=[
    ["Meadow Trail","APIARY  35 m    •    LAVENDER HILL  125 m"],
    ["Port Alder","SOUTHPORT ROAD    •    MARINA WAY"],
    ["Honeybees","OBSERVATION HIVE"]
  ];
  c.textAlign="center";c.textBaseline="middle";
  for(const [i,[title,subtitle]] of labels.entries()){
    c.save();c.translate(0,200*i);
    c.fillStyle=i===1 ? "#18364a":"#153e36";c.fillRect(0,0,1024,200);
    c.lineWidth=4;c.strokeStyle="#f7cf7e";c.strokeRect(11,11,1002,178);
    // Seen from arm's length in portrait, only the middle of the
    // cabinet fits. Keep the two bee badges outside the lettering.
    const cabinet=i===2,centre=cabinet ? 512:591;
    for(const x of cabinet ? [109,915]:[109]){
      oval(x,100,68,68,"#f0c464");oval(x,100,62,62,"#674020");
      bee(x,101,5.1,x===109 ? -.26:Math.PI+.26);
    }
    c.font="bold 104px serif";c.fillStyle="#fff5da";c.fillText(title,centre,75,cabinet ? 560:787);
    c.font=cabinet ? "bold 43px sans-serif":"bold 36px sans-serif";
    c.fillStyle="#ffd582";c.fillText(subtitle,centre,153,cabinet ? 551:784);
    c.restore();
  }
  yield;
  c.fillStyle="#be6a15";c.fillRect(0,600,1024,424);
  const r=6.15,dy=r*Math.sqrt(3);
  for(let i=0;i<113;i++){
    for(let j=0;j<41;j++){
      const x=i*1.5*r,y=601+(j+i%2*.5)*dy;
      const band=Math.sin(x*.027)+Math.sin(y*.044+x*.016)+Math.sin(x*.01-y*.03);
      const honey=band+.8*rng()>.96;
      c.fillStyle=honey ? ["#ffdd8a","#f3bf60","#ffe0a4"][j%3]:
        rng()<.7 ? "#75330f":rng()<.32 ? "#51260f":"#d67b08";
      c.beginPath();
      for(let k=0;k<6;k++){
        const a=k*Math.PI/3;
        c.lineTo(x+5.4*Math.cos(a),y+5.4*Math.sin(a));
      }
      c.closePath();c.fill();
      c.strokeStyle=honey ? "#ffd489":"#f1a130";c.lineWidth=1.16;c.stroke();
    }
    if(i%30===0)yield;
  }
  for(let i=0;i<390;i++){
    const x=11+rng()*1001,y=615+rng()*396;
    if(Math.sin(.012*x+.031*y)+Math.cos(.017*y-x*.023)<-.64)continue;
    bee(x,y,.77+.34*rng(),6.28*rng());
  }
  // The wooden mullion between the two removable frames.
  c.fillStyle="#834516";c.fillRect(506,600,13,424);
  c.fillStyle="#edb15f";c.fillRect(507,600,7,424);
  c.fillStyle="#ffe8a2";c.fillRect(507,600,1,424);
}

export const windowY=1.346,combWidth=1.065,combHeight=.448;
export function* hiveArt(area:T.Group,light:Lighting){
  const map=yield* buildCanvasMap(1024,1024,paint);
  map.anisotropy=4;
  const {x,z}=apiary;
  function panel(row:number,u:number,y:number,v:number,nx:number,nz:number,w:number,h:number){
    const pos:number[]=[],uv:number[]=[];
    const a=(200*row+2)/1024,b=row===3 ? .998:(200*row+198)/1024;
    for(const j of [-1,1])for(const k of [-1,1]){
      pos.push(u+nz*k*w*.5,y+j*h*.5,v-nx*k*w*.5);
      uv.push(.5+.498*k,1-(j===1 ? a:b));
    }
    const geo=new T.BufferGeometry().setIndex([0,1,2,2,1,3]);
    geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    return geo;
  }
  const material=new T.MeshBasicMaterial({map,toneMapped:false});
  material.onBeforeCompile=s=>{
    s.uniforms.atDusk=light.lamps;
    s.fragmentShader="uniform float atDusk;\n"+s.fragmentShader.replace("#include <map_fragment>",
      `#include <map_fragment>
       diffuseColor.rgb*=mix(vec3(.98),vec3(.81,.606,.41),atDusk);`);
  };
  const labels=mergeGeometries([
    panel(0,trailhead.fence-.13,2.724,trailhead.z,-1,0,2.821,.563),
    panel(1,trailhead.fence+.13,2.724,trailhead.z,1,0,2.821,.563),
    panel(2,x,1.941,z-.243,0,-1,2.17,.426)
  ]);
  const signs=new T.Mesh(labels,material);
  signs.name="Meadow Trail / lettering";
  const comb=new T.Mesh(panel(3,x,windowY,z-.18,0,-1,combWidth,combHeight),material);
  comb.name="Meadow Trail / comb";
  area.add(signs,comb);
  return (a:number,b:number,open:boolean)=>{
    signs.visible=(a-trailhead.x)**2+(b-trailhead.z)**2<144**2;
    comb.visible=open;
  };
}
