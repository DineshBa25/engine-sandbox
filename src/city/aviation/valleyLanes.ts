import * as T from "three";
import {turnout,vineyardSoil} from "./vineyardLayout";
import {bottomland,crossings,crossLanes,roads,yards,bankLip,waterline,canalStation} from "./farmGround";

const [north,south,sea,west]=bottomland;
const [start,end]=crossLanes.map(line=>line[0][0]);
const reach=94;

// Interpolate the distance to each road over the same triangles as the
// soil. The bends are sampled at terrain vertices. No road texture atlas
// and no extra surface just above the wheels. Mask mixed boundary faces.
export function laneSurvey(land:T.BufferGeometry){
  const p=land.attributes.position;
  const gaps=new T.Float32BufferAttribute(new Float32Array(p.count*4),4);
  const access=new T.Float32BufferAttribute(new Float32Array(p.count*4),4);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)+(north+south)/2,z=p.getZ(i)+(sea+west)/2;
    gaps.setXYZW(i,z-roads[0](x),z-roads[1](x),z-roads[2](x),x-canalStation(z));
    for(const lot of yards){
      if(lot===yards[0] || Math.abs(x-lot.x)>reach)continue;
      const y=(z-lot.z)*Math.sign(lot.d);
      if(y>reach || y< -Math.abs(lot.d)-42)continue;
      const kind=lot.kind==="house" ? -1:lot.kind==="grower" ? 2:1;
      access.setXYZW(i,x-lot.x,y,Math.abs(lot.d),kind);
      break;
    }
  }
  land.setAttribute("laneGap",gaps);
  land.setAttribute("accessFrame",access);
}

export const valleyFunctions=`
  float meetLanes(float a,float b){
    float bend=max(0.,6.-abs(a-b));
    return min(a,b)-bend*bend/24.;
  }
  float lineWear(float radius,float blur){
    return (1.-smoothstep(.054-blur,.054+blur,radius))*(1.-smoothstep(.06,.44,blur));
  }
  float yardRing(vec2 p){
    vec2 corner=abs(p-vec2(29.5,.0))-vec2(18.5,30.);
    return length(max(corner,vec2(.0)))+min(0.,max(corner.x,corner.y))-11.;
  }
`;

