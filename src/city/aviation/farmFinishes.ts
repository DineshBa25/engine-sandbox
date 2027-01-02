import {roseShade} from "./roseShade";
import * as T from "three";
import type {Lighting} from "../lighting";
import {trailhead} from "../orchardEntry";
import {finishes} from "./farmhouse";
import {dairyGlow} from "./pastureLayout";
import {pathGlow,slate} from "./kitchenWalk";
import {arborLight,standSite} from "./orchardArbor";
import {sconceGlass,pendantGlass,sconceX} from "./porchLights";
import {beadboard} from "./porchRoof";
import {flame,shadeColor,separation} from "./porchChairs";
import {gateGlass,gardenLight,postShadow} from "./gardenGate";
import {bedGlass,bedLight} from "./porchBorder";
import {signBulb,signGlass} from "./standJoinery";
import {entranceLight} from "./yardLamps";
import {yards,orchardEntry} from "./farmGround";
import type {Batch} from "./bayPavement";

export const sandstone=["#baa586","#c2ae92","#b9a17e","#cdb797"];
type V=[number,number,number];

// Hand-set flags. Leave the underside open against the soil. The bevel
// meets the vertical edge below grade so there is no overlapping cap.
export function flagstone(b:Batch,x:number,z:number,width:number,depth:number,tint:number|string){
  const color=typeof tint==="string" ? tint:sandstone[tint%sandstone.length];
  const corners=(inset:number,y:number):V[]=>{
    const a=width/2-inset,d=depth/2-inset;
    return [[x-a,y,z-d],[x-a,y,z+d],[x+a,y,z+d],[x+a,y,z-d]];
  };
  const top=corners(.012,.003),lip=corners(0,-.008),base=corners(0,-.108);
  b.faces(color,[top[0],top[1],top[2],top[2],top[3],top[0]]);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    b.faces(color,[top[i],lip[i],lip[j],lip[j],top[j],top[i]]);
    b.faces("#917c62",[lip[i],base[i],base[j],base[j],lip[j],lip[i]]);
  }
}

