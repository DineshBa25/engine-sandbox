import {SceneShader} from "../../../SceneShader";
import * as T from "three";
import {bath} from "./plan";
import {gold,ivory,type Kit} from "../kit";

const waterColor=`
  varying vec2 uvPool;
  varying vec3 viewRay;
  uniform float clock, lamps;
  uniform sampler2D mural;
  float ripple(vec2 p) {
    return .41*sin(p.x*6.16+p.y*3.54+clock*1.36)+.33*cos(p.y*8.4-p.x*2.4+clock*1.82)
      +.16*sin(19.2*p.x+5.7*p.y+clock*2.95)+.1*cos(24.*p.y-clock*1.94);
  }
  void main(){
    vec2 p=(uvPool-.5)*vec2(5.82,14.34);
    vec2 d=vec2(ripple(p),ripple(p.yx*1.41));
    vec3 v=normalize(viewRay);
    vec3 r=reflect(-v,normalize(vec3(.054*d.x,1.,.058*d.y)));
    vec2 tile=(p+.12*d)*7.;
    vec2 m=abs(fract(tile)-.5);
    float grout=smoothstep(.45,.496,max(m.x,m.y));
    vec2 t=3.8*p+d*.932;
    float wave=abs(sin(t.x+t.y*.82+clock*.62)+sin(t.y-t.x*.65+clock*.44));
    float caustics=pow(1.-smoothstep(.03,.61,wave),2.);
    float s=.06*ripple(p*.47)+.06*ripple(p*.24);
    vec3 aqua=mix(vec3(.009,.128,.137),vec3(.022,.569,.619),lamps);
    vec3 water=aqua*(.92+.14*grout+s+.29*caustics);
    float edge=2.91-abs(p.x);
    water+=vec3(.76,1.,.88)*(.13+lamps*.72)*exp(-edge*1.205)*
      (.2+.8*pow(.5+.5*cos(p.y*3.08),6.));
    vec2 c=p+3.525*r.xz/max(.04,r.y);
    float beam=1.-smoothstep(.018,.141,abs(fract(c.y/4.08+.5)-.5)*4.08);
    float ceiling=(1.-smoothstep(2.6,3.6,abs(c.x)))*(1.-smoothstep(7.64,9.,abs(c.y)));
    vec3 reflection=mix(vec3(.112,.152,.163),vec3(.214,.087,.035),ceiling);
    reflection+=ceiling*vec3(1.,.61,.296)*(beam*2.08+.052*sin(c.x*15.));
    vec2 side=p+(3.523-sign(r.x)*p.x)*r.xz/max(abs(r.x),.01);
    float pillar=abs(fract(side.y/4.08+.5)-.5)*4.08;
    reflection+=vec3(1.,.54,.16)*(1.-ceiling)*1.32*(1.-smoothstep(.07,.17,pillar))*(1.-smoothstep(6.,8.65,abs(side.y)));
    // Reflect the actual end-wall mosaic without a second scene render.
    float travel=(p.y+9.599)/max(-r.z,.001);
    vec2 wall=vec2(p.x, .271)+travel*r.xy;
    vec2 uvArt=(wall-vec2(0.,2.122))/vec2(6.368,3.781);
    float mask=(1.-smoothstep(.47,.52,max(abs(uvArt.x),abs(uvArt.y))))*step(.0,-r.z);
    reflection=mix(reflection,texture2D(mural,uvArt+.5).rgb,mask);
    float fresnel=pow(clamp(1.-v.y,0.,1.),3.);
    gl_FragColor=vec4(mix(water,reflection,.103+.587*fresnel),1.);
    #include <colorspace_fragment>
  }
`;

export function plunge({root,b,lit}:Kit,mural:T.Texture){
  const {length:l,width:w,z,surface:y}=bath;
  for(const s of [-1,1]){
    b.box("#1a393b",[s*(l/2+.129),.141,z],.258,.282,w+.581);
    b.box(gold,[s*(l/2+.264),.176,z],.032,.066,w+.578);
    lit.box("#b2fbe6",[s*(l/2+.271),.104,z],.029,.021,w+.599);
    b.box("#16403d",[0,.137,z+s*(w/2+.143)],l+.03,.274,.299);
    for(let j=0;j<30;j++) {
      b.box(j%3 ? "#f0e2c6":"#e6dcc5",[s*(l/2+.125),.297,z+(w+.64)*((j+.5)/30-.5)],.34,.094,(w+.64)/30-.009);
    }
    for(let j=0;j<12;j++)
      b.box("#f0e2c6",[l*((j+.5)/12-.5),.297,z+s*(w/2+.158)],l/12-.008,.094,.314);
    const x=s*.386;
    b.box(gold,[x,.429,6.66],.084,.841,.083);
    b.box(gold,[x,.543,5.71],.078,.623,.071);
    b.add(new T.TorusGeometry(.475,.041,10,26,Math.PI).rotateY(Math.PI/2),gold,[x,.833,6.185]);
    b.add(new T.CylinderGeometry(.093,.128,.066,16),gold,[x,.033,6.66]);
    b.add(new T.CylinderGeometry(.123,.123,.036,16),ivory,[x,.075,6.66]);
  }
  const water=new T.Mesh(new T.PlaneGeometry(l+.018,w+.014).rotateX(-Math.PI/2),new SceneShader({
    uniforms:{clock:{value:0},lamps:{value:1},mural:{value:mural}},
    vertexShader:`varying vec2 uvPool;
    varying vec3 viewRay;
    void main() {
      uvPool=uv;
      viewRay=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:waterColor,
  }));
  water.name="Mineral bath / water";
  water.position.set(0,y,z);
  root.add(water);
  return water.material.uniforms;
}
