import * as T from "three";
import type {House} from "../houseKit";
import {centre,first,bay} from "./plan";

// Mirror the three overhead lanterns in the colour of the planting and
// paving, without three new lights affecting the rest of the city.
export function lanterns(h:House) {
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.75});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.night=h.lamps;
    shader.vertexShader="varying vec3 orchid;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\norchid=position;");
    shader.fragmentShader="uniform float night; varying vec3 orchid;\n"+shader.fragmentShader.replace(
      "#include <color_fragment>",`#include <color_fragment>
        float station=(${first}-orchid.z)/${bay};
        float along=mod(station,2.)-1.;
        float offset=abs(orchid.x-(${centre.toFixed(1)}));
        float aisle=exp(-.51*offset*offset);
        float orchidBed=exp(-2.7*abs(orchid.y-1.36));
        float lamp=(.24+.62*aisle)*exp(-along*along*1.81);
        float shade=1.-.53*exp(-6.*abs(offset-1.072))*exp(-4.*abs(orchid.y));
        diffuseColor.rgb*=shade;
        totalEmissiveRadiance+=vec3(1.,.739,.366)*diffuseColor.rgb*
          (.069+night*(.23+lamp+.412*orchidBed));`);
  };
  return mat;
}
