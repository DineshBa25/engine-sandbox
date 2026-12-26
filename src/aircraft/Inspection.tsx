import { TouchButton } from "../controls/TouchButton";
import type { RefObject } from "react";
import { cylinders, cylinderPose, stepCrank, strokes, type Inspection } from "./engineCycle";
import { engineLabels } from "./engineLabels";
import type { Flight } from "./flight";
import type { Glance } from "./pilotLook";

export function PilotTools({ glance }: { glance: (next: Glance) => void }) {
  return <div className="look-tools">
    <span>Drag to look · Pinch or scroll to zoom</span>
    <div role="group" aria-label="Cockpit look direction">
      <TouchButton onClick={() => glance("left")} aria-label="Look left">‹ Left</TouchButton>
      <TouchButton onClick={() => glance("forward")} title="Recenter view (Home)">Forward</TouchButton>
      <TouchButton onClick={() => glance("panel")} aria-label="Look at instruments">Panel</TouchButton>
      <TouchButton onClick={() => glance("rear")} aria-label="Look at rear seats">Rear</TouchButton>
      <TouchButton onClick={() => glance("right")} aria-label="Look right">Right ›</TouchButton>
    </div>
  </div>;
}

type Props = {
  data: Flight;
  expanded: boolean;
  togglePanel: () => void;
  settings: Inspection;
  labels: RefObject<HTMLDivElement>;
  inspect: (patch: Partial<Inspection>) => void;
  edit: (patch: Partial<Flight>) => void;
};

export function EngineTools({ data, settings, labels, inspect, edit, expanded, togglePanel }: Props) {
  const { cutaway, paused } = settings;
  const running = data.rpm > 0;
  const step = () => {
    inspect({ paused: true });
    edit({ propAngle: stepCrank(data.propAngle) });
  };
  return <>
    <div className="engine-callouts" ref={labels} aria-hidden={!settings.labels}>
      {settings.labels && engineLabels(cutaway).map(name =>
        <div key={name}><i /><span>{name}</span></div>)}
      {settings.labels && cylinders.map(({number}) =>
        <b key={number} style={{color: strokes[cylinderPose(data.propAngle,number).stroke].color}}>{number}</b>)}
    </div>
    <div className="engine-toolbar">
      <div className="engine-caption">
        <strong>Lycoming IO-360-L2A</strong>
        <span>Flat four · 180 HP · 1-3-2-4</span>
      </div>
      <div role="group" aria-label="Engine placement" className="engine-placement">
        <TouchButton aria-pressed={!settings.mounted} onClick={() => inspect({ mounted: false })}>Isolated</TouchButton>
        <TouchButton aria-pressed={settings.mounted} onClick={() => inspect({ mounted: true })}>On plane</TouchButton>
        <TouchButton className="engine-panel" aria-expanded={expanded} aria-controls="skyhawk-deck"
          onClick={togglePanel}>Controls</TouchButton>
      </div>
      <div role="group" aria-label="Engine illustration">
        <TouchButton aria-pressed={cutaway} onClick={() => inspect({ cutaway: !cutaway })}>Cutaway</TouchButton>
        <TouchButton aria-pressed={settings.flow} title="Trace air, fuel and exhaust gases" onClick={() => inspect({ flow: !settings.flow })}>Flow</TouchButton>
        <TouchButton aria-pressed={settings.labels} onClick={() => inspect({ labels: !settings.labels })}>Labels</TouchButton>
        <TouchButton disabled={!running && !paused} onClick={() => inspect({ paused: !paused })}>
          {paused ? "Resume" : "Pause"}
        </TouchButton>
        <TouchButton title="Pause and turn crank 15 degrees" onClick={step}>Step 15°</TouchButton>
      </div>
    </div>
    {settings.flow && <div className="flow-key">
      <span>Air</span><span>Fuel</span><span>Exhaust</span>
    </div>}
    <div className="engine-phases">
      <span>{paused ? "Animation paused" : running ? "Slow motion" : "Start engine or step"} · {Math.floor(data.propAngle * 180 / Math.PI + 1e-8)}°</span>
      <div>
        {cylinders.map(({number: n}) => {
          const { stroke } = cylinderPose(data.propAngle, n);
          return <span key={n} style={{ color: strokes[stroke].color }}>
            <b>{n}</b>{strokes[stroke].name}
          </span>;
        })}
      </div>
    </div>
  </>;
}
