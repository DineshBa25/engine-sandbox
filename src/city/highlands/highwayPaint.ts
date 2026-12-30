import type { City } from "../scenery";
import type { Material } from "three";
import { edge } from "./route";
import { crossingBars, crossingCenter, crossingDepth, ridgeJunction } from "../junctions";
import { medianOffset, travelWidth } from "../plan";
import { grooveStart, grooveEnd, grooveOffset, groovePitch, grooveWidth, highwayLane, lineOffset, taperEnd } from "./highway";

// Pavement occupies the first quarter of the terrain atlas. Its UVs
// carry signed cross-road metres and distance along the graded alignment.
// Draw the markings analytically so they stay sharp without a second mesh.
export function highwayPaint(shader:Parameters<Material["onBeforeCompile"]>[0],city:City) {
  city.shade.blockers.apply(shader);
  shader.uniforms.roadWet=city.front.wet;
  shader.fragmentShader=`
    #define STREET_RETROREFLECTION
    uniform float roadWet;
    float marking(float d,float width,float pixel) {
      return clamp((.5*(width+pixel)-abs(d))/pixel,0.,min(1.,width/pixel));
    }
  `+shader.fragmentShader.replace("#include <highway_paint>",`
    vec3 roadReturn=vec3(0.);
    if(texel.x<.25) {
      vec2 road=vec2((texel.x-.125)*128.,texel.y*40.);
      vec2 pixel=max(fwidth(road),vec2(.002));
      float d=abs(road.x);
      float blend=smoothstep(${edge}.0,${taperEnd}.0,surface.y);
      float inner=mix(${(medianOffset-travelWidth/2).toFixed(3)},${lineOffset},blend);
      float outer=inner+mix(${travelWidth},${highwayLane},blend);
      float centre=marking(d-inner,.117,pixel.x);
      float white=marking(d-outer,.14,pixel.x);
      float median=1.-smoothstep(inner-.11,inner,d);
      float shoulder=smoothstep(outer-.01,outer+.16,d);
      float diagonal=marking(mod(road.y+road.x,4.)-2.,.21,pixel.x+pixel.y);
      float yellow=max(centre,diagonal*median*smoothstep(.25,.72,inner));
      vec3 asphalt=texture2D(map,vec2(.125+clamp(road.x,-8.,8.)*.014,texel.y)).rgb;
      float wheel=abs(abs(d-(inner+outer)*.5)-.81);
      float track=1.-smoothstep(.06,.47,wheel);
      float seam=marking(d-outer-.17,.048,pixel.x);
      asphalt*=1.-.15*track-.36*seam-.17*median;
      asphalt=mix(asphalt,asphalt*vec3(1.33,1.22,1.13),shoulder);
      // Align the visual grooves with the tire contact band. Fade the
      // repeated detail before individual cuts become subpixel.
      if(surface.y>=${grooveStart}. && surface.y<${grooveEnd}.) {
        float strip=marking(d-outer-${grooveOffset},${grooveWidth},pixel.x);
        float pulse=mod(road.y,${groovePitch})-${groovePitch*.5};
        float detail=1.-smoothstep(.065,.21,pixel.y);
        float cut=marking(pulse,.165,pixel.y);
        float lip=marking(pulse-.073,.026,pixel.y);
        asphalt*=1.+strip*mix(-.20,lip*.61-cut*.54,detail);
      }
      float film=.37+.17*track+.08*sin(road.y*.43+road.x*2.);
      asphalt*=1.-roadWet*film;
      float station=mod(road.y,8.)-4.;
      vec2 reflector=vec2(marking(d-max(0.,inner-.21),.106,pixel.x),marking(d-outer-.12,.102,pixel.x))
        *marking(station,.17,pixel.y);
      // Westview's forest crossing is on the first terrain strip.
      // End the hatching before the bars, leaving both tyre paths clear.
      if(surface.y<${edge+9}.){
        float along=surface.y-${ridgeJunction.z+crossingCenter};
        float nearest=clamp(floor(d/${crossingBars.pitch}+.5),0.,${crossingBars.eachSide}.)*${crossingBars.pitch};
        float bars=marking(d-nearest,${crossingBars.width},pixel.x)*marking(along,${crossingDepth},pixel.y);
        float keep=smoothstep(${crossingDepth/2+.2}-.5*pixel.y,${crossingDepth/2+.2}+.5*pixel.y,along);
        yellow*=keep;
        centre*=keep;
        reflector*=keep;
        white=max(bars,white*keep);
      }
      vec3 amber=vec3(1.,.52,.057),ivory=vec3(.87,.85,.77);
      vec3 paint=mix(mix(asphalt,amber,yellow*.91),ivory,white*.94);
      diffuseColor.rgb*=paint+reflector.x*amber+reflector.y*ivory;
      roadReturn=(amber*centre+ivory*white)*(.068-.033*roadWet)
        +1.96*(reflector.x*amber+reflector.y*ivory);
    }else`);
}
