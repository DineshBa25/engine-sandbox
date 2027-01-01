import type { WebGLRenderer } from "three";
import type {Pose} from "./plan";
import {cityQuality} from "./quality";

const phonePixels=960*720;

// Cap supersampling in the live city at a full-HD frame. Keep the canvas
// at least CSS resolution and leave the inspection studios at up to 2x.
export function scenePixelRatio(width:number,height:number,dpr:number,inCity:boolean) {
  const native=Math.min(dpr,2);
  return inCity ? Math.min(native,Math.max(1,Math.sqrt(1920*1080/(width*height)))) : native;
}

/** Measure unscaled frame intervals, independent of simulation speed. Only
 * city supersampling changes. A resize or pause breaks a sampling window. */
export function sceneResolution(renderer:Pick<WebGLRenderer,"setDrawingBufferSize">, onResize?:()=>void,
  profile:"flight"|"road"="flight") {
  let width=0, height=0, dpr=0, inCity=false;
  let mode=cityQuality(), maximum=1, scale=1, displayed=1;
  let study:(Pose & {since:number; count:number; budget:number; late:number})|undefined;
  let retry=0;
  let last:number|undefined;
  let lastCovered:number|undefined;
  let warmup=12, frames=0, slow=0, fast=0, headroom=0;
  let roadLimit=1,steady=0,late=0;
  // Remember the scale reached under load. A phone pacing at 30 Hz
  // cannot tell us how much of each frame the GPU actually needed.
  let recoveryBase:number|undefined;
  // A rotation can briefly report a viewport too big for phone detail.
  // Keep the scale off the large surface while the layout settles.
  let phoneStep:{ratio:number;until:number;late:number}|undefined;

  function invalidate() {
    lastCovered=undefined;
  }
  function reset() {
    last=undefined;
    warmup=12;
    frames=slow=fast=headroom=steady=late=0;
  }
  function drawAt(next:number,resized=false) {
    if(resized || next!==displayed) {
      invalidate();
      displayed=next;
      renderer.setDrawingBufferSize(width,height,next);
      // Reallocating the canvas also clears a paused frame.
      onResize?.();
    }
  }
  function apply(next:number, resized=false, base?:number) {
    invalidate();
    study=undefined;
    retry=0;
    recoveryBase=base;
    scale=next;
    drawAt(scale,resized);
    reset();
  }
  function resize(w:number,h:number,density:number,city:boolean,now=last) {
    const resized=width!==w || height!==h;
    if(!resized && dpr===density && inCity===city)return;
    const continuing=city && inCity;
    width=w; height=h; dpr=density; inCity=city;
    maximum=scenePixelRatio(w,h,dpr,city);
    const limitByArea=Math.min(maximum,Math.sqrt(phonePixels/(w*h)));
    roadLimit=profile==="road" && limitByArea>=1.2 ? limitByArea : 1;
    const next=cityQuality();
    const maintain=continuing && mode===next && next==="Auto";
    mode=next;
    // Retain a successful step across rotation only within the new
    // pixel budget. Never carry a phone boost over to a large display.
    let base=maintain ? recoveryBase:undefined;
    let current=base===undefined ? scale:Math.max(base,Math.min(roadLimit,scale));
    if(!maintain || maximum<=1 || now===undefined || retry>now ||
        last!==undefined && (now<last || now-last>1000))phoneStep=undefined;
    else if(base===1 && current===1 && !late && last!==undefined){
      phoneStep={ratio:scale,until:now+3000,late:0};
    }else if(phoneStep){
      if(now>phoneStep.until)phoneStep=undefined;
      else if(roadLimit>1){
        current=Math.min(phoneStep.ratio,roadLimit);
        base=1;
        phoneStep=undefined;
      }
    }
    const limit=city && mode==="Performance" ? 1 : maintain ? current : maximum;
    const chosen=Math.min(limit,maximum);
    const cooldown=maintain ? retry:0;
    apply(chosen,resized,base!==undefined && chosen>base ? base:undefined);
    retry=cooldown;
  }

  // A walker studying a still view can try extra detail even at lower
  // rates. Keep this separate from the sustainable moving scale.
  function standing(now:number,dt:number,p?:Pose) {
    const limit=Math.min(1.5,maximum,Math.sqrt(phonePixels/(width*height)));
    if(!p || scale!==1 || limit<1.2 || now<retry) {
      study=undefined;
      drawAt(scale);
      return;
    }
    if(!study || p.x!==study.x || p.z!==study.z || p.height!==study.height ||
       p.heading!==study.heading || p.pitch!==study.pitch || p.bank!==study.bank) {
      study={...p,since:now,count:0,budget:0,late:0};
      drawAt(scale);
      return;
    }
    if(study.budget) {
      // Ignore an isolated allocation or shader stall. Back off on a
      // sustained slowdown and do not keep retrying at the same stop.
      study.late=Math.max(0,study.late+(dt>study.budget ? 1:-1));
      if(study.late>=5) {
        study=undefined;
        retry=now+30000;
        drawAt(scale);
      }
      return;
    }
    const elapsed=now-study.since,interval=elapsed/++study.count;
    if(elapsed>=1250 && interval>=22 && interval<=51) {
      study.budget=Math.max(34,interval*1.10);
      drawAt(limit);
    }
  }
  function sample(now:number|undefined,walker?:Pose) {
    if(!inCity)return;
    if(mode!==cityQuality()) {
      mode=cityQuality();
      phoneStep=undefined;
      apply(mode==="Performance" ? Math.min(1,maximum) : maximum);
    }
    if(phoneStep){
      if(now===undefined || now>phoneStep.until)phoneStep=undefined;
      else if(last!==undefined){
        phoneStep.late=Math.max(0,phoneStep.late+(now-last>34 ? 1:-1));
        if(now<=last || now-last>1000 || phoneStep.late>=5)phoneStep=undefined;
      }
    }
    if(mode!=="Auto" || maximum<=1)return;
    if(now===undefined) {
      if(last!==undefined)reset();
      study=undefined;
      drawAt(scale);
      return;
    }
    // The first timestamp after a buffer change is a new anchor. Keep
    // a failed trial's cooldown across this frame and ordinary rotation.
    if(last===undefined) { last=now; return; }
    const dt=now-last;
    last=now;
    if(dt<=0 || dt>1000) {
      reset();
      study=undefined;
      retry=0;
      drawAt(scale);
      last=now;
      return;
    }
    if(walker || study)standing(now,dt,walker);
    if(recoveryBase!==undefined) {
      // Keep watching through warmup. Ignore a single upload stall, but
      // undo the last step promptly when the higher density costs frames.
      late=Math.max(0,late+(dt>34 ? 1:-1));
      if(late>=5) {
        const lower=scale>recoveryBase+.5 ? recoveryBase+.5:recoveryBase;
        apply(lower,false,lower>recoveryBase ? recoveryBase:undefined);
        retry=now+30000;
        return;
      }
    }
    if(warmup) { warmup--; return; }
    // Demand sustained pressure before shedding detail. Restoring it takes
    // three good windows so a brief lull in traffic cannot cause flicker.
    if(dt>34)slow++;
    if(dt<22)fast++;
    if(++frames<48)return;
    headroom=fast>=42 ? headroom+1 : 0;
    // Three windows with at least 46 of 48 frames inside 34 ms qualify
    // for a bounded trial, even if the display never reports a 16 ms frame.
    steady=slow<=2 ? steady+1 : 0;
    if(slow>=30 && scale>1)apply(Math.max(1,scale-.5));
    else if(headroom>=3 && scale<maximum)apply(Math.min(maximum,scale+.5));
    else if(steady>=3 && now>=retry && roadLimit-scale>=.15) {
      apply(Math.min(roadLimit,scale+.5),false,recoveryBase??scale);
    }
    frames=slow=fast=0;
  }

  // When the camera is covered or inactive, refresh its backdrop at most
  // four times a second, but redraw on the first resized or uncovered frame.
  function frame(now:number|undefined,covered=false,walker?:Pose) {
    sample(covered ? undefined : now,walker);
    if(covered && now!==undefined && lastCovered!==undefined &&
       now>=lastCovered && now-lastCovered<250)return false;
    lastCovered=covered ? now : undefined;
    return true;
  }
  return {resize,frame,invalidate};
}
