import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { centeredAxis, travel } from "./analog";
import { haptics } from "./haptics";

export function TouchCenterSetting({control, checked, change}:{
  control:"wheel" | "yoke"; checked:boolean; change:(enabled:boolean)=>void;
}) {
  const hint = useId();
  return <label className="touch-setting touch-center">
    <span>Center on first touch
      <small id={hint}>{control==="wheel"
        ? "Start each drag with the wheel straight, then slide to steer."
        : "Start each drag with the yoke centered, then move to bank or pitch."}</small>
    </span>
    <input type="checkbox" aria-label="Center on first touch" aria-describedby={hint}
      checked={checked} onChange={e=>change(e.target.checked)}/>
  </label>;
}

export function TouchFeedbackSetting({checked,change}:{checked:boolean;change:(on:boolean)=>void}) {
  const hint = useId();
  const [blocked,setBlocked] = useState(false);
  if (!haptics.available() || !matchMedia("(any-pointer:coarse)").matches) return null;
  return <label className="touch-setting touch-center">
    <span>Touch vibration
      <small id={hint} aria-live="polite">{blocked ? "This browser blocked vibration. You can keep using touch."
        : "Feel a short pulse at full travel and when you drag back to neutral."}</small>
    </span>
    <input type="checkbox" aria-label="Touch vibration" aria-describedby={hint} checked={checked}
      onChange={e=>{
        const next = e.target.checked;
        const failed = next && !haptics.preview();
        setBlocked(failed);
        change(next && !failed);
      }}/>
  </label>;
}

type Axis = ReturnType<typeof centeredAxis>;
type Feedback = ReturnType<typeof haptics.start>;
type Drag = { id:number; axes?:{x:Axis; y:Axis}; feedback?:Feedback };

/** One owner per surface, allowing other fingers to operate other axes or the camera. */
export function useDrag(move:(x:number,y:number,feedback?:Feedback)=>void, end:(cancelled:boolean)=>void,
  centerOnTouch=false, vibrate=false, verticalThrow?:number) {
  const owner = useRef<Drag>();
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
    if (centerOnTouch) window.addEventListener("resize",cancel);
    document.addEventListener("visibilitychange",visibility);
    document.addEventListener("webglcontextlost",cancel,true);
    return () => {
      window.removeEventListener("blur",cancel);
      window.removeEventListener("pagehide",cancel);
      window.removeEventListener("resize",cancel);
      document.removeEventListener("visibilitychange",visibility);
      document.removeEventListener("webglcontextlost",cancel,true);
    };
  },[centerOnTouch]);
  function sample(e:PointerEvent<HTMLElement>) {
    if (owner.current?.id !== e.pointerId) return;
    const {axes,feedback} = owner.current;
    if (axes) return move(axes.x(e.clientX), axes.y(e.clientY), feedback);
    const box = e.currentTarget.getBoundingClientRect();
    move(travel(e.clientX - box.left, box.width), travel(e.clientY - box.top, box.height), feedback);
  }
  function finish(e:PointerEvent<HTMLElement>) {
    if (owner.current?.id !== e.pointerId) return;
    owner.current = undefined;
    end(e.type !== "pointerup");
  }
  return {
    onPointerDown(e:PointerEvent<HTMLElement>) {
      if (owner.current !== undefined || e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      owner.current = {id:e.pointerId};
      if (vibrate && e.pointerType==="touch" && haptics.available()) owner.current.feedback=haptics.start();
      if (centerOnTouch) {
        const box = e.currentTarget.getBoundingClientRect();
        owner.current.axes = {
          x:centeredAxis(e.clientX, box.width, window.innerWidth),
          y:centeredAxis(e.clientY, box.height, window.innerHeight,verticalThrow),
        };
      }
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
  id?:string;
  label:string;
  value:number;
  change:(value:number)=>void;
  horizontal?:boolean;
  unsigned?:boolean;
  tiltActive?:boolean;
  centerOnTouch?:boolean;
  vibrate?:boolean;
  takeover?:()=>void;
  contact?:(active:boolean)=>void;
  shape?:(n:number)=>number;
  hold?:boolean;
  className:string;
  children:ReactNode;
};

export function AxisSlider({id, label, value, change, horizontal, unsigned, shape, hold, tiltActive, centerOnTouch, vibrate, takeover, contact, className, children}:Props) {
  const min = horizontal && !unsigned ? -100 : 0;
  const end = (cancelled:boolean) => { if (!hold || cancelled) change(0); };
  const drag = useDrag((x,y,feedback) => {
    takeover?.();
    contact?.(true);
    const level = horizontal ? unsigned ? x : x * 2 - 1 : 1 - y;
    const result = Math.round((shape ? shape(level) : level) * 100);
    change(result);
    feedback?.(result/100);
  }, cancelled => {
    contact?.(false);
    end(cancelled);
  }, centerOnTouch, vibrate);
  const steps:Record<string,number> = {ArrowLeft:-5, ArrowRight:5, ArrowUp:5, ArrowDown:-5};
  return <div id={id} className={className} data-tilt={tiltActive} role="slider" tabIndex={0} aria-label={label}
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
