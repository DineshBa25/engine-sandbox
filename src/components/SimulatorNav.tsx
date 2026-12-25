import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./SimulatorUI";
import "./SimulatorNav.css";

const aircraft = [
  { name: "Cessna 172S", type: "Skyhawk · Single piston", id: "aircraft", href: "./aircraft.html",
    image:new URL("./skyhawk.webp",import.meta.url).href },
  { name: "Alder Air 738", type: "Airliner · Twin jet", id: "jet", href: "./jet.html",
    image:new URL("./alder-air-738.webp",import.meta.url).href },
] as const;

type HeaderProps = {
  active: typeof aircraft[number]["id"] | "vehicle" | "fleet";
  city: boolean;
  children?: ReactNode;
  clean?: boolean;
  restoreLabel?: string;
  onClean?: (clean: boolean) => void;
  returnToView?: ()=>void;
  onPickerChange?: (open:boolean)=>void;
  pickerStatus?: string;
};

export default function SimulatorNav({active, city, children, clean, restoreLabel="Show controls", onClean, returnToView, onPickerChange, pickerStatus}: HeaderProps) {
  const picker = useRef<HTMLDialogElement>(null);
  const [previews,setPreviews] = useState(false);
  const viewName=active==="vehicle" ? "Road view" : "Flight view";
  const flying = active==="aircraft" || active==="jet";
  const car = <><Icon name="vehicle"/><span>Vehicle</span></>;
  const [full, setFull] = useState(!!document.fullscreenElement);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const update = () => {
      setFull(!!document.fullscreenElement);
      setNotice("");
    };
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);
  async function toggleFullscreen() {
    const exiting = !!document.fullscreenElement;
    try {
      if (exiting) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setFull(!!document.fullscreenElement);
      setNotice(exiting ? "Couldn’t exit full screen. Try again." : "Full screen is unavailable. Try again.");
    }
  }
  const fullscreenLabel = full ? "Exit full screen" : "Full screen";
  return <>
    <header className="sim-header">
      {returnToView ? <button className="sim-return" aria-label={viewName} title={viewName}
        onClick={returnToView}><Icon name={active==="vehicle" ? "drive" : "fly"}/><span>{viewName}</span></button> : <div className="sim-brand">
        <svg viewBox="0 0 31 20" width="31" height="20" fill="currentColor" aria-hidden="true">
          <path d="M0 19 8 1h6L6 19zm9 0 8-18h6l-8 18zm9 0 8-18h5l-8 18z" />
        </svg>
        <span>ENGINE SIM</span>
      </div>}
      <nav className="sim-nav" aria-label="Simulator">
        {active==="vehicle" ? <span className="sim-tab" aria-current="page">{car}</span> :
          <a className="sim-tab" href={"./"+(city && active!=="fleet" ? "?city":"")}
            aria-current={active==="fleet" ? "location" : undefined}>{car}</a>}
        <button type="button" className="sim-tab sim-aircraft" aria-haspopup="dialog"
          aria-current={flying ? "page" : undefined} onClick={()=>{
            if (!picker.current) return;
            setPreviews(true);
            picker.current.showModal();
            onPickerChange?.(true);
          }}>
          <Icon name="aircraft"/><span>Aircraft</span><Icon name="down"/>
        </button>
      </nav>
      <div className="sim-tools">
        {children}
        {(full || document.fullscreenEnabled) && <button type="button" aria-label={fullscreenLabel}
          title={notice || fullscreenLabel} className={notice ? "screen-retry" : undefined}
          aria-describedby={notice ? "screen-status" : undefined} onClick={toggleFullscreen}>
          <Icon name={full ? "minimize" : "maximize"} />
          {notice && <span aria-hidden="true">Retry</span>}
        </button>}
        {onClean && <button type="button" aria-label="Hide UI" title="Hide UI" onClick={() => onClean(true)}>
          <Icon name="hide" />
        </button>}
      </div>
      <span id="screen-status" role="status">{notice}</span>
    </header>
    {createPortal(<dialog ref={picker} className="aircraft-picker" aria-label="Choose aircraft"
      onClose={()=>onPickerChange?.(false)}
      onKeyDown={e=>e.stopPropagation()} onClick={e=>{if(e.target===e.currentTarget)picker.current?.close();}}>
      <div>
        <header><span>Choose aircraft{city && pickerStatus && <small role="status">{pickerStatus}</small>}</span>
          <button aria-label="Close aircraft selector" onClick={()=>picker.current?.close()}><Icon name="close"/></button>
        </header>
        {aircraft.map(({id,name,type,href,image})=>{
          const label=<>
            {previews && <img width="480" height="240" alt="" src={image}/>}
            <span>{name}<small>{type}</small>{active===id && <em>Current</em>}</span>
          </>;
          return active===id ? <button key={id} className="aircraft-choice" aria-current="page" onClick={()=>picker.current?.close()}>{label}</button> :
            <a key={id} className="aircraft-choice" href={href+(city && id==="aircraft" ? "?city" : "")}>{label}</a>;
        })}
      </div>
    </dialog>,document.body)}
    {clean && <button className="sim-restore" type="button" onClick={() => onClean?.(false)}>
      <Icon name="show" /> {restoreLabel}
    </button>}
  </>;
}
