import type * as T from "three";
import { crossingCenter, crossingDepth, markedJunctions, mustStop, stopBar, type Lane } from "../junctions";
import { halfRoad, localOffset, medianOffset, travelWidth } from "../plan";
import { airportRoad, depotRoad } from "../aviation/fieldWalks";
import { birchFront, birchLane } from "../central";
import { inlet } from "../drainage";

// The approach type belongs to the incoming lane, including the end
// pointing against the block's drawing direction. Priority streets
// have a zebra but no stop bar. Only actual turn pockets get a wider bar.
const priority=1,stop=2,dividedStop=3,signal=4,dividedSignal=5,pocket=6;
export function approachPaint(lane:Lane){
  const divided=lane.offset===medianOffset;
  if(lane.to.signal)return lane.leftBay ? pocket:divided ? dividedSignal:signal;
  if(mustStop(lane))return divided ? dividedStop:stop;
  return markedJunctions.includes(lane.to) ? priority:0;
}

// Evaluate the footprint of a pixel against a stripe in street metres.
// A distant stop bar grows dimmer as it shrinks below a pixel.
const header=`
  varying vec3 ends;
  float coverage(float d,float radius,float pixel){
    return clamp((min(d+.5*pixel,radius)-max(d-.5*pixel,-radius))/pixel,0.,1.);
  }
`;

export function streetPaint(material:T.MeshStandardMaterial) {
  const base=material.onBeforeCompile;
  material.onBeforeCompile=(shader,renderer)=>{
    base.call(material,shader,renderer);
    shader.vertexShader="attribute vec3 approaches;\nvarying vec3 ends;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>","#include <begin_vertex>\nends=approaches;");
    shader.fragmentShader=header+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      // Sample the same stone sizes in the junction, on its approaches
      // and in a turn bay, regardless of how the paint atlas is stretched.
      vec2 roadPixel=fwidth(pavement);
      float pixelSize=max(roadPixel.x,roadPixel.y);
      float aggregateFade=1.-smoothstep(.12,.67,pixelSize);
      float mottling=0.,chips=0.;
      if(aggregateFade>0.){
        mottling=(patches(pavement*1.79)-.5)*aggregateFade;
        chips=(seed(floor(pavement*91.))-.5)*(1.-smoothstep(.007,.045,pixelSize));
        float fleck=(seed(floor(pavement*22.))-.5)*(1.-smoothstep(.025,.13,pixelSize));
        float asphalt=1.-smoothstep(.1,.25,diffuseColor.r);
        diffuseColor.rgb*=1.+asphalt*(.19*mottling+.65*chips+.32*fleck);
      }

      // The drainage coordinate runs from one inlet to the last,
      // continuously across bays and the two ends of the block.
      float streetInk=0.;
      float s=curbRun.x+${(halfRoad+inlet.setback).toFixed(1)};
      bool nearStart=s<ends.z*.5;
      float kind=floor((nearStart ? ends.x:ends.y)+.5);
      float along=nearStart ? s:ends.z-s;
      float right=nearStart ? -curbRun.y:curbRun.y;
      if(kind>.5 && along<${stopBar+.2}+.5*stepSize.x && stepSize.x<8.){
        float lateral=abs(right);
        float insetLine=along-${crossingCenter};
        bool minor=kind==${stop}. || kind==${dividedStop}.;
        bool divided=kind==${dividedStop}. || kind>=${dividedSignal}.;
        float lane=divided ? ${medianOffset}:${localOffset};
        float halfLane=${(travelWidth/2).toFixed(3)};
        if(minor){
          float gap=${(crossingDepth/2-.09).toFixed(2)};
          streetInk=coverage(abs(insetLine)-gap,.09,stepSize.x);
        }else{
          // Nine 590 mm bars, leaving the tyre paths unpainted.
          float nearest=clamp(floor(lateral/1.75+.5),0.,4.)*1.75;
          streetInk=coverage(lateral-nearest,.295,stepSize.y)
            *coverage(insetLine,${crossingDepth/2},stepSize.x);
        }
        if(kind!=${priority}.){
          float inside=kind==${pocket}. ? 0.:lane;
          streetInk=max(streetInk,coverage(along-${stopBar},.2,stepSize.x)
            *coverage(right-.5*(lane+inside),halfLane+.5*(lane-inside),stepSize.y));
        }
        // Keep the grates and gutter clear. Wheels polish transverse paint
        // more than the short longitudinal bars between the tracks.
        float tracks=abs(abs(lateral-lane)-.79);
        if(kind==${pocket}.)tracks=min(tracks,abs(lateral-.79));
        float worn=1.-smoothstep(.08,.32,tracks);
        streetInk*=coverage(right,${(halfRoad-inlet.gutter).toFixed(2)},stepSize.y);
        streetInk*=clamp(.94+.16*mottling+.3*chips-worn*.22,.42,1.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.807,.735),streetInk);
      }
      // The airfield side stays clear beyond the marked public lot.
      // Follow the unbroken curb through each T. A side street on the
      // opposite verge must not restart the hatch or move a reflector.
      vec2 clearance=vec2(pavement.x-(${depotRoad}.),${birchLane}.-pavement.y);
      bool depot=clearance.x>3.25 && clearance.x<${halfRoad}.
        && pavement.y>${airportRoad+stopBar} && pavement.y<${birchLane-stopBar};
      bool fence=clearance.y>3.25 && clearance.y<${halfRoad}.
        && pavement.x>${depotRoad+stopBar} && pavement.x<${birchFront.north-halfRoad}.;
      if(depot || fence){
        float d=depot ? clearance.x:clearance.y;
        float u=depot ? pavement.y:pavement.x;
        vec2 aa=max(depot ? roadPixel.yx:roadPixel,vec2(.002));
        float legible=1.-smoothstep(.45,1.3,aa.y);
        float edge=${(localOffset+travelWidth/2).toFixed(3)};
        float shoulder=smoothstep(edge-.25,edge-.09,d)*(1.-smoothstep(7.1,7.3,d));
        float dash=coverage(mod(u+d,8.)-4.,.16,aa.x+aa.y);
        float hatch=dash*coverage(d-5.39,1.53,aa.y);
        float ink=max(coverage(d-edge,.06,aa.y),hatch);
        float stud=coverage(mod(u,8.)-4.,.068,aa.x)*coverage(d-edge-.15,.06,aa.y);
        float seam=1.-smoothstep(.02,.08+aa.y,abs(d-edge-.29-.06*mottling));
        vec3 margin=vec3(.073,.082,.088)*(1.+.29*mottling+.55*chips-.2*seam);
        vec3 paint=vec3(.75,.74,.69)*(.93+.12*mottling+.28*chips);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(margin,paint,max(ink,stud)),shoulder*legible);
        streetInk=max(streetInk,legible*(hatch+24.*stud));
      }`);
  };
}
