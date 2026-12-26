import { useLayoutEffect, useReducer, useRef, type ReactNode, type TouchEvent } from "react";
import { watchOrientation } from "./pageFocus";
import { leverPosition } from "./analog";
import { usePointerDrag } from "./usePointerDrag";

type Props = {
  className:string; children:ReactNode; fine?:boolean;
  value:number; change:(level:number)=>void; trim?:boolean;
};

/** The native slider handles keyboard and accessibility input in both modes. */
export function LeverLabel(props:Props) {
  if (!props.fine) return <DirectLever {...props}/>;
  return <FineLever {...props}/>;
}

function DirectLever({className,children}:Props) {
  const touching = useRef(false);
  const [revision, replace] = useReducer((n:number)=>n+1,0);
  function track(e:TouchEvent<HTMLLabelElement>) {
    if (e.target instanceof HTMLInputElement) touching.current = e.targetTouches.length > 0;
  }
  useLayoutEffect(()=>watchOrientation(()=>{
    if (!touching.current) return;
    touching.current = false;
    // Blurring a native range leaves its drag active. Replace only the held
    // slider with a fresh input at the same setting, preserving idle focus.
    replace();
  }),[]);
  return <label key={revision} className={className}
    onTouchStartCapture={track} onTouchEndCapture={track} onTouchCancelCapture={track}>
    {children}
  </label>;
}

function FineLever({className,children,value,change,trim}:Props) {
  const drag = usePointerDrag(e=>{
    e.preventDefault();
    return {x:e.clientX, value, width:e.currentTarget.getBoundingClientRect().width};
  },(e,first)=>{
    const level = leverPosition(first.value,e.clientX-first.x,first.width,trim);
    if (level !== value) change(level);
  },()=>{},true);
  return <label className={className+" fine-lever"} {...drag}
    onClick={e=>{ if (!(e.target instanceof HTMLInputElement)) e.preventDefault(); }}>
    {children}
  </label>;
}
