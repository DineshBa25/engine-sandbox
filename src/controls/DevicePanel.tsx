import { useLayoutEffect, useRef, type ReactNode } from "react";
import "./device.css";

type Props={
  setting:"Tilt"|"Gamepad"; title:string; status:string;
  active:boolean; action:ReactNode; children:ReactNode;
};

export function DevicePanel({setting,title,status,active,action,children}:Props) {
  const tilt=setting==="Tilt";
  const panel=useRef<HTMLElement>(null);
  const previous=useRef(active);
  useLayoutEffect(()=>{
    // Enabling one input can collapse the other just above it. Show the
    // calibration rows once, without moving the list on sensor updates.
    if (active && !previous.current) panel.current?.scrollIntoView({block:"start"});
    previous.current=active;
  },[active]);
  return <section ref={panel} className={"device-panel range-list "+(tilt ? "tilt-panel":"controller-panel")}
    data-setting={setting} aria-label={tilt ? "Motion input":"Gamepad"}
    data-active={active} data-enabled={tilt ? undefined : active}>
    <div className="device-title">
      <div><strong>{title}</strong><span role="status">{status}</span></div>
      {action}
    </div>
    {children}
  </section>;
}
