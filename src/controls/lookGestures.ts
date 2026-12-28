type Point = { x:number; y:number };
type Tap = Point & { time:number };
type Look = {
  active:()=>boolean;
  select?:(x:number,y:number)=>boolean;
  hold?:(x:number,y:number)=>boolean;
  steadyTap?:()=>boolean;
  pan:(dx:number,dy:number)=>void;
  field:()=>number; // vertical field of view in degrees
  zoom:(field:number)=>void;
  reset:()=>void;
};

function distance(a:Point,b:Point) {
  return Math.hypot(a.x-b.x,a.y-b.y);
}

// Projected size is inversely proportional to tan(fov / 2).
// Scale that half-height so scenery follows the fingers on wide lenses too.
function scaledField(field:number,scale:number) {
  if(scale===1)return field;
  return 360/Math.PI*Math.atan(Math.tan(field*Math.PI/360)*scale);
}

/** Seat cameras zoom about the line of sight. Fingers on other surfaces
 * remain free to steer, move the yoke or work a pedal during a pinch. */
export function lookGestures(canvas:HTMLCanvasElement, look:Look) {
  const pointers = new Map<number,Point>();
  let spread = 0, field = 0;
  let tap:Tap | undefined, previous:Tap | undefined;
  let pickedControl=false,consumeTouch=false;

  function clear() {
    pointers.clear();
    tap = previous = undefined;
    pickedControl=consumeTouch=false;
  }
  function down(e:PointerEvent) {
    if (!look.active() || e.button !== 0 || pointers.size >= 2) return;
    pickedControl=false;
    canvas.setPointerCapture(e.pointerId);
    const p = {x:e.clientX,y:e.clientY};
    pointers.set(e.pointerId,p);
    if (pointers.size === 2) {
      tap = previous = undefined;
      const [a,b] = pointers.values();
      spread = distance(a,b);
      field = look.field();
    } else if (e.pointerType === "touch" || look.select) {
      tap = {...p,time:e.timeStamp};
    }
  }
  function move(e:PointerEvent) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    // A small tremor during a long press must not pan the instrument
    // out of focus. Preserve the full delta when a real drag starts.
    if(tap && look.steadyTap?.() && Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<5)return;
    const dx = e.clientX-p.x, dy = e.clientY-p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (pointers.size === 2) {
      // Keep the initial separation as the reference even at a zoom limit.
      const [a,b] = pointers.values();
      const current = distance(a,b);
      if (spread > 5) look.zoom(scaledField(field,spread/Math.max(5,current)));
      else spread = current;
      return;
    }
    if (tap && distance(tap,p)>10) tap = previous = undefined;
    look.pan(dx,dy);
  }
  function end(e:PointerEvent) {
    if (!pointers.delete(e.pointerId)) return;
    if (e.type === "pointerup" && tap && e.timeStamp-tap.time<300) {
      const picked=look.select && Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<5 && look.select(tap.x,tap.y);
      pickedControl=!!picked;
      if(picked || e.pointerType!=="touch")previous=undefined;
      else if (previous && tap.time-previous.time<350 && distance(tap,previous)<24) {
        look.reset();
        previous = undefined;
      } else previous = tap;
    } else {
      if(e.type==="pointerup" && tap && look.hold && e.timeStamp-tap.time>=2000 &&
        Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<5)pickedControl=look.hold(tap.x,tap.y);
      previous = undefined;
    }
    consumeTouch=pickedControl && e.pointerType==="touch" && e.type==="pointerup";
    tap = undefined;
  }
  function wheel(e:WheelEvent) {
    if (!look.active()) return;
    e.preventDefault();
    const amount = e.deltaY * (e.deltaMode ? .03 : .001);
    look.zoom(scaledField(look.field(),Math.exp(Math.max(-.22,Math.min(.22,amount)))));
  }

  const events = new AbortController();
  const options = {signal:events.signal};
  canvas.addEventListener("pointerdown",down,options);
  canvas.addEventListener("pointermove",move,options);
  canvas.addEventListener("pointerup",end,options);
  canvas.addEventListener("pointercancel",end,options);
  canvas.addEventListener("lostpointercapture",end,options);
  // A picked control can open a dialog at pointerup. Suppress the
  // compatibility click on whatever button is now under that finger.
  if(look.select || look.hold)canvas.addEventListener("touchend",e=>{
    if(consumeTouch && e.cancelable)e.preventDefault();
    consumeTouch=false;
  },{...options,passive:false});
  canvas.addEventListener("wheel",wheel,{...options,passive:false});
  canvas.addEventListener("dblclick",()=>{ if (look.active() && !pickedControl) look.reset(); },options);
  canvas.addEventListener("webglcontextlost",clear,options);
  window.addEventListener("blur",clear,options);
  window.addEventListener("pagehide",clear,options);
  window.addEventListener("resize",clear,options);
  document.addEventListener("visibilitychange",()=>{ if (document.hidden) clear(); },options);
  return {clear, dispose:()=>events.abort()};
}
