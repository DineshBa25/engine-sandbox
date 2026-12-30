import type * as T from "three";
import { crossingCenter, crossingDepth, markedJunctions, mustStop, stopBar, type Lane } from "../junctions";
import { halfRoad, localOffset, medianOffset, travelWidth } from "../plan";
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
      }`);
  };
}
