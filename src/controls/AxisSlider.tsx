import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { travel } from "./analog";

/** One owner per surface, allowing other fingers to operate other axes or the camera. */
export function useDrag(move:(x:number,y:number)=>void, end:(cancelled:boolean)=>void) {
  const owner = useRef<number>();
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
    document.addEventListener("visibilitychange",visibility);
    document.addEventListener("webglcontextlost",cancel,true);
    return () => {
      window.removeEventListener("blur",cancel);
      window.removeEventListener("pagehide",cancel);
      document.removeEventListener("visibilitychange",visibility);
      document.removeEventListener("webglcontextlost",cancel,true);
    };
  },[]);
  function sample(e:PointerEvent<HTMLDivElement>) {
    if (owner.current !== e.pointerId) return;
    const box = e.currentTarget.getBoundingClientRect();
    move(travel(e.clientX - box.left, box.width), travel(e.clientY - box.top, box.height));
  }
  function finish(e:PointerEvent<HTMLDivElement>) {
    if (owner.current !== e.pointerId) return;
    owner.current = undefined;
    end(e.type !== "pointerup");
  }
  return {
    onPointerDown(e:PointerEvent<HTMLDivElement>) {
      if (owner.current !== undefined || e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      owner.current = e.pointerId;
      sample(e);
    },
    onPointerMove:sample,
    onPointerUp:finish,
    onPointerCancel:finish,
    onLostPointerCapture:finish,
    onContextMenu:(e:React.MouseEvent) => e.preventDefault(),
  };
}

type Props = {
  label:string;
  value:number;
  change:(value:number)=>void;
  horizontal?:boolean;
  unsigned?:boolean;
  tiltActive?:boolean;
  takeover?:()=>void;
  shape?:(n:number)=>number;
  hold?:boolean;
  className:string;
  children:ReactNode;
};

export function AxisSlider({label, value, change, horizontal, unsigned, shape, hold, tiltActive, takeover, className, children}:Props) {
  const min = horizontal && !unsigned ? -100 : 0;
  const end = (cancelled:boolean) => { if (!hold || cancelled) change(0); };
  const drag = useDrag((x,y) => {
    takeover?.();
    const level = horizontal ? unsigned ? x : x * 2 - 1 : 1 - y;
    change(Math.round((shape ? shape(level) : level) * 100));
  }, end);
  const steps:Record<string,number> = {ArrowLeft:-5, ArrowRight:5, ArrowUp:5, ArrowDown:-5};
  return <div className={className} data-tilt={tiltActive} role="slider" tabIndex={0} aria-label={label}
    aria-orientation={horizontal ? "horizontal" : "vertical"}
    aria-valuemin={min} aria-valuemax={100} aria-valuenow={value}
    aria-valuetext={value + "%"} {...drag}
    onKeyDown={e => {
      const step = steps[e.key];
      if (!step && e.key !== "Home" && e.key !== "End") return;
      e.preventDefault();
      e.stopPropagation();
      takeover?.();
      change(step ? Math.min(100, Math.max(min, value + step)) : e.key === "Home" ? min : 100);
    }}
    onKeyUp={e => { if (steps[e.key] || e.key === "End" || e.key === "Home") end(false); }}
    onBlur={() => end(false)}>
    {children}
  </div>;
}
