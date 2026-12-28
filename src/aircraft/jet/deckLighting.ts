import * as T from "three";
import type {Levels} from "./dimmers";

// Light the moving hardware in flight-deck coordinates. A local wash
// cannot brighten the weather, glazing, HUD or instruments behind glass.
// Use the existing material on all the separate, moving control meshes.
export function deckLighting(root:T.Group,metal:T.MeshStandardMaterial){
  const inverse=new T.Matrix4(),wash=new T.Vector3(),panels=new T.Vector3();
  const night={value:0};
  metal.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{deckInverse:{value:inverse},wash:{value:wash},panels:{value:panels}});
    shader.vertexShader="uniform mat4 deckInverse; varying vec3 deckPos,deckNormal;\n"+shader.vertexShader.replace(
      "#include <project_vertex>",`
      vec4 vertex=vec4(transformed,1.);
      vec3 axis=objectNormal;
      #ifdef USE_INSTANCING
        vertex=instanceMatrix*vertex;
        axis=mat3(instanceMatrix)*axis;
      #endif
      mat4 local=deckInverse*modelMatrix;
      deckPos=(local*vertex).xyz;
      deckNormal=mat3(local)*axis;
      #include <project_vertex>`);
    shader.fragmentShader="uniform vec3 wash,panels; varying vec3 deckPos,deckNormal;\n"+shader.fragmentShader.replace(
      "#include <opaque_fragment>",`
      vec3 p=deckPos;
      float side=abs(p.z);
      float front=1.-smoothstep(-15.84,-15.19,p.x);
      float below=1.-smoothstep(3.82,3.96,p.y);
      float face=front*below*smoothstep(3.15,3.71,p.y);
      float mcp=front*smoothstep(3.83,3.92,p.y)*(1.-smoothstep(3.94,4.0,p.y));
      float stand=smoothstep(-15.81,-15.39,p.x)*(1.-smoothstep(.24,.56,side));
      stand*=smoothstep(3.10,3.30,p.y)*(1.-smoothstep(3.5,3.95,p.y));
      float panel=mix(panels.y,panels.x,smoothstep(-.06,.06,p.z));
      vec3 n=normalize(deckNormal)*(gl_FrontFacing ? 1.:-1.);
      float strip=.19+.82*max(0.,dot(n,vec3(.67,.72,-.17)));
      float overhead=.09+.78*max(0.,dot(n,vec3(.28,.925,-.245)));
      float glow=wash.x*(face+.15*below*smoothstep(3.,3.72,p.y))
         +panel*.20*face+wash.y*mcp*(1.-smoothstep(.56,.95,side));
      // The glareshield and overhead fixtures throw different highlights
      // across the cylindrical grips as the lever angle changes.
      glow=glow*strip+stand*(wash.z+.12*panels.z)*overhead;
      outgoingLight+=diffuseColor.rgb*glow*vec3(1.42,1.06,.74);
      #include <opaque_fragment>`);
  };

  // Preserve annunciator colours and the radio frequency windows.
  // Only the engraved lettering receives the warm panel backlight.
  function printed(material:T.MeshBasicMaterial,surface:"efis"|"mcp"|"pedestal"|"plate"|"rightPlate"){
    const id={efis:0,mcp:1,pedestal:2,plate:3,rightPlate:4}[surface];
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{wash:{value:wash},panels:{value:panels},night,surface:{value:id}});
      shader.vertexShader="varying float side;\n"+shader.vertexShader.replace("#include <project_vertex>",
        "side=position.z;\n#include <project_vertex>");
      shader.fragmentShader="uniform vec3 wash,panels; uniform float night,surface; varying float side;\n"+shader.fragmentShader.replace(
        "#include <map_fragment>",`
        #include <map_fragment>
        vec3 ink=diffuseColor.rgb;
        bool efis=surface<.5;
        bool pedestal=surface>1.5 && surface<2.5;
        if((!efis || vMapUv.y>.25) && !(pedestal && ink.r>.5 && ink.b<.27)){
          float power=pedestal ? panels.z:(side<0. || surface>3.5 ? panels.y:panels.x);
          float lit=pedestal ? wash.z:(surface<1.5 ? wash.y:wash.x);
          float printMask=smoothstep(.12,.66,min(ink.g,ink.r));
          float weight=night*(1.-.22*lit);
          vec3 paint=vec3(.13,.17,.28)+vec3(1.,.72,.49)*lit;
          vec3 legend=vec3(.12,.14,.17)+power*vec3(1.54,1.1,.58);
          diffuseColor.rgb=ink*mix(vec3(1.),mix(paint,legend,printMask),weight);
        }`);
    };
    return material;
  }

  function update(l:Levels,dark:number){
    root.updateWorldMatrix(true,false);
    inverse.copy(root.matrixWorld).invert();
    wash.set(l.background,l.afds,l.flood).multiplyScalar((.28+.98*dark)/100);
    panels.set(l.main,l.rightMain,l.pedestal).multiplyScalar(.01);
    night.value=dark;
  }
  return {printed,update};
}
export type DeckPrinting=ReturnType<typeof deckLighting>["printed"];
