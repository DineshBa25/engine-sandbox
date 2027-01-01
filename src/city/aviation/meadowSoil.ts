import {apiary,hives,trailBends,trailLamps,trailStart} from "./meadowTrail";
import {trailhead} from "../orchardEntry";

const f=(n:number)=>n.toFixed(5);
const point=({x,z}:{x:number;z:number})=>`vec2(${f(x)},${f(z)})`;

// Widen the Z section by the secant of the path angle. The slope is
// the derivative of the very same cubic used to plant its two edges.
const bends=trailBends.map(([a,b,d])=>`{
  float t=clamp((fieldMetres.x-${f(a)})*${f(1/(b-a))},0.,1.);
  pathZ+=${f(d)}*t*t*(3.-2.*t);
  tangent+=${f(6*d/(b-a))}*t*(1.-t);
}`).join("");

export const meadowSoil=`
  bool onTrail=fieldMetres.x>${f(trailStart-.16)} && fieldMetres.x<869. &&
    fieldMetres.y> -1142. && fieldMetres.y< -1092.;
  if(onTrail){
    float pathZ=${f(trailhead.z)},tangent=0.;
    ${bends}
    float distanceToWalk=abs(fieldMetres.y-pathZ)*inversesqrt(1.+tangent*tangent);
    vec2 stand=abs(fieldMetres-${point(apiary)});
    float landing=length(max(stand-vec2(1.33,.73),0.))-.84;
    float border=min(distanceToWalk-.91,landing);
    float blur=clamp(.59*max(footprint.x,footprint.y),.038,.66);
    float grit=.31*chips.r+.38*gravel.g+.17*flecks.b;
    if(fieldMetres.x<824.){
      // Mow a narrow band either side of the walk. Keep the adjacent
      // meadow deeper green with ochre patches around the tall clumps.
      float depth=min(min(fieldMetres.x-757.,824.-fieldMetres.x),
        min(lateral-7.,-1092.-fieldMetres.y));
      float standAway=smoothstep(.0,1.3,border+grit);
      vec3 grass=mix(vec3(.181,.238,.06),vec3(.066,.128,.029),standAway);
      grass+=vec3(.18,.127,.022)*(.42+.73*coarse.g+.64*gravel.b);
      diffuseColor.rgb=mix(diffuseColor.rgb,grass*max(.29,1.+grit+blade-.35*moisture),smoothstep(0.,3.,depth));
    }
    if(border<1.19){
      float worn=1.-smoothstep(-blur,.142+blur,border+grit*.8);
      vec3 aggregate=mix(vec3(.41,.314,.212),vec3(.221,.152,.098),smoothstep(-.53,.26,border+grit));
      // Foot traffic packs the centre. Loose screenings accumulate at
      // the grassy margin and around the widened observation landing.
      float fines=.53+.41*smoothstep(-.68,-.04,border+grit);
      aggregate=stoneFinish(aggregate,fines,worn,fieldMetres,dx,dy,1.38,
        max(footprint.x,footprint.y),stoneTilt);
      aggregate*=max(.22,1.+1.22*grit+.51*chips.r-.38*moisture);
      diffuseColor.rgb=mix(diffuseColor.rgb,aggregate,worn);
    }
    // Contact underneath the mounting feet and behind the supers.
    float shadow=length(max(stand-vec2(1.26,.26),0.));
    if(stand.x<9. && stand.y>10. && stand.y<15.){
      ${hives.map(h=>`shadow=min(shadow,length(max(abs(fieldMetres-${point(h)})-vec2(.31,.37),0.)));`).join("")}
    }
    diffuseColor.rgb*=.35+.65*smoothstep(0.,.58,shadow);
  }
`;

export const meadowLight=`
  if(onTrail && fieldNight>.001){
    float d=100.;
    ${trailLamps.map(p=>`if(abs(fieldMetres.x-${f(p.x)})<5.){
      vec2 v=fieldMetres-${point(p)};
      d=min(d,dot(v,v));
    }`).join("")}
    vec2 windowLight=fieldMetres-${point(apiary)};
    float windowD=dot(windowLight,windowLight);
    float pool=(1.-smoothstep(4.,23.,d))*3.14/(d+1.16);
    pool+=5.4*(1.-smoothstep(3.,24.,windowD))/(windowD+3.);
    totalEmissiveRadiance+=fieldNight*diffuseColor.rgb*vec3(1.,.58,.216)*pool;
  }
`;
