import type { WebGLRenderer } from "three";
import {cityQuality} from "./quality";

// Cap supersampling in the live city at a full-HD frame. Keep the canvas
// at least CSS resolution and leave the inspection studios at up to 2x.
export function scenePixelRatio(width:number,height:number,dpr:number,inCity:boolean) {
  const native=Math.min(dpr,2);
  return inCity ? Math.min(native,Math.max(1,Math.sqrt(1920*1080/(width*height)))) : native;
}

/** Measure unscaled frame intervals, independent of simulation speed. Only
 * city supersampling changes. A resize or pause breaks a sampling window. */
export function sceneResolution(renderer:Pick<WebGLRenderer,"setDrawingBufferSize">, onResize?:()=>void) {
  let width=0, height=0, dpr=0, inCity=false;
  let mode=cityQuality(), maximum=1, scale=1;
  let last:number|undefined;
  let lastCovered:number|undefined;
  let warmup=12, frames=0, slow=0, fast=0, headroom=0;

  function invalidate() {
    lastCovered=undefined;
  }
  function reset() {
    last=undefined;
    warmup=12;
    frames=slow=fast=headroom=0;
  }
  function apply(next:number, resized=false) {
    invalidate();
    if(resized || next!==scale) {
      scale=next;
      renderer.setDrawingBufferSize(width,height,scale);
      // Reallocating the canvas also clears a paused frame.
      onResize?.();
    }
    reset();
  }
  function resize(w:number,h:number,density:number,city:boolean) {
    const resized=width!==w || height!==h;
    if(!resized && dpr===density && inCity===city)return;
    const continuing=city && inCity;
    width=w; height=h; dpr=density; inCity=city;
    maximum=scenePixelRatio(w,h,dpr,city);
    const next=cityQuality();
    const maintain=continuing && mode===next && next==="Auto";
    mode=next;
    const limit=city && mode==="Performance" ? 1 : maintain ? scale : maximum;
    apply(Math.min(limit,maximum),resized);
  }

  function sample(now:number|undefined) {
    if(!inCity)return;
    if(mode!==cityQuality()) {
      mode=cityQuality();
      apply(mode==="Performance" ? Math.min(1,maximum) : maximum);
    }
    if(mode!=="Auto" || maximum<=1)return;
    if(now===undefined) {
      if(last!==undefined)reset();
      return;
    }
    const dt=last===undefined ? 0 : now-last;
    last=now;
    if(dt<=0 || dt>1000) {
      reset();
      last=now;
      return;
    }
    if(warmup) { warmup--; return; }
    // Demand sustained pressure before shedding detail. Restoring it takes
    // three good windows so a brief lull in traffic cannot cause flicker.
    if(dt>34)slow++;
    if(dt<22)fast++;
    if(++frames<48)return;
    headroom=fast>=42 ? headroom+1 : 0;
    if(slow>=30 && scale>1)apply(Math.max(1,scale-.5));
    else if(headroom>=3 && scale<maximum)apply(Math.min(maximum,scale+.5));
    frames=slow=fast=0;
  }

  // When the camera is covered or inactive, refresh its backdrop at most
  // four times a second, but redraw on the first resized or uncovered frame.
  function frame(now:number|undefined,covered=false) {
    sample(covered ? undefined : now);
    if(covered && now!==undefined && lastCovered!==undefined &&
       now>=lastCovered && now-lastCovered<250)return false;
    lastCovered=covered ? now : undefined;
    return true;
  }
  return {resize,frame,invalidate};
}
