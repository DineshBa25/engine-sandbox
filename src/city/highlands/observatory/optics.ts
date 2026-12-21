// An eyepiece render in angular coordinates. The ring plane intersects
// the same rays as the globe, so it can pass behind it and cast shadows.
export const optics=`
uniform vec2 drift;
uniform float aspect;
uniform float power;
uniform float seconds;
uniform float target;
varying vec2 point;

float hash(vec2 p){
  vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float noise(vec2 p){
  vec2 a=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),
    mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
}
float turbulence(vec2 uv){
  float s=0.;
  for(int i=0;i<5;i++){
    s+=exp2(-float(i)-1.)*noise(uv);
    uv=mat2(1.73,1.04,-1.04,1.73)*uv;
  }
  return s;
}
mat2 rotate(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}

vec3 stars(vec2 p){
  vec3 sky=vec3(.018,.035,.072);
  for(int i=0;i<3;i++){
    float scale=23.+14.*float(i);
    vec2 id=floor(p*scale);
    vec2 offs=vec2(hash(123.+id),hash(id*7.))*.72+.14;
    float lum=pow(hash(id),14.);
    float r=length(fract(p*scale)-offs);
    float sparkle=.87+.13*sin(seconds*2.5+lum*184.);
    float falloff=exp(-r*r*(2500.-lum*1700.)/power);
    vec3 tint=mix(vec3(1.,.78,.57),vec3(.61,.84,1.),hash(id+14.));
    sky+=tint*lum*sparkle*(falloff+exp(-r*16.)*.45);
  }
  return sky;
}

float ringBand(float r){
  float opacity=smoothstep(1.195,1.26,r)*(1.-smoothstep(2.232,2.251,r));
  opacity*=1.-.91*smoothstep(1.936,1.95,r)*(1.-smoothstep(2.002,2.016,r));
  opacity*=.41+.48*smoothstep(1.432,1.528,r)-.18*smoothstep(2.005,2.021,r);
  opacity*=1.-.83*exp(-pow(abs(r-2.191)*134.,2.));
  float detail=smoothstep(1.,2.,power);
  return opacity*(.949+.044*detail*cos(r*266.)+.063*sin(r*64.)+.077*cos(r*112.));
}

vec3 saturn(vec2 p,vec3 background){
  const vec3 ring=vec3(0.,.93358,.35836);
  vec3 light=normalize(vec3(-.61,.49,.63));
  vec3 pos=vec3(p,-p.y*ring.y/ring.z);
  float radius=length(pos);
  float band=ringBand(radius);
  vec2 q=p*vec2(1.,1.088);
  float rr=dot(q,q);
  float z=sqrt(max(0.,1.-rr));
  vec3 col=background;
  if(rr<1.){
    vec3 n=vec3(q,z);
    float t=dot(n,ring)+.0032*noise(p*52.);
    float cloud=.53+.17*sin(t*18.)+.095*cos(t*60.)+.06*sin(t*173.);
    vec3 surface=mix(vec3(.66,.4,.22),vec3(1.19,1.04,.78),cloud);
    surface=mix(surface,vec3(.44,.552,.56),smoothstep(.56,.98,abs(t)));
    float shadow=-dot(n,ring)/dot(light,ring);
    float dim=shadow>0. ? ringBand(length(n+light*shadow)):0.;
    col=surface*(.12+.94*pow(max(dot(n,light),0.),.61))*(1.-.67*dim);
    col+=vec3(.29,.41,.55)*pow(1.-z,4.);
  }
  if(band>0. && (rr>1. || pos.z>z)){
    float shadow=length(pos-light*min(dot(light,pos),0.));
    vec3 ice=mix(vec3(.71,.512,.381),vec3(1.08,1.,.88),.57+.26*sin(radius*24.)+.13*sin(radius*121.));
    col=mix(col,ice*(.136+.864*smoothstep(.972,1.036,shadow)),clamp(band,0.,1.));
  }
  return col;
}

vec3 jupiter(vec3 n) {
  float lon=atan(n.x,n.z);
  float storm=.56*sin(.125*seconds-.68);
  vec2 uv=vec2(lon*.52+.021*seconds,n.y);
  vec2 p=vec2((lon-storm)*.69,n.y+.301);
  float r=length(p*vec2(.5,1.));
  float warp=turbulence(uv*vec2(5.,23.));
  uv.y+=(warp-.5)*.064;
  uv.y-=.064*p.y/(.062+r)*exp(-r*7.);
  uv.x+=.14*sin(uv.y*18.);
  float grain=turbulence(uv*vec2(9.,56.)+warp*2.);
  float k=uv.y+.043*(grain-.5);
  float belts=cos(k*18.+3.14)+.41*sin(k*52.)-.35*sin(k*71.);
  float layer=clamp(.46+.22*belts+.46*grain-.23,0.,1.);
  vec3 col=mix(vec3(1.04,.949,.811),vec3(.61,.264,.139),layer);
  col=mix(col,vec3(.423,.377,.37),.75*smoothstep(.542,.94,abs(k)));
  col+=.081*sin(k*122.)+.24*(grain-.5);
  if(r<.198){
    float curl=turbulence(rotate(r*18.-seconds*.21)*p*24.);
    float edge=r+curl*.024;
    col=mix(col,vec3(1.03,.844,.604),1.-smoothstep(.138,.188,edge));
    col=mix(col,vec3(.892,.393,.215)+.312*(curl-.5),1.-smoothstep(.085,.114,edge));
  }
  return col;
}

float craters(vec2 p){
  vec2 id=floor(p);
  vec2 cell=fract(p)-.5;
  float impact=hash(id);
  float d=length(cell-.218*(vec2(hash(id+.451),hash(id+8.12))-.5))/(.045+.297*impact);
  float rim=max(0.,1.-abs(d-1.)*4.);
  return .25*rim*rim-.235*(1.-smoothstep(.55,1.,d));
}

vec3 lunar(vec3 n) {
  vec2 p=n.xy;
  float base=turbulence(p*4.4);
  float plains=smoothstep(.37,.562,base+.096*turbulence(p*27.));
  float rough=turbulence(p*67.);
  float terrain=.013*rough+.081*turbulence(p*22.);
  for(int i=0;i<3;i++)terrain+=craters(p*(5.+9.*float(i))+.12)*(.237-.079*float(i));
  vec2 tycho=p-vec2(-.091,-.648);
  float d=length(tycho);
  float rays=noise(vec2(atan(tycho.y,tycho.x)*89.,1.));
  float albedo=.32+.316*plains+.2*base+.273*rough;
  albedo+=.71*pow(rays,4.)*exp(-d*3.)+.31*(1.-smoothstep(.01,.05,d));
  terrain+=.096*max(0.,1.-abs(d-.035)*98.);
  vec2 slope=vec2(dFdx(terrain),dFdy(terrain))*3.9;
  vec3 normal=normalize(n-vec3(slope,0.));
  vec3 sun=normalize(vec3(-.846,.338,.54));
  float light=max(0.,dot(normal,sun));
  return vec3(.996,.981,.938)*albedo*(.09+pow(light,.58)*smoothstep(-.16,.1,dot(n,sun)));
}

void main(){
  vec2 axis=point*vec2(aspect,1.)/min(1.,aspect);
  float aperture=length(axis);
  if(aperture>1.001){gl_FragColor=vec4(.007,.014,.019,1.);return;}
  vec2 uv=axis/power+drift;
  vec3 col=stars(uv);
  float rad=target<.5 ? .36:target<1.5 ? .559:.668;
  vec2 p=rotate(target<.5 ? -.39:.19)*(uv-vec2(0.,.058))/rad;
  float r=dot(p,p);
  if(target<.5)col=saturn(p,col);
  else if(r<=1.){
    vec3 n=vec3(p,sqrt(1.-r));
    if(target<1.5){
      float l=dot(n,normalize(vec3(-.521,.273,.81)));
      col=jupiter(n)*(.106+.945*pow(max(l,0.),.634))+.18*pow(1.-n.z,3.);
    } else col=lunar(n);
  }
  if(target<1.5){
    col+=vec3(.084,.078,.061)*exp(-abs(1.-length(p))*7.);
    // The outer moons drift at different apparent speeds.
    for(int i=0;i<4;i++){
      float j=float(i),a=.098*seconds/(1.+j*.45)+j*2.48+.881;
      vec2 moon=vec2((1.664+.226*j)*sin(a),-.19*cos(a)+.025*j);
      if(target<.5)moon.y-=.54;
      float d=distance(p,moon);
      if(length(moon)>.995)col+=vec3(1.,.926,.814)*(.86*(1.-smoothstep(.019,.028,d))+.25*exp(-d*26.));
    }
  }
  col*=1.-smoothstep(.88,1.,aperture);
  col+=vec3(.292,.205,.099)*(1.-smoothstep(.001,.008,abs(aperture-.982)));
  gl_FragColor=vec4(col,1.);
}
`;
