import {SceneShader} from "../../../SceneShader";
import * as T from "three";

export type Sea={clock:{value:number};dusk:{value:number}};

// Tank coordinates remain local to the annex. Both the static reef and
// moving schools pass through the same shafts and refracted surface light.
export function underwater(uniforms:Sea,kind:"water"|"reef"|"fish"|"ray"|"shark") {
  return new SceneShader({
    uniforms:{...uniforms},
    vertexColors:kind!=="water",side:T.DoubleSide,
    vertexShader:`
      varying vec3 p,n,pigment,ray;
      varying float range;
      uniform float clock;
      void main(){
        vec3 point=position;
        vec3 face=normal;
        #ifdef USE_INSTANCING
          float phase=instanceMatrix[3].x+instanceMatrix[3].z*2.;
          ${kind==="ray" ? `point.y+=sin(phase*.21+clock*2.78+abs(point.z)*2.)*.309*point.z*point.z;`:
            `point.z+=sin(phase*.43+clock*${kind==="shark" ? "4.":"7.4"}+point.x*5.)*max(0.,-point.x)*.27;`}
          point=(instanceMatrix*vec4(point,1.)).xyz;
          face=mat3(instanceMatrix)*face;
        #endif
        p=point;
        n=normalize(face);
        pigment=${kind==="water" ? "vec3(0.)":"color"};
        vec4 view=modelViewMatrix*vec4(p,1.);
        ray=view.xyz*mat3(modelViewMatrix);
        range=length(view.xyz);
        gl_Position=projectionMatrix*view;
      }
    `,
    fragmentShader:`
      varying vec3 p,n,pigment,ray;
      varying float range;
      uniform float clock,dusk;
      void main(){
        ${kind==="water" ? "if(p.x<.26 && abs(p.z)<2.07 && p.y<3.12)discard;":""}
        float t=clock*.39;
        // Project the background onto an eye-relative dome so the corners
        // of the tank don't produce seams that follow the visitor around.
        vec3 dir=normalize(ray);
        vec3 loc=${kind==="water" ? "dir*10.+vec3(0.,1.68,0.)":"p"};
        vec2 a=loc.xz+vec2(.27,-.16)*loc.y;
        float height=smoothstep(-1.72,9.6,loc.y);
        float rays=.47+.27*sin(3.16*a.x+.53*a.y+sin(.78*a.x-t))+.12*cos(6.7*a.y+sin(a.x*3.6+t))+.14*sin(10.4*a.x+2.3*a.y+t);
        vec2 q=a*4.73;
        q+=sin(.73*q.yx+t)+cos(.42*q.yx-t);
        float flow=sin(q.x+.4*t)+sin(q.y+t)+.47*sin(q.y+q.x-t);
        float pattern=1.-smoothstep(.02,.19+fwidth(flow),abs(flow));
        float beam=pow(max(0.,dot(dir,normalize(vec3(.29,1.,-.3)))),12.);
        float shimmer=smoothstep(.38,.92,dir.y)*(.17+.64*pattern);
        vec3 water=mix(vec3(.001,.016,.056),vec3(.003,.344,.476),height);
        water+=vec3(.082,.37,.49)*rays*rays*(height+.063);
        water+=vec3(.41,.84,.97)*(shimmer+beam*(.54+.41*rays));
        water=mix(water,vec3(.002,.015,.062)+height*rays*vec3(.084,.055,.27)+.185*shimmer,dusk);
        ${kind==="water" ? "vec3 rgb=water;":`
          float sun=max(0.,dot(normalize(n),normalize(vec3(-.38,.89,.267))));
          float light=(.31+sun*.93)*(.66+.58*rays+.64*pattern);
          vec3 color=pigment*light*vec3(.84,1.,1.16);
          float vivid=smoothstep(.05,.22,max(max(pigment.r,pigment.g),pigment.b));
          vec3 neon=mix(pigment*vec3(1.32,.6,2.12),pigment.bgr*vec3(.39,1.22,1.74),smoothstep(.09,.62,pigment.g));
          vec3 glow=(.12+vivid)*neon*(.58+.57*sun+.26*rays);
          glow+=vec3(.012,.023,.093)*(.32+.68*sun);
          color=mix(color,glow,dusk);
          float fog=1.-exp(-.062*max(0.,range-2.46));
          vec3 rgb=mix(color,water,fog);
        `}
        gl_FragColor=vec4(rgb,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}
