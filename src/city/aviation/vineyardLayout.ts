import {fieldRise,roads,yards} from "./farmGround";
import {dayShadow} from "../lighting";

export const plot={start:2408,spacing:3.048,rows:60,skip:27,breaks:4,front:13.6,sections:7,span:7.3152};
export const fruitingWire=.801;
export const stop={x:2594,offset:7.1};
export const gate={x:yards[3].x,z:yards[3].z-yards[3].d-14,half:4.31};
export const splitRails=Array.from({length:49},(_,i)=>hillsidePoint(2383+3.42*i,-6.75));
export const railGap=25;
export const signPoint=hillsidePoint(stop.x+10,11.4);
export const rowX=(i:number)=>plot.start+i*plot.spacing;
export const lastVine=rowX(plot.rows-1);
export function hillsidePoint(x:number,d:number){
  const z=roads[0](x)+d;
  return {x,z,y:fieldRise(x,z)-.09};
}
export const endPost=plot.front+plot.span*plot.sections;
export const rowStations=Array.from({length:plot.rows},(_,i)=>i)
  .filter(i=>i<plot.skip || i>=plot.skip+plot.breaks).map(rowX);

type Stamp=(x:number,z:number,a:number,b:number,opacity:number,channel:0|1)=>void;
export function ridgeShade(stamp:Stamp){
  function post(x:number,z:number,h:number){
    stamp(x,z,.46,.46,.82,0);
    for(let t=0;t<h;t+=.29)stamp(x+t*dayShadow.x,z+t*dayShadow.y,.3,.3,.63,1);
  }
  for(const [i,p] of splitRails.entries()){
    if(i===railGap)continue;
    post(p.x,p.z,1.22);
    if(i && i!==railGap+1)for(let j=1;j<12;j++){
      const x=p.x+(splitRails[i-1].x-p.x)*j/12,z=p.z+(splitRails[i-1].z-p.z)*j/12;
      for(const h of [.38,.91])stamp(x+h*dayShadow.x,z+.09+h*dayShadow.y,.34,.26,.62,1);
    }
  }
  for(const x of rowStations){
    const {z}=hillsidePoint(x,plot.front);
    post(x,z,2.);
    post(x,z+endPost-plot.front,2.);
    for(let i=0;i<plot.sections*4;i++){
      const root=z+(i+.5)*plot.span/4;
      stamp(x,root,.38,.4,.91,0);
      stamp(x+dayShadow.x*.47,root+dayShadow.y*.47,.32,.35,.52,1);
    }
    for(let i=0;i<84;i++)stamp(x+dayShadow.x*1.45,z+.61*i+dayShadow.y*1.45,.69,.75,.64,1);
  }
  for(const s of [-1,1]){
    post(signPoint.x-s*.53,signPoint.z+s*.89,2.29);
    post(gate.x+s*gate.half,gate.z,2.1);
    for(let i=1;i<=8;i++){
      const x=gate.x+s*(gate.half+3.12*i);
      post(x,gate.z,1.23);
      stamp(x-s*1.56,gate.z,2.26,.97,.43,0);
    }
  }
}

