import {plot} from "./vineyardLayout";

// Low grazing views can put dozens of vine walls behind the same leaf.
// Move only the hidden foot of a distant panel up its own edge. Matching
// UVs and vertex colours leave the exposed upper outline at full scale.
// The main camera and mirror have independent cameraPosition uniforms.
export function cropCanopy(vertex:string){
  return "attribute vec4 canopy;\n"+vertex.replace("#include <begin_vertex>",`#include <begin_vertex>
    if (canopy.y!=0.) {
      // Port Alder translates, rotates and uniformly scales its world.
      vec3 delta=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
      vec3 eye=delta*mat3(modelMatrix)/dot(modelMatrix[0].xyz,modelMatrix[0].xyz);
      float distanceXZ=length(eye.xz);
      // At arm's length the folded shoots form the outer canopy. Keep
      // the flat backing inside them, clear of the fruit and new tips.
      float close=1.-smoothstep(2.,5.,distanceXZ);
      if (canopy.y<0.) {
        transformed.xy-=close*vec2(canopy.x*.46,.21);
        vColor.rgb*=1.-.6*close;
      }
      if(canopy.y>0.) {
        float trim=0.;
        if (canopy.z<0.) {
          // Stems behind the first few drills disappear into the flowers.
          float low=1.-smoothstep(.08,.29,abs(eye.y)/max(1.,distanceXZ));
          trim=.55*low*smoothstep(10.,32.,distanceXZ)*smoothstep(1.,7.,-canopy.z);
        } else {
          transformed.xy+=close*vec2(-canopy.x*.24,.32);
          vColor.rgb*=1.-.66*close;
          // Preserve both sides down the aisle, nearby, and from the air.
          // Across a row the opposite wall lies under the near curtain.
          float across=abs(eye.x);
          float low=1.-smoothstep(.13,.36,abs(eye.y)/max(1.,across));
          float overlap=low*smoothstep(10.,26.,across);
          if (eye.x*canopy.x<0.) {
            trim=overlap;
          } else {
            // Keep the first three rows on either side of the service
            // aisle intact. Leave enough at both row ends to see diagonally
            // between the nearest vines when driving along the headland.
            float reach=${3*plot.spacing}*abs(eye.z)/max(1.,across);
            float inside=smoothstep(reach+1.,reach+6.,canopy.z);
            trim=.51*overlap*inside*step(3.,canopy.w);
          }
        }
        transformed.xy+=trim*canopy.xy;
        vMapUv.y+=trim*(canopy.z<0. ? 244. : 176.)/512.;
        vColor.rgb*=1.+trim*(1./(.63+.37*(canopy.z<0. ? 0. : 68./244.))-1.);
      }
    }`);
}
