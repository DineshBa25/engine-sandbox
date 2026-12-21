import { CityMap } from "../city/CityMap";
import { destinations } from "../city/plan";
import type { ReactNode } from "react";
import SimulatorNav from "../components/SimulatorNav";
import FlightDeck from "./FlightDeck";
import { EngineTools, PilotTools } from "./Inspection";
import { useSimulator } from "./useSimulator";
import { tailNumber } from "./fuselage";
import type { Flight, View } from "./flight";

const icons = {
  reset: "M3 10a9 9 0 1 1 1 7M3 4v6h6",
  volume: "M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14",
  muted: "M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6",
  cockpit: "M2 16l2-8h16l2 8H2ZM5 12h4m6 0h4M12 8v8M7 16v3m10-3v3",
  orbit: "M12 5c5.5 0 10 3 10 7s-4.5 7-10 7-10-3-10-7 4.5-7 10-7Zm-3-3 3 3-3 3M12 11v2",
  side: "M2 13l3-3h9l5-5h2l-1 7-7 3H4zM10 14l-2 5h3l5-5",
  engine: "M6 8h4V5H7m3 0h4M3 10v6m0-3h3m0-5v9h3l2 2h6v-4h2v2h3V9h-3v2h-2l-2-3z",
  chase: "M2 9l10 2 10-2M12 5v11m-4 2 4-2 4 2",
  fly: "M2 19h20M3 11l3 2 14-7q2-1 1 2l-14 8-5-4zM10 11 6 7l2-1 6 3M11 14l1 3 2-1v-4",
  hangar: "M2 20V7l10-4 10 4v13H2Zm4 0V9h12v11M6 12h12m-12 3h12",
};
function Icon({ name }: { name: keyof typeof icons }) {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name]} /></svg>;
}


const cameras: Record<View, string> = {
  exterior: "Orbit", side: "Side", engine: "Engine", chase: "Chase", cockpit: "Cockpit",
};

function flightHint(s: Flight) {
  if (s.stalled) return "Stall · Lower nose, add power";
  if (s.ias > 163) return "Overspeed · Reduce power";
  if (s.flapAngle > 0 && s.ias > (s.flapAngle > 10 ? 85 : 110)) return "Flap overspeed · Slow down";
  if (s.stallWarning) return "High angle of attack · Lower nose";
  if (!s.height && s.elapsed - s.landingTime < 6) {
    return (s.touchdown > 360 ? "Hard landing" : "Touchdown") + " · " + Math.round(s.touchdown) + " fpm";
  }
  if (s.autoClimb) return "Assisted takeoff · Pitch to take control";
  if (!s.fuel) return "Fuel exhausted · Glide at 68 kt";
  if (s.mixture <= 5) return "Mixture cutoff · Increase to restart";
  if (!s.ignition) return s.height ? "Engine off · Glide at 68 kt" : "Start engine · I";
  if (!s.height && s.brake) return "B release parking brake · Hold X to brake";
  if (s.height) return "A/D bank · Q/E rudder · ↓/↑ pitch · Shift fine";
  return s.ias > 54 ? "Pull back to lift off · ↓" : "Full throttle · Rotate at 55 kt";
}

function Tool({ name, action, children }: { name: string; action: () => void; children: ReactNode }) {
  return <button className="flight-tool" type="button" onClick={action} aria-label={name}
    title={name}>{children}</button>;
}

export default function AircraftPage() {
  const { mount, travel, data, view, audible, toggleSound, camera, changeMode, edit, held, failed,
    glance, inspection, inspect, labels } = useSimulator();
  const { runway } = data;
  return (
    <div className="aircraft-app">
      <header className="flight-header">
        <SimulatorNav active="aircraft" city={runway} />
        <div className="flight-tools">
          <Tool name={audible ? "Mute engine" : "Enable engine sound"} action={toggleSound}>
            <Icon name={audible ? "volume" : "muted"} />
          </Tool>
          <Tool name="Reset simulation" action={() => changeMode(runway)}><Icon name="reset" /></Tool>
          {!runway && <button className="manual-start" onClick={() => travel(destinations[2])}
            title="Start in flight over Port Alder">Fly city</button>}
          {!runway && <button className="manual-start" onClick={() => changeMode(true)}
            title="Start on runway with manual controls">Runway</button>}
          <button className="flight-launch" onClick={() => runway ? changeMode(false) : changeMode(true, true)}
            title={runway ? "Return to hangar" : "Assisted takeoff"}>
            <Icon name={runway ? "hangar" : "fly"} />{runway ? "Hangar" : "Take off"}
          </button>
        </div>
      </header>
      <main className="flight-workspace">
        <section className={`flight-stage ${runway ? "in-flight" : ""} ${view === "cockpit" ? "pilot" : view}`} aria-label="Aircraft simulator">
          <div ref={mount} className="flight-canvas" role="img" aria-label="3D Cessna 172S Skyhawk" />
          {runway && <CityMap vehicle="plane" travel={travel} />}
          {failed && <p className="flight-error">3D view unavailable. Enable WebGL 2 and reload.</p>}
          <div className="flight-heading">
            <div className="flight-kicker"><i />{runway ? data.height ? "Airborne" : "On ground" : "Hangar"} <b>/</b> {tailNumber}</div>
            <h1>Cessna 172S <span>Skyhawk</span></h1>
            <div className="flight-spec">Lycoming IO-360-L2A <b>/</b> 180 HP <b>/</b> Fixed pitch</div>
          </div>
          {view === "cockpit" && <PilotTools glance={glance} />}
          {view === "engine" ? (
            <EngineTools data={data} settings={inspection} labels={labels} inspect={inspect} edit={edit} />
          ) : runway ? (
            <div role="status" className={`flight-hint ${data.stallWarning ? "alert" : ""}`}>
              {flightHint(data)}
            </div>
          ) : view !== "cockpit" && <div className="orbit-note">Drag to orbit <b>/</b> Scroll or pinch to zoom</div>}
          {view !== "cockpit" && view !== "engine" && (
            <div className="cowling-tools">
              <button aria-pressed={inspection.mounted} onClick={() => inspect({ mounted: !inspection.mounted })}>
                <Icon name="engine" />{inspection.mounted ? "Close cowling" : "Open cowling"}
              </button>
              <button aria-pressed={inspection.flow} onClick={() => inspect({flow: !inspection.flow})}>
                {inspection.mounted ? "Flow" : "Smoke"}
              </button>
            </div>
          )}
          <div className="flight-cameras" role="group" aria-label="Camera views">
            {Object.entries(cameras).map(([key, label]) => {
              const mode = key as View;
              if (mode === (runway ? "engine" : "chase")) return null;
              return (
                <button key={key} type="button" onClick={() => camera(mode)} aria-pressed={view === mode}>
                  <Icon name={mode === "exterior" ? "orbit" : mode} />{label}
                </button>
              );
            })}
          </div>
        </section>
        <FlightDeck data={data} edit={edit} held={held.current} />
      </main>
    </div>
  );
}
