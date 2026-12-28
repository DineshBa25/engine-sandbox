import * as T from "three";
import {model} from "../../city/harbor/model";
import {soft} from "../../city/highlands/interiors/decor";
import {alloy,finish,forwardDoor,navy,paint,shadow,silver,steel,teal} from "./shape";

// Clip the paint and the inner pressure liner together. The original
// closed-door art stays intact, with no second copy of either large map.
export function entryCut(material:T.MeshStandardMaterial,open:{value:number}){
  material.onBeforeCompile=shader=>{
    shader.uniforms.portDoorOpen=open;
    shader.vertexShader="varying vec2 doorPoint;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>","#include <begin_vertex>\n doorPoint=position.xy;");
    shader.fragmentShader="varying vec2 doorPoint;uniform float portDoorOpen;\n"+
      shader.fragmentShader.replace("#include <alphatest_fragment>",`#include <alphatest_fragment>
      if(portDoorOpen>.5){
        vec2 d=abs(doorPoint-vec2(${forwardDoor},3.965))-vec2(.297,.822);
        if(length(max(d,vec2(0.)))<.103) discard;
      }`);
  };
}

// The inboard face of L1 rests forward alongside the fuselage. Build the
// threshold, reveal and galley only when a passenger first uses the door.
export function doorway(parent:T.Group){
  const b=model(),lit=model(),x=forwardDoor;
  const z=(y:number)=>1.88*Math.sqrt(1-((y-3.46)/2.03)**2);
  for(const s of [-1,1]){
    // Round corners with constant-angle samples. Follow the narrowing
    // fuselage above waist height along the two straight jambs.
    const edge:[number,number,number][]=[];
    function point(dx:number,y:number){edge.push([x+s*dx,y,z(y)-.048]);}
    for(let i=-6;i<=36;i++){
      const a=(i<0 ? i:Math.max(0,i-30))*Math.PI/12;
      const y=3.143+1.644*Math.max(0,Math.min(1,i/30))+.103*Math.sin(a);
      point(.297+.103*Math.cos(a),y);
    }
    for(let i=1;i<edge.length;i++)b.span(shadow,edge[i-1],edge[i],.094);
  }
  b.box(steel,[x,3.05,1.76],.81,.033,.435);
  lit.box("#ffcb4b",[x,3.071,1.91],.8,.005,.026);
  b.box(shadow,[x,4.876,1.25],.66,.081,.19);
  const door=x-.887;
  soft(b,shadow,[door,3.966,1.975],.843,1.92,.124,.06);
  soft(b,"#d7d6cd",[door,3.966,2.04],.793,1.86,.092,.041);
  soft(b,steel,[door,4.09,2.096],.263,.329,.065,.032);
  soft(b,navy,[door,4.09,2.135],.196,.25,.038,.018);
  for(const y of [3.51,4.46]){
    b.box(silver,[door+.377,y,1.978],.244,.126,.148);
    b.box(steel,[door+.424,y,1.919],.052,.192,.149);
  }
  b.box(shadow,[door,3.739,2.104],.381,.079,.045);
  b.box("#de4227",[door-.058,3.757,2.136],.273,.042,.032);
  soft(b,"#adb6b5",[door,3.318,2.122],.685,.506,.125,.05);
  for(const s of [-1,1])b.box(steel,[door+s*.28,3.311,2.191],.029,.444,.019);
  // Forward service unit opposite the threshold.
  b.box("#63747d",[x+.048,3.952,-1.047],.754,1.8,.562);
  b.box(navy,[x+.048,4.695,-.752],.752,.281,.07);
  lit.box("#fff0ce",[x+.048,4.527,-.72],.66,.034,.048);
  for(const s of [-1,1]){
    const at=x+.048+.18*s;
    b.box(teal,[at,3.577,-.736],.34,.965,.082);
    b.box(silver,[at,3.93,-.678],.257,.058,.053);
    for(let i=0;i<3;i++){
      const y=4.135+i*.134;
      b.box(paint,[at,y,-.739],.337,.119,.076);
      b.box(steel,[at,y,-.691],.15,.038,.028);
    }
    b.box(steel,[at,4.679,-.711],.29,.121,.037);
    lit.box("#84fbc8",[at-.111,4.679,-.686],.024,.043,.014);
  }
  const root=new T.Group(),mat=alloy(.6,.16);
  mat.emissive.set("#363331");
  finish(root,b.finish(),mat,"L1 / sill, door and forward galley");
  finish(root,lit.finish(),new T.MeshBasicMaterial({vertexColors:true}));
  parent.add(root);
  return root;
}
