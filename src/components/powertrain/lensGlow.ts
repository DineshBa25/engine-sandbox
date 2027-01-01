import * as T from "three";
import { SceneShader } from "../../SceneShader";
import { end, type Point } from "./integra/surfaces";
import { jewelEyes } from "./integra/fascia";
import { projectorCenters } from "./pickup/front";
import { nose, tail } from "./pickup/parts";
import { unitsPerMetre } from "./layout";
import type { lampFinishes } from "./roadLights";

// One depth-tested batch on the sprung body. Model the scatter at the
// lit optics, leaving the existing projectors to illuminate the scene.
export function lensGlow(parent:T.Group,integra:boolean){
  const positions:number[]=[],circuits:number[]=[],uv:number[]=[],indices:number[]=[];
  function lens(p:Point,channel:number,radius:number){
    const i=positions.length/3;
    for(const x of [-1,1])for(const y of [-1,1]){
      positions.push(...p);
      uv.push(x,y);
      // Position follows each body's local units. The offset is
      // applied in view space, after the liftback's scale transform.
      circuits.push(channel,radius*unitsPerMetre);
    }
    indices.push(i,i+2,i+1,i+1,i+2,i+3);
  }
  for(const s of [-1,1]){
    if(integra){
      for(const {u,y} of jewelEyes)lens(end(false,s*(u+.036),y,.036),0,.215);
      lens(end(false,s*.823,.278,.024),1,.17);
      // Keep these on the fixed side of the liftback shut line.
      for(const u of [.72,.808,.899])lens(end(true,s*u,.768+.092*(u-.72),.021),2,.196);
    }else{
      for(const z of projectorCenters)lens([nose-.423,1.46,z*s],0,.286);
      lens([nose-.548,-.87,3.78*s],1,.223);
      for(const y of [.68,1.59])lens([tail+.19,y,4.09*s],2,.255);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geometry.setAttribute("circuit",new T.Float32BufferAttribute(circuits,2));
  geometry.setIndex(indices);
  const power=new T.Vector3();
  const material=new SceneShader({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
    uniforms:{power:{value:power}},
    vertexShader:`
      attribute vec2 circuit;
      uniform vec3 power;
      varying vec4 light;
      varying vec2 disc;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        vec3 axis=sign(position.x)*normalize(modelViewMatrix[0].xyz);
        float facing=smoothstep(.32,.97,dot(-normalize(p.xyz),axis));
        float amount=power[int(circuit.x)]*facing;
        vec3 color=circuit.x>1.5 ? vec3(1.,.013,.006):
          circuit.x>.5 ? vec3(1.,.84,.6):vec3(.66,.835,1.);
        light=vec4(color,amount);
        disc=uv;
        p.xy+=uv*circuit.y;
        gl_Position=amount>0. ? projectionMatrix*p:vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:`
      varying vec4 light;
      varying vec2 disc;
      void main(){
        float r=dot(disc,disc);
        float spread=exp2(-26.*r)+.14*exp2(-5.*r);
        gl_FragColor=vec4(light.rgb,light.a*spread*max(0.,1.-r));
        #include <colorspace_fragment>
      }`
  });
  const glow=new T.Mesh(geometry,material);
  glow.name="Lens scatter";
  glow.visible=false;
  parent.add(glow);
  return (darkness:number,lamps:ReturnType<typeof lampFinishes>,rear:T.MeshStandardMaterial)=>{
    power.set(.29*lamps.projector.emissiveIntensity,.22*lamps.fogLamp.emissiveIntensity,
      .29*rear.emissiveIntensity).multiplyScalar(darkness);
    glow.visible=power.lengthSq()>.0001;
  };
}
