import * as T from "three";
import type {Lighting} from "../lighting";
import type {obstacles} from "../plan";
import type {Lamp} from "./bayLights";
import type {Batch} from "./bayPavement";
import {fieldRise,pickingBoard,windmill,yards} from "./farmGround";
import {arborLight} from "./orchardArbor";

// Keep the light, the bracket and its contact shadow in the same survey
// frame even when the renderer rebases the world around a moving camera.
const {x,z,span}=windmill;
export const millBase=fieldRise(x,z)-.09;
function post(u:number,v:number,dx:number,dz:number){
  const a=yards[0].x+u,b=yards[0].z+v;
  const base=new T.Vector3(a-x,fieldRise(a,b)-.09-millBase,b-z);
  return {base,bulb:base.clone().add(new T.Vector3(dx,2.69,dz))};
}
const picking=post(pickingBoard.x,pickingBoard.z,-.72,0);
export const yardPosts=[post(25.3,-9.25,0,.71),post(35.62,-10.19,-.72,0),post(34.6,-21.93,-.69,0),picking];
const brakeLamp=new T.Vector3(-span,2.023,span+.351);
const fixtures=[brakeLamp,...yardPosts.map(p=>p.bulb)];
const brass="#dbad69",green="#24574b",iron="#2c3836";

// Bell shade, porcelain socket, prismatic globe and wire guard. Record
// only the glass vertices so the cage stays silhouetted against the light.
export function fitLamps(m:Batch,solids:ReturnType<typeof obstacles>,lamp:Lamp){
  for(const {base,bulb} of yardPosts){
    const {x:a,y:h,z:b}=base;
    m.box("#97643c",[a,h+1.435,b],.163,3.07,.163);
    m.box("#bcb7a1",[a,h+.046,b],.3,.24,.3);
    m.box(iron,[a,h+.247,b],.19,.212,.19);
    m.box(green,[a,h+3.002,b],.21,.075,.21);
    m.box(brass,[a,h+.98,b],.172,.082,.172);
    m.span(iron,[a,h+2.931,b],[bulb.x,h+2.931,bulb.z],.069);
    m.span(green,[a,h+2.508,b],[.39*a+.61*bulb.x,h+2.91,.39*b+.61*bulb.z],.05);
    solids.add(x+a,z+b,.2,.2,millBase+h+3.04);
  }
  // The enamel sign faces the returning cars. Keep the metal brackets
  // inside its width and the entire assembly off the gate track.
  const {x:u,z:v,y:ground}=picking.base;
  m.box(green,[u-.116,ground+1.59,v],.083,.834,1.82);
  for(const sign of [-1,1]){
    m.box("#a26939",[u,ground+1.59+.247*sign,v],.187,.12,1.7);
    m.box(brass,[u-.117,ground+1.59+.411*sign,v],.115,.026,1.85);
  }
  m.box(iron,[u-.147,ground+2.043,v],.327,.056,1.93);
  solids.add(x+u-.106,z+v,.34,1.94,millBase+ground+2.08,millBase+ground+1.16);
  m.span(iron,[-span,2.266,span],[-span,2.266,brakeLamp.z],.066);
  m.span(green,[-span,2.039,span],[-span,2.251,span+.18],.036);
  const glass:[number,number][]=[];
  for(const {x:a,y:h,z:b} of fixtures){
    const ring=(y:number,top:number,bottom:number,height:number,tint:string)=>
      m.addOwned(new T.CylinderGeometry(top,bottom,height,12),tint,[a,h+y,b]);
    ring(.196,.05,.084,.106,brass);
    ring(.117,.087,.245,.099,green);
    ring(.067,.249,.249,.02,brass);
    ring(.054,.219,.217,.011,"#fff6d6");
    const first=m.vertices;
    ring(-.029,.098,.079,.158,"#fff1cb");
    glass.push([first,m.vertices]);
    ring(-.112,.095,.071,.031,iron);
    for(let i=0;i<6;i++){
      const u=Math.sin(i*Math.PI/3),v=Math.cos(i*Math.PI/3);
      m.span(iron,[a+.119*u,h+.052,b+.119*v],[a+.087*u,h-.11,b+.087*v],.009);
    }
    lamp(-z-b,x+a,millBase+h,"#ffd391",.91);
  }
  return glass;
}

