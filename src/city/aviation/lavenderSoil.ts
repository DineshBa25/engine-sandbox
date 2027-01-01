import {flowerGate} from "./farmGround";
import {flowerRoad,lamps,lavenderRows,plantGap,rowGap} from "./lavenderLayout";

// Round the mulch at the last plant of each row. Compute the nearest
// row directly so a change of spacing propagates to the soil and map.
function beds(first:number,last:number){
  const {u,v,across,count}=lavenderRows[first];
  const half=(count-1)*plantGap/2;
  const mid=across ? u-half:v+half;
  const span=(last-first)*rowGap;
  const along=across ? "farm.x":"farm.y",acrossRow=across ? "farm.y":"farm.x";
  const base=across ? v:u;
  return `if(abs(${along}-(${mid.toFixed(4)}))<${(half+3).toFixed(4)} &&
      abs(${acrossRow}-(${(base+span/2).toFixed(4)}))<${(span/2+3).toFixed(4)}){
    vec2 q=${across ? "farm.xy":"farm.yx"}-vec2(${mid.toFixed(4)},${base.toFixed(4)});
    float s=clamp(floor(q.y/${rowGap}+.5),0.,${last-first}.);
    vec2 d=vec2(max(0.,abs(q.x)-${half.toFixed(4)}),q.y-s*${rowGap});
    root2=min(root2,dot(d,d));
  }`;
}
export const flowerSoil=`
  vec2 farm=fieldMetres-vec2(${flowerGate},${flowerRoad.toFixed(4)});
  if(farm.x> -112. && farm.x<44. && farm.y> -5. && farm.y<69.){
    float blur=clamp(.55*max(footprint.x,footprint.y),.045,.86);
    float dust=.22*chips.r+.19*flecks.b+.39*gravel.g;
    // Fragments on the turning circle fall outside every bed. Take a
    // single square root only where a row can contribute to the surface.
    float root2=9.;
    ${beds(0,4)}
    ${beds(5,21)}
    ${beds(22,30)}
    ${beds(31,38)}
    if(root2<9.){
      float root=sqrt(root2);
      float border=1.-smoothstep(1.14,2.84,root+dust);
      vec3 grass=mix(vec3(.118,.172,.050),vec3(.217,.253,.088),.5+gravel.r+.71*chips.g);
      vec3 soil=mix(vec3(.143,.091,.051),vec3(.271,.181,.09),.5+chips.b+.84*flecks.r);
      float bed=1.-smoothstep(.66-blur,.71+blur,root+.51*dust);
      vec3 color=mix(grass,soil,bed);
      float shade=1.-smoothstep(.21-blur,.69+blur,root);
      color*=max(.3,1.+1.28*dust+.38*gravel.r-.12*moisture);
      color=mix(color,vec3(.045,.057,.028),.88*shade);
      diffuseColor.rgb=mix(diffuseColor.rgb,color,border);
    }
    // A gravel turning circle with a planted centre and a narrower
    // footpath running from the drying shed to the bench on the rise.
    vec2 loop=vec2(abs(farm.x),farm.y-28.);
    float branch=abs(loop.x-8.*smoothstep(9.,24.,farm.y));
    float tread=loop.y>0. ? abs(length(loop)-8.):branch;
    float width=2.45+.68*(1.-smoothstep(8.,19.,farm.y));
    float turn=max(tread-width,1.44-lateral);
    float gate=max(abs(farm.x)-3.09-pow(max(7.-lateral,0.),2.)*.147,abs(lateral-4.16)-2.66);
    turn=min(turn,gate);
    float path=length(vec2(max(0.,abs(farm.x+40.)-27.),farm.y-22.))-.85;
    float patio=length(max(abs(farm-vec2(-14.2,26.9))-vec2(2.83,4.7),0.))-.92;
    float side=min(min(patio,path),length(farm-vec2(-67.7,22.))-1.86);
    float edge=min(side,turn);
    if(edge<1.46){
      float cover=1.-smoothstep(-blur,.19+blur,edge+dust);
      float tyre=(1.-smoothstep(.12,.34+blur,abs(tread-.93)+.18*dust))*(1.-smoothstep(-.36,.19,turn));
      vec3 pale=mix(vec3(.402,.315,.216),vec3(.207,.146,.089),tyre*(.72+.54*gravel.g));
      pale*=roadChips(fieldMetres,footprint)*max(.26,1.+.67*chips.r+.55*chips.g+1.41*dust);
      diffuseColor.rgb=mix(diffuseColor.rgb,pale*(1.-.38*moisture),cover*smoothstep(1.5,3.5,lateral));
    }
    float room=length(max(abs(farm-vec2(-15.6,29.1))-vec2(2.,3.24),0.));
    float shedShade=length(max(abs(farm-vec2(-14.83,29.89))-vec2(2.57,3.43),0.));
    float sun=(1.-smoothstep(.0,.88,groveTime))*(1.-.94*min(1.,groveCloud));
    diffuseColor.rgb*=.36+.64*smoothstep(0.,1.43,room);
    diffuseColor.rgb*=1.-sun*.34*(1.-smoothstep(.09,.46+blur,shedShade));
    float island=length(farm-vec2(0.,26.));
    diffuseColor.rgb*=.58+.42*smoothstep(1.,3.7,island+.77*dust);
    float tree=min(length(farm-vec2(-12.,39.34)),length(farm-vec2(13.5,13.7)));
    tree=min(tree,length(farm-vec2(-71.32,22.74)));
    diffuseColor.rgb*=.47+.53*smoothstep(.21,2.44,tree+.51*dust);
    if(abs(farm.y-22.)<3. && farm.x< -17. && farm.x> -70.){
      float post=10.;
      ${lamps.filter(l=>l.u< -20).map(l=>
        `post=min(post,length(farm-vec2(${l.u},${l.v})));`).join("")}
      diffuseColor.rgb*=.31+.69*smoothstep(.086,.46,post);
      float bench=length(max(abs(farm-vec2(-68.,23.15))-vec2(.31,1.08),vec2(0.)));
      diffuseColor.rgb*=.54+.46*smoothstep(.0,.46,bench);
    }
  }
`;

export const flowerLight=`
  if(fieldNight>.001 && abs(farm.x+26.)<45. && abs(farm.y-18.)<20.){
    float glow=0.;
    ${lamps.map(({u,v,h})=>`{
      vec2 delta=farm-vec2(${u},${v});
      float d=dot(delta,delta);
      glow+=(1.-smoothstep(2.,${(13*h).toFixed(2)},d))*${(h*2.35).toFixed(2)}/(${(h*h+.48).toFixed(2)}+d);
    }`).join("")}
    totalEmissiveRadiance+=fieldNight*vec3(1.,.55,.19)*diffuseColor.rgb*glow;
  }
`;
