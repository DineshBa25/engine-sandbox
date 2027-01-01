import type { City } from "../scenery";
import type { Material } from "three";
import { edge, roadWidth, trailHalfWidth, trailStart } from "./route";
import { crossingBars, crossingCenter, crossingDepth, ridgeJunction } from "../junctions";
import { medianOffset, travelWidth } from "../plan";
import { grooveStart, grooveEnd, grooveOffset, groovePitch, grooveWidth, highwayLane, lineOffset, passBay, passMedian, passTurn, taperEnd } from "./highway";

// Pavement occupies the first quarter of the terrain atlas. Its UVs
// carry signed cross-road metres and distance along the graded alignment.
// Draw the markings analytically so they stay sharp without a second mesh.
export function highwayPaint(shader:Parameters<Material["onBeforeCompile"]>[0],city:City) {
  city.shade.blockers.apply(shader);
  shader.uniforms.roadWet=city.front.wet;
  shader.fragmentShader=`
    #define STREET_RETROREFLECTION
    #define ROAD_AGGREGATE
    uniform float roadWet;
    float marking(float d,float width,float pixel) {
      return clamp((.5*(width+pixel)-abs(d))/pixel,0.,min(1.,width/pixel));
    }
  `+shader.fragmentShader.replace("#include <highway_paint>",`
    vec3 roadReturn=vec3(0.);
    vec3 aggregate=vec3(0.);
    if(texel.x<.25) {
      vec2 road=vec2((texel.x-.125)*128.,texel.y*40.);
      vec2 pixel=max(fwidth(road),vec2(.002));
      float d=abs(road.x);
      float blend=smoothstep(${edge}.0,${taperEnd}.0,surface.y);
      float inner=mix(${(medianOffset-travelWidth/2).toFixed(3)},${lineOffset},blend);
      inner+=${(passMedian-lineOffset).toFixed(3)}*smoothstep(${passTurn.start}.,${passTurn.z}.,surface.y);
      float outer=inner+mix(${travelWidth},${highwayLane},blend);
      // Round off the no-driving zone, leaving a clear turning circle
      // and two open approaches to the narrower, unpaved forest road.
      float cap=max(0.,surface.y-${passTurn.z}.);
      float radial=length(vec2(d,cap));
      float finish=smoothstep(0.,${trailStart-passTurn.z}.,cap);
      outer=mix(outer,${trailHalfWidth},finish);
      float ringPixel=max(pixel.x,(d*pixel.x+cap*pixel.y)/max(radial,.1));
      float centre=marking(radial-inner,.117,ringPixel);
      float white=marking(d-outer,.14,pixel.x);
      float median=1.-smoothstep(inner-.11,inner,radial);
      float shoulder=smoothstep(outer-.01,outer+.16,d);
      float diagonal=marking(mod(road.y+road.x,4.)-2.,.21,pixel.x+pixel.y);
      float yellow=max(centre,diagonal*median*smoothstep(.25,.72,inner));
      if(surface.y>${passTurn.z-18}. && surface.y<${passTurn.z-10}. && road.x<0.) {
        // A split arrow on the uphill approach points to the trail and
        // the return lane. Keep the stem aligned with the curving lane.
        float u=road.x+(inner+outer)*.5+.17;
        float v=surface.y-${passTurn.z-14}.;
        float stem=marking(u,.23,pixel.x)*marking(v+.78,4.32,pixel.y);
        float head=marking(u,max(0.,.69*(2.92-v)),pixel.x+pixel.y*.35)*marking(v-2.09,1.66,pixel.y);
        float branch=marking(v+.36,.38,pixel.y)*marking(u-.35,.7,pixel.x);
        float tip=marking(v+.36,max(0.,2.7*(1.43-u)),pixel.y+pixel.x*1.35)*marking(u-1.04,.78,pixel.x);
        white=max(white,max(max(head,stem),max(branch,tip)));
      }
      // The apron extends beyond the eight-metre half-width of the
      // texture. Mirror and skew the extra strip instead of stretching
      // a single column of aggregate across the entire shoulder.
      float extra=max(0.,d-8.);
      vec2 paving=vec2(.125+(road.x-2.*sign(road.x)*extra)*.014,texel.y+extra*.013);
      // Fine aggregate repeats across the lane. Gradients come from
      // unwrapped metres to avoid a pale seam at every repeat.
      vec2 grain=road/vec2(3.15,12.6);
      float folded=abs(2.*fract(.5*grain.x+.25)-1.);
      vec3 chips=textureGrad(map,vec2(.016+.218*folded,grain.y),
        dFdx(grain)*vec2(.19,.52),dFdy(grain)*vec2(.19,.52)).rgb;
      vec3 asphalt=mix(texture2D(map,paving).rgb,chips,.86);
      float wheel=abs(abs(d-(inner*(1.-finish)+outer)*.5)-.81);
      float track=1.-smoothstep(.06,.47,wheel);
      if(cap>0.) {
        float returnWheel=abs(abs(radial-${passTurn.radius})-.81);
        track=max(track,.82*(1.-smoothstep(.08,.49,returnWheel)));
      }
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
      if(surface.y>${passTurn.z}.) {
        vec2 bay=abs(vec2(road.x+${passBay.offset},surface.y-${passBay.z}.));
        vec2 corner=bay-vec2(${passBay.halfWidth},${passBay.halfLength});
        float ends=marking(corner.y,.115,pixel.y)*marking(bay.x,${2*passBay.halfWidth+.115},pixel.x);
        float sides=marking(corner.x,.115,pixel.x)*marking(corner.y+.58,1.16,pixel.y);
        white=max(white,max(ends,sides));
        // Match the track and apron UVs across the survey joint. Dust
        // travels back farther between the two tire paths.
        float dust=surface.y-${trailStart}.+2.24-.88*track+1.8*(chips.r-.09)
          +.16*sin(road.x*9.1)+.32*sin(road.x*3.1);
        if(dust>0.) {
          float u=road.x/${trailHalfWidth};
          vec2 uv=vec2((384.+122.*u)/1024.,surface.y/24.);
          vec3 tint=vec3(.933);
          if(abs(u)>1.) {
            float t=(d-${trailHalfWidth})/(${roadWidth(trailStart).toFixed(4)}-${trailHalfWidth});
            uv=vec2((640.+sign(u)*122.*(2.*t-1.))/1024.,surface.y/40.);
            tint=vec3(1.,.855,.617);
          }
          vec3 gravel=textureGrad(map,uv,vec2(pixel.x*.035,0.),vec2(0.,pixel.y*.0417)).rgb;
          float fade=smoothstep(0.,.98,dust);
          asphalt=mix(asphalt,tint*gravel,fade);
          white*=1.-fade;
        }
      }
      float station=mod(road.y,8.)-4.;
      vec2 reflector=vec2(marking(radial-max(0.,inner-.21),.106,ringPixel),marking(d-outer-.12,.102,pixel.x))
        *marking(station,.17,pixel.y);
      reflector*=1.-smoothstep(0.,3.,cap);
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
      aggregate=min(asphalt,vec3(.15))*(.058*(1.-max(white,yellow)));
      roadReturn=(amber*centre+ivory*white)*(.068-.033*roadWet)
        +1.96*(reflector.x*amber+reflector.y*ivory);
    }else`);
}
