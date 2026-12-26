import { useLayoutEffect, useRef, type ComponentPropsWithoutRef } from "react";
import { watchOrientation } from "./pageFocus";

/** A simulator action that can be tapped while another finger holds an axis.
 * Browsers can omit the click for every finger in a multi-touch gesture. */
export function useTouchButton<T extends HTMLButtonElement | HTMLAnchorElement = HTMLButtonElement>() {
  const ref = useRef<T>(null);
  useLayoutEffect(()=>{
    const button:HTMLElement = ref.current!;
    const link = button instanceof HTMLAnchorElement;
    let finger:{id:number; x:number; y:number} | undefined;
    let stopWatching:(()=>void) | undefined;
    function start(event:TouchEvent) {
      // Preserve native single-finger link gestures such as long press.
      if (link && event.touches.length===1) return;
      if (finger || button.matches(":disabled")) return;
      const touch=event.changedTouches[0];
      finger={id:touch.identifier, x:touch.clientX, y:touch.clientY};
      // The target can still lie under this finger after a turn. Watch
      // only while pressed and ignore same-orientation toolbar resizes.
      stopWatching=watchOrientation(cancel);
      window.addEventListener("blur",cancel);
      window.addEventListener("pagehide",cancel);
      document.addEventListener("visibilitychange",cancel);
    }
    function cancel() {
      if (!finger) return;
      finger=undefined;
      stopWatching?.();
      stopWatching=undefined;
      window.removeEventListener("blur",cancel);
      window.removeEventListener("pagehide",cancel);
      document.removeEventListener("visibilitychange",cancel);
    }
    function track(event:TouchEvent) {
      if (!finger) return;
      for (const point of event.changedTouches) {
        if (point.identifier!==finger.id) continue;
        if (Math.hypot(point.clientX-finger.x,point.clientY-finger.y)>14) return cancel();
        return point;
      }
    }
    function finish(event:TouchEvent) {
      if (link && !finger) return;
      // Claim the tap before dispatching a click so single taps also fire once.
      // React delegates passive touch events, so this listener is local.
      if (!event.cancelable) return cancel();
      event.preventDefault();
      const last=track(event);
      if (!last) return;
      cancel();
      if (button.contains(document.elementFromPoint(last.clientX,last.clientY))) button.click();
    }
    button.addEventListener("touchstart",start,{passive:true});
    button.addEventListener("touchmove",track,{passive:true});
    button.addEventListener("touchend",finish,{passive:false});
    button.addEventListener("touchcancel",cancel);
    return ()=>{
      cancel();
      button.removeEventListener("touchstart",start);
      button.removeEventListener("touchmove",track);
      button.removeEventListener("touchend",finish);
      button.removeEventListener("touchcancel",cancel);
    };
  },[]);
  return ref;
}

export function TouchButton(props:ComponentPropsWithoutRef<"button">) {
  const ref=useTouchButton();
  return <button type="button" {...props} ref={ref}/>;
}

export function TouchLink(props:ComponentPropsWithoutRef<"a">) {
  const ref=useTouchButton<HTMLAnchorElement>();
  return <a {...props} ref={ref}/>;
}
