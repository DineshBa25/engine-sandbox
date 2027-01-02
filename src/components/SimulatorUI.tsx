import type { ReactNode } from "react";
import { TouchButton } from "../controls/TouchButton";
import { leverPercent } from "../controls/analog";
import { LeverLabel } from "../controls/LeverLabel";

const icons = {
  menu:"M3 5h18M3 12h18M3 19h18",
  camera:"M3 6h4l2-3h6l2 3h4q1 0 1 1v12q0 1-1 1H3q-1 0-1-1V7q0-1 1-1M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  adjust:"M4 7h4m4 0h8M4 17h8m4 0h4M8 4v6h4V4zM12 14v6h4v-6z",
  horn:"M3 10h4l8-5v14l-8-5H3zM7 14l2 6H6l-2-6M19 8q4 4 0 8",
  vehicle: "m4 10 2-5h12l2 5m-16 0h16l2 3v5H2v-5zM5 14h2m10 0h2M4 18v2m16-2v2",
  aircraft: "M10 8V4a2 2 0 0 1 4 0v4l8 5v2l-8-2v5l3 2v2l-5-1-5 1v-2l3-2v-5l-8 2v-2z",
  jet: "M3 16v-6l2 1 2 3h4L8 4h3l6 10h2q3 0 3 3H5zM13 17l-2 4H9l1-4M8 10h5",
  reset: "M3 10a9 9 0 1 1 1 7M3 4v6h6",
  pause: "M6 5h4v14H6zM14 5h4v14h-4z",
  play: "M6 4l13 8-13 8z",
  volume: "M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14",
  muted: "M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6",
  maximize: "M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6",
  minimize: "M10 4v6H4m16 0h-6V4m0 16v-6h6M4 14h6v6",
  hide: "M3 3l18 18M9 5c6-2 11 3 13 7l-3 4M5 7l-3 5q6 9 14 6M10 10a3 3 0 0 0 4 4",
  show: "M2 12q10-15 20 0-10 15-20 0zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3v.1",
  close: "M5 5l14 14M5 19 19 5",
  down: "m6 9 6 6 6-6",
  ignition: "M12 2v10M7 5a9 9 0 1 0 10 0",
  drive: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 11q9-4 18 0M4 12q7 0 7 9m9-9q-7 0-7 9",
  fly: "M2 20h20M3 11l3 2 14-7q2-1 1 2l-14 8-5-4zM10 11 6 7l2-1 6 3M11 14l1 3 2-1v-4",
  hangar: "M2 20V7l10-4 10 4v13H2Zm4 0V9h12v11M6 12h12m-12 3h12",
  mouse: "M5 9a7 7 0 1 1 14 0v6a7 7 0 1 1-14 0zM12 6v4",
  layers: "m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  tag: "M3 3h9l10 10-9 9L3 12zM9 8a1 1 0 1 1-2 0 1 1 0 0 1 2 0",
  flow: "M3 8h10q4 0 3-3t-4 0M2 12h17q4 0 3-3M4 16h10q4 0 3 3t-4 0",
  cockpit: "M2 16l2-8h16l2 8H2ZM5 12h4m6 0h4M12 8v8M7 16v3m10-3v3",
  orbit: "M12 5c5.5 0 10 3 10 7s-4.5 7-10 7-10-3-10-7 4.5-7 10-7Zm-3-3 3 3-3 3M12 11v2",
  side: "M2 13l3-3h9l5-5h2l-1 7-7 3H4zM10 14l-2 5h3l5-5",
  profile: "M2 16v-5l5-1 3-4h6l4 5 2 1v4h-3M9 16h6M9 16a2 2 0 1 1-4 0 2 2 0 0 1 4 0m10 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  rear: "M3 18V9l2-4h14l2 4v9zM3 10h18M3 14h4m10 0h4M4 18v2m16-2v2",
  doors: "M3 19v-7l8-8h10v15zM3 12h18m-5 3h2",
  engine: "M6 8h4V5H7m3 0h4M3 10v6m0-3h3m0-5v9h3l2 2h6v-4h2v2h3V9h-3v2h-2l-2-3z",
  chase: "M2 9l10 2 10-2M12 5v11m-4 2 4-2 4 2",
  cabin: "M6 3q-3 0-2 4l2 8q1 3 4 3h9v-4h-8L9 5Q9 3 6 3zM10 18v3m6-3v3",
  turbine: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 12q0-7-4-9m4 9q7 0 9-4m-9 4q0 7 4 9m-4-9q-7 0-9 4",
};
type SymbolName = keyof typeof icons;

