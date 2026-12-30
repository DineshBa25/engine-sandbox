import * as T from "three";
import {SceneShader} from "../../SceneShader";
import {airportIsland,apronGrid,bay,taxiExits,taxiHalf} from "../../aircraft/gannet";
import type {Lighting} from "../lighting";

// Only one strip can be in reach. Index both by 20 m station so that
// even a head-on camera sends just the nearby lights to the GPU.
const step=20,reach=260,ceiling=40,perRow=128,stations=Math.ceil(bay.length/step);
export function bayReflections(root:T.Group,light:Lighting,optics:string){
  const bins=Array.from({length:2*stations},()=>[] as number[]);
  function add(u:number,v:number,h:number,rgb:T.Color,kind:number,side:number){
    const i=Math.min(stations-1,Math.floor(u/step))+(v>bay.separation/2 ? stations:0);
    bins[i].push(v,h,-u,kind,rgb.r,rgb.g,rgb.b,side);
  }
  function finish(){
    // Two adjacent RGBA texels describe the position and lens of a light.
    const starts=[0];
    for(const bin of bins)starts.push(starts[starts.length-1]+bin.length/8);
    const rows=Math.ceil(starts[bins.length]/perRow);
    const records=new Float32Array(rows*perRow*8);
    bins.forEach((bin,i)=>records.set(bin,starts[i]*8));
    const lights=new T.DataTexture(records,2*perRow,rows,T.RGBAFormat,T.FloatType);
    lights.needsUpdate=true;
    const eye=new T.Vector3(),inverse=new T.Matrix4(),first={value:0};
    const material=new SceneShader({
      transparent:true,depthWrite:false,blending:T.CustomBlending,
      blendSrc:T.OneFactor,blendDst:T.OneMinusSrcColorFactor,
      uniforms:{night:light.lamps,wet:light.front.wet,fog:light.front.fog,
        lights:{value:lights},eye:{value:eye},first},
      vertexShader:optics+vertexShader,fragmentShader,
    });
    material.addEventListener("dispose",()=>lights.dispose());
    const g=new T.InstancedBufferGeometry();
    g.setIndex([0,1,2,2,1,3]);
    g.setAttribute("position",new T.Float32BufferAttribute([0,-1,0,1,-1,0,0,1,0,1,1,0],3));
    g.instanceCount=0;
    const mesh=new T.Mesh(g,material);
    mesh.name="Gannet Bay wet light reflections";
    mesh.raycast=()=>{};
    // The unit quad has no meaningful world-space bounds. Test the
    // actual camera in field coordinates, including detached views.
    mesh.frustumCulled=false;
    mesh.onBeforeRender=(_r,_s,camera)=>{
      g.instanceCount=0;
      if(light.front.wet.value<=0)return;
      eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse.copy(mesh.matrixWorld).invert());
      if(eye.y<=0 || eye.y>=ceiling || eye.z>reach || eye.z<-bay.length-reach)return;
      const south=eye.x>bay.separation/2;
      const v=south ? bay.separation-eye.x:eye.x;
      if(v< -40-reach || v>(south ? bay.parallel+taxiHalf:apronGrid.far)+reach)return;
      const offset=south ? stations:0;
      const start=Math.max(0,Math.floor((-eye.z-reach)/step));
      const end=Math.min(stations,Math.ceil((-eye.z+reach)/step));
      first.value=starts[offset+start];
      g.instanceCount=starts[offset+end]-first.value;
    };
    root.add(mesh);
  }
  return {add,finish};
}

const vertexShader=`
uniform vec3 eye;
uniform sampler2D lights;
uniform int first;
uniform float night,wet,fog;
varying vec3 glow;
varying vec2 patchUV,ground;
void main(){
  int i=first+gl_InstanceID;
  ivec2 uv=ivec2((i%${perRow})*2,i/${perRow});
  vec4 source=texelFetch(lights,uv,0);
  vec4 lens=texelFetch(lights,uv+ivec2(1,0),0);
  vec3 origin=source.xyz,ray=eye-origin;
  float d=length(ray),height=eye.y;
  float kind=source.w;
  float power=lampBeam(kind,lens.w,ray,max(d,1.));
  if(d>=${reach}. || power<=.001 || d<1.){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  // Intersect the eye-to-mirrored-lamp ray with the water film. Rough
  // asphalt spreads the glint along the ray, strongest near that point.
  float distanceXZ=max(.01,length(ray.xz));
  vec2 axis=ray.xz/distanceXZ;
  float mirror=origin.y/(height+origin.y);
  float span=min(.46,2.5/(height+.8));
  float width=clamp(.20+.005*distanceXZ,.22,1.35);
  patchUV=vec2(position.x*1.1-.10,position.y);
  ground=origin.xz+ray.xz*(mirror+span*patchUV.x)
    +vec2(axis.y,-axis.x)*position.y*width;
  power*=wet*mix(.13,.86,night)*(1.-smoothstep(115.,${reach}.,d));
  power*=(1.-smoothstep(15.,${ceiling}.,height))*(1.-fog*smoothstep(200.,1600.,d));
  power*=smoothstep(.5,2.,distanceXZ);
  glow=lampColour(kind,lens.rgb,origin,ray,max(1.,d))*power;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(ground.x,.018,ground.y,1.);
}`;

const edge=bay.width/2;
const fragmentShader=`
varying vec3 glow;
varying vec2 patchUV,ground;
// The same straight spans and circular fillets as bayPavement.pavement.
// Keep spill off the turf and out of the unpaved islands around turns.
bool paved(float u,float v){
  if(u<0. || u>${bay.length}.)return false;
  float d=min(abs(v),abs(v-${bay.separation}.));
  if(d<=${edge+airportIsland.shoulder})return true;
  if(u<45. || u>${bay.length-45}. || v<0. || v>${bay.separation}.)return false;
  if(abs(d-${bay.parallel}.)<=${taxiHalf}.)return true;
  if(u>=${apronGrid.west}. && u<=${apronGrid.east}. && v>=${apronGrid.near}. && v<=${apronGrid.far}.)return true;
  if(d>${bay.parallel}.)return false;
  float w=${taxiHalf}.;
  if(d<${edge+taxiHalf}.){
    float x=${edge+taxiHalf}.-d;
    w+=${taxiHalf}.-sqrt(max(0.,${taxiHalf**2}.-x*x));
  }else if(d>${bay.parallel-bay.radius}.){
    float x=d-${bay.parallel-bay.radius}.;
    w+=${bay.radius-taxiHalf}.-sqrt(max(0.,${(bay.radius-taxiHalf)**2}.-x*x));
  }
  return ${taxiExits.map(u=>"abs(u-"+u+".)<=w").join(" || ")};
}
void main(){
  // Fade surface texture before the ripples become subpixel.
  float grain=1.-smoothstep(.65,3.,max(9.*fwidth(ground.x),5.1*fwidth(ground.y)));
  if(!paved(-ground.y,ground.x))discard;
  float x=patchUV.x,y=patchUV.y;
  float fade=smoothstep(-.1,.01,x)*(1.-smoothstep(.02,.99,x))*exp(-4.8*y*y);
  float ripple=.78+.22*grain*sin(ground.y*5.1+2.*sin(ground.x*9.));
  gl_FragColor=vec4(glow,1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb*=fade*ripple;
}`;
