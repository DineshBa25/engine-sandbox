import * as T from "three";

// Both ridged and hipped roofs are instanced unit volumes. Project staggered
// slate courses onto the pitched faces only, not the triangular bargeboards.
export function roofMaterial() {
  const mat=new T.MeshStandardMaterial({roughness:.84});
  mat.onBeforeCompile=shader=>{
    const vary="varying vec3 roofPoint,roofAxis;\n";
    shader.vertexShader=vary+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      roofPoint=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      roofAxis=normal;
    `);
    shader.fragmentShader=vary+shader.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      vec2 run=abs(roofAxis.x)>.1 ? roofPoint.zx:roofPoint.xz;
      vec2 uv=run/vec2(.319,.241);
      float fade=1.-smoothstep(.18,1.,length(fwidth(uv)));
      uv.x+=mod(floor(uv.y),2.)*.5;
      vec2 tile=abs(fract(uv)-.5);
      float grain=fract(sin(dot(floor(uv),vec2(12.41,47.31)))*11331.);
      float joint=smoothstep(.41,.499,tile.y)+.46*smoothstep(.44,.5,tile.x);
      float slope=step(.1,roofAxis.y);
      float siding=smoothstep(.41,.49,abs(fract(roofPoint.y*5.8)-.5));
      diffuseColor.rgb*=1.+fade*mix(-.21*siding,(grain-.5)*.31-.32*joint,slope);
    `);
  };
  return mat;
}
