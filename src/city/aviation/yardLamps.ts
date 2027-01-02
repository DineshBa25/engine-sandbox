import * as T from "three";
import type {Lighting} from "../lighting";
import type {obstacles} from "../plan";
import type {Lamp} from "./bayLights";
import type {Batch} from "./bayPavement";
import {fieldRise,orchardEntry as entry,pickingBoard,windmill,yards} from "./farmGround";
import {picnicShade,picnicLight} from "./picnicVerge";
import {arborLight} from "./orchardArbor";
import {gardenLight} from "./gardenGate";
import {bedLight} from "./porchBorder";
import {harvestLight} from "./harvestLane";
import {fieldCrates,crateHeight,crateFoot,harvestCrates} from "./fieldCrates";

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

// In yard metres. The two hoods cut the light above the glass and
// leave a little bounce beneath the heavy post caps.
export const entranceLight=`
  ${harvestLight}
  float gatePool(vec3 yard){
    vec3 p=vec3(abs(yard.x)-${entry.half},yard.y-${(entry.bulb-.09).toFixed(2)},yard.z+${(yards[0].z-entry.z).toFixed(2)});
    float r=dot(p,p);
    return (1.-smoothstep(-.14,.14,p.y))*(1.-smoothstep(3.,23.,r))*3.5/(1.46+r);
  }
`;

