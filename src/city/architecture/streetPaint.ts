import type * as T from "three";
import { crossingBars, crossingCenter, crossingDepth, curbLaneEnds, markedJunctions, mustStop, standardBay, stopBar, type Lane } from "../junctions";
import { halfRoad, localOffset, medianOffset, outerOffset, terminalGate, travelWidth } from "../plan";
import { airportRoad, depotRoad } from "../aviation/fieldWalks";
import { birchFront, birchLane } from "../central";
import { inlet } from "../drainage";
import { drivewayHalf, pumpLane, station, stationExits } from "../fuel";

// The approach type belongs to the incoming lane, including the end
// pointing against the block's drawing direction. Priority streets
// have a zebra but no stop bar. The block carries the through lane count.
const priority=1,stop=2,dividedStop=3,signal=4,dividedSignal=5,pocket=6,turnsOnly=7,rightOnly=8,rightStop=9;
// Metres in the atlas. The last quarter of the turn-guide row holds
// a single word mask with an unpainted border for mip filtering.
export const stopStencil={center:14.25,width:3,height:3.5};
// Reuse the word already painted between the two left-turn arrows.
export const onlyStencil={along:standardBay.taper+11.7,side:.06};
export function approachPaint(lane:Lane){
  const divided=lane.offset===medianOffset;
  if(curbLaneEnds(lane))return mustStop(lane) ? rightStop:rightOnly;
  if(lane.to.signal){
    return lane.leftBay ? pocket:divided ? dividedSignal:signal;
  }
  if(mustStop(lane)){
    // Drivers can continue across Airport Road into the private visitor
    // entrance even though through traffic cannot route across the apron.
    if(lane.to.x===terminalGate.x && lane.to.z===terminalGate.z)return stop;
    if(lane.outer && !lane.to.exits.some(e=>e.dx===lane.dx && e.dz===lane.dz))return turnsOnly;
    return divided ? dividedStop:stop;
  }
  return markedJunctions.includes(lane.to) ? priority:0;
}

// Evaluate the footprint of a pixel against a stripe in street metres.
// A distant stop bar grows dimmer as it shrinks below a pixel.
const header=`
  varying vec4 ends;
  float coverage(float d,float radius,float pixel){
    return clamp((min(d+.5*pixel,radius)-max(d-.5*pixel,-radius))/pixel,0.,1.);
  }
`;

