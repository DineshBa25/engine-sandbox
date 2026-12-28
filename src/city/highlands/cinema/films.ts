import {SceneShader} from "../../../SceneShader";
import * as T from "three";
import type {House} from "../houseKit";

// The three reels share the projector surface and playback clock.
const sunset=`
vec3 sunset(vec2 p){
  float t=time*.17;
  vec2 sun=vec2(.625+.103*sin(t*.39),.466+.156*cos(t*.43));
  float water=step(p.y,.257);
  vec2 uv=p;
  float wave=sin(318.*p.y+4.*t+sin(p.x*28.+t))*sin(p.x*85.-t);
  uv.y=mix(p.y,.514-p.y+wave*.024,water);
  float d=length((uv-sun)*vec2(2.35,1.));
  vec3 c=mix(vec3(1.,.389,.109),vec3(.077,.082,.216),smoothstep(.35,1.03,uv.y));
  float mist=sin(24.*uv.y+ridge(uv.x*4.+.117*t)+.328*ridge(uv.x*9.-t*.068));
  c+=vec3(.29,.074,.031)*smoothstep(.5,1.,mist);
  c+=vec3(.46,.313,.171)*exp(-5.13*d);
  if(d<.124)c=vec3(1.,.942,.632);
  for(int i=0;i<5;i++) {
    float layer=float(i),u=uv.x*11.+t*.367*(1.+layer);
    float line=.487-.046*layer+(.103-.013*layer)*ridge(u+layer*2.);
    if(uv.y<line)c=vec3(.419,.096,.125)*pow(.387,layer)+vec3(.012,.018,.042);
  }
  if(water>.5){
    c*=vec3(.66,.697,.92);
    c+=vec3(.981,.433,.119)*smoothstep(.21,.98,wave)*exp(-23.*abs(p.x-sun.x));
    c+=.035*(.53+.47*wave);
  }
  for(int i=0;i<7;i++) {
    float f=float(i),a=fract(.12+.011*f+t*.078);
    vec2 v=p-vec2(a,.684+.047*sin(2.*f+t*.76)+.018*f);
    if(abs(v.x)<.011 && abs(v.y-abs(v.x)*sin(t*17.+f)*1.04)<.003)c*=.073;
  }
  return c;
}
`;

const polar=`
vec3 polar(vec2 p){
  vec2 uv=p;
  float sea=step(p.y,.277);
  float ripple=sin(794.*p.y+time*1.2+2.8*ridge(11.*p.x+time*.23))*sin(427.*p.y-time*.4);
  uv.y=mix(p.y,.554-p.y+ripple*.024,sea);
  vec3 sky=mix(vec3(.004,.006,.034),vec3(.08,.164,.285),exp(-4.31*abs(uv.y-.341)));
  sky+=stars(uv*1.18,28.);
  for(int i=0;i<4;i++){
    float j=float(i);
    float a=uv.x*5.4+j*.57+time*.124;
    float ribbon=.62+.113*sin(a)+.06*cos(2.31*a+time*.12)-j*.043;
    float h=uv.y-ribbon;
    float rays=.58+.18*sin(a*56.)+.19*sin(a*29.+j)+.14*cos(a*78.);
    float light=exp(-abs(h)*(h<0.?71.:10.))*rays;
    sky+=mix(vec3(.013,.59,.362),vec3(.357,.069,.67),smoothstep(-.042,.157,h))*light;
  }
  float disc=length((uv-vec2(.784,.645))*vec2(2.35,1.));
  sky+=vec3(.22,.27,.34)*exp(-11.*disc);
  if(disc<.055)sky=vec3(.88,.964,1.);
  for(int i=0;i<4;i++){
    float j=float(i);
    float u=uv.x*13.+time*.052*(1.+j)+j*1.816;
    float crest=.395+.051*ridge(u)-.031*j+.071*abs(uv.x-.5);
    if(uv.y<crest){
      vec3 cliff=mix(vec3(.067,.127,.213),vec3(.002,.008,.019),j*.33);
      float snow=step(crest-.028-.023*sin(u*3.1+uv.y*12.),uv.y);
      sky=cliff+vec3(.39,.526,.673)*snow*max(0.,.923-j*.413)*(.6+.4*sin(u*6.7+6.*uv.y));
    }
  }
  if(sea>0.){
    sky*=vec3(.55,.79,.84);
    sky+=vec3(.14,.21,.31)*smoothstep(.38,.86,ripple)*exp(-17.*abs(uv.x-.784));
    sky+=.033*(1.+ripple);
  }
  vec2 s=(p-vec2(.5+.32*sin(time*.075-.94),.236+.003*sin(time)))*vec2(2.35,1.);
  if((s.y>0. && s.y<.014 && abs(s.x)<.039+s.y) ||
    (s.y>.021 && s.y<.139 && s.x<0. && s.x>(s.y-.139)*.411) ||
    (abs(s.x)<.002 && s.y>.012 && s.y<.155))sky=vec3(.003,.006,.014);
  sky+=vec3(1.,.399,.09)*exp(-178.*length(s-vec2(0.,.155)));
  return sky;
}
`;

