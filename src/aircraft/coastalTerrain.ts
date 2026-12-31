import * as T from "three";

// Use the same metre-scale vegetation on the ridges around Port Alder
// and on the island chain. Only the island beaches overlap the water.
export function coastalTerrain(shore=false){
  const mat=new T.MeshStandardMaterial({roughness:.98,vertexColors:true,
    polygonOffset:shore,polygonOffsetUnits:-2,polygonOffsetFactor:-1});
  mat.customProgramCacheKey=()=>shore ? "sound-shore":"alder-ridges";
  mat.onBeforeCompile=shader=>{
    const coords="varying vec3 ridge; varying float grade;\n";
    shader.vertexShader=coords+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\nridge=position;grade=1.-normal.y;");
    shader.fragmentShader=coords+`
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
      float broad=patchCover(p*.006);
      float mid=patchCover(p*.029);
      float span=length(fwidth(p));
      float canopy=(patchCover(p*.123)-.5)*(1.-smoothstep(3.,14.,span));
      ${shore ? `diffuseColor.rgb*=.63+.46*(broad+.59*mid)+.62*canopy;`:`
        // The snow line breaks up over ribs, scree and steep faces.
        // Keep this cover fixed to the land when the camera is rebased.
        vec2 q=ridge.xz*mat2(.82,.57,-.57,.82);
        float vein=patchCover(q*vec2(.018,.004)+vec2(broad,.65*mid));
        float chip=patchCover(q*.058+vec2(vein,ridge.y*.026))-.5;
        float grit=(chip+.54*canopy)*(1.-smoothstep(9.,32.,span));
        // Resolve small outcrops from an aircraft as it nears the
        // mountainside. Filter them out before a texel is subpixel.
        float grain=0.;
        if(span<4.) {
          grain=(patchCover(q*.387+vec2(chip,ridge.y*.108))-.5)*(1.-smoothstep(.75,4.,span));
          grit+=grain*.59;
        }
        float height=ridge.y+112.*(broad-.5)+84.*(mid-.5)+66.*grit;
        float rock=smoothstep(395.,470.,height+342.*grade+104.*(vein-.5));
        float snow=smoothstep(481.,526.,height-317.*grade+118.*(vein-.5));
        vec3 fir=diffuseColor.rgb*vec3(.66,.88,.84);
        vec3 glade=vec3(.109,.163,.062);
        vec3 forest=mix(fir,glade,smoothstep(.55,.95,broad+.42*grit+.39*(mid-.5)-grade));
        vec3 stone=mix(vec3(.071,.076,.089),vec3(.386,.344,.276),smoothstep(.18,.83,vein+.42*grit));
        vec3 land=mix(forest,stone,rock);
        land*=max(.3,.44+.49*mid+.48*broad+.57*grit+.63*canopy+.61*grain);
        diffuseColor.rgb=mix(land,vec3(.76,.859,.917)*(.87+.17*mid+.19*grit+.24*grain),snow);
      `}
    `);
    if(!shore){
      // The low layer of haze thins towards the crest on clear days.
      const fog=T.ShaderChunk.fog_fragment.replace(/vFogDepth/g,"(vFogDepth * throughHaze)");
      shader.fragmentShader=shader.fragmentShader.replace("#include <fog_fragment>",`
        #if defined(USE_FOG) && defined(FOG_EXP2)
          float throughHaze=1.-.32*smoothstep(12.,494.,ridge.y)*(1.-smoothstep(.00034,.0006,fogDensity));
        #else
          float throughHaze=1.;
        #endif
        ${fog}`);
    }
  };
  return mat;
}
