import {apron,near,run} from "../sites";
import {exhibits,plinth} from "../exhibits";
import type {Kit} from "../kit";

const entrance=run+apron/2;
const hall=plinth.v;
const gold="#ce9e62",porcelain="#e3cc9f",ink="#172830",teal="#205152";
type Point=[number,number,number];

export function medallion({b,lit}:Kit){
  const at=(r:number,a:number,y=.02):Point=>[entrance+r*Math.cos(a),y,hall+r*Math.sin(a)];
  const count=96,arc=2*Math.PI/count;
  for(let i=0;i<count;i++) {
    const a=i*arc,t=a+arc;
    for(const [r,w,c] of [[4.291,.063,gold],[4.164,.038,porcelain],[3.68,.023,gold],[3.713,.425,teal],[2.844,.04,gold],
      [.835,.028,porcelain],[.687,.05,gold]] as const){
      b.faces(c,[at(r,a),at(r,t),at(r+w,a),at(r+w,a),at(r,t),at(r+w,t)]);
    }
    const width=i%6 ? .011:.023;
    b.faces(i%6 ? gold:porcelain,[at(4.031,a-width,.028),at(4.031,a+width,.028),at(i%6 ? 3.871:3.769,a,.028)]);
    if(i%6)continue;
    const tip=at(i%24 ? i%12 ? 2.16:2.72:3.546,a,.029);
    for(const s of [-1,1]) {
      const edge=a+s*arc*2.894;
      b.faces(s>0 ? gold:porcelain,[at(.912,a,.029),tip,at(.912,edge,.029)]);
      b.faces(s<0 ? teal:ink,[at(.912,edge,.029),tip,at(2.826,edge,.029)]);
    }
  }
  for(const s of [-1,1]){
    for(const z of [7.16,24.84]){
      const x=entrance+s*5.199;
      b.box(gold,[x,.019,z],.055,.026,6.73);
      for(let i=0;i<14;i++){
        const a=z+.49*i-3.253;
        b.box(i%3 ? teal:gold,[x-.242*s,.019,a],.317,.022,.286);
      }
    }
    const z=hall+s*5.267;
    b.box(gold,[entrance,.018,z],10.454,.021,.054);
    for(let j=0;j<6;j++) {
      const x=entrance+.231*j*s;
      b.box(gold,[x,.021,z+s*.228],.067,.024,.312);
    }
    for(let j=0;j<7;j++) {
      const z=hall+s*(5.927+j*1.052);
      for(const a of [-1,1])lit.span("#ffc86a",[entrance,.018,z],[entrance+.352*a,.018,z-s*.361],.032);
    }
  }
}

// Project the actual brass hoops and strip lights onto the stone. This
// avoids a second camera pass over the full vehicle collection.
export const stone=`
  {
    vec2 p=deckPoint.xz;
    float deckMask=1.-smoothstep(.005,.009,abs(deckPoint.y));
    if(deckMask>0. && p.y>${near.toFixed(1)}){
      float m=.831*p.x+.45*p.y+.28*sin(2.14*p.y)+1.476*sin(p.y-.629*p.x);
      float v=sin(1.73*m+.15*sin(p.x*4.3)+.12*sin(p.y*13.73)+.09*sin(p.x*21.056));
      float vein=1.-smoothstep(.01,.094+fwidth(v),abs(v));
      float tintIndex=fract(sin(dot(floor((p+vec2(.9075,1.))/vec2(1.815,2.)),vec2(3.602,51.138)))*174.27);
      vec3 base=mix(vec3(.029,.038,.049),vec3(.044,.048,.061),tintIndex);
      float band=abs(length(p-vec2(${entrance},${hall.toFixed(1)}))-3.8);
      float outline=min(abs(p.y-8.14),abs(p.y-23.86));
      base=mix(base,vec3(.018,.029,.032),.89*step(p.x,28.4)*(1.-smoothstep(.19,.21,outline)));
      base+=vec3(.031,.024,.017)*vein*(.53+.42*sin(m))+.004*sin(m);
      vec3 view=normalize((vec4(vViewPosition,0.)*viewMatrix).xyz);
      vec2 top=p-view.xz*3.847/max(.044,view.y);
      float strip=abs(abs(abs(top.y-16.)-7.86)-.68);
      float shine=exp(-6.51*strip)*smoothstep(-13.,-10.,top.x)*(1.-smoothstep(27.,29.,top.x));
      float fall=exp(-band*band*.46);
      float contact=0.;
      float mounts[${exhibits.length}]=float[${exhibits.length}](${exhibits.map(e=>e.u.toFixed(2)).join(",")});
      for(int j=0;j<${exhibits.length};j++){
        vec2 centre=vec2(mounts[j],${plinth.v.toFixed(1)});
        float radius=length(p-centre);
        contact=max(contact,exp(-3.76*abs(radius-${plinth.r})));
        fall+=.85*exp(-abs(radius-3.3));
        vec2 lamp=p-centre-view.xz*3.137/max(.044,view.y);
        float rim=abs(length(lamp)-2.636);
        shine+=exp(-5.33*rim);
      }
      float orbit=length(top-vec2(${entrance},${hall.toFixed(1)}));
      shine+=.86*exp(-4.2*abs(orbit-3.11))+.65*exp(-4.6*abs(orbit-1.84));
      float facing=pow(1.-max(.0,view.y),2.);
      float tint=.068+.152*facing;
      diffuseColor.rgb=mix(diffuseColor.rgb,base*(1.-.78*contact),deckMask);
      totalEmissiveRadiance+=deckMask*vec3(1.,.663,.364)*(.052*fall+shine*tint*(.91+.068*m+.022*v));
    }
  }
`;
