import {dayShadow} from "../lighting";
import {yards} from "./farmGround";

// The equipment strip is between the two drains. The tractor points
// down local -X. Keep the lamps, tyre prints and driver's eye in one frame.
const u=19.65,v=-15.76;
export const tractorYaw=.316;
const c=Math.cos(tractorYaw),s=Math.sin(tractorYaw);
export const tractorSite={x:yards[0].x+u,z:yards[0].z+v,y:yards[0].level-.09};
export const frontAxle=-.889,rearAxle=.889,track=.672;
export const headlamp={x:-1.047,y:1.152,z:.365};
export const tractorPoint=(x:number,z:number)=>({
  x:tractorSite.x+c*x+s*z,z:tractorSite.z-s*x+c*z
});
export function tractorLocal(x:number,z:number){
  const a=x-tractorSite.x,b=z-tractorSite.z;
  return {x:c*a-s*b,z:s*a+c*b};
}

// Evaluate in the actual gravel shader. There is no coincident shadow
// polygon, and cloud cover changes the cast shadow independently of AO.
const rotate=`mat2(${c.toFixed(6)},${s.toFixed(6)},-${s.toFixed(6)},${c.toFixed(6)})`;
const centre=`vec2(${u},${v})`;
export const tractorShade=`
  if(all(lessThan(abs(yardPoint-${centre}),vec2(3.5)))){
    vec2 t=${rotate}*(yardPoint-${centre});
    vec2 axle=vec2(t.x,abs(t.y)-${track});
    vec2 rear=(axle-vec2(${rearAxle},0.))*vec2(3.72,6.27);
    vec2 front=(axle-vec2(${frontAxle},0.))*vec2(6.88,12.1);
    float imprint=min(dot(rear,rear),dot(front,front));
    float belly=length(max(abs(t)-vec2(1.17,.29),vec2(0.)));
    float occlusion=.74*(1.-smoothstep(.18,2.67,imprint))+.5*(1.-smoothstep(0.,.61,belly));
    contact.r=max(contact.r,min(1.,occlusion));
    diffuseColor.rgb*=1.-.55*(1.-smoothstep(.17,1.1,imprint));
    vec2 sun=${rotate}*vec2(${dayShadow.x.toFixed(4)},${dayShadow.y.toFixed(4)});
    vec2 block=abs(t-.89*sun+vec2(.14,0.))-vec2(1.12,.305);
    vec2 tire=t-.55*sun;
    float shade=min(max(block.x,block.y),max(abs(tire.x-${rearAxle})-.599,abs(abs(tire.y)-${track})-.226));
    vec2 hub=t-.34*sun;
    shade=min(shade,max(abs(hub.x-(${frontAxle}))-.31,abs(abs(hub.y)-${track})-.126));
    contact.g=max(contact.g,.86*(1.-smoothstep(-.03,.158,shade)));
  }
`;

// Two downward-aimed filament lamps. The near pools stay separate and
// widen across the lane. Gloss follows the reflected ray on wet gravel.
export const tractorBeams=`
  if(tractorLights && all(lessThan(abs(yardPoint-${centre}),vec2(14.,8.)))){
    vec2 t=${rotate}*(yardPoint-${centre});
    // Single tail lamp on the left mudguard.
    if(t.x>1.38){
      vec2 rear=t-vec2(1.71,.46);
      float pool=1.-smoothstep(.1,3.1,dot(rear,rear));
      totalEmissiveRadiance+=vec3(1.,.029,.009)*diffuseColor.rgb*pool*
        smoothstep(1.38,1.97,t.x)*(.33+.39*moisture);
    }
    float d=${headlamp.x}-t.x;
    if(d>0. && d<13.){
      float width=.135+.093*d;
      vec2 offset=vec2(t.y-${headlamp.z},t.y+${headlamp.z});
      vec2 cone=1.-smoothstep(vec2(.17*width),vec2(width),abs(offset));
      float beam=smoothstep(.62,2.3,d)*(1.-smoothstep(6.,13.,d))/(1.+.051*d*d);
      vec3 spill=diffuseColor.rgb*dot(cone,vec2(1.))*4.2;
      if(moisture>.01 && dot(cone,cone)>0.){
        vec3 eye=normalize(vEyeRay);
        eye.xz=${rotate}*eye.xz;
        float shine=wetGlint(vec3(d,${headlamp.y},-offset.x),vec3(0.),eye,rock)*cone.x+
          wetGlint(vec3(d,${headlamp.y},-offset.y),vec3(0.),eye,rock)*cone.y;
        spill+=.84*moisture*shine;
      }
      totalEmissiveRadiance+=vec3(1.,.696,.359)*beam*spill;
    }
  }
`;
