import {SceneShader} from "../../SceneShader";
import * as T from "three";
import {clamp} from "./engines";
import type {Jet} from "./flight";
import {lightSwitches} from "./lightSwitches";
import {fanX,fanY,fanZ,tail,type V} from "./shape";

const pulse=(t:number)=>{
  const distance=Math.abs(t-1.2*Math.round(t/1.2));
  return clamp((.088-distance)/.055);
};

// Automatic switches for the simulated crew. The lamp clock runs in
// real seconds even during 4x cruise. Keep the white flash off at gates.
export function lightCycle(s:Jet,reduce:boolean,switches=lightSwitches(s)){
  return {
    white:switches.strobe ? reduce ? .18:pulse(s.lampTime-.6):0,
    red:switches.beacon ? reduce ? .54:pulse(s.lampTime):0
  };
}

// Static illumination coefficients in the local rest frame of the skin.
// The lit areas stay on the panels as they move. No extra scene lights
// or shadow maps are needed in either the cockpit or the shared city.
type Region="fin"|"wing"|"cowl";
export function lightReceiver(mesh:T.Mesh,region:Region,offset:V=[0,0,0]){
  const g=mesh.geometry,points=g.getAttribute("position"),normals=g.getAttribute("normal");
  const out=new Uint8Array(points.count*3);
  for(let i=0;i<points.count;i++){
    const x=points.getX(i)+offset[0],y=points.getY(i)+offset[1],z=Math.abs(points.getZ(i)+offset[2]);
    const up=normals.getY(i);
    let steady=0,flash=0,beacon=0;
    if(region==="fin"){
      // Overlapping pools from the two horizontal-stabilizer logo lights.
      steady=Math.exp(-.11*(x-17.37)**2-.037*(y-8.84)**2)*clamp((y-5.1)/1.6);
    }else if(region==="cowl"){
      // The top of each intake catches the inboard edge of the fuselage beam.
      steady=.51*clamp(up)*Math.exp(-.41*(x-fanX)**2-.93*(y-fanY-1)**2);
      beacon=.54*clamp(up)*Math.exp(-.5*(z-fanZ)**2);
    }else if(x<8){
      const behind=Math.max(0,x+5.26-z*.513);
      const upper=clamp(.35+.8*up);
      steady=.86*upper*Math.exp(-1.35*behind**2-.012*(z-6)**2);
      flash=clamp((z-11.5)/5.5)**2*Math.exp(-.21*(x-3.7)**2-.48*(y-4.1)**2);
      beacon=upper*Math.exp(-.09*x*x-.038*(z-2)**2);
    }
    out[i*3]=Math.round(255*steady);
    out[i*3+1]=Math.round(255*flash);
    out[i*3+2]=Math.round(255*beacon);
  }
  g.setAttribute("lampGain",new T.BufferAttribute(out,3,true));
}