// The two gravel roads turn into the cross lanes. The sealed centre
// road continues past the east junction to the existing 11 m village road.
// Keep the original Orchard Walk surface at the visitor entrance.
const axis=crossings.map(({x,z,cs,sn})=>"vec4("+[x,z,cs,sn].map(n=>n.toFixed(6)).join(",")+")");
export const valleySoil=`
  ${vineyardSoil}
  float district=max(smoothstep(1335.,1445.,fieldMetres.x),smoothstep(-1028.,-989.,fieldMetres.y));
  float station=fieldMetres.x;
  bool highway=abs(vLane.y)<25.;
  float offset=highway ? vLane.y : (fieldMetres.y< -760. ? lateral:vLane.z);
  vec4 alignment=highway ? ${axis[1]}:(fieldMetres.y< -760. ? ${axis[0]}:${axis[2]});
  vec2 deltaRoad=fieldMetres-alignment.xy;
  float abscissa=abs(dot(deltaRoad,alignment.zw));
  float tangent=dot(deltaRoad,vec2(-alignment.w,alignment.z));
  float transition=smoothstep(50.,76.,abscissa);
  if(abs(offset)<24.){
    if(station>2080. && fieldMetres.y< -760.)offset=vLane.x;
    offset=mix(tangent,offset,transition);
  }
  float side=abs(offset);
  float limit=highway ? ${south}.:${end}.;
  float toEnd=max(${start}.-station,station-limit);
  float links=max(max(-vLane.x,vLane.z),min(abs(station-${start}.),abs(station-${end}.)));
  float branch=abs(vGate.x);
  float kind=abs(vGate.w);
  // Both endpoints of a triangle must belong to the same lot for its
  // local survey to be valid. Leave the residential courtyard intact.
  float gateway=vGate.y+vGate.z;
  float approach=max(branch,max(-gateway,gateway-vGate.z));
  bool house=vGate.w<-.99;
  bool site=vGate.z>=83.9 && kind>.999 && abs(kind-floor(kind+.5))<.001;
  float feed=site ? approach:999.;
  float deviation=max(toEnd,side);
  float gravelRoad=min(links,feed);
  float blend=district*(1.-weight);
  float pixel=max(footprint.x,footprint.y);
  float loose=dot(gravel.xy,vec2(.23,.11))+.158*chips.g+.075*flecks.b;
  float path=meetLanes(deviation-(highway ? 5.5:3.27),gravelRoad-3.27);
  if(blend>.001 && path<6.2){
    float curve=path+loose;
    float edge=1.-smoothstep(-.22,.36,curve);
    float verge=1.-smoothstep(2.14,5.88,curve+.74*coarse.r);
    float wander=.17*coarse.x+.11*gravel.z+.058*chips.r;
    float along=min(highway ? 999.:deviation,links);
    float tyre=abs(abs(along-1.64+wander)-.81);
    float spur=abs(abs(branch-.02)+wander-.91);
    float junction=smoothstep(2.46,9.8,gateway);
    if(site)tyre=min(tyre,spur+max(0.,-gateway)+.36*(1.-junction));
    float wear=1.-smoothstep(.047,.53,tyre);
    gravelBed=max(gravelBed,blend*edge);
    rutDepth=max(rutDepth,blend*edge*wear);
    float chipsLight=roadChips(fieldMetres,footprint);
    vec3 gravelTint=mix(vec3(.38,.309,.219),vec3(.214,.159,.107),wear);
    gravelTint*=mix(chipsLight,1.,.62*wear)*(1.+.21*gravel.b+.18*chips.r);
    // Worn grass, a scoured inner edge and fine aggregate at the toe.
    vec3 vergeTint=mix(vec3(.109,.161,.039),vec3(.205,.227,.073),
      smoothstep(-.14,.26,gravel.r+coarse.b));
    vergeTint*=1.-.27*(1.-smoothstep(0.,.74,abs(curve-1.38+loose)));
    vec3 ground=mix(vergeTint,gravelTint,edge);
    if(highway || abscissa<61. && deviation<6.){
      float widening=smoothstep(51.,82.,abscissa);
      float width=highway ? 4.6+.9*widening:4.6;
      float lane=3.3+.3*widening;
      float seam=abs(side-.21-.05*gravel.r);
      float polish=1.-smoothstep(.04,.61,abs(abs(side-lane*.5)-.84));
      float seal=1.-smoothstep(-.05,.12,max(side,toEnd)-width+.43*loose);
      vec3 asphalt=vec3(.114,.111,.101)*(1.+.27*gravel.g+.17*chips.g-.14*polish-.13*moisture);
      asphalt*=1.-.13*(1.-smoothstep(.008,.054+.64*pixel,seam));
      float stripe=1.-smoothstep(1.46,1.59+.52*footprint.x,abs(mod(station,12.192)-6.096));
      float doubleLine=1.-smoothstep(81.,83.,abscissa);
      float aa=max(.009,.58*(footprint.y+.37*footprint.x));
      float yellow=mix(lineWear(side,aa)*stripe,lineWear(abs(side-.117),aa),doubleLine);
      float white=lineWear(abs(side-lane),aa)*smoothstep(3.8,6.7,min(links,gateway>0. ? feed:999.));
      float enamel=clamp(.91+.21*gravel.x+.44*flecks.g,.36,1.);
      asphalt=mix(asphalt,vec3(.92,.632,.114),yellow*enamel);
      asphalt=mix(asphalt,vec3(.79,.789,.693),white*enamel);
      float apron=highway ? 1.:1.-smoothstep(53.,60.,abscissa+.63*gravel.r);
      gravelBed=max(gravelBed,blend*seal*apron);
      rutDepth=mix(rutDepth,polish,blend*seal*apron);
      ground=mix(ground,asphalt,seal*apron);
    }
    ${turnout}
    diffuseColor.rgb=mix(diffuseColor.rgb,ground,verge*blend);
  }
  if(site && !house && max(abs(vGate.x),abs(vGate.y))<70.){
    vec2 pos=vGate.xy;
    bool nursery=vGate.w>1.5;
    vec2 q=abs(pos)-vec2(45.,29.);
    float edge=length(max(q,vec2(0.)))+min(max(q.x,q.y),0.)-5.;
    float circuit=nursery ? abs(yardRing(pos)):99.;
    float gravelEdge=min(edge,min(circuit,approach)-3.27);
    float apron=1.-smoothstep(-.26,.45,gravelEdge+1.48*loose);
    float turf=1.-smoothstep(1.8,6.,gravelEdge+.23*gravel.r+.8*coarse.g);
    float tyre=abs(min(circuit,branch)-.93+.08*gravel.b);
    float wear=1.-smoothstep(.05,.5,tyre);
    gravelBed=max(gravelBed,apron);
    rutDepth=max(rutDepth,apron*wear);
    vec3 limestone=mix(vec3(.372,.312,.229),vec3(.23,.166,.101),wear);
    limestone*=roadChips(fieldMetres,footprint)*(1.+.32*gravel.r+.23*chips.g);
    vec3 ground=mix(vec3(.129,.164,.053),limestone,apron);
    if(nursery){
      float garage=max(abs(pos.x+23.)-16.,abs(pos.y+9.)-8.);
      float shed=max(abs(pos.x+25.)-10.,abs(pos.y-17.)-6.5);
      float truck=max(abs(pos.x+4.55)-1.16,abs(pos.y)-4.);
      float shade=min(garage,min(shed,truck));
      ground*=.46+.54*smoothstep(-.34,2.12,shade);
      // Four 61 m hoop houses share a narrow service strip. Round
      // wheel paths meet the gravel headland beyond each end wall.
      float u=pos.x-10.-13.*clamp(floor((pos.x-3.5)/13.),0.,3.);
      float bed=abs(u);
      float rim=max(bed-5.6,abs(pos.y)-30.5);
      float wall=max(bed-5.5,abs(pos.y)-30.4);
      float grass=1.-smoothstep(-.12,.6,rim);
      float mulch=min(min(abs(bed-1.44),abs(bed-3.0)),abs(bed-4.56));
      float row=(1.-smoothstep(.42,.49,mulch+loose*.25))*(1.-smoothstep(26.8,27.2,abs(pos.y)));
      vec3 soil=mix(vec3(.234,.171,.098),vec3(.062,.039,.018),row);
      soil*=max(.34,1.+.68*chips.g+.33*gravel.g+.87*flecks.b);
      ground=mix(ground,soil,grass);
      ground*=1.-.45*(1.-smoothstep(.09,.66,abs(wall)))*smoothstep(.94,1.32,bed);
      float trellis=1.-smoothstep(.37,.89,mulch+loose*.63);
      ground*=1.-grass*(.22+.21*trellis*(1.-smoothstep(26.5,27.46,abs(pos.y))))-.19*row;
      ground*=1.-.09*grass*(1.-smoothstep(.0,.17,abs(mod(pos.y,2.44)-1.22)));
      if(fieldNight>.001 && rim<5.){
        float porch=1.-smoothstep(1.,4.6,length(vec2(u,abs(pos.y)-30.9)));
        float bulbs=.5+.5*cos(.8240243*pos.y);
        totalEmissiveRadiance+=ground*fieldNight*vec3(1.,.67,.33)*
          (1.68*porch+grass*(.53+.84*bulbs)*(1.-smoothstep(.44,4.7,bed)));
      }
      turf=max(turf,grass);
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,ground,turf);
  }
`;

