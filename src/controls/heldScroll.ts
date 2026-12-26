import { watchControlInterruptions } from "./pageFocus";
import { tapSlop } from "./TouchButton";

/** A pedal can disable native scrolling for the entire touch sequence.
 * Handle one finger inside the panel while other fingers hold controls. Keep
 * single-finger scrolling and gestures inside the panel native. */
export function watchHeldScroll(panel:HTMLElement) {
  let stop:(()=>void)|undefined;
  function start(e:TouchEvent) {
    stop?.();
    if (e.touches.length<2 || e.changedTouches.length!==1) return;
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
      // Lifting an outside pedal or yoke keeps native scrolling disabled
      // until the whole gesture ends. Follow the finger that began here.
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
