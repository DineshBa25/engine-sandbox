import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import type {Lighting} from "../lighting";
import {hinge} from "./farmWalls";

// Draw a full size cartoon in millimetres. Colour and transmittance share
// one mipmapped sheet. The dark lead joints stay opaque on both sides.
function appleBough(c:CanvasRenderingContext2D){
  const lead="#1e302e",honey="#ffbd44ee",blue="#32838cef",jade="#186354ef";
  c.lineJoin="round";c.lineCap="round";
  c.translate(480,0);
  function piece(color:string,width=9){
    c.closePath();
    c.fillStyle=color;c.fill();c.strokeStyle=lead;c.lineWidth=width;c.stroke();
  }
  function box(x:number,y:number,w:number,h:number,color:string){
    c.beginPath();c.rect(x,y,w,h);piece(color);
  }
  function leaf(x:number,y:number,angle:number,length:number,tint:string){
    c.save();c.translate(x,y);c.rotate(angle);
    c.beginPath();c.moveTo(0,0);
    c.quadraticCurveTo(.38*length,-.46*length,length,0);
    c.quadraticCurveTo(.39*length,.38*length,0,0);piece(tint,8);
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(.36*length,-.07*length,length,0);
    c.strokeStyle=lead;c.lineWidth=4;c.stroke();c.restore();
  }
  // A double arch rising from two straight rails and a pale centre.
  box(-480,0,960,1090,jade);
  box(-451,29,902,1032,honey);
  box(-430,50,860,990,"#93cfc2ec");
  for(const s of [-1,1]){
    c.save();c.scale(s,1);
    for(const [i,x] of [91,219,368].entries()){
      c.beginPath();c.moveTo(0,389);c.lineTo(x-67,50);c.lineTo(x+64,50);
      c.lineTo(Math.min(430,x+193),i===2 ? 234:50);piece(i%2 ? "#ffda79e3":"#fff1afd8");
    }
    c.restore();
  }
  for(const [r,tint] of [[428,blue],[402,honey],[380,"#f3efd5"]] as const){
    c.beginPath();c.moveTo(-r,986);c.lineTo(-r,487);
    c.bezierCurveTo(-r,487-r*.98,r,487-r*.98,r,487);
    c.lineTo(r,986);piece(tint);
  }
  // Cut out the centre, then glaze it. Alpha compositing over the
  // border here would turn the whole opening opaque.
  c.save();c.beginPath();
  c.moveTo(-368,969);c.lineTo(-368,486);
  c.bezierCurveTo(-368,125,368,125,368,486);
  c.lineTo(368,969);c.closePath();c.clip();
  c.clearRect(-373,190,746,790);
  c.fillStyle="#a3cdd529";c.fillRect(-373,190,746,790);
  c.restore();
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    // Soldered divisions continue through the corners and the sill.
    for(const y of [489,714,921]){
      c.beginPath();c.moveTo(376,y);c.lineTo(478,y);c.lineWidth=8;c.stroke();
    }
    for(const y of [79,602,1005]){
      const x=y===602 ? 415:393;
      c.beginPath();c.moveTo(x,y-54);c.lineTo(x+48,y);c.lineTo(x,y+54);c.lineTo(x-48,y);
      piece("#d35630f2");
      c.beginPath();c.arc(x,y,17,0,2*Math.PI);piece(honey,6);
    }
    leaf(339,979,-2.29,130,"#479b61ef");
    leaf(339,979,-1.47,147,"#8aa945e9");
    leaf(341,976,-2.98,180,"#b7c954ef");
    leaf(148,1012,3.1,144,jade);
    leaf(148,1012,-.02,132,blue);
    // Branch and leaves above the clear sight line.
    c.beginPath();c.moveTo(3,129);c.quadraticCurveTo(121,102,305,191);
    c.lineWidth=14;c.strokeStyle=lead;c.stroke();
    leaf(129,131,-2.65,146,"#428655f5");
    leaf(128,133,-.32,159,"#99b948ef");
    leaf(149,141,.68,141,"#579b42ed");
    c.restore();
  }
  // Unequal ruby lobes and a sliver of amber catch the hall light.
  c.beginPath();c.moveTo(0,172);c.quadraticCurveTo(0,128,-36,104);
  c.lineWidth=18;c.strokeStyle=lead;c.stroke();
  for(const s of [-1,1]){
    c.save();c.scale(s,1);c.beginPath();c.moveTo(0,158);
    c.bezierCurveTo(67,118,127,177,97,247);
    c.bezierCurveTo(83,285,53,343,0,316);
    c.quadraticCurveTo(-13,232,0,158);piece(s===1 ? "#dc4023fc":"#a32428fc",8);
    c.restore();
  }
  c.beginPath();c.ellipse(63,201,12,26,-.4,0,Math.PI*2);
  c.fillStyle="#ffae59";c.fill();
}

export function orchardGlass(light:Lighting,power:{value:number}){
  const map=canvasMap(960,1090,appleBough);
  const m=new T.MeshBasicMaterial({map,side:T.DoubleSide,transparent:true,depthWrite:false});
  m.forceSinglePass=true;
  m.customProgramCacheKey=()=>"orchard-leaded-glass";
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{hallPower:power,evening:light.lamps});
    s.fragmentShader="uniform float hallPower,evening;\n"+s.fragmentShader.replace("#include <map_fragment>",`
      #include <map_fragment>
      vec2 p=vMapUv;
      float ripple=sin(82.*p.x+2.*sin(26.*p.y))*cos(61.*p.y+3.*sin(19.*p.x));
      float close=1.-smoothstep(.009,.03,length(fwidth(p)));
      float pigment=smoothstep(.25,.81,diffuseColor.a);
      vec3 glow=mix(vec3(.26,.38,.46),vec3(1.27,.97,.62),hallPower);
      diffuseColor.rgb*=mix(vec3(1.),glow,evening)*(.97+.18*ripple*close*pigment);
    `);
  };
  const glass=new T.Mesh(new T.PlaneGeometry(.962,1.094),m);
  glass.position.set(hinge.length*.5,2.187,0);
  glass.name="Orchard Farm / apple glass";
  return glass;
}
