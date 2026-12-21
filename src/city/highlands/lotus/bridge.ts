import * as T from "three";
import {model} from "../../harbor/model";
import {brass,ink,linen,walnut,white,type House} from "../houseKit";
import {turn,ring,type Builder} from "../interiors/decor";
import {arch,bridgeHeight} from "./plan";

const {x,z,run,half}=arch;
const red="#a13224",vermillion="#d64b2a",bronze="#6e462e";

function lamp(h:House,b:Builder,u:number,y:number,v:number) {
  turn(b,ink,[u,y,v],[[0,0],[.164,0],[.16,.049],[.093,.086],[.107,.112],[0,.112]],8);
  const top=y+.418;
  h.glow.add(new T.CylinderGeometry(.118,.099,.31,8),"#ffce7c",[u,y+.257,v]);
  for(let i=0;i<4;i++){
    const a=Math.PI*(.25+i*.5);
    b.box(bronze,[u+.079*Math.cos(a),y+.256,v+.079*Math.sin(a)],.021,.326,.021);
  }
  for(let j=0;j<2;j++)ring(b,brass,[u,y+.207+.103*j,v],.117,.006);
  turn(b,ink,[u,top,v],[[0,0],[.211,0],[.223,.032],[.147,.055],[.077,.144],[.036,.162],[0,.164]],8);
  b.add(new T.IcosahedronGeometry(.05,1),brass,[u,top+.194,v]);
}

export function bridge(h:House) {
  const b=model();
  const steps=54,runStep=2*run/steps;
  for(let i=0;i<steps;i++){
    const u=x-run+runStep*i,y=bridgeHeight(u),dy=bridgeHeight(u+runStep)-y;
    const slope=Math.atan2(dy,runStep);
    b.add(new T.BoxGeometry(Math.hypot(runStep,dy)-.006,.104,2*half+.148).rotateZ(slope),
      ["#a65534","#934a2d","#a95532","#ac6440"][i%4],[u+runStep/2,y+dy*.5-.04,z]);
    if(i%2===0)for(const s of [-1,1])
      b.box(brass,[u+.085,y+dy*.454+.015,z+s*.749],.022,.014,.023);
  }
  for(const s of [-1,1]){
    const v=z+s*half;
    h.solid(x,v,run*2+.17,.166,2.343);
    for(let i=0;i<=12;i++){
      const u=x+(i-6)*run/6,y=bridgeHeight(u);
      const post=s===1 ? [0,3,5,7,9,12].includes(i):i%3===0;
      const width=post ? .147:.075;
      b.box(red,[u,y+.501,v],width,1.033,width);
      if(post) {
        b.box(ink,[u,y+.077,v],.18,.152,.182);
        b.box(brass,[u,y+.17,v],.172,.047,.172);
        b.box(brass,[u,y+1.04,v],.183,.043,.185);
        lamp(h,b,u,y+1.061,v);
      }
      if(i===12)break;
      const end=u+run/6,top=bridgeHeight(end);
      b.span(walnut,[u,y-.101,v],[end,top-.101,v],.218);
      b.span(red,[u,y+.039,v],[end,top+.039,v],.126);
      b.span(red,[u,y+.423,v],[end,top+.423,v],.055);
      b.span(vermillion,[u,y+.962,v],[end,top+.962,v],.117);
      b.span(brass,[u,y+.875,v],[end,top+.875,v],.018);
      for(let j=1;j<4;j++){
        const du=run*j/24,Y=y+(top-y)*j/4;
        b.box(red,[u+du,Y+.242,v],.037,.324,.053);
      }
    }
    // Stone approaches meet the cross-garden path at each end.
    const edge=x+s*run;
    for(let i=0;i<5;i++){
      b.box(i%2 ? white:linen,[edge+s*.587,.038,z-.376-i*.693],1.83,.058,.646);
    }
    b.box(linen,[edge+s*.587,.038,z+.371],1.83,.058,.762);
  }
  const u=x-1.913,v=z+.971,y=bridgeHeight(u)+1.02;
  b.box(ink,[u,y,v],.307,.142,.164);
  b.box(brass,[u,y,v-.089],.228,.084,.038);
  h.glow.box("#feba57",[u,y,v-.118],.112,.035,.019);
  // Bake pools of light on the planks without eleven extra point lights.
  const deck=new T.MeshStandardMaterial({vertexColors:true,roughness:.56,side:T.DoubleSide});
  deck.onBeforeCompile=shader=>{
    shader.uniforms.night=h.lamps;
    shader.vertexShader="varying vec3 bridgePoint;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>","#include <begin_vertex>\nbridgePoint=position;");
    shader.fragmentShader="varying vec3 bridgePoint;uniform float night;\n"+shader.fragmentShader.replace(
      "#include <color_fragment>",`#include <color_fragment>
        vec2 p=bridgePoint.xz-vec2(${x}.,${z});
        float w=abs(fract(p.x/${run/2}+.5)-.5)*${run/2};
        if(p.y>0. && abs(p.x)<1.472)w=abs(abs(p.x)-.9495);
        vec2 q=vec2(w,abs(p.y)-1.032);
        float grain=sin(271.*p.x+sin(5.*p.y+3.*p.x)*4.);
        diffuseColor.rgb*=.976+.068*grain;
        totalEmissiveRadiance+=night*diffuseColor.rgb*vec3(1.,.65,.38)*(.17+1.38*exp(-dot(q,q)*1.76));
      `);
  };
  h.decor(b,"Lotus garden / lacquer and cedar bridge",deck);
}