// The across-slope service aisle, mow strips and end posts follow the
// same survey as the trellises. Keep the ruts under the crop on the soil
// itself, independent of the camera's range to the 3D canopy.
const axis=rowX(plot.skip+(plot.breaks-1)/2);
export const vineyardSoil=`
  if(fieldMetres.x>2366. && fieldMetres.x<2648. && abs(lateral)>3.1 && abs(lateral)<91.){
    float d=lateral;
    float pixelWidth=max(footprint.x,footprint.y);
    float fuzz=gravel.g*.4+chips.a*.18+flecks.b*.06;
    float line=fieldMetres.x;
    float parcel=max(max(2382.-line,line-2625.),max(-81.-d,d-78.));
    float edge=1.-smoothstep(-4.,10.,parcel+fuzz);
    vec3 sod=vec3(.139,.175,.051)*(1.+.46*gravel.r+.34*coarse.b);
    if(d>0.){
      float distanceToRow=abs(mod(line-${plot.start}.+${plot.spacing/2},${plot.spacing})-${plot.spacing/2});
      float drive=abs(line-${axis.toFixed(5)});
      float limits=max(max(${plot.start}.-line,line-${lastVine.toFixed(4)}),
        ${((plot.breaks+1)*plot.spacing/2).toFixed(4)}-drive);
      float bounds=max(limits-1.34,max(${plot.front}-d,d-${endPost.toFixed(4)}));
      float rows=1.-smoothstep(-.18,.57,bounds+fuzz);
      float root=distanceToRow+.38*fuzz;
      float sharp=1.-smoothstep(.48,1.58,footprint.x);
      float shadow=1.-smoothstep(.32,.83,root);
      float strip=1.-smoothstep(.45,.68,root);
      float tyre=1.-smoothstep(.07,.23,abs(root-.79));
      vec3 clay=vec3(.159,.094,.053)*(1.+.52*gravel.g+.48*chips.r);
      vec3 grass=vec3(.096,.164,.043)*(1.+.39*gravel.r-.3*tyre);
      vec3 bed=mix(grass,clay,strip)*(1.-.59*shadow);
      sod=mix(sod,mix(vec3(.094,.141,.039),bed,sharp),rows);
      float crossTrack=min(abs(d-9.7),drive);
      float ruts=abs(crossTrack-.86+fuzz*.47);
      sod=mix(sod,clay,.54*(1.-smoothstep(.08,.36+pixelWidth,ruts)));
      float throat=abs(line-${stop.x}.)+max(0.,d-2.)*1.41-23.;
      float pullOff=max(throat,d-10.3);
      float bay=1.-smoothstep(-.24,.48,pullOff+fuzz);
      float tread=1.-smoothstep(.11,.43,abs(abs(d-${stop.offset})-.89+fuzz));
      vec3 fines=vec3(.353,.276,.187)*(1.+.31*gravel.g+.29*chips.r-.28*tread);
      sod=mix(sod,fines,bay);
    }else{
      float field=max(max(2405.-line,line-2540.),max(10.+d,-72.-d));
      float blooms=1.-smoothstep(-.52,.91,field+fuzz*2.);
      float drill=(.5+.5*cos(line*8.24))*(1.-smoothstep(.1,.59,footprint.x));
      vec3 straw=mix(vec3(.128,.131,.029),vec3(.62,.405,.04),
        clamp(.72+.37*coarse.x+.47*gravel.g+.32*chips.r-.36*drill,0.,1.));
      sod=mix(sod,straw,blooms);
      float rails=1.-smoothstep(.18,.78,abs(d+6.75+fuzz));
      sod*=1.-.39*rails*smoothstep(2380.,2384.,line)*(1.-smoothstep(2545.,2548.,line));
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,sod,edge*(1.-weight));
  }
`;

// The lane shoulder normally fades back to grass. Leave the inside of
// the turnout open, including the two places where the tyre paths join.
export const turnout=`
  if(fieldMetres.y< -760. && side>3.1 && station>2570. && station<2618. && offset>0.){
    float entry=abs(station-${stop.x}.)+max(0.,offset-2.)*1.41-23.;
    float opening=(1.-smoothstep(-1.,.5,entry+loose))*smoothstep(3.1,3.9,side);
    verge*=1.-opening;
  }
`;

export const ridgeLights=`
  if(fieldNight>.001 && abs(fieldMetres.x-${gate.x}.)<14.){
    vec2 door=fieldMetres-vec2(${gate.x}.,${gate.z.toFixed(5)});
    vec2 board=fieldMetres-vec2(${(signPoint.x+.036).toFixed(5)},${(signPoint.z-.516).toFixed(5)});
    bool gateSide=abs(door.y)<7.;
    vec2 p=gateSide ? vec2(abs(door.x)-${gate.half},door.y):board;
    float d=dot(p,p);
    if(d<38.){
      vec3 light=diffuseColor.rgb*(1.-smoothstep(3.,38.,d))*5.3/(1.6+d);
      if(moisture>.01){
        vec3 eye=normalize(vEyeRay);
        if(gateSide)eye.x*=sign(door.x);
        float wet=wetGlint(vec3(0.,gateSide ? 1.96:2.34,0.),vec3(p.x,0.,p.y),eye,rock);
        light+=moisture*wet*max(0.,.71+.53*rock+.3*gravel.g);
      }
      totalEmissiveRadiance+=tungsten*fieldNight*light;
    }
  }
`;
