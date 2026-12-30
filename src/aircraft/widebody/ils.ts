import {strip} from "../flight";
import {bay} from "../gannet";
import {frontCourse,slope} from "../ils";
import type {Circuit} from "./circuit";
import {goAroundPower} from "./flare";
import {groundTrack} from "./wind";

// The bogies reach the pavement farther down the runway than the
// projected glide line. Integrate the reduction in sink over the flare.
export const glideGradient=Math.tan(slope),flareRun=260,contactGradient=.012;
export const flareReduction=(glideGradient-contactGradient)/2;
export const touchdownStation=390;
export const glideAim=touchdownStation-flareReduction*flareRun/glideGradient;

export function approachSignal(s:Circuit){
  if(!s.height || s.manual?.failed || (s.guide && !s.guide.onFinal) || goAroundPower(s) || s.climbRate>1 ||
    (!s.manual && s.phase!=="final" && s.phase!=="flare"))return;
  const {speed,track}=groundTrack(s);
  if(s.alder)return speed>=1 ? frontCourse("36",strip.start-strip.end,glideAim,s.v-strip.start,-s.u,s.height,Math.cos(track)):undefined;
  const along=Math.sin(track),west=along<0,south=s.v>bay.separation/2;
  const offset=s.v-(south ? bay.separation:0);
  // The two parallel approaches have distinct front courses. Leave
  // a gap between them instead of jumping to the other strip mid-turn.
  if(speed<1 || Math.abs(offset)>600)return;
  const runway=west ? (south ? "27L":"27R"):(south ? "09R":"09L");
  return frontCourse(runway,bay.length,glideAim,west ? s.u-bay.length:-s.u,
    west ? offset:-offset,s.height,Math.abs(along));
}
