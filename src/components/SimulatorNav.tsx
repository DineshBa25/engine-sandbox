import { useEffect, useState, type ReactNode } from "react";
import { Icon } from "./SimulatorUI";
import "./SimulatorNav.css";

const pages = [
  { name: "Vehicle", id: "vehicle", href: "./" },
  { name: "Aircraft", id: "aircraft", href: "./aircraft.html" },
  { name: "Jet", id: "jet", href: "./jet.html" },
] as const;

type HeaderProps = {
  active: typeof pages[number]["id"];
  city: boolean;
  children?: ReactNode;
  clean?: boolean;
  onClean?: (clean: boolean) => void;
};

export default function SimulatorNav({active, city, children, clean, onClean}: HeaderProps) {
  const [full, setFull] = useState(!!document.fullscreenElement);
  useEffect(() => {
    const update = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);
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
        {pages.map(({name,id,href}) => <a key={id}
          href={href + (city && id !== active && id !== "jet" ? "?city" : "")}
          aria-current={id === active ? "page" : undefined} aria-label={name} title={name}>
          <Icon name={id} /><span>{name}</span>
        </a>)}
      </nav>
      <div className="sim-tools">
        {children}
        {document.fullscreenEnabled && <button type="button" aria-label={fullscreenLabel} title={fullscreenLabel}
          onClick={() => full ? document.exitFullscreen() : document.documentElement.requestFullscreen()}>
          <Icon name={full ? "minimize" : "maximize"} />
        </button>}
        {onClean && <button type="button" aria-label="Hide UI" title="Hide UI" onClick={() => onClean(true)}>
          <Icon name="hide" />
        </button>}
      </div>
    </header>
    {clean && <button className="sim-restore" type="button" onClick={() => onClean?.(false)}>
      <Icon name="show" /> Show controls
    </button>}
  </>;
}