const orbit=`
vec3 orbit(vec2 p){
  float t=time*.11;
  vec2 uv=(p-.5)*vec2(2.35,1.);
  vec2 drift=p+vec2(.06*t,.01*sin(t));
  float gas=ridge(4.*drift.x+2.6*drift.y+.44*sin(t*.5))+.47*ridge(8.*drift.y+drift.x);
  vec3 c=mix(vec3(.002,.003,.021),vec3(.232,.043,.116),pow(.5+.5*sin(gas*.91),4.));
  c+=vec3(.029,.055,.14)*exp(-abs(uv.y+.27*uv.x)*4.);
  c+=stars(drift,39.)+stars(drift*.59+1.04,52.);
  vec2 v=uv-vec2(.144+.189*sin(t*.42),.026*cos(t*.63));
  v=mat2(.951,-.309,.309,.951)*v;
  float r=.344,d=length(v),rings=length(v*vec2(1.,4.4));
  vec3 sun=normalize(vec3(-1.,.54,.14));
  c+=vec3(.51,.227,.053)*exp(-abs(d-r)*23.)*smoothstep(.03,.43,.3-v.x);
  if(d<r){
    vec3 n=vec3(v,sqrt(max(0.,r*r-d*d)))/r;
    float u=atan(n.x,n.z)+t*.21;
    float bands=n.y+.018*ridge(u*2.+13.*n.y);
    vec3 ochre=mix(vec3(.462,.146,.072),vec3(1.,.72,.437),.5+.46*sin(bands*27.));
    ochre+=.063*ridge(bands*46.+.13*ridge(6.*u));
    c=ochre*(.069+max(0.,dot(n,sun)));
    c+=vec3(.196,.527,.8)*pow(1.-n.z,4.);
  }
  if((v.y<0. || d>=r) && rings>.454 && rings<.843 && abs(rings-.694)>.014){
    float band=.54+.24*sin(179.*rings)+.12*sin(rings*394.);
    float lit=1.-smoothstep(.02,.39,v.x)*smoothstep(-.289,0.,v.y);
    c=mix(c,vec3(.961,.655,.36)*(.178+.862*lit),band);
  }
  vec2 moon=uv-vec2(-.743+.069*cos(t*.53),.223+.139*sin(t*.597));
  if(length(moon)<.089){
    vec3 n=vec3(moon,sqrt(max(0.,.089*.089-dot(moon,moon))))/.089;
    c=vec3(.512,.7,.869)*(.04+max(0.,dot(n,sun)))*(.84+.13*ridge(16.*n.y+8.*n.x));
  }
  return c;
}
`;

export function projection(h:House) {
  const screen=new T.Mesh(new T.PlaneGeometry(6.68,2.84),new SceneShader({
    uniforms:{time:{value:0},reel:{value:0}},
    vertexShader:`varying vec2 p;
      void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
      uniform float time;
      uniform int reel;
      float ridge(float u) {
        return sin(u)+.374*cos(3.76*u)+.21*sin(7.194*u)+.07*sin(u*23.);
      }
      float hash(vec2 v){return fract(sin(dot(v,vec2(12.43,47.31)))*4572.832);}
      vec3 stars(vec2 uv,float res) {
        vec2 v=uv*vec2(2.35,1.)*res;
        float id=hash(floor(v));
        float d=length(fract(v)-.24-.51*vec2(hash(floor(v)+.66),hash(floor(v)-.12)));
        float pulse=.76+.24*sin(id*69.+time*1.3);
        return vec3(.66,.791,1.)*pulse*pow(id,6.)*exp(-26.*d);
      }
      ${sunset}
      ${polar}
      ${orbit}
      void main() {
        vec3 c=reel==1 ? polar(p):reel==2 ? orbit(p):sunset(p);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  }));
  screen.name="Theatre / projection";screen.position.set(4,2.096,-14.563);
  h.room.add(screen);
  return screen;
}
