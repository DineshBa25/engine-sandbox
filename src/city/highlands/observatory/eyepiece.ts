import {SceneShader} from "../../../SceneShader";
import * as T from "three";
import {observatory,targets} from "./plan";
import {optics} from "./optics";

type Aim={heading:number;pitch:number};
export function eyepiece(camera:T.PerspectiveCamera,aim:Aim){
  const uniforms={aspect:{value:camera.aspect},target:{value:0},power:{value:1},
    drift:{value:new T.Vector2()},seconds:{value:0}};
  // Build only during a visit. The lens fills clip space, so a resize or
  // a switch to portrait doesn't distort the disc of the planet.
  const pane=new T.Mesh(new T.PlaneGeometry(2,2),new SceneShader({
    uniforms,vertexShader:`varying vec2 point;
      void main(){point=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:optics,depthTest:false,depthWrite:false,transparent:true,
  }));
  pane.name="Meridian / eyepiece";
  pane.renderOrder=5000;
  pane.frustumCulled=false;
  camera.add(pane);
  function center(){
    aim.heading=observatory.heading;
    aim.pitch=observatory.pitch;
  }
  const visit={
    get index(){return uniforms.target.value;},
    get zoom(){return uniforms.power.value;},
    choose(i:number){
      uniforms.target.value=(i+targets.length)%targets.length;
      center();
    },
    magnify(){
      uniforms.power.value=uniforms.power.value===1 ? 2:1;
      camera.fov=18/uniforms.power.value;
      camera.updateProjectionMatrix();
    },
    update(){
      uniforms.seconds.value=performance.now()/1000;
      uniforms.aspect.value=camera.aspect;
      const limit=.167;
      aim.heading=T.MathUtils.clamp(aim.heading,observatory.heading-limit,observatory.heading+limit);
      aim.pitch=T.MathUtils.clamp(aim.pitch,observatory.pitch-limit,observatory.pitch+limit);
      uniforms.drift.value.set((aim.heading-observatory.heading)*4.4,(aim.pitch-observatory.pitch)*4.4);
    },
    dispose(){
      pane.removeFromParent();
      pane.material.dispose();
      pane.geometry.dispose();
    },
  };
  return visit;
}
export type Eyepiece=ReturnType<typeof eyepiece>;