export function Icon({name}: {name: SymbolName}) {
  return <svg className="sim-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name]} /></svg>;
}

export function Tool({label, icon, action}: {label: string; icon: SymbolName; action: () => void}) {
  return <TouchButton title={label} aria-label={label} onClick={action}><Icon name={icon}/></TouchButton>;
}

export function RoadPanelTitle({children,braking,vehicle}:{children:ReactNode; braking:boolean; vehicle?:string}) {
  return <h2 className="road-panel-title">{children}
    {braking && <small>{vehicle && <span>{vehicle} only · </span>}Brakes on</small>}
  </h2>;
}

export function SoundTool({unavailable,muted,action}:{unavailable:boolean;muted:boolean;action:()=>void}) {
  if (!unavailable) return <Tool label={muted ? "Unmute":"Mute"} icon={muted ? "muted":"volume"} action={action}/>;
  return <TouchButton className="audio-retry" title="Audio unavailable. Retry sound" aria-label="Retry audio" onClick={action}>
    <Icon name="muted"/>
  </TouchButton>;
}

export function SceneHeading({context, title, spec, children}: {
  context?: string; title?: ReactNode; spec?: string; children: ReactNode;
}) {
  return <div className="sim-heading">
    {title && <div className="sim-identity">
      <div className="sim-context">{context}</div>
      <h1>{title}</h1>
      {spec && <div className="sim-spec">{spec}</div>}
    </div>}
    <div className="sim-actions" role="group" aria-label="Scene controls">{children}</div>
  </div>;
}

export function CameraBar<T extends string>({items, view, select, labels, symbols, hint}: {
  items: readonly T[]; view: T; select: (view: T) => void;
  labels?: Partial<Record<T,string>>; symbols: Partial<Record<T,SymbolName>>; hint?: boolean;
}) {
  return <div className="sim-camera-row">
    <div className="sim-cameras" role="group" aria-label="Camera views">
      {items.map(key => <TouchButton key={key} onClick={() => select(key)} aria-pressed={view === key}>
        <Icon name={symbols[key] ?? "layers"}/>{labels?.[key] ?? key}
      </TouchButton>)}
    </div>
    {hint && <span className="sim-hint"><Icon name="mouse"/> Drag to orbit <i/> Scroll to zoom</span>}
  </div>;
}

export function PowerSlider({name, value, change, disabled, fine}: {
  fine?:boolean;
  name: string; value: number; change: (level: number) => void; disabled?: boolean;
}) {
  const reading=leverPercent(value);
  // Keep one downward step available. A native range already at zero
  // cannot emit a change when the pilot tries to return to idle.
  const position=reading==="<1" ? 1 : reading;
  return <LeverLabel className="sim-slider" fine={fine && !disabled} value={position} change={change}>
    <span>{name}<output>{reading}%</output></span>
    <input type="range" min="0" max="100" step="1" aria-label={name} value={position} disabled={disabled}
      aria-valuetext={reading==="<1" ? "Less than 1%" : undefined}
      style={{backgroundSize: value + "% 100%"}} onPointerUp={e => e.currentTarget.blur()}
      onChange={e => change(+e.currentTarget.value)} />
  </LeverLabel>;
}

export function Dial({label, value, max, unit}: {label: string; value: number; max: number; unit: string}) {
  const percent = Math.min(1, Math.max(0, value/max));
  return <div className="sim-dial" role="meter" aria-label={label}
    aria-valuenow={value} aria-valuemax={Math.max(value,max)} aria-valuetext={value+" "+unit}>
    <svg viewBox="0 0 100 90" aria-hidden="true">
      <g transform="rotate(138 50 50)">
        <circle cx="50" cy="50" r="43" pathLength="360" strokeDasharray="264 360" stroke="#343f50"/>
        <circle cx="50" cy="50" r="43" pathLength="360" strokeDasharray={percent*264+" 360"} stroke="var(--sim-accent)"/>
        <circle cx="50" cy="50" r="35.5" pathLength="360" stroke="#8493a9" strokeWidth="3" strokeDasharray="1.4 6.6"
          strokeDashoffset="0" style={{clipPath:"polygon(50% 50%,100% 50%,100% 100%,0 100%,0 0,45% 0)"}}/>
      </g>
    </svg>
    <strong>{value}</strong><span>{unit}</span>
  </div>;
}
