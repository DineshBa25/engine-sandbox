import {SceneShader} from "../../SceneShader";
import * as T from "three";
import type {model} from "../../city/harbor/model";
import {silver,shadow,type V} from "./shape";
import {between,main} from "./wing";
import type {lightSwitches} from "./lightSwitches";

// Fit both pairs to the sweep of the fixed leading edge. The first
// moving Krueger begins at z=2.26 m. Positive z is the captain's side.
function root(z:number):V{
  const k=z<2 ? 0:1;
  const a=main[k],b=main[k+1];
  const [,y,x]=between(a,b,(z-a[0])/(b[0]-a[0]));
  return [x-.071,y,z];
}
export const fixedRoot=root(1.966),turnRoot=root(2.152);
export const turnAngle=.425;

export function lightHousings(b:ReturnType<typeof model>,side:number){
  for(const p of [fixedRoot,turnRoot]){
    const [x,y,z]=p,r=p===fixedRoot ? .081:.069;
    const axis=p===fixedRoot ? 0:side*turnAngle;
    // The tapered housing sinks into the fixed nose of the airfoil.
    const shape=(outer:number,inner:number,len:number,dx:number,color:string)=>{
      const g=new T.CylinderGeometry(outer,inner,len,18).rotateZ(Math.PI/2).rotateY(axis);
      b.addOwned(g,color,[x+dx*Math.cos(axis),y,z*side-dx*Math.sin(axis)]);
    };
    shape(r+.005,r+.011,.155,.082,shadow);
    shape(r-.002,r+.005,.015,.009,silver);
    shape(r-.01,r-.01,.009,.003,"#29374b");
  }
}

// One batch for four directional lenses. The physical bezels are part
// of the wing, so an unlit lamp still has a recess in the metal.
export function wingLights(plane:T.Group){
  const geo=new T.PlaneGeometry(2,2);
  const power=new T.Uniform(new T.Vector4());
  const mat=new SceneShader({
    uniforms:{power},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      varying vec2 point;
      varying float gain;
      uniform vec4 power;
      void main(){
        vec4 center=instanceMatrix[3];
        vec3 source=(modelMatrix*center).xyz;
        vec3 ray=normalize(cameraPosition-source);
        vec3 axis=(modelMatrix*vec4(instanceMatrix[2].xyz,0.)).xyz;
        float aim=max(dot(ray,axis),0.);
        gain=power[gl_InstanceID]*smoothstep(.12,.85,aim)*(.33+.67*pow(aim,18.));
        point=position.xy;
        vec4 view=viewMatrix*vec4(source,1.);
        view.xy+=point*clamp(length(view.xyz)*.009,.77,2.8);
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      varying vec2 point;
      varying float gain;
      void main(){
        float r2=dot(point,point);
        gl_FragColor=vec4(vec3(1.,.94,.8)*gain*
          (3.*exp(-146.*r2)+.72*exp(-9.*r2)+.11*exp(-4.*r2)),1.);
      }`
  });
  const mesh=new T.InstancedMesh(geo,mat,4);
  mesh.name="Fixed landing and runway turnoff lamps";
  for(const [i,[x,y,z]] of [fixedRoot,fixedRoot,turnRoot,turnRoot].entries()){
    const side=i%2 ? -1:1;
    const m=new T.Matrix4().makeRotationY(-Math.PI/2+(i>1 ? side*turnAngle:0));
    mesh.setMatrixAt(i,m.setPosition(x-.012,y,z*side));
  }
  mesh.boundingSphere=new T.Sphere(new T.Vector3(-4.25,2.24,0),5);
  plane.add(mesh);
  return (s:ReturnType<typeof lightSwitches>,night:number)=>{
    power.value.set(+s.landL,+s.landR,+s.turnL,+s.turnR).multiplyScalar(.42+.58*night);
    mesh.visible=power.value.lengthSq()>0;
  };
}