// The channel is part of the field mesh. Its signed station interpolates
// exactly to the bank toes without another surface at the waterline.
export const canalSurface=`
  float bank=abs(vLane.w);
  if(vLane.w< -13. && vLane.w> -31. && fieldMetres.y<703.){
    float path=abs(vLane.w+22.+.18*coarse.r);
    float stop=abs(tangent)+.47*gravel.g;
    float tire=abs(path-.91+.16*gravel.r+.06*chips.r);
    float rut=(1.-smoothstep(.085,.42+.32*pixel,tire))*smoothstep(9.,14.,stop);
    float edge=1.-smoothstep(1.57,2.12,path+.61*gravel.b);
    vec3 grass=mix(vec3(.091,.136,.049),vec3(.136,.173,.058),.53+gravel.g);
    vec3 track=mix(grass,vec3(.284,.196,.117),edge*smoothstep(9.,16.,stop)*.43+.52*rut);
    track*=max(.24,1.+grain+.17*gravel.g+.19*chips.b);
    float gate=1.-smoothstep(4.,8.5,path);
    diffuseColor.rgb=mix(diffuseColor.rgb,track,gate*smoothstep(4.,6.,stop));
  }
  if(bank<16. && fieldMetres.y> -1420. && fieldMetres.y<691.){
    float drain=smoothstep(-1420.,-1391.,fieldMetres.y)*(1.-smoothstep(657.,691.,fieldMetres.y));
    float lip=bank+.37*gravel.g+.23*chips.r+.08*flecks.g;
    float shelf=smoothstep(${waterline},${bankLip},lip);
    float reed=smoothstep(10.1,11.6,lip+.43*gravel.r);
    vec3 earth=mix(vec3(.068,.069,.042),vec3(.248,.198,.134),shelf);
    earth=mix(earth,vec3(.109,.155,.046),reed);
    earth*=max(.25,1.+grain+.46*chips.g+.41*gravel.b);
    // The maintenance path runs along the west side of the cut.
    float cover=1.-smoothstep(12.,15.3,lip);
    float width=max(.045,.59*pixel);
    float stream=1.-smoothstep(${waterline}-width,${waterline}+width,lip);
    vec3 skyGlint=vec3(0.);
    if(stream>.001){
      // Two sheared wave fields move downstream at different speeds.
      // Look across the grain for short crests, along it for reflections.
      vec2 t=vec2(vLane.w,fieldMetres.y);
      vec2 swell=texture2D(roughnessMap,t*vec2(.048,.123)-canalClock*vec2(.006,.021)).rg-.5;
      vec2 ripple=texture2D(roughnessMap,(t+vec2(.12*swell.x,.22*swell.y))*vec2(.13,.318)
        +canalClock*vec2(.016,-.047)).gb-.5;
      float wave=dot(vec4(swell,ripple),vec4(.39,.31,.16,.118));
      vec3 sight=normalize(vEyeRay);
      float tilt=clamp(abs(sight.y)+wave*(1.+moisture),0.,1.);
      float shine=.093+.69*pow(1.-tilt,3.);
      float sky=mix(.29,1.,smoothstep(-.08,.31,tilt+.045*gravel.r));
      sky*=1.-.84*smoothstep(3.8,8.8,bank+wave*8.);
      skyGlint=riverSky*sky*shine*(.61+wave+.13*chips.r)*stream;
      vec3 brine=mix(vec3(.026,.11,.112),vec3(.078,.142,.078),smoothstep(5.,8.9,lip));
      brine*=.76+.22*coarse.r+.16*gravel.g+wave*.46;
      earth=mix(earth,brine,stream);
    }
    float underpass=(1.-smoothstep(4.38,6.3,abs(tangent)))*(1.-smoothstep(25.,30.,abscissa));
    earth*=1.-.74*underpass;
    diffuseColor.rgb=mix(diffuseColor.rgb,earth,cover*drain);
    totalEmissiveRadiance+=skyGlint*drain*(1.-underpass);
    water=mix(water,stream,cover*drain);
  }
`;
