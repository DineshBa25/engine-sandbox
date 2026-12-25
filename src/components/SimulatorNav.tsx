import { useEffect, useState, type ReactNode } from "react";
import { Icon } from "./SimulatorUI";
import "./SimulatorNav.css";

const pages = [
  { name: "Vehicle", id: "vehicle", href: "./" },
  { name: "Aircraft", id: "aircraft", href: "./aircraft.html" },
  { name: "Jet", id: "jet", href: "./jet.html" },
] as const;

type HeaderProps = {
  active: typeof pages[number]["id"] | "fleet";
  city: boolean;
  children?: ReactNode;
  clean?: boolean;
  restoreLabel?: string;
  onClean?: (clean: boolean) => void;
};

export default function SimulatorNav({active, city, children, clean, restoreLabel="Show controls", onClean}: HeaderProps) {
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
      <div className="sim-brand">
        <svg viewBox="0 0 31 20" width="31" height="20" fill="currentColor" aria-hidden="true">
          <path d="M0 19 8 1h6L6 19zm9 0 8-18h6l-8 18zm9 0 8-18h5l-8 18z" />
        </svg>
        <span>ENGINE SIM</span>
      </div>
      <nav className="sim-nav" aria-label="Simulator">
        {pages.map(({name,id,href}) => {
          const label = <><Icon name={id} /><span>{name}</span></>;
          // The current page is a marker. Tapping it must not restart a drive
          // or flight. The fleet browser still links back to the vehicle studio.
          if (id === active) return <span key={id} className="sim-tab" aria-current="page">{label}</span>;
          const fleet = active === "fleet" && id === "vehicle";
          return <a key={id} className="sim-tab" href={href + (city && !fleet && id !== "jet" ? "?city" : "")}
            aria-current={fleet ? "location" : undefined} aria-label={name} title={name}>{label}</a>;
        })}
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
    {clean && <button className="sim-restore" type="button" onClick={() => onClean?.(false)}>
      <Icon name="show" /> {restoreLabel}
    </button>}
  </>;
}
