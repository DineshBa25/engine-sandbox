import * as T from "three";

type Arc={base:number;start:number;swing:number;inner:number;outer:number};

// All surrounding glazing uses the same material (including cockpit tint),
// but only the windshield (+V) and moonroof (-V) have chart UVs.
export function rainGlass(glass:T.MeshStandardMaterial,pivots:number[],arc:Arc) {
  const drops={value:new T.Vector3(0,0,-1)};
  const parked={value:0};
  glass.customProgramCacheKey=()=>"windshield";
  glass.onBeforeCompile=shader=>{
    shader.uniforms.drops=drops;
    shader.uniforms.parked=parked;
    shader.vertexShader="varying vec2 paneUV;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\npaneUV=uv;");
    shader.fragmentShader=`
      varying vec2 paneUV;
      uniform vec3 drops;
      uniform float parked;
      float sincePass(vec2 p,float pivot) {
        vec2 q=vec2(pivot-p.x,p.y-${arc.base});
        float r=length(q);
        if(r<${arc.inner} || r>${arc.outer} || q.y<=0.) return 1.;
        float angle=(atan(q.y,q.x)-${arc.start})/${arc.swing};
        if(angle<0. || angle>1.) return 1.;
        float outPhase=acos(1.-2.*angle)/6.283185;
        return min(fract(drops.z-outPhase),fract(drops.z+outPhase));
      }
      vec3 beadHash(vec2 q) {
        vec3 a=fract(q.xyx*vec3(.1031,.103,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.xxy+a.yzz)*a.zyx);
      }
      vec2 beads(vec2 xy,float elapsed,float size) {
        vec2 cell=xy*size;
        vec3 seed=beadHash(floor(cell));
        float age=drops.y*(.46+.45*seed.x)+seed.z;
        vec3 spot=beadHash(floor(cell)+floor(age)*.719);
        vec2 p=fract(cell)-.25-spot.xy*.5;
        p.y*=.83;
        float d=length(p);
        float edge=max(.014,.5*length(fwidth(cell)));
        float radius=(.052+.129*spot.z)*smoothstep(0.,.13,fract(age));
        float away=1.-smoothstep(.14,.75,edge);
        float fade=(1.-smoothstep(.79,1.,fract(age)))*smoothstep(.025,.38+seed.y*.51,elapsed);
        float cover=(1.-smoothstep(radius-edge,radius+edge,d))*away*fade;
        float shine=1.-smoothstep(.0,radius*.62+edge,length(p+vec2(.22,-.53)*radius));
        return vec2(cover,shine*cover);
      }
    `+shader.fragmentShader.replace("#include <opaque_fragment>",`
      if(drops.x>.001 && abs(paneUV.y)>.001) {
        vec2 p=(paneUV-vec2(.5,0.))*vec2(1.6,.84);
        float since=drops.z<0. || paneUV.y<0. ? 1.:parked+min(sincePass(p,${pivots[0]}),sincePass(p,${pivots[1]}));
        vec2 film=(beads(p,since,43.)+beads(p,since,94.)*.67)*drops.x;
        outgoingLight=mix(outgoingLight,vec3(.034,.06,.09),min(1.,film.x));
        outgoingLight+=vec3(.74,.88,1.)*film.y*1.6;
        diffuseColor.a=min(1.,diffuseColor.a+film.x*.42);
      }
      #include <opaque_fragment>`);
  };
  return (rain:number,time:number,phase:number,rest:number)=>{
    parked.value=rest;
    drops.value.set(rain,time,phase);
  };
}
