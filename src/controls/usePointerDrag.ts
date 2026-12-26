import { useEffect, useRef, type PointerEvent } from "react";

type Point = PointerEvent<HTMLElement>;

/** One pointer per surface. Keep other fingers free for pedals and cameras. */
export function usePointerDrag<T>(start:(e:Point)=>T, move:(e:Point,first:T)=>void,
  end:(cancelled:boolean)=>void, cancelOnResize:boolean) {
  const owner = useRef<{id:number; first:T}>();
  const interrupt = useRef(end);
  interrupt.current = end;
  useEffect(() => {
    const cancel = () => {
      if (owner.current === undefined) return;
      owner.current = undefined;
      interrupt.current(true);
    };
    const visibility = () => { if (document.hidden) cancel(); };
    window.addEventListener("blur",cancel);
    window.addEventListener("pagehide",cancel);
    // Rotating can move a pedal or yoke out from under a captured finger.
    // Cancel held sliders too, but keep absolute axes live on toolbar resizes.
    const rotation = window.screen.orientation;
    rotation?.addEventListener("change",cancel);
    window.addEventListener("orientationchange",cancel);
    if (cancelOnResize) window.addEventListener("resize",cancel);
    document.addEventListener("visibilitychange",visibility);
    document.addEventListener("webglcontextlost",cancel,true);
    return () => {
      window.removeEventListener("blur",cancel);
      window.removeEventListener("pagehide",cancel);
      rotation?.removeEventListener("change",cancel);
      window.removeEventListener("orientationchange",cancel);
      window.removeEventListener("resize",cancel);
      document.removeEventListener("visibilitychange",visibility);
      document.removeEventListener("webglcontextlost",cancel,true);
    };
  },[cancelOnResize]);
  function sample(e:Point) {
    if (owner.current?.id === e.pointerId) move(e,owner.current.first);
  }
  function finish(e:Point) {
    if (owner.current?.id !== e.pointerId) return;
    owner.current = undefined;
    end(e.type !== "pointerup");
  }
  return {
    onPointerDown(e:Point) {
      if (owner.current !== undefined || e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      owner.current = {id:e.pointerId,first:start(e)};
      sample(e);
    },
    onPointerMove:sample,
    onPointerUp:finish,
    onPointerCancel:finish,
    onLostPointerCapture:finish,
    onContextMenu:(e:React.MouseEvent) => e.preventDefault(),
  };
}
