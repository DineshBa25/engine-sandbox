import * as T from "three";
import {seeded} from "../../city/plan";
import {cityQuality} from "../../city/quality";
import type {Circuit} from "./circuit";
import {exhaustStream} from "./exhaust";
import {inboard} from "./fan";
import {nozzleStation} from "./pylon";

// Two components of the gradient of a tiled density field. Flowing
// across a gradient bends light from the background (NASA 20180002139).
// No emissive or translucent colour is added to the exhaust.
function gradients(){
  const rng=seeded(94871),n=64;
  const density=Float32Array.from({length:n*n},rng);
  const at=(x:number,y:number)=>density[((y+n)%n)*n+(x+n)%n];
  const data=new Uint8Array(n*n*2);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=2*(j*n+i);
    data[k]=128+127*(at(i+1,j)-at(i-1,j));
    data[k+1]=128+127*(at(i,j+1)-at(i,j-1));
  }
  const texture=new T.DataTexture(data,n,n,T.RGFormat);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.generateMipmaps=true;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.magFilter=T.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}

// Draw the far side of each expanding stream, including the caps. In
// an aft inspection the camera can actually sit inside the hot air.
const vertexShader=`
  #include <common>
  #include <logdepthbuf_pars_vertex>
  attribute vec3 observer;
  attribute vec3 plume;
  varying vec3 jet,ray,stream;
  void main(){
    stream=plume;
    float x=position.x*plume.x;
    jet=vec3(x,position.yz*(.8+.104*x));
    ray=observer-jet;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(jet,1.);
    #include <logdepthbuf_vertex>
  }`;

const fragmentShader=`
  #include <logdepthbuf_pars_fragment>
  uniform sampler2D background,eddies;
  uniform vec2 origin,extent;
  uniform float clock,scale;
  varying vec3 jet,ray,stream;
  void main(){
    // Intersect the ray back to the eye with the cone and both caps.
    // Test depth near the entry, so the cowl and wing occlude the flow.
    float reach=length(ray);
    vec3 d=ray/max(.001,reach);
    float r=.8+.104*jet.x;
    float k=.104*d.x;
    float a=dot(d.yz,d.yz)-k*k;
    float b=dot(jet.yz,d.yz)-r*k;
    float c=min(0.,dot(jet.yz,jet.yz)-r*r);
    float root=sqrt(max(0.,b*b-a*c));
    float path=reach;
    if(b<0. && a>.00001)path=min(path,(root-b)/a);
    else if(b+root>.00001)path=min(path,-c/(root+b));
    if(d.x>.00001)path=min(path,(stream.x-jet.x)/d.x);
    if(d.x<-.00001)path=min(path,-jet.x/d.x);
    if(path<.005)discard;
    #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
      float entry=(vFragDepth-1.)*(1.-.97*path/reach);
      gl_FragDepth=log2(1.+max(.01,entry))*logDepthBufFC*.5;
    #endif
    vec3 p=jet+.5*path*d;
    float radial=length(p.yz)/(.8+.104*p.x);
    float envelope=(1.-smoothstep(.38,.97,radial))*(1.-smoothstep(.18,1.,p.x/stream.x));
    // The annular flow is still thin alongside the solid exhaust plug.
    envelope*=smoothstep(0.,.34,p.x)*(.43+.57*smoothstep(.24,1.82,p.x))*min(1.,path*.83);
    // Advect two different bands of eddies along the local shaft.
    // Include both cross axes so the pattern remains visible end-on.
    vec2 uv=vec2(p.x+.77*p.z,p.y-.35*p.z)+stream.z;
    vec2 big=texture2D(eddies,.058*uv-vec2(.31,.039)*clock).rg-.5;
    vec2 fine=texture2D(eddies,.143*vec2(p.x+p.y,p.z-.42*p.y)+.026*big
      -vec2(.97,-.093)*clock+stream.z).gr-.5;
    vec2 bend=(big+.57*fine)*envelope*stream.y*scale;
    vec2 pixel=clamp(gl_FragCoord.xy-origin+bend,vec2(.5),extent-.5);
    gl_FragColor=texture2D(background,pixel/extent);
  }`;

