import * as T from "three";
import {lampBit,lampX,lightRows,panel} from "./readingLights";
import {chairs} from "./seatback";
import {seatRows} from "./shape";

// Evaluate only the nearest bank in aircraft space. The light footprint
// follows the actual upholstery, pocket and tray, including their edges.
// Seats in a different row, the LCD, windows and scenery never receive it.
export function cabinLighting(fabric:T.MeshStandardMaterial){
  const levels=Array.from({length:4},()=>new T.Vector3());
  const dim={value:0},enabled={value:false};
  const lamps=new T.Vector3(...[0,1,2].map(i=>panel.x+lampX(i)));
  const aims=new T.Vector3(chairs[2],chairs[1],chairs[0]);
  const stations=new T.Vector2(...lightRows.map(row=>seatRows[row-1]));
  fabric.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{
      lightBanks:{value:levels},readingOn:enabled,dimCabin:dim,
      lightStations:{value:stations},bulbX:{value:lamps},bookZ:{value:aims},
      bulbYZ:{value:new T.Vector2(panel.y-.019,panel.z+panel.light)},
    });
    shader.vertexShader="varying vec3 cabinPos;\n"+shader.vertexShader.replace(
      "#include <project_vertex>",`
      #ifdef USE_INSTANCING
        cabinPos=(instanceMatrix*vec4(transformed,1.)).xyz;
      #else
        cabinPos=transformed;
      #endif
      #include <project_vertex>`);
    shader.fragmentShader=`
      varying vec3 cabinPos;
      uniform vec3 lightBanks[4],bulbX,bookZ;
      uniform vec2 lightStations,bulbYZ;
      uniform float dimCabin;
      uniform bool readingOn;
      float readingBeam(vec3 p){
        if(!readingOn || p.y<3.24 || p.y>=bulbYZ.x)return 0.;
        bool aft=p.x>0.;
        float x=p.x-(aft ? lightStations.y:lightStations.x);
        if(x<-.48 || x>.2)return 0.;
        int bank=(aft ? 2:0)+(p.z<0. ? 1:0);
        vec3 on=lightBanks[bank];
        if(dot(on,vec3(1.))<.5)return 0.;
        // Reflect the starboard unit about the aircraft centreline.
        if(p.z<0.)on=on.zyx;
        float distanceDown=bulbYZ.x-p.y;
        float t=distanceDown/.84;
        vec3 dx=vec3(x)-mix(bulbX,vec3(-.302),t);
        vec3 dz=vec3(abs(p.z))-mix(vec3(bulbYZ.y),bookZ,t);
        float radius=.026+.276*distanceDown;
        vec3 r2=(dx*dx+dz*dz)/(radius*radius);
        vec3 falloff=1.-smoothstep(vec3(.12),vec3(1.14),r2);
        float shade=smoothstep(-.48,-.425,x)*smoothstep(3.24,3.44,p.y);
        return dot(on,falloff)*shade/(.44+.88*distanceDown*distanceDown);
      }
    `+shader.fragmentShader.replace("#include <opaque_fragment>",`
      float cove=smoothstep(4.44,5.07,cabinPos.y);
      float edge=abs(abs(cabinPos.z)-.604);
      vec3 bounce=vec3(.038,.061,.106)+vec3(.09,.195,.345)*cove/(1.+22.*edge*edge);
      outgoingLight+=diffuseColor.rgb*(dimCabin*bounce
        +readingBeam(cabinPos)*vec3(1.72,1.22,.68));
      #include <opaque_fragment>`);
  };
  let last=-1;
  return (mask:number,night:number)=>{
    dim.value=night;
    if(mask===last)return;
    last=mask;
    enabled.value=mask!==0;
    levels.forEach((level,bank)=>{
      for(let i=0;i<3;i++)level.setComponent(i,Number(!!(mask&lampBit(bank,i))));
    });
  };
}
