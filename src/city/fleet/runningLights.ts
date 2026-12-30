import * as T from "three";
import { SceneShader } from "../../SceneShader";
import type { WeatherFront } from "../weather/conditions";

type Dimensions={width:number;length:number;height:number};

// Survey the outboard lights on the assembled model once. Interior LEDs,
// the centre stop lamp and roof markers must not move the optical centres.
export function lightSurvey({width,length,height}:Dimensions) {
  const headlights=new T.Box3(),tails=new T.Box3(),v=new T.Vector3();
  function measure(geometry:T.BufferGeometry,head:boolean) {
    const positions=geometry.attributes.position;
    for(let i=0;i<positions.count;i++) {
      v.fromBufferAttribute(positions,i);
      v.z=Math.abs(v.z);
      if(v.z<width*.17 || v.z>width*.51 || v.y<.31 || v.y>1.55)continue;
      if(head && v.x< -length*.35)headlights.expandByPoint(v);
      if(!head && v.x>length*.35)tails.expandByPoint(v);
    }
  }
  function centre(box:T.Box3,sign:number) {
    const p=box.isEmpty() ? new T.Vector3(0,height*(sign<0 ? .45:.54),width*.36):
      box.getCenter(new T.Vector3());
    // Sit just clear of the lens cover. The reduced body at distance
    // has a flat end cap at the full length of the vehicle.
    const edge=box.isEmpty() ? 0:sign<0 ? -box.min.x:box.max.x;
    p.x=sign*(Math.max(length*.5,edge)+.04);
    return p;
  }
  return {measure,centres:()=>({head:centre(headlights,-1),tail:centre(tails,1)})};
}

export type RunningLenses=ReturnType<ReturnType<typeof lightSurvey>["centres"]>;

// The real lenses remain visible up close. Retain a small core when they
// shrink below a pixel. Evaluate facing in the active camera, including
// the mirrors, and let the normal scene depth test hide occluded lights.
export function runningLights(lamps:{value:number},weather:Pick<WeatherFront,"rain"|"fog">) {
  const material=new SceneShader({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{lamps,rain:weather.rain,mist:weather.fog},
    vertexShader:`
      uniform float lamps,rain,mist;
      varying vec2 spot;
      varying vec4 light;
      void main(){
        vec4 p=modelViewMatrix*instanceMatrix[3];
        float scale=length(modelViewMatrix[0].xyz);
        float d=length(p.xyz)/scale;
        vec3 axis=normalize(mat3(modelViewMatrix)*instanceMatrix[0].xyz);
        float head=step(.5,instanceColor.b);
        float facing=dot(normalize(p.xyz),axis)*mix(-1.,1.,head);
        float visible=smoothstep(.14,.83,facing)*smoothstep(2.,7.,d)*(1.-smoothstep(115.,220.,d));
        float haze=exp(-d*(.002+.0015*rain+.02*mist));
        float strength=mix(instanceColor.r,1.,head);
        light=vec4(instanceColor,lamps*visible*haze*strength);
        float radius=(.39+min(1.25,d*.011))*(1.+.19*rain+.32*mist);
        p.xy+=position.xy*radius*scale;
        spot=position.xy;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 spot;
      varying vec4 light;
      void main(){
        float r=dot(spot,spot);
        float glow=exp(-64.*r)+.24*exp(-7.*r);
        gl_FragColor=vec4(light.rgb,light.a*glow);
        #include <colorspace_fragment>
      }`,
  });
  const max=1024;
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(2,2),material,max);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.name="Traffic running lights";
  mesh.visible=mesh.frustumCulled=false;
  mesh.count=0;
  const white=new T.Color(.79,.9,1),red=new T.Color(.53,.008,.003),stop=new T.Color(1,.036,.009);
  const m=new T.Matrix4(),p=new T.Vector3();
  function pair(pose:T.Matrix4,at:T.Vector3,color:T.Color) {
    for(let side=-1;side<=1;side+=2) {
      p.set(at.x,at.y,at.z*side).applyMatrix4(pose);
      mesh.setMatrixAt(mesh.count,m.copy(pose).setPosition(p));
      mesh.setColorAt(mesh.count++,color);
    }
  }
  function add(pose:T.Matrix4,lights:RunningLenses,braking:boolean) {
    if(mesh.count+4>max)return;
    pair(pose,lights.head,white);
    pair(pose,lights.tail,braking ? stop:red);
  }
  return {mesh,add};
}
