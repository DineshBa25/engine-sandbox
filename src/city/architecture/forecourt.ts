import * as T from "three";
import { apron, pumpRoof, fuelPad as pad } from "../fuel";
import type { City } from "../scenery";
import { wetPavement } from "../weather/pavement";
import { shelterGLSL } from "../weather/shelter";
import { curbHeight } from "../paving";
import { dayShadow } from "../lighting";
import { garden } from "./marketGarden";

// One continuous surface below all markings. Resolve narrow cuts and grate
// ribs against the pixel footprint so they fade out from the air.
const declarations=shelterGLSL+`
  float strip(float d,float halfWidth,float pixel) {
    return min(1.,2.*halfWidth/pixel)*clamp((halfWidth-d)/pixel+.5,0.,1.);
  }
`;
const paint=`
  vec2 local=pavement-vec2(${pumpRoof.x},${pumpRoof.z});
  vec2 dst=abs(local);
  vec2 px=max(fwidth(local),vec2(.001));
  float footprint=max(px.x,px.y);
  float detail=1.-smoothstep(.016,.12,footprint);
  float grit=(seed(floor(local*80.))-.5)*detail;
  float wear=patches(local*.7)-.5;
  float fleck=patches(local*6.)-.5;
  vec3 tar=vec3(.104,.108,.113)*(1.+.24*wear+.16*fleck+.47*grit);

  // Six rows of saw-cut slabs. Darker wheel paths line up with both
  // sides of each island and soften into the open turning apron.
  vec2 spacing=vec2(${pad.jointX},${pad.jointZ});
  vec2 grid=local/spacing;
  vec2 joint=abs(fract(grid+.5)-.5)*spacing;
  float seam=max(strip(joint.x,.012,px.x),strip(joint.y,.012,px.y));
  float panel=seed(floor(grid))-.5;
  vec3 concrete=vec3(.353,.331,.294)*(1.+.103*panel+.143*wear+.11*fleck+.22*grit);
  concrete*=1.-.68*seam*(1.-smoothstep(.18,.72,footprint));
  float path=min(abs(dst.y-2.8),abs(dst.y-8.84));
  float tread=1.-smoothstep(.09,.51,abs(path-.81+wear*.17));
  float rubber=(.19*tread+.078*(1.-smoothstep(.3,1.4,path)))*(1.-smoothstep(9.,21.,dst.x));
  float pad=strip(dst.x,${pad.halfX.toFixed(1)},px.x)*strip(dst.y,${pad.halfZ},px.y);
  diffuseColor.rgb=mix(tar,concrete,pad)*(1.-rubber*(1.+wear+.34*fleck));

  // Steel trench channels across the two apron entrances. Filter the
  // slots to their average coverage before individual ribs disappear.
  float edge=abs(dst.x-${pad.halfX.toFixed(1)});
  float channel=strip(edge,${pad.grate},px.x)*strip(dst.y,${pad.end},px.y);
  float slots=mix(1.-step(.55,fract(local.y*12.)),.55,smoothstep(.009,.061,px.y));
  float metal=.187-.085*strip(edge,.135,px.x)-.086*slots*strip(edge,.105,px.x);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.89,.96,1.)*metal,channel);

  // Lay the garden pavers in the apron itself. No second surface to
  // shimmer against the asphalt from a moving car or an aircraft.
  vec2 court=vec2(dst.x-${garden.offset.toFixed(1)},pavement.y-(${garden.z.toFixed(2)}));
  vec2 margin=vec2(13.8-abs(court.x),court.y+6.32);
  float inCourt=smoothstep(-px.x,px.x,margin.x)*smoothstep(-px.y,px.y,margin.y);
  if(inCourt>0.){
    vec2 pitch=vec2(.46,.23);
    vec2 tile=court/pitch;
    tile.x+=.5*mod(floor(tile.y),2.);
    vec2 joint=min(fract(tile),1.-fract(tile))*pitch;
    float mortar=max(strip(joint.x,.005,px.x),strip(joint.y,.005,px.y));
    float border=1.-smoothstep(.23-footprint,.23+footprint,min(margin.x,margin.y));
    vec3 stone=mix(vec3(.54,.398,.274),vec3(.22,.105,.062),border);
    float sampleTone=(seed(floor(tile))-.5)*(1.-smoothstep(.05,.23,footprint));
    stone*=1.+.28*sampleTone+.19*fleck+.23*grit+.15*wear-.56*mortar;
    // Project each timber onto the paving. Average the narrow shadows
    // across the pixel, including on the long approach from the street.
    vec2 sun=court-3.216*vec2(sign(local.x)*${dayShadow.x},${dayShadow.y});
    float beam=strip(abs(fract(sun.x/${garden.spacing})-.5)*${garden.spacing},.082,px.x);
    beam*=strip(abs(sun.x),${garden.span/2+.3},px.x)*strip(abs(sun.y),${garden.depth/2},px.y);
    float header=strip(abs(abs(sun.y)-1.92),.15,px.y)*strip(abs(sun.x),7.03,px.x);
    stone*=1.-.47*max(beam,header)*(1.-lamps);
    vec2 feet=abs(vec2(abs(court.x)-3.3,court.y))-vec2(.58,0.);
    float contact=1.-smoothstep(.04,.22,length(vec2(feet.x,max(0.,feet.y-1.04))));
    diffuseColor.rgb=mix(diffuseColor.rgb,stone*(1.-.67*contact),inCourt);
  }
`;

export function forecourtSurface(city:City) {
  const {x,z,length,width}=apron;
  // Ease the last 42 mm up to the park sidewalk over 1.2 m. The
  // walking and tire samples use the same two rows as the mesh.
  const run=1.2,rise=curbHeight-.018;
  const geometry=new T.BoxGeometry(length,.212,width,1,1,2);
  const p=geometry.attributes.position;
  for(let i=0;i<p.count;i++){
    const v=p.getZ(i);
    if(v===0)p.setZ(i,width/2-run);
    if(v>0)p.setY(i,p.getY(i)+rise);
  }
  geometry.translate(x,-.088,z);
  const material=new T.MeshStandardMaterial({roughness:.91});
  city.shade.receive(material,.52,true);
  wetPavement(material,city.front,{key:"forecourt",declarations,paint});
  const slab=new T.Mesh(geometry,material);
  slab.name="Alder Fuel apron and concrete pad";
  slab.receiveShadow=true;
  city.world.add(slab);
  city.pavingTops.add(x,z,length,width,.018);
  city.pavingTops.add(x,z+(width-run)/2,length,run,.018+rise/2,0,rise/run);
}
