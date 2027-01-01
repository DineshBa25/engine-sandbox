import * as T from "three";
import { centralAvenue,centralBlocks } from "../central";
import { dayShadow } from "../lighting";
import { gardenSeat } from "../park/seaport";
import { promenade, shelters } from "../park/marinaWalk";
import type { groundShade } from "../shade";
import { concreteFinish } from "../weather/concrete";
import type { WeatherFront } from "../weather/conditions";

// The paving joints continue across the ramps in world coordinates. One
// batch also holds the level seating and drinking-water pads off Central.
export function trailPavers(shade:ReturnType<typeof groundShade>,front:WeatherFront) {
  const material=new T.MeshStandardMaterial({roughness:.94});
  shade.receive(material,1,true);
  concreteFinish(material,front);
  const finish=material.onBeforeCompile;
  material.customProgramCacheKey=()=>"greenway-and-pine-pavers";
  material.onBeforeCompile=(s,r)=>{
    finish.call(material,s,r);
    s.uniforms.sunOffset={value:dayShadow};
    s.uniforms.central={value:centralAvenue};
    s.uniforms.gates={value:new T.Vector2(centralBlocks[0].mid,centralBlocks[1].mid)};
    const varying="varying vec2 paverLocal; varying vec2 halfSize;\n";
    s.vertexShader=varying+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      halfSize=.5*vec2(length(instanceMatrix[0].xz),length(instanceMatrix[2].xz));
      paverLocal=position.xz*halfSize*2.;
    `);
    s.fragmentShader=varying+`
      uniform vec2 sunOffset,gates;
      uniform float central;
      float shadeRect(vec2 p,vec2 halfExtent,float blur){
        vec2 d=max(abs(p)-halfExtent,0.);
        return 1.-smoothstep(0.,blur,length(d));
      }
    `+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      vec2 pixel=fwidth(paverLocal)+.0003;
      float sharp=1.-smoothstep(.024,.18,max(pixel.x,pixel.y));
      // Orient the joints with Marina Way's walk. Use city coordinates
      // along the run so the incline and level stretch meet mid-brick.
      bool alongZ=abs(site.x-${promenade.axis})<${promenade.half+.001}
        && site.z>=${promenade.first-.001} && site.z<=${promenade.last+.001};
      vec2 local=alongZ ? paverLocal.yx:paverLocal;
      vec2 span=alongZ ? halfSize.yx:halfSize;
      float run=alongZ ? site.z:site.x;
      bool pad=span.y>1.5;
      vec2 edge=span-abs(local);
      float rim=pad ? min(edge.x,edge.y):edge.y;
      // Staggered sandstone with a dark brick soldier course on each side.
      vec2 pitch=vec2(.48,.305);
      vec2 grid=vec2(run,local.y)/pitch;
      grid.x+=.5*mod(floor(grid.y+.5),2.);
      grid.y+=.5;
      bool trim=rim<.202;
      if(trim) {
        pitch=vec2(.135,.202);
        grid=vec2(pad && edge.x<edge.y ? site.z:run,rim)/pitch;
      }
      vec2 cut=abs(fract(grid+.5)-.5)*pitch;
      float joint=min(cut.x,cut.y);
      float aa=max(pixel.x,pixel.y)*.43;
      float line=1.-smoothstep(.004-aa,.009+aa,joint);
      float lip=1.-smoothstep(.003,.009+aa,abs(joint-.012));
      vec3 brick=trim ? vec3(.48,.32,.25):vec3(1.);
      diffuseColor.rgb*=brick*(.9+.18*seed(floor(grid))-(.58*line-.18*lip)*sharp);
      float side=sign(site.x-central);
      if(pad){
        vec2 uv=paverLocal*side;
        float nearShade=0.;
        float sun=0.;
        vec2 along=site.z-gates;
        vec2 seat=site.xz-vec2(${gardenSeat.x.toFixed(2)},${gardenSeat.z.toFixed(2)});
        if(abs(site.x-${promenade.axis})<5. && site.z>${promenade.first} && site.z<${promenade.last}){
          vec2 stool=site.x<${promenade.axis} ? vec2(${shelters[0].x},${shelters[0].z}):vec2(${shelters[1].x},${shelters[1].z});
          vec2 p=site.xz-stool;
          nearShade=.73*shadeRect(vec2(p.x,abs(p.y)-.883),vec2(.26,.073),.14)
            +.22*shadeRect(p,vec2(.28,1.07),.31)
            +.65*shadeRect(abs(paverLocal)-vec2(1.25,1.58),vec2(.185),.19);
          sun=shadeRect(p-sunOffset*.46,vec2(.27,1.06),.096);
          vec2 slats=paverLocal-sunOffset*2.82;
          float beam=abs(mod(slats.y+.159,.318)-.159);
          sun=max(sun,(1.-smoothstep(.044,.097,beam))*sharp*shadeRect(slats,vec2(1.72,1.96),.058));
        }else if(abs(seat.y)<8. && abs(seat.x)<3.){
          // The Harbor path and the seating pad meet edge to edge.
          // Only the two feet and slats cast shadows onto these pavers.
          nearShade=.71*shadeRect(vec2(abs(seat.x)-.866,seat.y),vec2(.081,.267),.147)
            +.17*shadeRect(seat,vec2(1.06,.25),.296);
          sun=shadeRect(seat-sunOffset*.456,vec2(1.09,.27),.111);
        }else if(halfSize.x>3.){
          // The wider apron on Pine has a transverse bench and a roof.
          vec2 p=paverLocal+vec2(.4,.51);
          nearShade=.67*shadeRect(vec2(abs(p.x)-.931,p.y),vec2(.077,.27),.18);
          sun=shadeRect(paverLocal-sunOffset*2.85,vec2(2.46,1.64),.24);
        }else if((abs(along.x)<abs(along.y) ? along.x:along.y)*side>0.){
          vec2 p=uv+vec2(.1,0.);
          nearShade=.62*shadeRect(vec2(p.x,abs(p.y)-.849),vec2(.32,.111),.17);
          sun=shadeRect(p-sunOffset*side*.49,vec2(.28,.99),.11);
        }else{
          vec2 p=vec2(uv.x-.38,abs(uv.y)-.53);
          nearShade=.74*shadeRect(p,vec2(.18),.19);
          vec2 projected=uv-sunOffset*side*.81;
          sun=shadeRect(vec2(projected.x-.14,abs(projected.y)-.53),vec2(.34,.24),.11);
        }
        diffuseColor.rgb*=(1.-nearShade)*(1.-sun*.44*(1.-lamps));
      }
    `);
  };
  return material;
}
