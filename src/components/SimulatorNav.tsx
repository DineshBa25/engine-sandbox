import { useEffect, useState, type ReactNode } from "react";
import { TouchButton, TouchLink, useTouchButton } from "../controls/TouchButton";
import { AircraftPicker, type Simulator } from "./AircraftPicker";
import { Icon } from "./SimulatorUI";
import "./SimulatorNav.css";

type HeaderProps = {
  active: Simulator;
  city: boolean;
  children?: ReactNode;
  clean?: boolean;
  restoreLabel?: string;
  onClean?: (clean: boolean) => void;
  returnToView?: ()=>void;
  onPickerChange?: (open:boolean)=>void;
  pickerStatus?: string;
};

// On short screens the full flight decks share a temporary camera strip.
// The camera and seat buttons live in each simulator's stage.
function PanelViews() {
  const [open, setOpen] = useState(false);
  const trigger = useTouchButton();
  useEffect(() => {
    if (!open) return;
    function close() { setOpen(false); }
    function escape(e:KeyboardEvent) {
      if (e.key !== "Escape") return;
      close();
      trigger.current?.focus();
    }
    function dismiss(e:MouseEvent) {
      if (!(e.target instanceof Element) || trigger.current?.contains(e.target)) return;
      close();
      if (e.target.closest(".sim-cameras,.glances,.look-tools")) trigger.current?.focus();
    }
    document.addEventListener("keydown", escape);
    document.addEventListener("click", dismiss);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("click", dismiss);
      window.removeEventListener("resize", close);
    };
  }, [open,trigger]);
  return <button ref={trigger} type="button" className="panel-views" title="Camera views"
    aria-label="Camera views" aria-expanded={open} onClick={()=>setOpen(!open)}>
    <Icon name={open ? "close" : "camera"}/>
  </button>;
}

export default function SimulatorNav({active, city, children, clean, restoreLabel="Show controls", onClean, returnToView, onPickerChange, pickerStatus}: HeaderProps) {
  const viewName=active==="vehicle" ? "Road view" : "Flight view";
  const flying = active==="aircraft" || active==="jet" || active==="a380";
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
      {returnToView ? <TouchButton className="sim-return" aria-label={viewName} title={viewName}
        onClick={returnToView}><Icon name={active==="vehicle" ? "drive" : "fly"}/><span>{viewName}</span></TouchButton> : <div className="sim-brand">
        <svg viewBox="0 0 31 20" width="31" height="20" fill="currentColor" aria-hidden="true">
          <path d="M0 19 8 1h6L6 19zm9 0 8-18h6l-8 18zm9 0 8-18h5l-8 18z" />
        </svg>
        <span>ENGINE SIM</span>
      </div>}
      <nav className="sim-nav" aria-label="Simulator">
        {active==="vehicle" ? <span className="sim-tab" aria-current="page">{car}</span> :
          <TouchLink className="sim-tab" href={"./"+(city && active!=="fleet" ? "?city":"")}
            aria-current={active==="fleet" ? "location" : undefined}>{car}</TouchLink>}
        <AircraftPicker active={active} city={city} status={pickerStatus} onChange={onPickerChange}>
          {open=><TouchButton className="sim-tab sim-aircraft" aria-haspopup="dialog"
            aria-current={flying ? "page" : undefined} onClick={e=>open("here",e.currentTarget)}>
            <Icon name="aircraft"/><span>Aircraft</span><Icon name="down"/>
          </TouchButton>}
        </AircraftPicker>
      </nav>
      <div className="sim-tools">
        {flying && returnToView && <PanelViews/>}
        {children}
        {(full || document.fullscreenEnabled) && <TouchButton aria-label={fullscreenLabel}
          title={notice || fullscreenLabel} className={notice ? "screen-retry" : undefined}
          aria-describedby={notice ? "screen-status" : undefined} onClick={toggleFullscreen}>
          <Icon name={full ? "minimize" : "maximize"} />
          {notice && <span aria-hidden="true">Retry</span>}
        </TouchButton>}
        {onClean && <TouchButton aria-label="Hide UI" title="Hide UI" onClick={() => onClean(true)}>
          <Icon name="hide" />
        </TouchButton>}
      </div>
      <span id="screen-status" role="status">{notice}</span>
    </header>
    {clean && <TouchButton className="sim-restore" onClick={() => onClean?.(false)}>
      <Icon name="show" /> {restoreLabel}
    </TouchButton>}
  </>;
}
