import { watchControlInterruptions } from "./pageFocus";
import { tapSlop } from "./TouchButton";

/** A pedal can disable native scrolling for the entire touch sequence.
 * Handle only a second finger that starts in the panel. Keep single-finger
 * scrolling and gestures that start entirely inside the panel native. */
export function watchHeldScroll(panel:HTMLElement) {
  let stop:(()=>void)|undefined;
  function start(e:TouchEvent) {
    stop?.();
    if (e.touches.length!==2 || e.changedTouches.length!==1) return;
    const first=e.changedTouches[0];
    for(const touch of e.touches) {
      if (touch.identifier!==first.identifier && touch.target instanceof Node && panel.contains(touch.target)) return;
    }
    const events=new AbortController();
    const unwatch=watchControlInterruptions(cancel,panel);
    let y=first.clientY, dragging=false;
    function cancel() {
      unwatch();
      events.abort();
      stop=undefined;
    }
    stop=cancel;
    panel.addEventListener("touchmove",event=>{
      if (event.touches.length!==2) return cancel();
      for(const point of event.changedTouches) {
        if (point.identifier!==first.identifier) continue;
        const dy=y-point.clientY;
        if (!dragging) {
          if (Math.abs(dy)<=tapSlop) return;
          if (Math.abs(point.clientX-first.clientX)>Math.abs(dy)) return cancel();
          dragging=true;
        }
        if (event.cancelable) event.preventDefault();
        panel.scrollTop+=dy;
        y=point.clientY;
      }
    },{signal:events.signal,passive:false});
    panel.addEventListener("touchend",event=>{
      if (dragging && event.cancelable) event.preventDefault();
      cancel();
    },{signal:events.signal,passive:false});
    panel.addEventListener("touchcancel",cancel,{signal:events.signal});
  }
  panel.addEventListener("touchstart",start,{passive:true});
  return ()=>{
    stop?.();
    panel.removeEventListener("touchstart",start);
  };
}