// All the fittings share the tower draw. Reserve glass for the luminous
// globe only, so its guard stays silhouetted against the light.
type Finish=[start:number,end:number,kind:1|2|3];
export function fitLamps(m:Batch,solids:ReturnType<typeof obstacles>,lamp:Lamp){
  const finishes:Finish[]=[];
  for(const {base,bulb} of yardPosts){
    const {x:a,y:h,z:b}=base;
    const first=m.vertices;
    m.box("#97643c",[a,h+1.435,b],.163,3.07,.163);
    finishes.push([first,m.vertices,2]);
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
  harvestCrates(m,u,ground,v,start=>finishes.push([start,m.vertices,3]));
  for(const c of fieldCrates)
    solids.add(x+u+c.u,z+v+c.v,crateFoot.width,crateFoot.depth,millBase+ground+c.count*crateHeight);
  m.span(iron,[-span,2.266,span],[-span,2.266,brakeLamp.z],.066);
  m.span(green,[-span,2.039,span],[-span,2.251,span+.18],.036);
  for(const {x:a,y:h,z:b} of fixtures){
    const ring=(y:number,top:number,bottom:number,height:number,tint:string)=>
      m.addOwned(new T.CylinderGeometry(top,bottom,height,12),tint,[a,h+y,b]);
    ring(.196,.05,.084,.106,brass);
    ring(.117,.087,.245,.099,green);
    ring(.067,.249,.249,.02,brass);
    ring(.054,.219,.217,.011,"#fff6d6");
    const first=m.vertices;
    ring(-.029,.098,.079,.158,"#fff1cb");
    finishes.push([first,m.vertices,1]);
    ring(-.112,.095,.071,.031,iron);
    for(let i=0;i<6;i++){
      const u=Math.sin(i*Math.PI/3),v=Math.cos(i*Math.PI/3);
      m.span(iron,[a+.119*u,h+.052,b+.119*v],[a+.087*u,h-.11,b+.087*v],.009);
    }
    lamp(-z-b,x+a,millBase+h,"#ffd391",.91);
  }
  return finishes;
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
  finishes:Finish[]=[]){
  const mask=new Uint8Array(mesh.geometry.attributes.position.count);
  for(const [from,to,kind] of finishes)mask.fill(kind,from,to);
  mesh.geometry.setAttribute("finishKind",new T.Uint8BufferAttribute(mask,1));
  const mat=mesh.material;
  mat.customProgramCacheKey=()=>"orchard-mill-light";
  mat.onBeforeCompile=shader=>{
    shader.uniforms.darkness=light.lamps;
    shader.uniforms.toMill={value:mesh.matrix};
    const varyings="varying vec4 vFixture; varying vec3 vMillNormal;\n";
    shader.vertexShader=varyings+"uniform mat4 toMill; attribute float finishKind;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>",`#include <begin_vertex>
        vMillNormal=mat3(toMill)*normal;
        vFixture=vec4((toMill*vec4(position,1.)).xyz,finishKind);`);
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
        float bulb=1.-step(.5,abs(vFixture.w-1.));
        if(bulb>.5)diffuseColor.rgb*=ribs;
        if(vFixture.w>1.5){
          // Plane the long slats across the grain of the vertical post.
          // Fade the fibres before they turn into moving lines at range.
          float side=abs(n.x)>.5 ? p.z:p.x;
          vec2 board=vFixture.w>2.5 ? vec2(side,p.y):vec2(p.y,side);
          float line=board.y*51.+.38*sin(17.*board.x+9.*board.y)+.18*sin(board.x*42.);
          float detail=1.-smoothstep(.105,.61,fwidth(line));
          float ring=sin(line*6.283)+.57*sin(line*3.59+board.x*12.);
          float joint=1.-smoothstep(.004,.025,abs(mod(p.y-.044,.094)-.047));
          diffuseColor.rgb*=.91+detail*(.139*ring+.064*sin(line*12.71));
          if(vFixture.w>2.5){
            float level=p.y-(yardLight4.y-2.69);
            diffuseColor.rgb*=.71+.29*smoothstep(.04,.37,level)+.063*joint*detail;
          }
        }
        if(darkness>.001){
          float level=wash(p-yardLight0,n)+wash(p-yardLight1,n)+wash(p-yardLight2,n)
                     +wash(p-yardLight3,n)+wash(p-yardLight4,n);
          vec3 glass=vec3(3.45,2.08,.83)*ribs*bulb;
          totalEmissiveRadiance+=darkness*(glass+diffuseColor.rgb*vec3(.68,.415,.201)*level);
        }`);
  };
}

// The verge is planted in yard coordinates. Bale instances use valley
// coordinates and turn every other roll end for end. Evaluate these
// small surfaces per vertex and keep their existing wind animation.
export function lightCrops(mat:T.MeshLambertMaterial,light:Lighting,part:"straw"|"verge"|"picking"|"garden"|"apple",origin?:T.Vector3){
  const prepare=mat.onBeforeCompile;
  const mill=new T.Vector3(x,millBase,z);
  if(part==="verge")mill.sub(new T.Vector3(yards[0].x,yards[0].level,yards[0].z));
  if(origin)mill.sub(origin);
  // Beds and verge share the foliage program. Bed vertices are already
  // in house metres, even at farms on the other side of the road.
  mat.customProgramCacheKey=()=>"orchard-"+(part==="garden" ? "verge":part);
  mat.onBeforeCompile=(shader,renderer)=>{
    prepare.call(mat,shader,renderer);
    shader.uniforms.darkness=light.lamps;
    shader.uniforms.mill={value:mill};
    shader.uniforms.gardenBed={value:part==="garden"};
    shader.vertexShader=yardLights+arborLight+entranceLight+gardenLight+bedLight+picnicLight+`
      uniform bool gardenBed;
      uniform float darkness;
      uniform vec3 mill;
      varying float vSpill;
      float litStraw(vec3 d,vec3 n){
        return shadedPool(d)*(.13+.87*max(0.,dot(n,-normalize(d))));
      }
    `+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 p=(instanceMatrix*vec4(position,1.)).xyz-mill;
        ${part==="apple" ? `
        vSpill=0.;
        if(darkness>.001){
          vec3 yard=p+vec3(${(x-yards[0].x).toFixed(3)},${(millBase-yards[0].level).toFixed(3)},${(z-yards[0].z).toFixed(3)});
          if(abs(yard.x)<21. && yard.z< -42.){
            vec3 n=normalize(mat3(instanceMatrix)*normal);
            vec3 d=yard-harvestBulb(yard.x);
            float warm=harvestPool(d)*(.32+.76*max(0.,dot(n,-normalize(d))));
            if(inAppleAisle(yard)){
              vec3 a=yard-aisleBulb(yard,0.),b=yard-aisleBulb(yard,1.);
              warm+=aislePool(a)*(.21+.91*max(0.,dot(n,-normalize(a))));
              warm+=aislePool(b)*(.21+.91*max(0.,dot(n,-normalize(b))));
            }
            vSpill=darkness*warm;
          }
        }`:`
        vec3 n=mat3(instanceMatrix)*normal;
        vSpill=darkness*(litStraw(p-yardLight2,n)+litStraw(p-yardLight3,n));`}
      #else
        vSpill=0.;
        if(darkness>.001){
          if(gardenBed){
            if(abs(position.x)<5.6 && abs(position.z-gardenBulb.z)<4.)
              vSpill=darkness*.69*gardenPool(position);
            if(abs(position.z-bedBulb.z)<2.5 && abs(abs(position.x)-bedBulb.x)<2.5)
              vSpill+=darkness*.91*bedPool(position);
          }else{
            vSpill=darkness*.63*yardLight(position-mill);
            vec3 yard=position-mill+vec3(${(x-yards[0].x).toFixed(3)},${(millBase-yards[0].level).toFixed(3)},${(z-yards[0].z).toFixed(3)});
            if(abs(yard.x-32.)<5.)vSpill+=darkness*.62*trellisLight(yard);
            if(yard.x>33. && yard.x<43.){ ${picnicShade} }
            if(yard.z< -90.)vSpill+=darkness*gatePool(yard);
            vSpill+=darkness*.79*aisleSpill(yard);
            if(abs(yard.z+62.)<15. && abs(yard.x)<11.)
              vSpill+=darkness*harvestPool(yard-harvestBulb(yard.x));
          }
        }
      #endif`);
    shader.fragmentShader="varying float vSpill;\n"+shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.59,.262)*vSpill;`);
  };
}
