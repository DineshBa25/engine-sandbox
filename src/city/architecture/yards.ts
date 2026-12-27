import * as T from "three";
import type {City} from "../scenery";
import {lawnHeight} from "../paving";
import {gardenFence} from "./frontage";
import {flank} from "./homeBays";

const crown="#64412f",iron="#293933",stone="#d2be9c";
const stains=["#af7950","#ded1b3","#a48561","#725843","#c08a5f"];

// Planks follow each instance's long axis. Filter the reveals out at street
// distance rather than submitting a separate box for each board in the city.
export function fenceMaterial(){
  const material=new T.MeshLambertMaterial();
  material.onBeforeCompile=s=>{
    s.vertexShader="varying vec2 board;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      vec2 span=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));
      board=vec2(dot(position.xz,span),position.y+.5);`);
    s.fragmentShader="varying vec2 board;\n"+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      float x=board.x*6.5, y=board.y;
      float aa=max(fwidth(x),.003);
      float stripe=smoothstep(.012,.027+aa,abs(fract(x)-.5));
      float seam=mix(stripe,1.,smoothstep(.1,.7,aa));
      float knot=fract(sin(floor(x+.5)*41.3)*442.2);
      float grain=sin(39.*x+2.*sin(4.*y+3.*knot));
      diffuseColor.rgb*=(.5+.5*seam)*(.81+.19*knot+.042*grain*(1.-smoothstep(.015,.14,aa)))
        *(.59+.41*smoothstep(0.,.42,y))*(1.-.33*smoothstep(.952,.99,y));`);
  };
  return material;
}

export function fencedYard(city:City,x:number,z:number,side:number,left:number,right:number,
  back:number,style:number,first:boolean,streetSide=0){
  const {box,part,solids}=city;
  const color=stains[style],cap=style===3 ? iron:crown;
  // Meet a solid pier between the two rear windows on either orientation.
  const h=style===2 ? 1.52:1.81,top=lawnHeight+h,front=z-side*flank.pitch;
  const gateX=x-7-Math.min(2.2,(x-left-7)/2);
  const width=1.36;
  const wall=(u:number,v:number,l:number,d:number)=>{
    part("fence",color,u,top-h/2,v,l,h,d);
    box(cap,u,top+.022,v,l+.062,.081,d+.062,true);
    solids.add(u,v,l,d,top);
  };
  const cross=(a:number,b:number,v:number)=>wall((a+b)/2,v,b-a,.095);
  cross(left,right,back);
  cross(x+7,right,front);
  cross(left,gateX-width/2,front);
  cross(gateX+width/2,x-7,front);
  // Adjacent lots share one boundary. Run its front end past both returns
  // since the setback of the neighbouring house may be different.
  const end=front+side*6;
  for(const u of first ? [left,right]:[right]){
    wall(u,(back+end)/2,.096,Math.abs(back-end));
    if(streetSide && u===(streetSide===1 ? left:right))gardenFence(city,u,back,end,streetSide,top,style);
    else for(const v of [end,back,(end+back)/2])box(cap,u,top-h/2,v,.18,h+.16,.18,true);
  }
  const gate=city.homes.gate(gateX,front,side);
  solids.add(gateX,front,width,.264,top,-Infinity,()=>gate.travel<.94);
  const matrix=new T.Matrix4();
  for(const s of [-1,1]){
    const u=gateX+s*(width/2+.07);
    box(cap,u,1.129,front,.155,2.065,.216,true);
    part("light","#ffda97",u,2.185,front,.146,.109,.148,true);
    box(iron,u,2.262,front,.217,.058,.216,true);
    function moving(c:string,dx:number,y:number,l:number,t:number,d:number){
      const a=gateX+dx*s,b=front+.183*side;
      part("box",c,a,y,b,l,t,d,true,undefined,set=>gate.draw.push(travel=>{
        matrix.makeScale(l,t,d).setPosition(a+s*travel*.72,y,b);
        set(matrix);
      }));
    }
    moving(cap,.343,.979,.676,1.618,.079);
    for(let j=0;j<6;j++)moving(color,.343,.315+.257*j,.61,.226,.104);
    moving(iron,.093,1.145,.052,.349,.212);
  }
  for(let i=-3;i<=3;i++)box(stone,gateX,.141,front+side*i*.738,1.142,.037,.653,true);

  // A furnished terrace beside, not across, the route to the garden studio.
  const u=x+9.56,v=z-side*Math.min(11,Math.abs(back-z)-4.7);
  box(style%2 ? stone:"#b6885e",u,.159,v,4.15,.066,5.48,true);
  box(cap,u,.944,v,1.132,.128,2.617,true);
  for(const s of [-1,1]){
    box(iron,u,.534,v+s*.936,.918,.755,.092,true);
    box(iron,u+s*.928,.604,v,.51,.096,2.411,true);
    for(const t of [-1,1])box(cap,u+s*.928,.36,v+t*.93,.351,.424,.115,true);
  }
  solids.add(u,v,2.36,2.62,1.013);
  if(style%2){
    part("column",iron,u,1.83,v,.069,1.79,.069,true);
    part("pine",style===1 ? "#eac16e":"#568980",u,2.78,v,3.67,.667,3.67,true);
  }else{
    for(const s of [-1,1])for(const t of [-1,1])
      box(cap,u+s*1.81,1.51,v+t*2.39,.136,2.65,.136,true);
    for(const s of [-1,1])box(cap,u+s*1.81,2.84,v,.146,.159,5.25,true);
    for(let j=-4;j<=4;j++)box(color,u,2.956,v+j*.59,4.142,.128,.267,true);
  }
  const v2=back+side*1.07;
  for(const s of [-1,1]){
    const a=s<0 ? left+2.57:right-2.54;
    box(cap,a,.344,v2,3.41,.421,1.18,true);
    for(let i=-1;i<=1;i++){
      part("leaf",i ? "#3c6841":"#728642",a+i,.818,v2,1.45,.924,1.06,true);
      part("leaf",style%2 ? "#edc48b":"#e89c90",a+i,1.147,v2,.691,.352,.718,true);
    }
  }
  return gate;
}
