import {SceneShader} from "../SceneShader";
import * as T from "three";

export function steamPlume(size=1){
  // Instanced camera-facing vapour, fading at both ends of each plume.
  const mat=new SceneShader({
    uniforms:{seconds:{value:0},heat:{value:0},size:{value:size}},
    vertexShader:`
      uniform float seconds;
      uniform float size;
      varying vec2 quad;
      varying float fade;
      void main(){
        float i=float(gl_InstanceID);
        float t=fract(.73*seconds+i*.61803);
        vec3 offset=vec3(.074*sin(1.64*i+t*5.)+.067*t*t,t*.604,.078*cos(4.81*i+t*3.));
        vec4 eye=modelViewMatrix*vec4(offset*size,1.);
        eye.xy+=position.xy*(.129+.271*t)*size;
        quad=position.xy*2.;
        fade=sin(t*3.14159)*(1.-t*.77);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      uniform float heat;
      varying vec2 quad;
      varying float fade;
      void main(){
        float haze=max(0.,1.-dot(quad,quad));
        gl_FragColor=vec4(1.,.975,.91,heat*fade*haze*haze*.179);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,transparent:true,depthWrite:false,
  });
  const mist=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,22);
  // The shader moves particles in view space, outside the plane's bounds.
  mist.boundingSphere=new T.Sphere(new T.Vector3(0,.3*size,0),.6*size);
  return mist;
}
