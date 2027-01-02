import { useId, type CSSProperties } from "react";
import "./range.css";

type Props = {
  id?:string; label:string; name?:string; section?:string; touchOnly?:boolean;
  min:number; max:number; step?:number; value:number; text:string;
  valueText?:string; change:(value:number)=>void;
};

/** One native slider and its readout. An explicit ID keeps the engineering
 * controls addressable when their driving equivalents are also mounted. */
export function SettingsRange({id,label,name,section,touchOnly,min,max,step=1,value,text,valueText,change}:Props) {
  const generated=useId();
  const control=id ?? generated;
  return <div className={touchOnly ? "settings-range touch-setting":"settings-range"} data-setting={section}>
    <label htmlFor={control}>{label}</label>
    <output htmlFor={control} id={control+"Value"}>{text}</output>
    <input type="range" id={control} aria-label={name} aria-valuetext={valueText ?? text}
      min={min} max={max} step={step} value={value}
      style={{"--position":100*(value-min)/(max-min)+"%"} as CSSProperties}
      onChange={e=>change(e.target.valueAsNumber)}/>
  </div>;
}
