import * as T from "three";
import {registerBeamReceiver} from "../../aircraft/airfieldSurface";
import type {WeatherFront} from "../weather/conditions";
import {seeded} from "../plan";

// Use the same tile at three scales. Fine strokes near the tires,
// clumps of grass, and patches of drier ground seen from the air.
export function groundGrain(){
  const size=256,random=seeded(7523);
  const data=new Uint8Array(size*size*4);
  for(let i=0;i<data.length;i+=4){
    data[i]=random()*256;
    data[i+1]=random()*256;
    data[i+2]=random()*256;
    data[i+3]=255;
  }
  const map=new T.DataTexture(data,size,size);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.anisotropy=4;
  map.needsUpdate=true;
  return map;
}

export function airfieldGrass({material,geometry}:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>,front:WeatherFront){
  // Island coordinates stay fixed as the world moves under the jet.
  // Keep the seawall in this batch, outside the grass treatment.
  const p=geometry.attributes.position;
  const uv=new T.BufferAttribute(new Float32Array(p.count*2),2);
  for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i),-p.getZ(i));
  geometry.setAttribute("uv",uv);
  material.map=groundGrain();
  material.customProgramCacheKey=()=>"airfield-grass";
  material.onBeforeCompile=shader=>{
    shader.uniforms.wet=front.wet;
    shader.fragmentShader="uniform float wet;\n"+shader.fragmentShader.replace("#include <map_fragment>",`
      vec2 field=vMapUv;
      float fiber=texture2D(map,field*vec2(.24,.103)).r-.5;
      float clump=texture2D(map,mat2(.023,.009,-.009,.023)*field).g-.5;
      float soil=texture2D(map,mat2(.00061,.00023,-.00023,.00061)*field).b-.5;
      // Alternating passes along the runway. Fade them before the
      // period falls below a few screen pixels at a grazing angle.
      float cut=field.x*.46+.09*soil;
      float stripe=clamp(5.*sin(cut),-1.,1.)*(1.-smoothstep(.32,2.,fwidth(cut)));
      if(vColor.g>vColor.b*1.2){
        diffuseColor.rgb*=1.+.85*fiber+.45*clump+.17*soil+.055*stripe;
        diffuseColor.rgb*=vec3(1.+.22*soil,1.,1.-.23*soil)*(1.-.24*wet);
      }
    `);
  };
  registerBeamReceiver(material,front);
}