// Preserve one draw for the working buildings. Give their existing paint
// swatches a material index once, while building the vertex buffers.
const colorKey=(r:number,g:number,b:number)=>Math.round(r*1023)*1048576+Math.round(g*1023)*1024+Math.round(b*1023);
const paint=new Map<number,number>();
for(const [n,group] of [
  [...finishes.map(set=>set[0]),"#eadbbc"],
  ["#a64433","#934537","#d4cdaf","#cdc8b5","#cbbaa2","#363935","#875042","#7c3429"],
  [...finishes.map(set=>set[1]),"#813e2b","#555957","#aa5036","#768688","#9d8872","#515659","#ac503b","#495553"],
  ["#48697c","#384444","#426787","#2f414a"],
  ["#904933","#827969","#a59a82"],
  ["#805a38","#a87141","#c18b54","#8d7048","#b39261","#95816b","#a87143","#99623b","#845631"],
  finishes.map(set=>set[2]),
  [...sandstone,...slate],
  ["#945934","#89613d","#765138","#ac713d","#a06538","#b37941","#9c3324","#b2402c","#99352b","#ab4935"], // uprights
  ["#ffd688"], // glass lanterns
  [sconceGlass],[pendantGlass],
  ["#374348"], // cross gables, seams run across the house
  [gateGlass],[beadboard],[shadeColor],[bedGlass],[signGlass]
].entries()){
  for(const tint of group){
    const c=new T.Color(tint);
    paint.set(colorKey(c.r,c.g,c.b),n+1);
  }
}
// A hinged door receives light in the same frame as the fixed cladding.
const fixedFrame=new T.Matrix4();
export function farmFinishes(mesh:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>,light:Lighting,
  porch?:"fixed"|"stand"|T.Matrix4,lantern={value:-1}){
  const {geometry:g,material:m}=mesh;
  const color=g.attributes.color;
  const roles=new Uint8Array(color.count);
  for(let i=0;i<color.count;i++)
    roles[i]=paint.get(colorKey(color.getX(i),color.getY(i),color.getZ(i)))??0;
  g.setAttribute("finishId",new T.Uint8BufferAttribute(roles,1));
  m.customProgramCacheKey=()=>"farm-siding";
  m.onBeforeCompile=s=>{
    s.uniforms.farmNight=light.lamps;
    s.uniforms.hasPorch={value:!!porch && porch!=="stand"};
    s.uniforms.atStand={value:porch==="stand"};
    s.uniforms.porchFrame={value:porch instanceof T.Matrix4 ? porch:fixedFrame};
    s.uniforms.farmPhase=light.sky.phase;
    s.uniforms.farmCover=light.sky.cloud;
    s.uniforms.farmWet=light.front.wet;
    s.uniforms.tableLamp=lantern;
    s.vertexShader="varying float vPlotSide; uniform bool hasPorch; uniform mat4 porchFrame; attribute float finishId; varying vec4 vFinish; varying vec2 vWall;\n"+s.vertexShader
      .replace("#include <begin_vertex>",`#include <begin_vertex>
        vFinish=vec4(position,finishId);
        vPlotSide=sign(modelMatrix[2].z);
        if(hasPorch)vFinish.xyz=(porchFrame*vec4(position,1.)).xyz;
        vWall=vec2(abs(normal.x)>.6 ? position.z:position.x,
          abs(normal.y)>.84 ? position.z:position.y);
      `);
    s.fragmentShader=`
      varying vec4 vFinish;
      varying vec2 vWall;
      varying float vPlotSide;
      uniform bool hasPorch,atStand;
      uniform float farmNight,farmPhase,farmCover,farmWet,tableLamp;
      const vec3 mantel=vec3(${flame.x},${flame.y},${flame.z});
      ${gardenLight}
      ${bedLight}
      ${postShadow}
      ${pathGlow}
      ${roseShade}
      ${arborLight}
      ${entranceLight}

      // Fade a seam as its repeat approaches the pixel footprint.
      float joint(float u,float w){
        float blur=max(fwidth(u),.0001);
        return (1.-smoothstep(w*.5,w+blur,abs(fract(u)-.5)))*(1.-smoothstep(.14,.52,blur));
      }
      float knot(vec2 p){
        vec3 q=fract(vec3(p.xyx)*vec3(.103,.097,.114));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float wetFlag(vec3 d,vec3 eye){
        float r=dot(d,d);
        float a=max(0.,dot(eye,normalize(d)*vec3(-1.,1.,-1.)));
        return pow(a,26.)*(1.-smoothstep(7.,16.,r))/(1.+.31*r);
      }
    `+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      float style=floor(vFinish.w+.5);
      float lighted=0.;
      float wood=vWall.x,up=vWall.y;
      vec2 warp=vec2(wood,up);
      if(style>.5){
        float grain=knot(floor(warp*vec2(7.,42.)))-.5;
        float fine=1.-smoothstep(.03,.12,length(fwidth(warp)));
        diffuseColor.rgb*=1.+.145*fine*grain;
        if(style<1.5){
          float boards=up/.184;
          float face=fract(boards-.5);
          float subtle=1.-smoothstep(.12,.55,fwidth(boards));
          diffuseColor.rgb*=1.-.31*joint(boards,.048)+subtle*(.145*face-.058);
        }else if(style<2.5){
          float plank=wood/.265;
          diffuseColor.rgb*=1.-.38*joint(plank,.063)+.13*joint(plank-.107,.049)
            +.15*(knot(vec2(floor(plank+.5),1.))-.5)*(1.-smoothstep(.24,.66,fwidth(plank)));
        }else if(style<3.5){
          float u=vFinish.x/.524;
          diffuseColor.rgb*=1.-.46*joint(u,.056)+.36*joint(u-.069,.062)-.15*joint(vFinish.z/.411,.055);
        }else if(style<4.5){
          float canopy=.31+.17*sin(wood*3.73)+.08*cos(wood*10.);
          vec3 dir=normalize(vViewPosition);
          float tree=smoothstep(canopy-.075,canopy+.07,-dir.y*4.+dir.x*.24+.69);
          diffuseColor.rgb=mix(vec3(.019,.041,.052),vec3(.15,.29,.41),tree);
          diffuseColor.rgb+=.069*joint(up*.94+wood*.52,.063);
          lighted=farmNight*(.39+.29*sin(floor(wood*.26)*29.13));
        }else if(style<5.5){
          float r=up/.188;
          float jointX=wood/.426+.5*mod(floor(r+.5),2.);
          float gap=max(joint(r,.07),joint(jointX,.044));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.395,.329,.245),gap*.69);
        }else if(style<6.5){
          float grainLine=up*28.+.43*sin(wood*2.7)+sin(wood*8.)*.061;
          diffuseColor.rgb*=1.-.27*joint(grainLine,.113);
        }else if(style<7.5){
          diffuseColor.rgb*=1.-.52*joint(up/.109,.17)+.24*joint(up/.109+.26,.091);
        }else if(style<8.5){
          // Cross bedding and mineral flecks fade before they shimmer.
          vec2 p=vWall;
          float scale=length(fwidth(p));
          float strata=sin(59.*p.y+27.*p.x+sin(15.*p.x+12.*p.y)*2.7);
          float grit=knot(floor(p*135.))-.5;
          diffuseColor.rgb*=1.+.038*strata*(1.-smoothstep(.02,.06,scale))
            +.41*grit*(1.-smoothstep(.003,.014,scale));
          // Flags in the stand's frame sit beneath its striped canopy.
          float edge=max(abs(vFinish.x-1.45)-1.97,abs(vFinish.z+1.4)-1.17);
          float sun=(1.-smoothstep(.0,.88,farmPhase))*(1.-.94*min(1.,farmCover));
          diffuseColor.rgb*=1.-vec3(.5,.47,.4)*sun*(1.-smoothstep(-.04,.07,edge));
        }else if(style<9.5){
          float grainLine=wood*33.+.35*sin(up*5.+wood*17.);
          diffuseColor.rgb*=1.-.26*joint(grainLine,.12);
        }else if(style<10.5 || style>17.5){
          lighted=farmNight;
        }else if(style>16.5){
          vec3 d=vec3(abs(vFinish.x),vFinish.yz)-bedBulb;
          float core=1.-smoothstep(.014,.085,abs(d.y));
          float rib=joint(d.y*68.,.18);
          diffuseColor.rgb*=.82+.17*core-.29*rib;
          lighted=farmNight*(.94+1.55*core)*(1.-.43*rib);
        }else if(style>15.5){
          vec3 d=vFinish.xyz-mantel;
          float core=1.-smoothstep(.012,.086,abs(d.y+.023));
          diffuseColor.rgb*=.65+.17*core;
          lighted=max(0.,tableLamp)*(.91+1.82*core);
        }else if(style>14.5){
          float board=vFinish.x/.105;
          float edge=min(vFinish.z+6.9,-4.93-vFinish.z);
          diffuseColor.rgb*=(1.-.37*joint(board,.066)+.23*joint(board-.106,.057))
            *(.74+.26*smoothstep(.0,.24,edge));
        }else if(style>13.5){
          vec3 d=vec3(abs(vFinish.x),vFinish.yz)-gardenBulb;
          float u=abs(d.x)>abs(d.z) ? d.z:d.x;
          float shade=1.-smoothstep(.055,.125,abs(d.y));
          float reed=joint(u*92.,.13);
          float core=1.-smoothstep(.018,.119,length(vec2(u,d.y-.015)));
          diffuseColor.rgb*=vec3(.62,.71,.79)*(.82+.18*shade-.22*reed);
          lighted=farmNight*(.35+.79*shade+.94*core)*(1.-.29*reed);
        }else if(style>12.5){
          float u=vFinish.z/.524;
          diffuseColor.rgb*=1.-.46*joint(u,.056)+.36*joint(u-.069,.062)-.15*joint(vFinish.x/.411,.055);
        }else{
          // Reeded glass. The darker cap and foot still read against
          // the cased bulb when the house lights come on at dusk.
          bool wall=style<11.5;
          vec3 glass=wall ? vec3(abs(vFinish.x)-${sconceX},vFinish.y-2.35,vFinish.z+5.108)
            :(vFinish.xyz-vec3(0.,2.756,-6.87))/1.22;
          float u=abs(glass.x)>abs(glass.z) ? glass.z:glass.x;
          float reed=joint(u*106.,.142);
          float inner=1.-smoothstep(.037,.085,abs(u));
          float bulb=1.-smoothstep(.014,.112,length(vec2(u,glass.y*.83)));
          diffuseColor.rgb*=vec3(.7,.79,.87)*(.82+.23*inner-.29*reed);
          lighted=farmNight*(.33+1.28*bulb+.32*inner)*(1.-.24*reed);
        }
      }
      // Both paving batches meet the same gate. Work in the house frame
      // on the last few flags that are owned by the apple stand.
      vec3 approach=vFinish.xyz;
      if(atStand)approach.xz+=vec2(${standSite.x-23}.,${standSite.z-14});
      bool atGate=(hasPorch||atStand) && abs(approach.x)<5.61 &&
        abs(approach.z-gardenBulb.z)<4. && approach.y<1.93;
      bool flag=atGate && approach.y<.01 && abs(approach.x)<1.03;
      bool edging=hasPorch && abs(approach.z-bedBulb.z)<1.12 &&
        abs(abs(approach.x)-bedBulb.x)<2.81 && approach.y<.27 && style==8.;
      if(edging){
        // Foundation shade, damp joints and a darker course at grade.
        diffuseColor.rgb*=(.54+.46*smoothstep(.0,.197,approach.y))*(1.-.27*farmWet);
      }
      if(flag){
        float sun=(1.-smoothstep(.0,.88,farmPhase))*(1.-.94*min(1.,farmCover));
        float outer=smoothstep(.72,1.01,abs(approach.x));
        float damp=clamp(.66+.21*sin(6.3*approach.z+3.75*sin(2.5*approach.x))+.18*outer,0.,1.);
        diffuseColor.rgb*=1.-vec3(.73,.67,.53)*sun*postShadow(approach.xz,vPlotSide);
        diffuseColor.rgb*=(1.-.17*outer)*(1.-.35*damp*farmWet);
      }
      if(hasPorch && vFinish.z< -4.6 && vFinish.z> -7.33 && vFinish.y<3.73 && abs(vFinish.x)<7.24){
        // The veranda roof shades the siding up to the belt course.
        // Occlusion increases at the jamb and where the boards meet it.
        vec3 p=vec3(abs(vFinish.x),vFinish.y,-vFinish.z);
        float overhang=1.-smoothstep(4.84,6.95,p.z);
        float day=1.-smoothstep(0.,.81,farmPhase);
        float cover=(1.-smoothstep(3.02,3.71,p.y))*(1.-smoothstep(6.44,7.23,p.x));
        diffuseColor.rgb*=1.-cover*(.09+overhang*(.12+.23*day));
        if(p.y<.68){
          if(tableLamp>=0.){
            vec2 f=vFinish.xz-mantel.xz;
            float base=length(f)-.17;
            vec2 seat=abs(vec2(abs(f.x)-${separation},f.y-.041));
            float chair=length(max(seat-vec2(.251,.223),0.));
            diffuseColor.rgb*=.39+.61*smoothstep(.0,.316,min(chair,base));
          }
          float seam=length(max(vec2(p.x-.79,p.z-4.93),vec2(0.)));
          float post=length(vec2(abs(p.x-1.35),p.z-7.06));
          diffuseColor.rgb*=.55+.45*smoothstep(.024,.37,min(seam,post-.15));
          vec2 mat=vec2(vFinish.x,p.z-5.518);
          vec2 d=vec2(.69,.35)-abs(mat);
          float border=min(d.x,d.y);
          if(p.y>.661 && border>0.){
            // Woven double border and lozenges. Fade the coir fibres
            // as soon as the pixel footprint overtakes the weave.
            float r=length(fwidth(mat));
            float ink=1.-smoothstep(.008,.013+r,abs(border-.042));
            ink=max(ink,1.-smoothstep(.003,.007+r,abs(border-.071)));
            float motif=abs(fract((mat.x+.135)/.27)-.5)+abs(mat.y/.32);
            ink=max(ink,1.-smoothstep(.034,.053+3.*r,abs(motif-.398)));
            float fibre=knot(floor(mat*vec2(277.,193.)))-.5;
            diffuseColor.rgb*=1.-.81*ink+.79*fibre*(1.-smoothstep(.003,.01,r));
          }else if(p.y<.648)diffuseColor.rgb*=.55+.45*(1.-smoothstep(-.068,-.012,border));
        }
      }
    `).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
       totalEmissiveRadiance+=vec3(.93,.528,.178)*lighted;
       // The gate uses the rail batch's survey coordinates even after
       // rebasing. Cut off the warm spill above the two lantern hoods.
       if(farmNight>.001 && abs(vFinish.x-${trailhead.fence})<3. &&
          abs(vFinish.z-(${trailhead.z.toFixed(2)}))<4.){
         vec3 gate=vFinish.xyz-vec3(${trailhead.fence},1.877,${trailhead.z.toFixed(2)});
         vec3 d=vec3(gate.x+.315,gate.y,abs(gate.z)-${trailhead.opening/2});
         float r=dot(d,d);
         float warm=.41*(1.-smoothstep(.06,.47,d.y))*(1.-smoothstep(.85,5.,r))/(.18+r);
         float strip=max(abs(gate.z)-1.18,0.);
         float lip=max(abs(gate.x)-.19,0.);
         float fall=1.101-gate.y;
         warm+=.47*smoothstep(-.07,.08,fall)/(1.+5.*(lip*lip+strip*strip+fall*fall));
         totalEmissiveRadiance+=farmNight*diffuseColor.rgb*vec3(1.,.613,.282)*warm;
       }
       if(hasPorch && farmNight>.001 && approach.y<1.67 && style<16.5 &&
         abs(approach.z-bedBulb.z)<2.5 && abs(abs(approach.x)-bedBulb.x)<2.5){
         vec3 d=vec3(sign(approach.x)*bedBulb.x,bedBulb.yz)-approach;
         float pool=bedPool(approach);
         vec3 spill=diffuseColor.rgb*pool*(edging ? 1.4:.59);
         if(edging && farmWet>.001){
           vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
           eye.z*=vPlotSide;
           spill+=.68*farmWet*wetFlag(d,eye);
         }
         totalEmissiveRadiance+=farmNight*vec3(1.,.619,.305)*spill;
       }
       if(tableLamp>0. && style<15.5 && vFinish.y<2.9 && vFinish.z< -4.7){
         vec3 d=vFinish.xyz-mantel;
         float r=dot(d,d);
         float shield=smoothstep(-.28,-.12,d.y)+smoothstep(.14,.28,d.y);
         float glow=(1.-.79*shield)*(1.-smoothstep(1.4,3.9,r))/(.057+r);
         totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.55,.205)*.71*glow;
       }
       if(atGate && farmNight>.001 && style<13.5){
         float shade=smoothstep(.09,.62,length(vec2(abs(approach.x),approach.z)-gardenBulb.xz));
         vec3 spill=diffuseColor.rgb*gardenPool(approach)*(.143+1.02*shade);
         if(flag && farmWet>.001 && approach.y>.0){
           vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
           eye.z*=vPlotSide;
           vec3 other=vec3(-gardenBulb.x,gardenBulb.yz);
           float spec=wetFlag(gardenBulb-approach,eye)+wetFlag(other-approach,eye);
           float grit=knot(floor(approach.xz*94.));
           float sharp=1.-smoothstep(.004,.014,length(fwidth(approach.xz)));
           spill+=farmWet*spec*(.98+(grit-.5)*sharp);
         }
         totalEmissiveRadiance+=farmNight*vec3(1.,.601,.268)*spill;
       }
       ${dairyGlow("vFinish.xyz","farmNight")}
       if(farmNight>.001 && abs(vFinish.z-(${(yards[0].z-66).toFixed(4)}))<22.){
         vec3 yard=vFinish.xyz-vec3(${yards[0].x}.,${yards[0].level.toFixed(3)},${yards[0].z.toFixed(4)});
         totalEmissiveRadiance+=vec3(1.,.61,.27)*farmNight*diffuseColor.rgb*.65*aisleSpill(yard);
       }
       if(farmNight>.001 && abs(vFinish.z-(${(yards[0].z-62).toFixed(4)}))<15.){
         vec3 yard=vFinish.xyz-vec3(${yards[0].x}.,${yards[0].level.toFixed(3)},${yards[0].z.toFixed(4)});
         vec3 delta=yard-harvestBulb(yard.x);
         vec3 n=inverseTransformDirection(normal,viewMatrix);
         float facing=max(0.,dot(n,normalize(-delta)));
         totalEmissiveRadiance+=vec3(1.,.63,.29)*farmNight*diffuseColor.rgb*harvestPool(delta)*(.23+.97*facing);
       }
       if(farmNight>.001 && abs(vFinish.z-(${orchardEntry.z.toFixed(4)}))<5.){
         vec3 yard=vFinish.xyz-vec3(${yards[0].x}.,${yards[0].level.toFixed(3)},${yards[0].z.toFixed(4)});
         vec2 foot=vec2(abs(yard.x)-${orchardEntry.half},vFinish.z-(${orchardEntry.z.toFixed(4)}));
         float hood=.31+.45*smoothstep(.14,.48,length(foot));
         totalEmissiveRadiance+=vec3(1.,.58,.24)*diffuseColor.rgb*farmNight*gatePool(yard)*hood;
       }
       if(atStand && abs(vFinish.x)<2.01 && vFinish.y>.98 && vFinish.y<.99){
         vec2 p=vFinish.xz;
         vec2 crate=abs(vec2(abs(p.x)-.998,p.y+.453))-vec2(.44,.35);
         float base=length(p-vec2(0.,-.37))-.267;
         diffuseColor.rgb*=.36+.64*smoothstep(-.02,.115,min(max(crate.x,crate.y),base));
       }
       if(atStand && farmNight>.001 && vFinish.x>-.5 && vFinish.y<2.6){
         vec3 yard=vFinish.xyz+vec3(${standSite.x.toFixed(1)},0.,${standSite.z});
         totalEmissiveRadiance+=farmNight*diffuseColor.rgb*vec3(.82,.47,.206)*trellisLight(yard);
       }
       if(atStand && farmNight>.001 && vFinish.y<2.28 && abs(vFinish.x)<2.01){
         // The two copper shades face the fruit. Light falls across the
         // worktop and continues over its front edge onto the paving.
         vec3 d=vec3(abs(vFinish.x)-.998,1.93-vFinish.y,vFinish.z+.46);
         float side=1.-smoothstep(.36,.94,length(d.xz)-.36*d.y);
         vec3 dir=normalize(vec3(-sign(vFinish.x)*d.x,d.y,-d.z));
         float cosine=max(0.,dot(inverseTransformDirection(normal,viewMatrix),dir));
         float beam=smoothstep(-.15,.25,d.y)*(.65+.52*side)*(.42+.58*cosine)/(.58+dot(d,d));
         float edge=smoothstep(-.95,-.67,d.z)*smoothstep(.54,.88,d.y);
         if(vFinish.y<.88)beam*=1.-.79*edge;
         if(abs(vFinish.x)>1.49){
           vec3 q=vec3(abs(vFinish.x),vFinish.yz)-vec3(${signBulb.x},${signBulb.y},${signBulb.z});
           float pool=(1.-smoothstep(.14,.6,length(q.xz)+.3*q.y))*smoothstep(.0,.12,-q.y);
           beam+=pool*.56/(.25+dot(q,q));
         }
         totalEmissiveRadiance+=farmNight*diffuseColor.rgb*vec3(1.02,.665,.32)*beam;
       }
       if(hasPorch && farmNight>.001 && vFinish.x<1.1 && vFinish.z>-.3 && vFinish.y<.72 && style<8.5){
         float shade=1.-smoothstep(.08,.72,vFinish.y);
         totalEmissiveRadiance+=farmNight*diffuseColor.rgb*kitchenLight(vFinish.xz)*shade;
       }
       if(hasPorch && vFinish.z>12.3 && vFinish.z<19.9 && vFinish.y<.02){
         float sun=(1.-smoothstep(.0,.88,farmPhase))*(1.-.94*min(1.,farmCover));
         diffuseColor.rgb*=1.-vec3(.73,.67,.53)*sun*canopyShade(vFinish.xz+vec2(3.2,0.),vPlotSide);
       }
       if(hasPorch && farmNight>.001 && vFinish.z>12.3 && vFinish.z<19.){
         vec3 d=vec3(abs(vFinish.x+3.2)-1.41,vFinish.y-1.882,vFinish.z-14.956);
         float r=dot(d,d);
         totalEmissiveRadiance+=farmNight*diffuseColor.rgb*vec3(1.47,.74,.244)
           *(1.-smoothstep(2.,9.,r))/(.56+r);
       }
       // Project the two wall lights and the pendant onto the exterior
       // cladding, trim and boards only. The indoor circuit is independent.
       if(hasPorch && farmNight>.001 && vFinish.z< -4.64 && vFinish.z> -11. &&
          vFinish.y<3.4 && abs(vFinish.x)<4. && (style<10.5 || style==15.)){
         vec3 d=vec3(abs(vFinish.x)-${sconceX},vFinish.y-2.35,vFinish.z+5.108);
         float pair=(1.-smoothstep(.12,.61,d.y))/(.145+dot(d,d));
         vec3 drop=vFinish.xyz-vec3(0.,2.756,-6.87);
         float pool=(1.-smoothstep(-.16,.26,drop.y))/(.77+dot(drop,drop));
         float facing=smoothstep(4.64,4.73,-vFinish.z)*(1.-smoothstep(3.56,4.,abs(vFinish.x)));
         totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.61,.31)*farmNight*facing*
           smoothstep(-11.,-8.33,vFinish.z)*(pair*.31+pool*1.78);
       }`);
  };
}
