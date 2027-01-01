import {SceneShader} from "../SceneShader";
import * as T from "three";
import { timeOfDay, times, type TimeOfDay } from "./timeOfDay";
import { weather, weatherFront } from "./weather/conditions";
import { roadVisibility } from "./roadLens";

// One continuous exposure curve for the city, even if the user switches
// between the three stops halfway through a transition.
const stops = [
  { ambient:1.45, sky:"#f4f8ff", bounce:"#b0bad1", sun:"#fff1da", intensity:2.35,
    light:[-9,18,8], haze:"#c1d9ed", fog:.00034, reflection:.34, lamps:0 },
  { ambient:1.08, sky:"#c4cffa", bounce:"#d2989b", sun:"#ffae68", intensity:2.8,
    light:[-16,2.25,10], haze:"#efad93", fog:.00043, reflection:.23, lamps:.54 },
  { ambient:.73, sky:"#99bafa", bounce:"#9b96b9", sun:"#a4c2ff", intensity:.64,
    light:[-12,10,8], haze:"#243459", fog:.00051, reflection:.109, lamps:1 },
].map(s=>({...s,sky:new T.Color(s.sky),bounce:new T.Color(s.bounce),sun:new T.Color(s.sun),
  haze:new T.Color(s.haze),light:new T.Vector3(...s.light).normalize()}));

// Displacement on the ground per metre above it under the daytime sun.
const noon=stops[0].light;
export const dayShadow=new T.Vector2(-noon.x/noon.y,-noon.z/noon.y);

export function lighting() {
  const front=weatherFront(weather());
  const phase={value:times.indexOf(timeOfDay())};
  const direction={value:new T.Vector3()};
  const lamps={value:0};
  const haze={value:new T.Color()};
  const cloud={value:0};
  const sky={phase,direction,haze,cloud,seconds:front.clock};
  const mist=new T.Color();
  const fillColor=new T.Color(), groundColor=new T.Color(), keyColor=new T.Color();
  let ambient=0, direct=0, density=0, reflection=0, daylight=0;
  const indoorSky=new T.Color("#fff6eb"),indoorBounce=new T.Color("#c2b8b3"),indoorKey=new T.Color("#fffaf0");
  function step(target:TimeOfDay,dt:number,seconds=front.clock.value+dt,altitude=0,covered=0) {
    front.step(weather(),dt,seconds);
    const rain=front.rain.value*(1-T.MathUtils.smoothstep(altitude,640,980));
    const fog=front.fog.value*(1-T.MathUtils.smoothstep(altitude,100,460));
    cloud.value=rain+.83*fog;
    const change=times.indexOf(target)-phase.value;
    const speed=Math.max(0,dt)*1.55;
    phase.value+=T.MathUtils.clamp(change,-speed,speed);
    const i=phase.value<1 ? 0:1;
    const a=stops[i],b=stops[i+1],t=phase.value-i;
    const mix=(x:number,y:number)=>T.MathUtils.lerp(x,y,t);
    direction.value.lerpVectors(a.light,b.light,t).normalize();
    haze.value.lerpColors(a.haze,b.haze,t);
    lamps.value=mix(a.lamps,b.lamps);
    fillColor.lerpColors(a.sky,b.sky,t);
    groundColor.lerpColors(a.bounce,b.bounce,t);
    ambient=mix(a.ambient,b.ambient);
    keyColor.lerpColors(a.sun,b.sun,t);
    direct=mix(a.intensity,b.intensity);
    reflection=mix(a.reflection,b.reflection);
    density=mix(a.fog,b.fog);
    const cover=cloud.value;
    if(cover>0) {
      mist.setRGB(.47-.21*rain,.56-.21*rain,.64-.19*rain).multiplyScalar(1-lamps.value*.921);
      haze.value.lerp(mist,Math.min(1,cover*.88+fog*.27));
      fillColor.lerp(mist,.29*cover);
      ambient*=1+.24*cover;
      direct*=1-.86*cover;
      reflection*=1-.47*cover;
      density+=.00215*rain+.0074*fog;
    }
    // The airport and vehicles on the ground stay lit even from above the cloud base.
    lamps.value+=(1-lamps.value)*(.59*front.rain.value+.74*front.fog.value);
    daylight=(1-lamps.value)*(1-covered);
    // Reuse the scene lights for the overhead fixtures below street level.
    // Don't change the city's clock, and blend back through the ramp opening.
    if(covered>0) {
      fillColor.lerp(indoorSky,covered);
      groundColor.lerp(indoorBounce,covered);
      keyColor.lerp(indoorKey,covered);
      ambient=T.MathUtils.lerp(ambient,1.67,covered);
      direct=T.MathUtils.lerp(direct,1.99,covered);
      reflection=T.MathUtils.lerp(reflection,.52,covered);
      density*=1-covered;
    }
  }
  step(timeOfDay(),0);
  function illuminate(scene:T.Scene,fill:T.HemisphereLight,key:T.DirectionalLight,scale=1) {
    fill.color.copy(fillColor);
    fill.groundColor.copy(groundColor);
    fill.intensity=ambient;
    key.color.copy(keyColor);
    key.intensity=direct;
    key.position.copy(key.target.position).addScaledVector(direction.value,22*scale);
    scene.environmentIntensity=reflection;
    if(scene.fog instanceof T.FogExp2) {
      scene.fog.color.copy(haze.value);
      scene.fog.density=density/scale;
    }
  }
  // Keep a paused camera awake until a requested change is visible. Slow
  // pavement drying alone can wait for the next simulation or camera step.
  function transitioning() {
    const condition=weather();
    return phase.value!==times.indexOf(timeOfDay()) ||
      front.rain.value!==Number(condition==="Rain") || front.fog.value!==Number(condition==="Fog");
  }
  function roadLens(camera:T.Camera,scale:number) {
    if(!(camera instanceof T.PerspectiveCamera))return;
    const far=roadVisibility(density,cloud.value)*scale;
    if(camera.far===far)return;
    camera.far=far;
    camera.updateProjectionMatrix();
  }
  // Once the foreground contributes under one part in a thousand, haze
  // covers a static tile. Keep all geometry during clear weather.
  return {sky,step,illuminate,lamps,front,transitioning,roadLens,get daylight(){return daylight;},
    get hazeDepth(){return density>.00051 ? 2.65/density:Infinity;}};
}
export type Lighting=ReturnType<typeof lighting>;

