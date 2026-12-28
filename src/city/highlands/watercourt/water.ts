import {SceneShader} from "../../../SceneShader";
import * as T from "three";
import type {House} from "../houseKit";
import {jets,tub,court} from "./plan";

export function basin(h:House,site:typeof tub) {
  const warm=site===tub;
  const clock={value:0},flow={value:0};
  const material=new SceneShader({
    uniforms:{clock,flow,night:h.lamps,radius:{value:site.radius},target:{value:site.jet}},
    defines:{HOT: warm ? 1:0,SECTOR:(Math.PI*2/jets).toFixed(8)},
    vertexShader:`
      varying vec2 p;
      varying vec3 eye;
      void main(){
        p=position.xz;
        eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec2 p;
      varying vec3 eye;
      uniform float clock,flow,night,radius,target;

      // Fold the basin into eight sectors. Each sector has one nozzle
      // and a single expanding wavefront at the actual impact radius.
      void main(){
        float t=clock;
        float a=sin(13.*p.y+2.1*t+sin(p.x*6.))+cos(17.*p.x+.96*t+p.y*4.);
        float b=sin(28.*p.x-11.*p.y-2.9*t+a)+cos(24.*p.y+7.*p.x+t*1.94);
        vec2 q=p+vec2(a+.51*b,b-.71*a)*(.008+flow*.009);
        float r=length(q);
        float arc=mod(atan(q.y,q.x),SECTOR)-.5*SECTOR;
        float d=length(vec2(cos(arc),sin(arc))*r-vec2(target,0.));
        float ring=sin(56.*d-t*9.5+b*.38)*exp(-d*2.)*flow;
        float sun=sin(35.*q.y+4.*q.x+a+2.12*t)+cos(54.*q.x+28.*q.y-3.2*t);
        float reflection=pow(1.-clamp(normalize(eye).y,0.,1.),3.);
        float edge=radius-r;
        float glare=.37*a+.29*b+1.12*ring+.23*sun;
        #if HOT == 1
          vec3 base=vec3(.032,.42,.437);
          vec3 lamp=vec3(.029,.67,.81);
          float boil=flow*(.29+.71*exp(-abs(r-target)*2.83));
          float froth=exp(-d*4.2)*flow+.33*boil;
        #else
          vec3 base=vec3(.012,.223,.241);
          vec3 lamp=vec3(.18,.48,.34);
          float froth=exp(-7.61*d)*flow;
        #endif
        vec3 col=mix(base,base*.18,night)*(.9+.137*glare+.103*sun);
        col*=.76+.26*smoothstep(.015,.18,edge);
        col+=lamp*exp(-abs(edge-.118)*2.8)*(.19+.74*night)*(.88+.22*glare);
        col+=mix(vec3(.39,.66,.8),vec3(.07,.13,.21),night)*reflection*(.7+.24*a);
        col+=vec3(.024,.21,.22)*smoothstep(.64,.94,ring);
        col+=vec3(.86,1.,.97)*(.36+.52*(1.-night))*smoothstep(1.08,1.79,glare);
        float detail=1.-smoothstep(.005,.028,length(fwidth(q)));
        if(froth>.046){
          float bubbles=sin(121.*q.x+5.*t+3.*b)*sin(92.*q.y-t*4.+sun);
          float foam=clamp(froth*(.66+.34*sun+.32*glare+.64*detail*bubbles)+flow*.24*ring,0.,.94);
          col=mix(col,mix(vec3(.88,1.,.955),vec3(.35,.84,.83),night),foam);
        }
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const water=new T.Mesh(new T.CircleGeometry(site.radius+.009,72).rotateX(-Math.PI/2),material);
  water.position.set(site.x,site.y,site.z);
  water.name=site===court ? "Sculpture court / reflecting basin":"Cedar spa / aerated water";
  h.room.add(water);
  return {clock,flow};
}