function lightShader(material:T.MeshStandardMaterial,power:T.Uniform<T.Vector3>){
  material.onBeforeCompile=shader=>{
    shader.uniforms.aircraftLights=power;
    shader.vertexShader="attribute vec3 lampGain;varying vec3 flood;\n"+shader.vertexShader
      .replace("#include <begin_vertex>","#include <begin_vertex>\n flood=lampGain;");
    shader.fragmentShader="varying vec3 flood;uniform vec3 aircraftLights;\n"+shader.fragmentShader
      .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      vec3 level=flood*aircraftLights;
      totalEmissiveRadiance+=diffuseColor.rgb*(level.x*vec3(1.,.91,.77)+
        level.y*vec3(.81,.91,1.)+level.z*vec3(1.,.018,.005));`);
  };
}

// One depth-tested batch for the steady lamps, synchronised wing and
// tail strobes, and red fuselage beacons. Do not draw through the wing.
export function exteriorLights(parent:T.Group,tips:T.Group[]){
  const spill=new T.Uniform(new T.Vector3());
  const logo=new T.Uniform(new T.Vector3());
  const power=new T.Uniform(new T.Vector3());
  const glass=new Set<T.MeshBasicMaterial>();
  parent.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    if(o.name==="Position lights")glass.add(o.material);
    if(o.geometry.getAttribute("lampGain"))lightShader(o.material,
      o.name==="Vertical stabilizer" || o.name==="Rudder skin" ? logo:spill);
  });
  const reduced=typeof matchMedia==="function" ? matchMedia("(prefers-reduced-motion: reduce)"):undefined;
  const shapes=new T.PlaneGeometry(2,2);
  // 0 = coloured forward position, 1 = aft white, 2 = white strobe, 3 = beacon.
  const types:number[]=[],sources:{anchor:T.Vector3;tip?:T.Group}[]=[];
  function lamp(p:V,type:number,tip?:T.Group){
    types.push(type);
    sources.push({anchor:new T.Vector3(...p),tip});
  }
  for(const [i,side] of [-1,1].entries()){
    lamp([3.485,4.106,side*17.025],0,tips[i]);
    lamp([5.386,4.089,side*17.058],1,tips[i]);
    lamp([3.628,4.143,side*17.066],2,tips[i]);
  }
  lamp([tail-.17,4.587,0],2);
  lamp([-.571,5.601,0],3);
  lamp([-.571,1.174,0],3);
  shapes.setAttribute("lamp",new T.InstancedBufferAttribute(new Float32Array(types),1));
  const material=new SceneShader({
    uniforms:{power,night:{value:0}},transparent:true,blending:T.AdditiveBlending,
    depthWrite:false,toneMapped:false,
    vertexShader:`
      attribute float lamp;
      uniform vec3 power;
      uniform float night;
      varying vec3 glow;
      varying vec2 coord;
      void main(){
        vec4 center=instanceMatrix[3];
        vec4 view=modelViewMatrix*center;
        float d=length(view.xyz);
        vec3 ray=normalize(cameraPosition-(modelMatrix*center).xyz);
        float aft=dot(ray,modelMatrix[0].xyz);
        float outboard=sign(center.z)*dot(ray,modelMatrix[2].xyz);
        vec3 color=vec3(.9,.96,1.);
        float strength=power.x;
        float radius=.56;
        if(lamp<.5){
          color=center.z>0. ? vec3(1.,.045,.02):vec3(.01,1.,.42);
          strength*=(1.-smoothstep(.24,.47,aft))*(.44+.56*smoothstep(-.69,-.05,outboard));
        }else if(lamp<1.5){
          strength*=smoothstep(.17,.4,aft);
        }else if(lamp<2.5){
          strength=power.y;
          radius=1.16;
        }else{
          color=vec3(1.,.022,.007);
          strength=power.z;
          radius=1.28;
        }
        glow=color*strength*(.22+.78*night)*(1.-smoothstep(600.,2800.,d));
        coord=position.xy;
        float size=min(2.6,max(radius,.009*d));
        view.xy+=coord*size;
        view.z+=.027;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      varying vec3 glow;
      varying vec2 coord;
      void main(){
        float r2=dot(coord,coord);
        if(r2>=1.)discard;
        float core=2.4*exp(-110.*r2);
        float soft=.5*exp(-6.5*r2);
        gl_FragColor=vec4(glow*(core+soft),1.);
      }`
  });
  const lamps=new T.InstancedMesh(shapes,material,sources.length);
  lamps.name="Aircraft signal lights";
  lamps.instanceMatrix.setUsage(T.DynamicDrawUsage);
  lamps.boundingSphere=new T.Sphere(new T.Vector3(3,4,0),22);
  parent.add(lamps);
  const loc=new T.Vector3(),matrix=new T.Matrix4();
  return (s:Jet,night:number)=>{
    lamps.visible=s.start!=="hangar";
    const switches=lightSwitches(s);
    const {red,white}=lightCycle(s,!!reduced?.matches,switches);
    const dusk=lamps.visible ? night:0;
    for(const m of glass)m.color.setScalar(switches.position ? 1:.11);
    spill.value.set(switches.wing ? .64*dusk:0,.88*dusk*white,.5*dusk*red);
    logo.value.set(switches.logo ? .64*dusk:0,0,0);
    power.value.set(+switches.position,white,red);
    material.uniforms.night.value=dusk;
    sources.forEach(({anchor,tip},i)=>{
      loc.copy(anchor);
      if(tip)loc.applyMatrix4(tip.matrix);
      lamps.setMatrixAt(i,matrix.makeTranslation(loc));
    });
    lamps.instanceMatrix.needsUpdate=true;
  };
}
