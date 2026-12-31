import * as T from "three";
import type {Lighting} from "../lighting";
import {bridge,bridgeRise} from "./farmGround";
import {valleyFunctions} from "./valleyLanes";

export const datum=-.09,lantern={x:27,z:2.86,h:5.52};
export const saddle=datum+bridge.height;

// Road and approaches in bridge coordinates. The last two metres of
// each shoulder fall back to the field beyond the wing rail.
export function approachSlab(){
  const p:number[]=[],indices:number[]=[],uv:number[]=[];
  const {span,run,shoulder}=bridge;
  const end=span+run;
  const steps=[...Array.from({length:run+1},(_,i)=>i-end),
    ...Array.from({length:run+1},(_,i)=>i+span)];
  for(const [i,x] of steps.entries()){
    const n=p.length/3;
    for(const z of [-shoulder-2,-shoulder,shoulder,shoulder+2]){
      p.push(x,datum+(Math.abs(z)>shoulder ? 0:bridgeRise(x)),z);
      uv.push(x,z);
    }
    if(i===0)continue;
    const mid=x===span;
    for(let j=mid ? 1:0;j<(mid ? 2:3);j++){
      const k=n+j;
      indices.push(k-4,k-3,k,k,k-3,k+1);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(p,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// Use the same aggregate and paint pitch as the through road. Stay in
// local space for the paired fixture pools, rain glints and rail shadows.
export function wearingCourse(grit:T.Texture,light:Lighting){
  const surface=new T.MeshStandardMaterial({
    roughnessMap:grit,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  });
  surface.onBeforeCompile=shader=>{
    shader.uniforms.bridgeNight=light.lamps;
    shader.uniforms.film=light.front.wet;
    shader.uniforms.cloud=light.sky.cloud;
    const vary="varying vec3 deckPoint,deckEye;\n";
    shader.vertexShader=vary+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      mat4 deck=modelViewMatrix*instanceMatrix;
      deckPoint=position;
      deckEye=-(deck*vec4(position,1.)).xyz*mat3(deck);
    `);
    shader.fragmentShader=vary+`
      uniform float film,bridgeNight,cloud;
      ${valleyFunctions}
      vec3 beam(vec3 p,vec3 view,float fleck,vec3 tint){
        vec3 ray=vec3(${lantern.x}.,${lantern.h},${lantern.z})-p;
        float falloff=1.-smoothstep(0.,148.,dot(ray,ray));
        vec3 reflected=normalize(ray)*vec3(-1.,1.,-1.);
        float gleam=pow(max(0.,dot(reflected,view)),23.+fleck*21.);
        vec3 tungsten=vec3(1.,.6,.285);
        return tungsten*bridgeNight*falloff*(.98*tint+.32*gleam*film*(.72+fleck));
      }
    `+shader.fragmentShader
      .replace("#include <alphamap_fragment>",`
        vec2 p=deckPoint.xz,q=abs(p);
        float aa=max(.008,.58*fwidth(p.y)),along=max(.007,.51*fwidth(p.x));
        vec3 stone=texture2D(roughnessMap,p*.139).rgb-.5;
        vec4 grain=texture2D(roughnessMap,mat2(.389,-.219,.219,.389)*p)-.5;
        vec3 wear=texture2D(roughnessMap,p*.038).rgb-.5;
        float gravel=dot(stone,vec3(.358,.376,.193))+grain.a*1.12+.24*grain.r;
        float tyre=abs(abs(q.y-1.65+wear.g*.074)-.84);
        float traffic=1.-smoothstep(.05,.56,tyre);
        float turn=smoothstep(30.98,31.12,q.x);
        vec3 seal=mix(vec3(.146,.146,.138),vec3(.114,.111,.101),turn);
        seal*=max(.41,1.+gravel+.27*wear.g-.138*traffic);
        float enamel=clamp(.86+.43*wear.r+.48*grain.b,.29,1.);
        float yellow=lineWear(abs(q.y-.117),aa);
        float white=lineWear(abs(q.y-3.3),aa);
        seal=mix(seal,vec3(.94,.596,.078),yellow*enamel);
        seal=mix(seal,vec3(.79,.789,.693),white*enamel);
        float join=abs(q.x-${bridge.span}.);
        float joint=1.-smoothstep(.062-along,.062+along,join);
        float trim=1.-smoothstep(.128-along,.128+along,join);
        seal=mix(seal,vec3(.294,.28,.252),.68*trim);
        seal*=1.-.82*joint;
        // Concrete gutter and narrow inlet grilles below the rails.
        float edge=q.y-4.-.05*max(q.x-31.,0.);
        float cut=1.-smoothstep(42.,49.,q.x);
        float toe=smoothstep(-.4-aa,-.4+aa,edge)*cut;
        seal=mix(seal,vec3(.33,.302,.257)*(1.+gravel+wear.r*.53),toe);
        float plate=max(abs(edge+.21)-.139,abs(mod(p.x+6.,12.)-6.)-.37);
        float drain=(1.-smoothstep(-aa,aa,plate))*cut;
        float bars=smoothstep(.24,.34,abs(fract(p.x*14.)-.5))*(1.-smoothstep(.02,.064,along));
        seal=mix(seal,vec3(.024+bars*.12),drain);
        float surround=smoothstep(4.6-aa,4.6+aa,q.y);
        seal=mix(seal,vec3(.147,.138,.073)*(1.+gravel+wear.b),surround);
        seal*=1.-.43*cut*smoothstep(-.42,0.,edge);
        // The south rail and its posts shade the gutter at midday.
        float shadow=p.y-3.61;
        float upright=abs(mod(p.x+1.23,3.)-1.5);
        float strip=min(abs(shadow+.031),abs(shadow-.175));
        float ink=min(strip-.048,max(upright-.077,abs(shadow-.13)-.29));
        float sun=(1.-bridgeNight)*(1.-cloud)*(1.-smoothstep(29.9,30.4,q.x));
        seal*=1.-.34*sun*(1.-smoothstep(-aa-.02,aa+.02,ink));
        diffuseColor.rgb=seal*(1.-.24*film);
        vec3 side=vec3(p.x>=0. ? 1.:-1.,1.,p.y>=0. ? 1.:-1.);
        vec3 eye=normalize(deckEye)*side;
        vec3 here=deckPoint*side;
        totalEmissiveRadiance+=beam(here,eye,stone.r,seal)+beam(
          here*vec3(1.,1.,-1.),eye*vec3(1.,1.,-1.),stone.r,seal);
      `)
      .replace("#include <roughnessmap_fragment>",`
        float roughnessFactor=clamp(.82+stone.g*.19-.41*film-.11*traffic-.32*drain,.21,1.);
      `);
  };
  return surface;
}
