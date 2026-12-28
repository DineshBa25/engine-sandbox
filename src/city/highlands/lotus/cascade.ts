import {SceneShader} from "../../../SceneShader";
import * as T from "three";
import type {House} from "../houseKit";
import {pond,spill} from "./plan";

export function cascade(h:House,clock:T.IUniform<number>,festival:T.IUniform<number>) {
  const {surface,left,right,near,far}=pond;
  const {x,z,y,width,end}=spill;
  const uniforms={clock,festival,night:h.lamps};
  const water=new T.Mesh(new T.PlaneGeometry(right-left,far-near).rotateX(-Math.PI/2),new SceneShader({
    uniforms,
    vertexShader:`
      varying vec2 p;
      void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec2 p;
      uniform float clock,festival,night;
      void main(){
        float t=clock;
        float bands=sin(19.*p.y+cos(p.x*2.+t*.83)+t*1.86)+.5*sin(38.*p.y+sin(3.*p.x-t*1.08)+t*3.7);
        vec2 q=p+vec2(.062*bands,.025*sin(22.*p.x+t)+.022*bands);
        float n=sin(22.*q.y+2.*q.x+t)+.72*cos(27.*q.y-8.*q.x-t*.76);
        float wake=length(vec2(max(0.,abs(q.x)-1.18),q.y-1.78));
        float foam=exp(-wake*4.8);
        float glint=pow(max(0.,n*.57),6.);
        float arch=1.-smoothstep(.68,1.362,abs(q.y-.074));
        vec3 base=mix(vec3(.014,.19,.172),vec3(.003,.029,.067),night);
        vec3 col=base*(.84+.116*bands+.13*n)+vec3(.09,.36,.38)*glint;
        col*=1.-.69*arch;
        float chop=1.+.28*cos(wake*35.-t*5.5)+.21*bands;
        col+=vec3(.34,.83,.851)*chop*foam;
        for(int i=-1;i<=1;i++){
          float d=length(vec2(q.x-2.85*float(i),abs(q.y-.074)-1.33));
          col+=vec3(1.,.61,.12)*.27*exp(-3.64*d)*(1.+bands*.57);
        }
        float stripe=abs(fract(q.x*.827+.5)-.5);
        col+=vec3(1.,.41,.064)*festival*exp(-stripe*8.-abs(q.y+1.86)*1.82)*(.53+.34*bands);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));
  water.position.set((left+right)*.5,surface,(near+far)*.5);
  water.name="Lotus garden / rippling basin";
  const sheet=new T.PlaneGeometry(width,1,32,22);
  const pos=sheet.getAttribute("position");
  for(let i=0;i<pos.count;i++){
    const s=.5-pos.getY(i);
    pos.setXYZ(i,pos.getX(i)*(1+.052*s),y-s*s*(y-surface+.043),z-.381+(end-z+.381)*s);
  }
  const falls=new T.Mesh(sheet,new SceneShader({
    uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec2 v;
      uniform float clock,night;
      void main(){
        float h=1.-v.y,t=clock;
        float x=v.x+.006*h*sin(t*5.1+16.*h+sin(27.*v.x));
        float strand=.45+.29*sin(x*168.+2.7*sin(x*68.+.88*t))+.21*cos(x*539.+t*1.4);
        float eddy=h*12.-13.*t+.9*sin(32.*x)+.46*cos(135.*x);
        float spray=.23*sin(eddy*2.)+.29*sin(eddy*1.31+11.*x)+.38;
        float foam=smoothstep(.71,1.,h);
        float body=.082+.6*strand+.27*spray+.58*foam;
        vec3 col=mix(vec3(.067,.34,.351),vec3(.61,1.,.939),body);
        col+=vec3(.84,.66,.34)*exp(-h*12.);
        col*=1.-.297*night;
        gl_FragColor=vec4(col,clamp(.19+.56*body,.24,.94));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));
  falls.name="Lotus garden / silver falls";
  falls.position.x=x;
  h.room.add(water,falls);
}
