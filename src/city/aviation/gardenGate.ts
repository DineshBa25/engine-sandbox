import {dayShadow} from "../lighting";
import {frontPier as post} from "./farmGround";
import type {Batch} from "./bayPavement";

type V=[number,number,number];
const iron="#263335",brass="#ad804b",paint="#fff0d6";
export const gateGlass="#eaddbd";

// A peaked board has a front and a back, with a narrow cut edge visible
// when walking along the fence. The two faces share the same five corners.
export function picket(b:Batch,x:number){
  const face=(side:number):V[]=>{
    const z=post.z-.085+side*.032;
    return [[x-.074,.032,z],[x+.074,.032,z],[x+.074,1.167,z],[x,1.248,z],[x-.074,1.167,z]];
  };
  const a=face(-1),c=face(1);
  b.faces("#efead4",[a[0],a[4],a[1],a[1],a[4],a[2],a[2],a[4],a[3],
    c[0],c[1],c[4],c[1],c[2],c[4],c[2],c[3],c[4]]);
  for(let i=0;i<5;i++){
    const j=(i+1)%5;
    b.faces(paint,[a[i],a[j],c[j],a[i],c[j],c[i]]);
  }
}

// The timber core and collision shape are in the long-range fence. These
// mouldings, the folded hood and the lantern join the existing trim draw.
export function lightPost(b:Batch,side:number){
  const x=side*post.offset,z=post.z,h=post.glass;
  const block=(color:string,y:number,w:number,t:number)=>b.box(color,[x,y,z],w,t,w);
  block("#d1c2a6",.133,.31,.316);
  block(paint,.305,.337,.046);
  block("#efe4c8",.746,.266,.84);
  block("#b8ab91",1.154,.296,.052);
  block(paint,1.206,.338,.067);
  block("#e6d8b9",1.262,.393,.047);
  block(iron,1.314,.286,.061);
  block(brass,1.351,.225,.015);
  block(iron,1.392,.145,.071);
  block(iron,h-.144,.273,.036);
  block(brass,h-.123,.239,.01);
  block(gateGlass,h,.198,.232);
  for(const s of [-1,1]){
    for(const k of [-1,1])b.box(iron,[x+s*.101,h,z+k*.101],.024,.249,.024);
    b.box(iron,[x+s*.104,h,z],.013,.23,.012);
    b.box(iron,[x,h,z+s*.104],.012,.23,.013);
  }
  block(iron,h+.046,.226,.014);
  block(brass,h+.114,.259,.018);
  block(iron,h+.14,.402,.036);
  for(const s of [-1,1]){
    const corner=(u:number,v:number,high:boolean):V=>{
      const r=high ? .04:.2;
      return [x+u*r,h+(high ? .249:.158),z+v*r];
    };
    const a=corner(-s,s,false),c=corner(s,s,false),d=corner(s,s,true),e=corner(-s,s,true);
    const f=corner(s,-s,false),g=corner(s,-s,true);
    b.faces(iron,[a,c,d,d,e,a,c,f,g,g,d,c]);
  }
  block(brass,h+.254,.096,.018);
  block(iron,h+.286,.058,.044);
}

// Each post lights the near flowers and the path between the piers. The
// hood cuts the light off above the glass. Both lights reach the centre.
export const gardenLight=`
  const vec3 gardenBulb=vec3(${post.offset},${post.glass},${post.z});
  float gateFalloff(vec3 d){
    float r=dot(d,d);
    return (1.-smoothstep(-.08,.21,d.y))*(1.-smoothstep(5.,16.,r))/(.72+r);
  }
  float gardenPool(vec3 p){
    return gateFalloff(p-gardenBulb)+gateFalloff(p-vec3(-gardenBulb.x,gardenBulb.yz));
  }
`;

// Soft shadow from the near post and its wider cap, mirrored on the far
// side of the valley road. The grass uses the same sun vector.
export const postShadow=`
  float postShadow(vec2 p,float side){
    vec2 axis=vec2(${dayShadow.x.toFixed(5)},side*(${dayShadow.y.toFixed(5)}));
    vec2 d=p-vec2(sign(p.x)*gardenBulb.x,gardenBulb.z);
    float h=clamp(dot(d,axis)/dot(axis,axis),0.,1.3);
    float timber=1.-smoothstep(.088,.229,length(d-axis*h));
    float roof=1.-smoothstep(.14,.296,length(d-axis*1.725));
    return max(timber,roof);
  }
`;
