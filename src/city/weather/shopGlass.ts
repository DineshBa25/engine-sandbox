import * as T from "three";
import type { WeatherFront } from "./conditions";

// Beads adhere to the pane, not the camera. Both ground-level simulators
// use the same metre spacing regardless of the parent group's scale.
export function shopGlass(glass:T.MeshPhysicalMaterial,front:WeatherFront) {
  glass.customProgramCacheKey=()=>"street-glass";
  glass.onBeforeCompile=shader=>{
    shader.uniforms.rain=front.rain;
    shader.uniforms.seconds=front.clock;
    shader.vertexShader="varying vec2 pane;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      float parentScale=length(modelMatrix[2].xyz);
      pane=abs(normal.x)>.8 ? position.zy:position.xy;
      pane*=vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz))/parentScale;
      #ifdef USE_INSTANCING
        pane*=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
      #endif
    `);
    shader.fragmentShader=`
      varying vec2 pane;
      uniform float rain,seconds;
      vec3 pattern(vec2 p) {
        vec3 h=fract(p.xyx*vec3(.1357,.4181,.3161));
        h+=dot(h,h.yzx+32.33);
        return fract((h.xxy+h.yzz)*h.zyx);
      }
      vec2 droplet(vec2 p, vec2 r) {
        vec2 q=p/r;
        float d=length(q);
        float aa=max(.07,length(fwidth(q))*.45);
        float bead=1.-smoothstep(1.-aa,1.+aa,d);
        float shine=1.-smoothstep(0.,.46+aa,length(q-vec2(.22,-.39)));
        return vec2(bead,shine*bead)*(1.-smoothstep(.75,2.,aa));
      }
      vec2 drizzle(vec2 xy) {
        vec2 tile=xy*vec2(28.,22.);
        vec3 b=pattern(floor(tile));
        float t=fract(seconds*(.11+.25*b.y)+b.x);
        vec2 p=fract(tile)-.22-.56*b.yz;
        p.y+=.061*t;
        vec2 small=droplet(p,(.016+.118*b.z)*vec2(1.,1.11));
        small*=smoothstep(.0,.14,t)*(1.-smoothstep(.85,1.,t));
        vec2 column=xy*vec2(11.,1.88);
        float row=floor(column.x);
        vec3 s=pattern(vec2(row,12.34));
        column.y+=seconds*(.15+.6*s.y)+s.z;
        vec3 k=pattern(floor(column));
        vec2 q=fract(column)-vec2(.28+.44*k.x,.5);
        q.x+=.017*sin(xy.y*52.+s.x*53.);
        vec2 large=droplet(q,vec2(.069,.021));
        float trail=1.-smoothstep(.0,.024+.52*fwidth(column.x),abs(q.x));
        large.x+=.36*trail*smoothstep(.014,.038,q.y)*(1.-smoothstep(.04,.36,q.y));
        return small+large*step(.4,k.z);
      }
    `+shader.fragmentShader.replace("#include <opaque_fragment>",`
      if(rain>.001) {
        vec2 wet=drizzle(pane)*rain;
        outgoingLight=mix(outgoingLight,vec3(.024,.062,.075),min(1.,wet.x));
        outgoingLight+=vec3(.84,1.,1.14)*wet.y*1.48;
        diffuseColor.a=clamp(diffuseColor.a+.33*wet.x,0.,1.);
      }
      #include <opaque_fragment>
    `);
  };
  return glass;
}
