import type { ReactNode } from "react";
import { leverPosition } from "./analog";
import { usePointerDrag } from "./usePointerDrag";

type Props = {
  className:string; children:ReactNode; fine?:boolean;
  value:number; change:(level:number)=>void; trim?:boolean;
};

/** The native slider handles keyboard and accessibility input in both modes. */
export function LeverLabel(props:Props) {
  if (!props.fine) return <label className={props.className}>{props.children}</label>;
  return <FineLever {...props}/>;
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
