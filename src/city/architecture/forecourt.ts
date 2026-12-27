import * as T from "three";
import { pumpRoof, fuelPad as pad } from "../fuel";
import type { City } from "../scenery";
import { wetPavement } from "../weather/pavement";
import { shelterGLSL } from "../weather/shelter";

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
`;

export function forecourtSurface(city:City,z:number,length:number,width:number) {
  const {x}=pumpRoof;
  const geometry=new T.BoxGeometry(length,.212,width).translate(x,-.088,z);
  const material=new T.MeshStandardMaterial({roughness:.91});
  city.shade.receive(material,.52,true);
  wetPavement(material,city.front,{declarations,paint});
  const slab=new T.Mesh(geometry,material);
  slab.name="Alder Fuel apron and concrete pad";
  slab.receiveShadow=true;
  city.world.add(slab);
  city.pavingTops.add(x,z,length,width,.018);
}
