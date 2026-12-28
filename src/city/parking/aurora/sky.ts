import {SceneShader} from "../../../SceneShader";
import * as T from "three";
import {canvasMap} from "../../../aircraft/geometry";
import {centre,radius} from "./plan";

export const programs=["Northern lights","Saturn's rings","Perseid shower"];

// Paint one stereographic star atlas. The zenith is at the centre, with
// no longitude seam or compressed texels to give away the dome's apex.
function starfield(){
  let seed=70209;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const size=2048;
  return canvasMap(size,size,c=>{
    c.fillStyle="#02051a";
    c.fillRect(0,0,size,size);
    c.globalCompositeOperation="lighter";
    const glow=(x:number,y:number,r:number,col:string)=>{
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,col);
      g.addColorStop(1,"transparent");
      c.fillStyle=g;
      c.fillRect(x-r,y-r,r*2,r*2);
    };
    const stream=()=>random()+random()+random()-1.5;
    const lane=(x:number)=>size*.302+.46*x+67*Math.sin(x*.0039);
    for(let i=0;i<810;i++){
      const x=random()*size;
      glow(x,lane(x)+stream()*193,44+random()*166,
        ["#3716940e","#12478a0d","#c2436709","#1886ce06"][i%4]);
    }
    for(let i=0;i<14900;i++){
      const x=random()*size,y=i<8100 ? random()*size:lane(x)+stream()*194;
      const col=["#fff5da","#aacfff","#fffaff","#ffe0bf","#99bfff"][i%5];
      const r=.21+random()**5*(i<8100 ? 1.32:.74);
      if(r>1.448){
        glow(x,y,r*9,col+"68");
        c.fillStyle=col+"90";
        c.fillRect(x-.48,y-r*5,.96,r*10);
        c.fillRect(x-r*4,y-.48,r*8,.96);
      }
      c.fillStyle=col;
      c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    }
  });
}

const fragment=`
  varying vec3 sky;
  uniform sampler2D atlas;
  uniform float clock, mode;
  vec3 ribbons(vec3 d){
    // Each of the three curtains follows a different rolling latitude.
    vec3 glow=vec3(0.);
    float t=clock*.27;
    for(int i=0;i<3;i++){
      float k=float(i);
      float x=3.75*d.z+1.31*d.x+.93*k;
      float ripple=.084*sin(2.42*x+t)+.026*sin(6.83*x-1.17*t);
      float crest=d.y-.19-.237*k-.164*cos(x-t*.52)-ripple;
      float strands=.72+.22*sin(x*31.+ripple*75.+t)+.06*cos(x*87.-t);
      float veil=exp(-abs(crest)*8.)*smoothstep(-.024,.023,crest);
      vec3 color=mix(vec3(.022,.94,.51),vec3(.24,.036,.72),smoothstep(.02,.218,crest));
      glow+=strands*(.56+.4*cos(x*.93-t))*color*(veil+.12*exp(-abs(crest)*6.));
    }
    return glow;
  }
  vec3 saturn(vec3 d,vec3 space){
    vec3 axis=normalize(vec3(1.,1.12,0.));
    if(dot(axis,d)<.43)return space;
    vec2 p=vec2(d.z,dot(d,vec3(-axis.y,axis.x,0.)))/.306;
    p=mat2(.95,-.312,.312,.95)*p;
    float r=length(p);
    float depth=sqrt(max(1.-r*r,0.));
    vec3 normal=vec3(p,depth);
    float lat=.946*p.y+.325*depth;
    float bands=.89+.086*sin(lat*22.+.7*sin(14.*lat))+.037*sin(lat*111.)+.027*sin(lat*148.+sin(8.*p.x+clock*.3));
    vec3 gas=mix(vec3(1.,.583,.282),vec3(1.,.842,.633),smoothstep(.78,1.,bands));
    gas*=bands*(.08+max(0.,dot(normal,normalize(vec3(-.62,.74,.45)))));
    gas*=.57+.43*smoothstep(.04,.08,abs(lat+.11));
    gas+=vec3(.21,.33,.61)*pow(1.-depth,4.);
    vec3 color=mix(space,gas,1.-smoothstep(.994,1.006,r));
    float ring=length(vec2(p.x,p.y/.325));
    float dust=smoothstep(1.13,1.246,ring)*(1.-smoothstep(2.11,2.14,ring));
    dust*=.97-.91*(smoothstep(1.735,1.744,ring)-smoothstep(1.799,1.81,ring));
    dust*=.73+.13*sin(107.*ring)+.065*sin(293.*ring)+.095*cos(21.*ring);
    if(p.y>0.) dust*=smoothstep(.994,1.006,r);
    float eclipse=smoothstep(.74,.89,p.x)*(1.-smoothstep(-.2,.1,p.y));
    return mix(color,vec3(.95,.729,.506)*(1.-.77*eclipse),dust);
  }
  vec3 meteors(vec2 uv){
    vec3 light=vec3(0.);
    for(int i=0;i<9;i++){
      float k=float(i);
      float a=clock*(.45+.043*k)+k*.484;
      float phase=fract(a);
      vec2 q=uv-vec2(fract(sin(floor(a)+k*22.)*322.4)*1.68-.84,.187*k-.69);
      q=mat2(.8,-.6,.6,.8)*q;
      q.x-=.8*(phase-.5);
      float streak=exp(-abs(q.y)*920.-abs(q.x)*16.)*step(q.x,0.);
      float head=exp(-length(q)*165.);
      light+=vec3(.56,.86,1.)*(streak*2.+head*3.)*sin(3.14159*phase);
    }
    return light;
  }
  void main(){
    vec3 d=normalize(sky);
    vec2 uv=d.zx/(1.+d.y);
    float t=clock*.006;
    vec2 stars=mat2(cos(t),sin(t),-sin(t),cos(t))*uv;
    vec3 color=texture2D(atlas,stars*.483+.5).rgb*1.38;
    float horizon=pow(1.-clamp(d.y,0.,1.),4.);
    color+=vec3(.031,.133,.263)*horizon;
    if(mode<.5)color+=ribbons(d);
    else if(mode<1.5)color=saturn(d,color);
    else color+=meteors(uv)+vec3(.67,.18,.071)*horizon;
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function projection(root:T.Group,clock:T.IUniform<number>,mode:T.IUniform<number>){
  const atlas=starfield();
  const paint=new SceneShader({
    side:T.BackSide,uniforms:{atlas:{value:atlas},clock,mode},
    vertexShader:`varying vec3 sky;
      void main(){
        sky=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:fragment,
  });
  paint.addEventListener("dispose",()=>atlas.dispose());
  const screen=new T.Mesh(new T.SphereGeometry(radius,80,36,0,Math.PI*2,0,Math.PI/2),paint);
  screen.position.set(centre,2.436,0);
  screen.name="Aurora / Sky";
  root.add(screen);
}
