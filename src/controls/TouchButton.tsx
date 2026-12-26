import { useLayoutEffect, useRef, type ComponentPropsWithoutRef } from "react";
import { watchControlInterruptions } from "./pageFocus";

export const tapSlop=14;

/** A simulator action that can be tapped while another finger holds an axis.
 * Browsers can omit the click for every finger in a multi-touch gesture. */
export function useTouchButton<T extends HTMLButtonElement | HTMLAnchorElement | HTMLLabelElement | HTMLSelectElement = HTMLButtonElement>() {
  const ref = useRef<T>(null);
  useLayoutEffect(()=>{
    const button:HTMLElement = ref.current!;
    const picker = button instanceof HTMLSelectElement ? button : undefined;
    if (picker && !picker.showPicker) return;
    const nativeTap = picker || button instanceof HTMLAnchorElement || button instanceof HTMLLabelElement;
    // Rev can become Park during rollout. Compare action labels rather
    // than live readings inside buttons such as the flight instruments.
    const action=()=>button.getAttribute("aria-label") ?? (button.childElementCount ? null : button.textContent);
    let finger:{id:number; x:number; y:number; action:string|null} | undefined;
    let stopWatching:(()=>void) | undefined;
    function start(event:TouchEvent) {
      // Keep native select, checkbox and long-press behavior for single touches.
      if (nativeTap && event.touches.length===1) return;
      if (finger || button.matches(":disabled")) return;
      const touch=event.changedTouches[0];
      finger={id:touch.identifier, x:touch.clientX, y:touch.clientY, action:action()};
      const stop=watchControlInterruptions(cancel,button);
      // Hide UI can leave the button mounted, then put it back under
      // the same finger. Only watch while pressed. A resize alone is fine.
      const layout=new ResizeObserver(()=>{
        if (!button.getClientRects().length) cancel();
      });
      layout.observe(button,{box:"border-box"});
      stopWatching=()=>{
        layout.disconnect();
        stop();
      };
    }
    function cancel() {
      if (!finger) return;
      finger=undefined;
      stopWatching?.();
      stopWatching=undefined;
    }
    function track(event:TouchEvent) {
      if (!finger) return;
      for (const point of event.changedTouches) {
        if (point.identifier!==finger.id) continue;
        if (Math.hypot(point.clientX-finger.x,point.clientY-finger.y)>tapSlop) return cancel();
        return point;
      }
    }
    function finish(event:TouchEvent) {
      if (nativeTap && !finger) return;
      // Claim the tap before dispatching a click so single taps also fire once.
      // React delegates passive touch events, so this listener is local.
      if (!event.cancelable) return cancel();
      event.preventDefault();
      const last=track(event);
      if (!last) return;
      if (finger?.action!==action()) return cancel();
      cancel();
      if (!button.contains(document.elementFromPoint(last.clientX,last.clientY))) return;
      if (!picker) return button.click();
      // click() cannot open a native list. Use the touch's activation while
      // it's still available and leave keyboard access if the browser declines.
      picker.focus({preventScroll:true});
      try { picker.showPicker(); } catch { /* User activation can expire. */ }
    }
    button.addEventListener("touchstart",start,{passive:true});
    button.addEventListener("touchmove",track,{passive:true});
    button.addEventListener("touchend",finish,{passive:false});
    button.addEventListener("touchcancel",cancel);
    return ()=>{
      // A removed button can still receive touchend. Suppress the browser's
      // delayed click on whatever replaced it under the same finger.
      if(finger)button.addEventListener("touchend",event=>event.preventDefault(),{once:true,passive:false});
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

/** Let the label activate its native checkbox, including taps on the help text. */
export function TouchCheckboxLabel(props:ComponentPropsWithoutRef<"label">) {
  const ref=useTouchButton<HTMLLabelElement>();
  return <label {...props} ref={ref}/>;
}

export function TouchSelect(props:ComponentPropsWithoutRef<"select">) {
  const ref=useTouchButton<HTMLSelectElement>();
  return <select {...props} ref={ref}/>;
}

export function TouchLink(props:ComponentPropsWithoutRef<"a">) {
  const ref=useTouchButton<HTMLAnchorElement>();
  return <a {...props} ref={ref}/>;
}