// Restrict the work to the yard and its own materials. The shield cuts
// off light above the rim, leaving the wheel and surrounding crops dark.
export const yardLights=`
  ${fixtures.map((p,i)=>`const vec3 yardLight${i}=vec3(${p.toArray().map(n=>n.toFixed(4))});`).join("\n")}
  float shadedPool(vec3 d){
    float r=dot(d,d);
    return (1.-smoothstep(.04,.26,d.y))*(1.-smoothstep(12.,52.,r))*5.9/(r+1.1);
  }
  float yardLight(vec3 p){
    return shadedPool(p-yardLight0)+shadedPool(p-yardLight1)+shadedPool(p-yardLight2)
        +shadedPool(p-yardLight3)+shadedPool(p-yardLight4);
  }
`;

export function lightMill(mesh:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>,light:Lighting,
  glass:[number,number][]=[]){
  const mask=new Uint8Array(mesh.geometry.attributes.position.count);
  for(const [from,to] of glass)mask.fill(1,from,to);
  mesh.geometry.setAttribute("globe",new T.Uint8BufferAttribute(mask,1));
  const mat=mesh.material;
  mat.customProgramCacheKey=()=>"orchard-mill-light";
  mat.onBeforeCompile=shader=>{
    shader.uniforms.darkness=light.lamps;
    shader.uniforms.toMill={value:mesh.matrix};
    const varyings="varying vec4 vFixture; varying vec3 vMillNormal;\n";
    shader.vertexShader=varyings+"uniform mat4 toMill; attribute float globe;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>",`#include <begin_vertex>
        vMillNormal=mat3(toMill)*normal;
        vFixture=vec4((toMill*vec4(position,1.)).xyz,globe);`);
    shader.fragmentShader=yardLights+varyings+`
      uniform float darkness;
      float wash(vec3 d,vec3 n){
        return shadedPool(d)*(.19+.87*max(0.,-dot(n,normalize(d))));
      }
    `+shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        vec3 p=vFixture.xyz,n=normalize(vMillNormal);
        float u=p.y*32.;
        float ribs=1.-.18*cos(6.283*u)*(1.-smoothstep(.13,.53,fwidth(u)));
        if(vFixture.w>.5)diffuseColor.rgb*=ribs;
        if(darkness>.001){
          float level=wash(p-yardLight0,n)+wash(p-yardLight1,n)+wash(p-yardLight2,n)
                     +wash(p-yardLight3,n)+wash(p-yardLight4,n);
          vec3 glass=vec3(3.45,2.08,.83)*ribs*vFixture.w;
          totalEmissiveRadiance+=darkness*(glass+diffuseColor.rgb*vec3(.68,.415,.201)*level);
        }`);
  };
}

// The verge is planted in yard coordinates. Bale instances use valley
// coordinates and turn every other roll end for end. Evaluate these
// small surfaces per vertex and keep their existing wind animation.
export function lightCrops(mat:T.MeshLambertMaterial,light:Lighting,part:"straw"|"verge"|"picking",origin?:T.Vector3){
  const prepare=mat.onBeforeCompile;
  const mill=new T.Vector3(x,millBase,z);
  if(part==="verge")mill.sub(new T.Vector3(yards[0].x,yards[0].level,yards[0].z));
  if(origin)mill.sub(origin);
  mat.customProgramCacheKey=()=>"orchard-"+part;
  mat.onBeforeCompile=(shader,renderer)=>{
    prepare.call(mat,shader,renderer);
    shader.uniforms.darkness=light.lamps;
    shader.uniforms.mill={value:mill};
    shader.vertexShader=yardLights+arborLight+`
      uniform float darkness;
      uniform vec3 mill;
      varying float vSpill;
      float litStraw(vec3 d,vec3 n){
        return shadedPool(d)*(.13+.87*max(0.,dot(n,-normalize(d))));
      }
    `+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 p=(instanceMatrix*vec4(position,1.)).xyz-mill;
        vec3 n=mat3(instanceMatrix)*normal;
        vSpill=darkness*(litStraw(p-yardLight2,n)+litStraw(p-yardLight3,n));
      #else
        vSpill=darkness*.63*yardLight(position-mill);
        vec3 yard=position-mill+vec3(${(x-yards[0].x).toFixed(3)},${(millBase-yards[0].level).toFixed(3)},${(z-yards[0].z).toFixed(3)});
        if(darkness>.001 && abs(yard.x-32.)<5.)vSpill+=darkness*.62*trellisLight(yard);
      #endif`);
    shader.fragmentShader="varying float vSpill;\n"+shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.59,.262)*vSpill;`);
  };
}
