import * as T from "three";

// Use the same metre-scale vegetation on the ridges around Port Alder
// and on the island chain. Only the island beaches overlap the water.
export function coastalTerrain(shore=false){
  const mat=new T.MeshStandardMaterial({roughness:.98,vertexColors:true,
    polygonOffset:shore,polygonOffsetUnits:-2,polygonOffsetFactor:-1});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader="varying vec3 ridge;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\nridge=position;");
    shader.fragmentShader=`varying vec3 ridge;
      float cell(vec2 p){
        vec3 n=fract(p.xyx*.1031);
        n+=dot(n,n.yzx+33.33);
        return fract((n.x+n.y)*n.z);
      }
      float patchCover(vec2 p){
        vec2 i=floor(p),f=smoothstep(0.,1.,fract(p));
        return mix(mix(cell(i),cell(i+vec2(1,0)),f.x),
          mix(cell(i+vec2(0,1)),cell(i+1.),f.x),f.y);
      }
    `+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      vec2 p=ridge.xz+ridge.y*vec2(.18,.41);
      float m=patchCover(p*.006)+.59*patchCover(p*.029);
      float canopy=(patchCover(p*.123)-.5)*(1.-smoothstep(3.,14.,length(fwidth(p))));
      diffuseColor.rgb*=.63+.46*m+.62*canopy;
    `);
  };
  return mat;
}