// Copy the visible part of the exhausts once, after opaque lighting
// and before spray, cabin glass and rain. Quantize the allocation to
// avoid recreating a texture on every small camera or wing movement.
export function heatHaze(root:T.Group,pylons:{mount:T.Group}[]){
  const geometry=new T.CylinderGeometry(1,1,1,16).rotateZ(-Math.PI/2).translate(.5,0,0);
  const observer=new T.InstancedBufferAttribute(new Float32Array(pylons.length*3),3);
  const plume=new T.InstancedBufferAttribute(new Float32Array(pylons.length*3),3);
  geometry.setAttribute("observer",observer).setAttribute("plume",plume);
  const origin=new T.Vector2(),extent=new T.Vector2(),eddies=gradients();
  const background=new T.Uniform<T.FramebufferTexture|null>(null);
  const scale=new T.Uniform(1),clock=new T.Uniform(0);
  const material=new T.ShaderMaterial({
    uniforms:{background,scale,clock,origin:{value:origin},extent:{value:extent},eddies:{value:eddies}},
    transparent:true,blending:T.NoBlending,depthWrite:false,side:T.BackSide,toneMapped:false,
    vertexShader,fragmentShader,
  });
  const mesh=new T.InstancedMesh(geometry,material,pylons.length);
  mesh.name="Core exhaust refraction";
  mesh.frustumCulled=false;
  mesh.visible=false;
  mesh.renderOrder=-90;
  root.add(mesh);
  mesh.onBeforeRender=renderer=>{
    if(!background.value || extent.x!==background.value.image.width || extent.y!==background.value.image.height){
      background.value?.dispose();
      const map=background.value=new T.FramebufferTexture(extent.x,extent.y);
      map.magFilter=map.minFilter=T.LinearFilter;
    }
    renderer.copyFramebufferToTexture(background.value,origin);
  };
  material.addEventListener("dispose",()=>{background.value?.dispose();eddies.dispose();});
  const view=new T.Matrix4(),transform=new T.Matrix4(),clip=new T.Matrix4(),inverse=new T.Matrix4();
  const nozzle=new T.Matrix4().makeTranslation(nozzleStation,0,0);
  const eye=new T.Vector3(),corner=new T.Vector4();
  function capacity(pixels:number,prior:number,limit:number){
    return Math.min(limit,prior>=pixels && prior-pixels<256 ? prior:128*Math.ceil(pixels/128));
  }
  return (s:Circuit,camera:T.PerspectiveCamera,canvas:HTMLCanvasElement,enabled:boolean)=>{
    mesh.visible=false;
    if(!enabled || cityQuality()==="Performance" || !s.cores.some(c=>c.n3>0 && c.egt>16))return;
    const {width,height}=canvas;
    camera.updateMatrixWorld();
    root.updateWorldMatrix(true,false);
    view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(root.matrixWorld);
    let left=1,right=-1,bottom=1,top=-1;
    mesh.count=0;
    for(let i=0;i<pylons.length;i++){
      const reverse=inboard(i) ? s.controls.reversers:0;
      const {heat,mixed}=exhaustStream(s.cores[i],s.n1[i],reverse,s.airspeed);
      if(heat<.009)continue;
      const mount=pylons[i].mount;
      mount.updateMatrix();
      transform.multiplyMatrices(mount.matrix,nozzle);
      inverse.multiplyMatrices(root.matrixWorld,transform).invert();
      eye.copy(camera.position).applyMatrix4(inverse);
      // Fade near the intake axis where the case hides the nozzle.
      const side=eye.x>=0 ? 1:T.MathUtils.smoothstep(Math.hypot(eye.y,eye.z)/-eye.x,.14,.36);
      const pixels=height*camera.projectionMatrix.elements[5]/Math.max(1,eye.length());
      const strength=heat*(.55+.45*mixed)*side*T.MathUtils.smoothstep(pixels,5,29);
      if(strength<.008)continue;
      const length=6+9*heat+8*mixed;
      clip.multiplyMatrices(view,transform);
      let x0=1,x1=-1,y0=1,y1=-1,front=false;
      for(let end=0;end<2;end++){
        const x=length*end;
        const r=.8+.104*x;
        for(let k=0;k<4;k++){
          corner.set(x,k&1 ? r:-r,k&2 ? r:-r,1).applyMatrix4(clip);
          front ||= corner.w>camera.near;
          const w=Math.max(.00001,corner.w);
          x0=Math.min(x0,corner.x/w);x1=Math.max(x1,corner.x/w);
          y0=Math.min(y0,corner.y/w);y1=Math.max(y1,corner.y/w);
        }
      }
      x0=Math.max(-1,x0);x1=Math.min(1,x1);
      y0=Math.max(-1,y0);y1=Math.min(1,y1);
      if(!front || x0>=x1 || y0>=y1)continue;
      left=Math.min(left,x0);right=Math.max(right,x1);
      bottom=Math.min(bottom,y0);top=Math.max(top,y1);
      observer.setXYZ(mesh.count,eye.x,eye.y,eye.z);
      // Cap the shift relative to the projected nozzle, especially
      // when a tall viewport widens the vertical field of view.
      plume.setXYZ(mesh.count,length,strength*Math.min(1,pixels/85),i*.697);
      mesh.setMatrixAt(mesh.count++,transform);
    }
    if(!mesh.count)return;
    scale.value=Math.min(16,width*.011,height*.017);
    const margin=Math.ceil(scale.value)+1;
    const x=Math.floor((left+1)*width/2)-margin,y=Math.floor((bottom+1)*height/2)-margin;
    extent.set(capacity(Math.ceil((right+1)*width/2)+margin-x,extent.x,width),
      capacity(Math.ceil((top+1)*height/2)+margin-y,extent.y,height));
    origin.set(T.MathUtils.clamp(x,0,width-extent.x),T.MathUtils.clamp(y,0,height-extent.y));
    clock.value=s.elapsed;
    mesh.visible=observer.needsUpdate=plume.needsUpdate=mesh.instanceMatrix.needsUpdate=true;
  };
}