export function streetPaint(material:T.MeshStandardMaterial,span:number,height:number,guideRow:number) {
  const edge=(localOffset+travelWidth/2).toFixed(3);
  const yellow=(localOffset-travelWidth/2-.055).toFixed(3);
  const [union,library]=stationExits;
  const base=material.onBeforeCompile;
  material.onBeforeCompile=(shader,renderer)=>{
    base.call(material,shader,renderer);
    shader.vertexShader="attribute vec4 approaches;\nvarying vec4 ends;\n"+shader.vertexShader.replace(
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

      // On straight two-way roads the footprint is very long in the
      // direction of travel. Filter the two yellow lines across the
      // lane only. Even at a shallow angle they keep a dark gap until
      // the gap itself is smaller than one pixel.
      const vec2 atlasSize=vec2(${span.toFixed(1)},${height.toFixed(1)});
      vec2 laneUv=vMapUv*atlasSize;
      vec2 footprint=max(fwidth(laneUv),vec2(.002));
      bool twoWay=laneUv.y>${(height-span).toFixed(1)};
      bool fourLane=ends.w>1.5;
      vec2 lines=vec2(0.),lenses=vec2(0.);
      if(twoWay && footprint.y<1.6){
        float d=abs(laneUv.y-${(height-halfRoad).toFixed(1)});
        float visible=1.-smoothstep(.7,1.6,footprint.y);
        lines.x=coverage(d-${yellow},.055,footprint.y)+coverage(d+${yellow},.055,footprint.y);
        float border=fourLane ? ${(outerOffset+travelWidth/2).toFixed(3)}:${edge};
        lines.y=coverage(d-border,.06,footprint.y);
        if(fourLane){
          // 3 m white stripes with a 9 m gap. Leave a solid approach
          // at each end and centre the wet wheel tracks in both lanes.
          float at=curbRun.x+${(halfRoad+inlet.setback).toFixed(1)};
          // Where the curb lane ends at a signal, make the divider
          // wider and dotted on the approach side only.
          // The approach codes are interpolated by the rasterizer.
          // Round before comparing or some scanlines use the other dash.
          float approach=floor((curbRun.y<0. ? ends.x:ends.y)+.5);
          bool drop=approach==${rightOnly}. || approach==${rightStop}.;
          float period=drop ? 4.5:12.;
          float dash=coverage(mod(at-.5*ends.z+.5*period,period)-.5*period,drop ? .75:1.5,footprint.x);
          float solid=coverage(min(at,ends.z-at),${stopBar+14},footprint.x);
          lines.y+=coverage(d-${edge},drop ? .1:.06,footprint.y)*max(solid,dash);
          float wear=1.-smoothstep(.03,.49,abs(abs(d-${outerOffset})-.79));
          diffuseColor.rgb*=1.-.17*wear*visible;
        }else if(ends.w>.5 && d>5. && d<6.2 && footprint.x<3.){
          // Short parking guides belong only on the local cross section.
          float side=laneUv.y>${(height-halfRoad).toFixed(1)} ? 1.:-1.;
          float post=mod(side*laneUv.x+3.,8.)-4.;
          float tee=max(coverage(post,.56,footprint.x)*coverage(d-5.36,.05,footprint.y),
            coverage(post,.05,footprint.x)*coverage(d-5.64,.23,footprint.y));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.77,.69),tee*visible);
        }
        lines*=visible*clamp(.955+.12*mottling+.22*chips,.6,1.);
        float station=mod(laneUv.x,8.)-4.;
        vec2 offset=vec2(d,d-border-.115);
        if(min(d,abs(offset.y))<.064+.5*footprint.y && footprint.x<6.){
          float face=coverage(station,.052,footprint.x)*visible;
          lenses=face*vec2(coverage(offset.x,.049,footprint.y),coverage(offset.y,.049,footprint.y));
          float base=coverage(station,.074,footprint.x)*visible;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022),base*coverage(min(d,abs(offset.y)),.064,footprint.y));
        }
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.887,.451,.054),lines.x);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.784,.768,.68),lines.y);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.723,.227),lenses.x);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.815,.8,.72),lenses.y);
      }

      // The drainage coordinate runs from one inlet to the last,
      // continuously across bays and the two ends of the block.
      float streetInk=0.;
      float s=curbRun.x+${(halfRoad+inlet.setback).toFixed(1)};
      bool nearStart=s<ends.z*.5;
      float kind=floor((nearStart ? ends.x:ends.y)+.5);
      float along=nearStart ? s:ends.z-s;
      float right=nearStart ? -curbRun.y:curbRun.y;
      bool minor=kind==${stop}. || kind==${dividedStop}. || kind==${turnsOnly}. || kind==${rightStop}.;
      bool divided=kind==${dividedStop}. || kind==${dividedSignal}. || kind==${pocket}.;
      float lane=divided ? ${medianOffset}:${localOffset};
      // Both axes reverse at the other end of the block. The same
      // gradients filter the letters looking in either direction.
      const vec2 wordSize=vec2(2.54,3.12);
      const vec2 wordScale=vec2(${stopStencil.width.toFixed(1)},${stopStencil.height})/atlasSize/wordSize;
      vec2 sx=dFdx(curbRun.yx),sy=dFdy(curbRun.yx);
      float centre=fourLane && right>${edge} ? ${outerOffset}:lane;
      vec2 word=vec2(right-centre,${stopBar+4}-along);
      // Mirror the arrow at a T. Give a dropping curb lane an advance
      // arrow as well, leaving the inside lane open for through traffic.
      bool rightTurn=(kind==${rightOnly}. || kind==${rightStop}.) && right>${edge};
      bool turnLane=kind==${turnsOnly}. ? right>0.:rightTurn;
      float arrowY=word.y+6.;
      if(rightTurn && arrowY< -13.)arrowY+=26.;
      if(turnLane && abs(arrowY)<3. && stepSize.x<1.5){
        float x=word.x*(right>${edge} ? 1.:-1.);
        float y=arrowY;
        float stem=max(abs(x)-.145,abs(y+1.2)-1.2);
        float bend=max(abs(length(vec2(x-.64,y))-.64)-.145,max(x-.64,-y));
        float tip=max(.45-x,x-1.38+1.48*abs(y-.64));
        float aa=max(.012,.58*max(stepSize.x,stepSize.y));
        streetInk=(1.-smoothstep(-aa,aa,min(stem,min(bend,tip))))*(1.-smoothstep(.45,1.5,stepSize.x));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.807,.735),streetInk);
      }
      // A turn-only lane can still have a STOP marking. Keep it closest
      // to the bar and put ONLY midway between the two right arrows.
      vec2 onlyWord=word+vec2(0.,19.);
      if(rightTurn && all(lessThan(abs(onlyWord),wordSize*.5)) && stepSize.x<1.5){
        vec2 center=vec2(${halfRoad+onlyStencil.side},${onlyStencil.along/2})/atlasSize;
        vec2 size=vec2(1.,.5)/atlasSize;
        float face=textureGrad(map,center+onlyWord*size,sx*size,sy*size).r;
        streetInk=smoothstep(.1,.78,face)*(1.-smoothstep(.45,1.5,stepSize.x));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.807,.735),streetInk);
      }
      if(minor && all(lessThan(abs(word),wordSize*.5)) && stepSize.x<1.5){
        vec2 center=vec2(${stopStencil.center},${guideRow.toFixed(1)})/atlasSize;
        float face=textureGrad(map,center+word*wordScale,sx*wordScale,sy*wordScale).r;
        float wheel=1.-smoothstep(.08,.32,abs(abs(word.x)-.79));
        streetInk=smoothstep(.07,.96,face)*clamp(.93+.16*mottling+.3*chips-.24*wheel,.4,1.)
          *(1.-smoothstep(.45,1.5,stepSize.x));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.807,.735),streetInk);
      }
      if(kind>.5 && along<${stopBar+.2}+.5*stepSize.x && stepSize.x<8.){
        float lateral=abs(right);
        float insetLine=along-${crossingCenter};
        float halfLane=${(travelWidth/2).toFixed(3)};
        if(minor){
          float gap=${(crossingDepth/2-.09).toFixed(2)};
          streetInk=coverage(abs(insetLine)-gap,.09,stepSize.x);
        }else{
          // Nine 590 mm bars, leaving the tyre paths unpainted.
          float nearest=clamp(floor(lateral/${crossingBars.pitch}+.5),0.,${crossingBars.eachSide}.)*${crossingBars.pitch};
          streetInk=coverage(lateral-nearest,${crossingBars.width/2},stepSize.y)
            *coverage(insetLine,${crossingDepth/2},stepSize.x);
        }
        if(kind!=${priority}.){
          float inside=kind==${pocket}. ? 0.:lane;
          float outside=fourLane ? ${outerOffset}:lane;
          streetInk=max(streetInk,coverage(along-${stopBar},.2,stepSize.x)
            *coverage(right-.5*(outside+inside),halfLane+.5*(outside-inside),stepSize.y));
        }
        // Keep the grates and gutter clear. Wheels polish transverse paint
        // more than the short longitudinal bars between the tracks.
        float tracks=abs(abs(lateral-(fourLane && lateral>${edge} ? ${outerOffset}:lane))-.79);
        if(kind==${pocket}.)tracks=min(tracks,abs(lateral-.79));
        float worn=1.-smoothstep(.08,.32,tracks);
        streetInk*=coverage(right,${(halfRoad-inlet.gutter).toFixed(2)},stepSize.y);
        streetInk*=clamp(.94+.16*mottling+.3*chips-worn*.22,.42,1.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.807,.735),streetInk);
      }
      // Both station entrances have a dotted lane edge. Keep the far
      // edge and gutter but clear the parking tees by Union Square and
      // interrupt Library's painted median for the left turn.
      float gatePaint=0.;
      float alongGate=pavement.y-(${station.z}.);
      if(abs(alongGate)<${drivewayHalf+1}.){
        float north=pavement.x-(${union.x}.),south=(${library.x}.)-pavement.x;
        bool local=north>3. && north<${halfRoad-inlet.gutter};
        bool arterial=abs(south)<${(medianOffset-travelWidth/2+.32).toFixed(3)} ||
          (south>4.9 && south<${halfRoad-inlet.gutter});
        if(local || arterial){
          float d=local ? north:south;
          float border=local ? ${edge}:${(medianOffset+travelWidth/2).toFixed(3)};
          vec2 aa=max(roadPixel,vec2(.002));
          gatePaint=coverage(alongGate,${drivewayHalf}.,aa.y);
          float dash=coverage(d-border,.06,aa.x)*coverage(mod(alongGate+1.75,3.5)-1.75,.49,aa.y);
          float tread=1.-smoothstep(.15,.65,abs(abs(alongGate)-${pumpLane}));
          vec3 apron=vec3(.084,.085,.091)*(1.+.24*mottling+.61*chips-.09*tread);
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(apron,vec3(.79,.77,.71),dash),gatePaint);
          streetInk=max(streetInk,dash*gatePaint);
        }
      }

      // The airfield side stays clear beyond the marked public lot.
      // Follow the unbroken curb through each T. A side street on the
      // opposite verge must not restart the hatch or move a reflector.
      vec2 clearance=vec2(pavement.x-(${depotRoad}.),${birchLane}.-pavement.y);
      bool depot=clearance.x>3.25 && clearance.x<${halfRoad}.
        && pavement.y>${airportRoad+stopBar} && pavement.y<${birchLane-stopBar};
      bool fence=clearance.y>3.25 && clearance.y<${halfRoad}.
        && pavement.x>${depotRoad+stopBar} && pavement.x<${birchFront.north-halfRoad}.;
      float fieldMask=gatePaint;
      if(depot || fence){
        float d=depot ? clearance.x:clearance.y;
        float u=depot ? pavement.y:pavement.x;
        vec2 aa=max(depot ? roadPixel.yx:roadPixel,vec2(.002));
        float legible=1.-smoothstep(.45,1.3,aa.y);
        float edge=${edge};
        float shoulder=smoothstep(edge-.25,edge-.09,d)*(1.-smoothstep(7.1,7.3,d));
        float dash=coverage(mod(u+d,8.)-4.,.16,aa.x+aa.y);
        float hatch=dash*coverage(d-5.39,1.53,aa.y);
        float ink=max(coverage(d-edge,.06,aa.y),hatch);
        float stud=coverage(mod(u,8.)-4.,.068,aa.x)*coverage(d-edge-.15,.06,aa.y);
        float seam=1.-smoothstep(.02,.08+aa.y,abs(d-edge-.29-.06*mottling));
        vec3 margin=vec3(.073,.082,.088)*(1.+.29*mottling+.55*chips-.2*seam);
        vec3 paint=vec3(.75,.74,.69)*(.93+.12*mottling+.28*chips);
        fieldMask=shoulder*legible;
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(margin,paint,max(ink,stud)),fieldMask);
        streetInk=max(streetInk,fieldMask*(ink+24.*stud));
      }`);
  };
}
