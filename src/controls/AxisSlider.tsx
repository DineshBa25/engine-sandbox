import { TouchCheckboxLabel } from "./TouchButton";
import { useCallback, useId, useRef, useState, type ReactNode } from "react";
import { centeredAxis, maxControlInset, relativePressure, travel } from "./analog";
import { usePointerDrag } from "./usePointerDrag";
import { haptics } from "./haptics";

export function TranslucentSetting({checked,change,flight=false}:{
  checked:boolean; change:(value:boolean)=>void; flight?:boolean;
}) {
  const hint=useId();
  return <TouchCheckboxLabel className="touch-setting touch-center" data-setting="Translucent controls">
    <span>Translucent controls
      <small id={hint}>{flight
        ? "Clear the yoke and pedal backgrounds in both layouts, plus the power control in Flight view."
        : "See through the steering and pedal backgrounds while driving."}</small>
    </span>
    <input type="checkbox" aria-label="Translucent controls" aria-describedby={hint}
      checked={checked} onChange={e=>change(e.target.checked)}/>
  </TouchCheckboxLabel>;
}

export function PedalResponseSetting({label,value,section,change}:{
  label:string; value:number; section?:string; change:(value:number)=>void;
}) {
  return <label className="touch-setting" data-setting={section}>
    {label} <output>{value}%</output>
    <input type="range" aria-label={label} aria-valuetext={value+"%"} min="25" max="75" step="5"
      value={value} onChange={e=>change(+e.target.value)}/>
  </label>;
}

export function EdgeDistanceSetting({label="Distance from edges",value,change}:{
  label?:string; value:number; change:(value:number)=>void;
}) {
  return <label className="touch-setting" data-setting={label}>{label} <output>+{value} px</output>
    <input type="range" aria-label={label} min="0" max={maxControlInset} step="4" value={value}
      aria-valuetext={value ? value+" extra pixels" : "Default"}
      onChange={e=>change(+e.target.value)}/>
  </label>;
}

export function TouchCenterSetting({control, checked, change}:{
  control:"wheel" | "yoke"; checked:boolean; change:(enabled:boolean)=>void;
}) {
  const hint = useId();
  return <TouchCheckboxLabel className="touch-setting touch-center" data-setting={control==="yoke" ? "Yoke and rudder" : undefined}>
    <span>Center on first touch
      <small id={hint}>{control==="wheel"
        ? "Start each drag with the wheel straight, then slide to steer."
        : "Start each drag with the yoke centered, then move to bank or pitch."}</small>
    </span>
    <input type="checkbox" aria-label="Center on first touch" aria-describedby={hint}
      checked={checked} onChange={e=>change(e.target.checked)}/>
  </TouchCheckboxLabel>;
}

export function TouchFeedbackSetting({checked,change}:{checked:boolean;change:(on:boolean)=>void}) {
  const hint = useId();
  const [blocked,setBlocked] = useState(false);
  if (!haptics.available() || !matchMedia("(any-pointer:coarse)").matches) return null;
  return <TouchCheckboxLabel className="touch-setting touch-center">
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
  </TouchCheckboxLabel>;
}

type Axis = ReturnType<typeof centeredAxis>;
type Feedback = ReturnType<typeof haptics.start>;
type Drag = { axes?:{x:Axis; y:Axis}; feedback?:Feedback };

// The pads use pointer capture and have touch-action:none. Claim the
// initial native touch too, before a long drag makes subsequent finger
// taps non-cancelable and prevents TouchButton from handling them.
function ownTouch(e:TouchEvent){
  if(e.cancelable)e.preventDefault();
}

/** One owner per surface, allowing other fingers to operate other axes or the camera. */
export function useDrag(move:(x:number,y:number,feedback?:Feedback)=>void, end:(cancelled:boolean)=>void,
  centerOnTouch=false, vibrate=false, verticalThrow?:number) {
  const surface=useRef<HTMLElement|null>(null);
  const ref=useCallback((next:HTMLElement|null)=>{
    surface.current?.removeEventListener("touchstart",ownTouch);
    next?.addEventListener("touchstart",ownTouch,{passive:false});
    surface.current=next;
  },[]);
  const drag=usePointerDrag<Drag>(e => {
    const first:Drag = {};
    if (vibrate && e.pointerType==="touch" && haptics.available()) first.feedback=haptics.start();
    if (centerOnTouch) {
      const box = e.currentTarget.getBoundingClientRect();
      first.axes = {
        x:centeredAxis(e.clientX, box.width, window.innerWidth),
        y:centeredAxis(e.clientY, box.height, window.innerHeight,verticalThrow),
      };
    }
    return first;
  }, (e,{axes,feedback}) => {
    if (axes) return move(axes.x(e.clientX), axes.y(e.clientY), feedback);
    const box = e.currentTarget.getBoundingClientRect();
    move(travel(e.clientX - box.left, box.width), travel(e.clientY - box.top, box.height), feedback);
  }, end, centerOnTouch);
  return {ref,...drag};
}

type Props = {
  id?:string;
  label:string;
  value:number;
  stepFrom?:number;
  dragFrom?:()=>number;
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

export function AxisSlider({id, label, value, stepFrom=value, dragFrom, change, horizontal, unsigned, shape, hold, tiltActive, centerOnTouch, vibrate, takeover, contact, className, children}:Props) {
  const min = horizontal && !unsigned ? -100 : 0;
  // Moving keyboard focus or releasing an old key must not lift a finger
  // from the brake. Treat key repeat as a continuation of the same press.
  const owner = useRef<string>();
  const startPressure=useRef(0);
  function begin(input:string) {
    if (owner.current===input) return;
    if (owner.current) contact?.(false);
    owner.current=input;
    contact?.(true);
  }
  function end(cancelled:boolean) {
    owner.current=undefined;
    contact?.(false);
    if (!hold || cancelled) change(0);
  }
  const drag = useDrag((x,y,feedback) => {
    takeover?.();
    if (dragFrom && owner.current!=="pointer") startPressure.current=dragFrom();
    begin("pointer");
    const level = horizontal ? unsigned ? x : x * 2 - 1 : 1 - y;
    const result = dragFrom ? relativePressure(startPressure.current,1-2*y,shape) : Math.round((shape ? shape(level) : level) * 100);
    change(result);
    feedback?.(result/100);
  }, end, centerOnTouch || !!dragFrom, vibrate, dragFrom ? 132 : undefined);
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
      if (owner.current==="pointer" || (e.repeat && owner.current!==e.key)) return;
      takeover?.();
      begin(e.key);
      change(step ? Math.min(100, Math.max(min, stepFrom + step)) : e.key === "Home" ? min : 100);
    }}
    onKeyUp={e => { if (owner.current===e.key) end(false); }}
    onBlur={() => { if (owner.current && owner.current!=="pointer") end(false); }}>
    {children}
  </div>;
}
