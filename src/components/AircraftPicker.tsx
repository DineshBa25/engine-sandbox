import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { TouchButton, TouchLink } from "../controls/TouchButton";
import { Icon } from "./SimulatorUI";

const aircraft = [
  { name: "Cessna 172S", type: "Skyhawk · Single piston", id: "aircraft", href: "./aircraft.html",
    image:new URL("./skyhawk.webp",import.meta.url).href },
  { name: "Alder Air 738", type: "Airliner · Twin jet", id: "jet", href: "./jet.html",
    image:new URL("./alder-air-738.webp",import.meta.url).href },
  { name: "Alder Air 380", type: "A380 · Four-engine jet", id: "a380", href: "./a380.html",
    image:new URL("./alder-air-380.webp",import.meta.url).href },
] as const;

export type Simulator = typeof aircraft[number]["id"] | "vehicle" | "fleet";
type Destination = "here" | "newTab";

type Props = {
  active:Simulator;
  city:boolean;
  status?:string;
  onChange?:(open:boolean)=>void;
  children:(open:(destination:Destination,trigger:HTMLButtonElement)=>void)=>ReactNode;
};

export function AircraftPicker({active,city,status,onChange,children}:Props) {
  const picker=useRef<HTMLDialogElement>(null);
  const [destination,setDestination]=useState<Destination|null>(null);
  const newTab=destination==="newTab";
  useLayoutEffect(()=>{
    if(destination) picker.current?.showModal();
  },[destination]);

  function open(next:Destination,trigger:HTMLButtonElement) {
    // A held touch dispatches click() without moving focus. Let the native
    // dialog remember the actual opener, including a scrolled map action.
    trigger.focus({preventScroll:true});
    setDestination(next);
    onChange?.(true);
  }
  function closed() {
    setDestination(null);
    onChange?.(false);
  }
  const close=()=>picker.current?.close();
  return <>
    {children(open)}
    {destination && createPortal(<dialog ref={picker} className="aircraft-picker" aria-label="Choose aircraft"
      onClose={closed} onKeyDown={e=>e.stopPropagation()} onClick={e=>{if(e.target===e.currentTarget)close();}}>
      <div>
        <header><span>Choose aircraft
          {city && (status || newTab) && <small role="status">{[status,newTab && "New tab"].filter(Boolean).join(" · ")}</small>}
        </span>
          <TouchButton aria-label="Close aircraft selector" onClick={close}><Icon name="close"/></TouchButton>
        </header>
        {aircraft.map(({id,name,type,href,image})=>{
          const label=<>
            <img width="480" height="240" alt="" src={image}/>
            <span>{name}<small>{id==="a380" && active==="vehicle" && city ? "A380 · Port Alder 36":type}</small>{active===id && <em>Current</em>}</span>
          </>;
          return active===id ?
            <TouchButton key={id} className="aircraft-choice" aria-current="page" onClick={close}>{label}</TouchButton> :
            <TouchLink key={id} className="aircraft-choice" href={href+(city ? id==="a380" && active==="vehicle" ? "?alder":"?city" : "")}
              target={newTab ? "_blank" : undefined} rel={newTab ? "noopener" : undefined}
              onClick={newTab ? close : undefined}>{label}</TouchLink>;
        })}
      </div>
    </dialog>,document.body)}
  </>;
}
