import {SceneShader} from "../../SceneShader";
import * as T from "three";
import {flightDeckWindows} from "./livery";
import {deckPoint} from "./body";
import {finish,type V} from "./shape";
import {bins,span,heel,tip,type Windshield} from "./windshield";

// Triangulate the actual six window outlines. Subdivide in station/arc
// space before fitting to the nose so the film follows the curved glass.
function glazing(){
  const position:number[]=[],chart:number[]=[];
  for(const side of [1,-1])for(const [n,pane] of flightDeckWindows.entries()){
    const corners=pane.map(([x,y])=>new T.Vector2(x,y));
    const add=(a:T.Vector2,b:T.Vector2,c:T.Vector2,levels:number)=>{
      if(levels){
        const ab=a.clone().lerp(b,.5),bc=b.clone().lerp(c,.5),ca=c.clone().lerp(a,.5);
        add(a,ab,ca,levels-1);add(ab,b,bc,levels-1);
        add(ca,bc,c,levels-1);add(ab,bc,ca,levels-1);
        return;
      }
      for(const {x,y} of [a,b,c]){
        position.push(...deckPoint(x,y,side,.004));
        chart.push(x,y,side*(n+1));
      }
    };
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(corners,[]))add(corners[a],corners[b],corners[c],3);
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(position,3));
  g.setAttribute("chart",new T.Float32BufferAttribute(chart,3));
  return g;
}

const vertexShader=`
  attribute vec3 chart;
  varying vec3 pane;
  varying vec3 point;
  void main(){
    pane=chart;
    point=vec3(position.xy,abs(position.z));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;

const fragmentShader=`
  varying vec3 pane;
  varying vec3 point;
  uniform vec3 spindle;
  uniform sampler2D sweep;
  uniform float wet,time,flow,dark;
  // Reverse the station/arc mapping on the blade. Distance is measured
  // in aircraft coordinates, so the mask ends at the same clip on the loft.
  float coverage(){
    if(abs(pane.z)>1.5)return wet;
    float u=(pane.y-.13)/1.21;
    float v=(pane.x+16.69-.41*u-.48*max(0.,u-.53))/.81;
    float a=atan(v,u)/${span};
    float r=distance(point,spindle);
    float inside=smoothstep(${heel}-.008,${heel}+.008,r)*(1.-smoothstep(${tip}-.008,${tip}+.008,r));
    inside*=smoothstep(-.006,.006,a)*(1.-smoothstep(.994,1.006,a));
    return mix(wet,texture2D(sweep,vec2(a,pane.z>0. ? .25:.75)).r,inside);
  }
  vec3 seed(vec2 id){
    vec3 h=fract(id.xyx*vec3(.1031,.103,.0973));
    h+=dot(h,h.yzx+33.33);
    return fract((h.xxy+h.yzz)*h.zyx);
  }
  // A dark meniscus with a sky reflection along the lower rim and a
  // smaller catchlight. Limit distant, subpixel drops to avoid shimmer.
  vec2 beads(vec2 cell,float damp,float stretch){
    vec3 h=seed(floor(cell));
    float age=time*(.18+.43*h.x)+h.y;
    vec3 jitter=seed(floor(cell)+floor(age)*.739);
    vec2 p=fract(cell)-.24-jitter.xy*.52;
    p.y*=stretch;
    float reach=(.044+.123*jitter.z*jitter.z)*smoothstep(.0,.12,fract(age));
    float fade=(1.-smoothstep(.76,1.,fract(age)))*smoothstep(.02,.3+.7*h.z,damp);
    float edge=max(.012,.48*length(fwidth(cell)));
    float body=(1.-smoothstep(reach-edge,reach+edge,length(p)))*fade*(1.-smoothstep(.19,.7,edge));
    float rim=smoothstep(-.23,.64,p.y/(reach+.001));
    float glint=1.-smoothstep(0.,reach*.47+edge,length(p+vec2(.32,.44)*reach));
    return vec2(body,body*min(1.,rim+glint));
  }
  void main(){
    float damp=coverage();
    // Front panes slope aft towards the crown. Side glass runs aft along X.
    float down=4.45-point.y;
    vec2 p=abs(pane.z)<1.5 ? vec2(point.z,.82*down-.57*(point.x+16.)+.24*point.z)
                         : vec2(pane.x+16.,down);
    p.x+=pane.z*1.7;
    vec2 drops=beads(p*34.,damp,.93)+beads(p*72.,damp,.94)*.68;
    vec2 stream=p-vec2(.16*flow,.031*time-.084*flow);
    drops+=beads(vec2(stream.x+stream.y*.13,stream.y)*vec2(49.,16.),damp,.78)*.77;
    vec3 sky=mix(vec3(.90,1.,1.),vec3(.21,.33,.51),dark);
    float spec=drops.y/max(.001,drops.x);
    vec3 colour=mix(vec3(.003,.011,.023),sky,spec*spec);
    gl_FragColor=vec4(colour,min(.8,drops.x*.65));
    #include <colorspace_fragment>
  }`;

// Allocated on the first wet pilot view. Only 256 bytes of sweep coverage
// change on each frame. The side panes never sample the swept sectors.
export function wetGlass(plane:T.Group,axis:V){
  const pixels=new Uint8Array(bins*2);
  const sweep=new T.DataTexture(pixels,bins,2,T.RedFormat);
  sweep.minFilter=sweep.magFilter=T.LinearFilter;
  const uniforms={spindle:{value:new T.Vector3(...axis)},sweep:{value:sweep},
    time:{value:0},wet:{value:0},flow:{value:0},dark:{value:0}};
  const mat=new SceneShader({vertexShader,fragmentShader,uniforms,side:T.DoubleSide,
    transparent:true,depthWrite:false,toneMapped:false});
  mat.forceSinglePass=true;
  mat.addEventListener("dispose",()=>sweep.dispose());
  const mesh=finish(plane,glazing(),mat,"Flight deck rain");
  mesh.renderOrder=3;
  mesh.castShadow=mesh.receiveShadow=false;
  return (show:boolean,s:Windshield,time:number,lamps:number)=>{
    mesh.visible=show;
    if(!show)return;
    uniforms.time.value=time;
    uniforms.wet.value=s.water;
    uniforms.flow.value=s.flow;
    uniforms.dark.value=T.MathUtils.smoothstep(lamps,.59,1);
    for(let i=0;i<bins;i++){
      pixels[i]=Math.round(255*s.leftFilm[i]);
      pixels[i+bins]=Math.round(255*s.rightFilm[i]);
    }
    sweep.needsUpdate=true;
  };
}