export function skyDome({sky}:Lighting) {
  const material=new SceneShader({
    side:T.BackSide,depthWrite:false,
    uniforms:sky,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        // A short weather range still needs the sky behind the visible ground.
        gl_Position.z=min(gl_Position.z,gl_Position.w);
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform float phase;
      uniform float cloud, seconds;
      uniform vec3 haze;
      uniform vec3 direction;
      float hash(vec2 v) {
        vec3 p=fract(v.xyx*.1031);
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float noise(vec2 p) {
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
          mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main() {
        vec3 d=normalize(ray);
        float dusk=1.-abs(phase-1.);
        float night=max(phase-1.,0.);
        float rise=smoothstep(.0,.5,d.y);
        vec3 upper=mix(vec3(.05,.23,.59),vec3(.108,.101,.31),dusk);
        upper=mix(upper,vec3(.002,.005,.023),night);
        vec3 sky=mix(haze,upper,smoothstep(-.02,.5,d.y));
        sky+=dusk*vec3(.28,.04,.034)*exp(-pow(abs(d.y-.117)*8.,2.));
        float alignment=max(0.,dot(d,direction));
        vec3 disc=mix(vec3(1.,.99,.87),vec3(1.,.53,.16),dusk);
        disc=mix(disc,vec3(.72,.85,1.),night);
        sky+=disc*(pow(alignment,23.)*(.18+dusk*.66)+pow(alignment,440.)*.38)*(1.-night*.81);
        sky+=disc*smoothstep(.99977,.99983,alignment)*(1.+dusk*2.);
        if(d.y>.012) {
          vec2 p=d.xz/d.y*1.8+vec2(.014,.009)*seconds;
          float cover=noise(p)*.54+noise(p*2.2)*.26+noise(p*5.)*.14+noise(p*12.)*.06;
          vec3 vapor=mix(vec3(.97,.98,1.),mix(vec3(1.,.43,.19),vec3(.38,.183,.27),
            smoothstep(.5,.8,cover)),dusk);
          vapor=mix(vapor,vec3(.044,.059,.115),night);
          if(night>0.) {
            vec2 cell=d.xz*211./(d.y+1.);
            float seed=hash(floor(cell));
            float star=1.-smoothstep(.035,.14,length(fract(cell)-.5));
            sky+=vec3(.71,.8,1.)*star*step(.962,seed)*night*rise*(.37+.58*hash(floor(cell)+.23));
          }
          sky=mix(sky,vapor,smoothstep(.56,.76,cover)*smoothstep(.017,.23,d.y));
          vec3 stratus=haze*(1.-rise*(.49-.55*cover));
          sky=mix(sky,stratus,smoothstep(.0,.58,cloud));
        }
        if(d.y<=.012) sky=mix(sky,haze,smoothstep(.0,.58,cloud));
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`,
  });
  return new T.Mesh(new T.SphereGeometry(11000,40,32),material);
}
