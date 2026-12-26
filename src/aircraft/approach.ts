import * as T from "three";
import { strip } from "./flight";

export const glideAngles=[2.5,2+5/6,3+1/6,3.5];
const rad=Math.PI/180;
export const thresholds=[
  {x:strip.start,approach:1,number:36},
  {x:strip.end,approach:-1,number:18},
] as const;

export function approachLights(world:T.Group,lamps:{value:number}) {
  const optics:T.Matrix4[]=[], cases:T.Matrix4[]=[], colors:T.Color[]=[];
  const params:number[]=[];
  const warm="#fff4d3", red="#ff1720";
  function lens(x:number,y:number,z:number,color:string,r:number,side=0,angle=0,slot=0) {
    optics.push(new T.Matrix4().makeTranslation(x,y,z));
    colors.push(new T.Color(color));
    params.push(r,side,Math.tan(rad*angle),slot);
  }
  for(const s of [-1,1]) {
    for(let x=strip.start-10;x>strip.end;x-=60) {
      lens(x,.3,s*(strip.halfWidth+.4),warm,.15);
      cases.push(new T.Matrix4().makeScale(.21,.22,.21).setPosition(x,.11,s*(strip.halfWidth+.4)));
    }
    for(const exit of [-27,-550]) for(let i=0;i<6;i++)
      lens(exit+s*10,.12,-21-i*5.8,"#289cff",.117);
    for(let x=-12;x>=-576;x-=18) {
      if(s>0 && (Math.abs(x+27)<11 || Math.abs(x+550)<11)) continue;
      lens(x,.11,-82+s*33,"#2796ff",.092);
    }
  }
  for(const {x,approach:s} of thresholds) {
    for(let i=-5;i<=5;i++) {
      lens(x-s,.084,i*2.9,"#23ff9b",.138,s);
      lens(x-s,.084,i*2.9,red,.138,-s);
    }
    // A four-unit PAPI on the pilot's left. Each lens switches from red to
    // white at a different angle; on a 3-degree approach the inner two are red.
    for(const [i,a] of glideAngles.entries()) {
      const u=x-s*300,z=s*(24+9*(3-i));
      cases.push(new T.Matrix4().makeScale(.67,.64,1.36).setPosition(u,.32,z));
      lens(u+s*.36,.48,z,"#fffce2",.35,s,a,3-i);
    }
  }
  // Flush centreline lights: alternating red/white then solid red near
  // the far end. Direction matters when landing on the reciprocal runway.
  for(let x=strip.end+20;x<strip.start;x+=15) for(const {x:start,approach:s} of thresholds) {
    const remaining=strip.start-strip.end-Math.abs(start-x);
    lens(x,.034,0,remaining<300 || (remaining<900 && (x-strip.end-20)%30===0) ? red:warm,.079,s);
  }
  const bases=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color:"#e1aa52"}),cases.length);
  cases.forEach((matrix,i)=>bases.setMatrixAt(i,matrix));
  const geometry=new T.PlaneGeometry();
  geometry.setAttribute("optic",new T.InstancedBufferAttribute(new Float32Array(params),4));
  const viewport=new T.Vector4(), screenHeight={value:1};
  const sources=new T.InstancedMesh(geometry,new T.ShaderMaterial({
    uniforms:{lamps,screenHeight},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    // At approach distances, a lens and its housing can share a depth
    // sample. Keep depth testing against intervening scenery.
    polygonOffset:true,polygonOffsetUnits:-2,
    vertexShader:`
      attribute vec4 optic;
      uniform float lamps;
      uniform float screenHeight;
      varying vec3 tint;
      varying vec2 point;
      varying float power;
      void main(){
        vec4 local=instanceMatrix[3];
        vec4 at=modelViewMatrix*local;
        vec3 toEye=cameraPosition-(modelMatrix*local).xyz;
        bool approach=optic.z>0.;
        float visible=optic.y==0. ? 1.:smoothstep(.82,.96,normalize(toEye).x*optic.y);
        tint=instanceColor;
        if(approach) {
          float slope=toEye.y/max(.01,length(toEye.xz));
          tint=mix(vec3(1.,.004,.001),tint,smoothstep(optic.z-.00036,optic.z+.00036,slope));
        }
        float scale=length(modelMatrix[0].xyz);
        float distanceM=length(toEye)/scale;
        float radius=max(optic.x,distanceM*(approach ? .00156:.00072)*(.2+.8*lamps));
        if(approach) {
          // Far away, adjacent red and white lights can land in one pixel.
          // Anchor the inner lamp. Spread only the distant glow along the
          // bar, keeping the physical cases and transition angles unchanged.
          float metresPerPixel = -2.*at.z / (projectionMatrix[1][1]*screenHeight*scale);
          float extra=max(0.,2.6*metresPerPixel-9.);
          at.xy+=modelViewMatrix[2].xy*optic.y*optic.w*extra;
          radius=max(min(radius,4.),1.25*metresPerPixel);
        }
        at.xy+=position.xy*radius*scale*8.;
        power=visible*(approach ? 1.-smoothstep(2800.,5000.,distanceM)
                               : (1.-smoothstep(750.,3000.,distanceM))*(.24+.76*lamps));
        point=position.xy*4.;
        gl_Position=projectionMatrix*at;
      }`,
    fragmentShader:`
      varying vec3 tint;
      varying vec2 point;
      varying float power;
      void main(){
        float r=dot(point,point);
        float falloff=1.-smoothstep(.08,.27,r)+.23*exp(-1.8*r);
        gl_FragColor=vec4(tint,power*falloff);
        #include <colorspace_fragment>
      }`,
  }),optics.length);
  sources.onBeforeRender=renderer=>{
    renderer.getCurrentViewport(viewport);
    screenHeight.value=Math.max(1,viewport.w/renderer.getPixelRatio());
  };
  optics.forEach((matrix,i)=>{
    sources.setMatrixAt(i,matrix);
    sources.setColorAt(i,colors[i]);
  });
  sources.name="Runway 18/36 lights";
  world.add(sources,bases);
}
