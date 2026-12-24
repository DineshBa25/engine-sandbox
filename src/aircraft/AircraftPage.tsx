import { CityMap } from "../city/CityMap";
import { destinations } from "../city/plan";
import { useState } from "react";
import { CameraBar, Icon, SceneHeading, Tool } from "../components/SimulatorUI";
import SimulatorNav from "../components/SimulatorNav";
import FlightDeck from "./FlightDeck";
import { EngineTools, PilotTools } from "./Inspection";
import { useSimulator } from "./useSimulator";
import { tailNumber } from "./fuselage";
import type { Flight, View } from "./flight";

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

export default function AircraftPage() {
  const { mount, travel, data, view, audible, toggleSound, camera, changeMode, edit, held, failed,
    glance, inspection, inspect, labels } = useSimulator();
  const { runway } = data;
  const [clean, setClean] = useState(false);
  const outside = view !== "engine" && view !== "cockpit";
  const items: View[] = runway ? ["chase","exterior","side","cockpit"] : ["exterior","side","engine","cockpit"];
  return (
    <div className={clean ? "aircraft-app clean" : "aircraft-app"}>
      <SimulatorNav active="aircraft" city={runway} clean={clean} onClean={setClean}>
        {!runway && <button className="reset-flight" onClick={() => changeMode(false)} title="Reset simulation" aria-label="Reset simulation">
          <Icon name="hangar"/>
        </button>}
        <Tool label={audible ? "Mute" : "Unmute"} icon={audible ? "volume" : "muted"} action={toggleSound}/>
        <Tool label="Reset view" icon="reset" action={() => camera(view)}/>
      </SimulatorNav>
      <main className="flight-workspace">
        <section className={`flight-stage sim-stage ${runway ? "in-flight" : ""} ${view === "cockpit" ? "pilot" : view}`} aria-label="Aircraft simulator">
          <div ref={mount} className="flight-canvas" role="img" aria-label="3D Cessna 172S Skyhawk" />
          {runway && <CityMap vehicle="plane" travel={travel} />}
          {failed && <p className="flight-error">3D view unavailable. Enable WebGL 2 and reload.</p>}
          {view !== "engine" && <SceneHeading context={"Hangar  /  " + tailNumber}
            title={!runway && outside && "Cessna 172S Skyhawk"}
            spec="Lycoming IO-360-L2A  ·  180 HP  ·  Fixed pitch">
            {outside && <>
              <button aria-pressed={inspection.mounted} onClick={() => inspect({ mounted: !inspection.mounted })}>
                <Icon name="engine" />{inspection.mounted ? "Close cowling" : "Open cowling"}
              </button>
              <button aria-pressed={inspection.flow} onClick={() => inspect({flow: !inspection.flow})}>
                <Icon name="flow"/>{inspection.mounted ? "Flow" : "Smoke"}
              </button>
            </>}
            {runway ? <button onClick={() => changeMode(true)}>Reset flight</button> : <>
              <button onClick={() => travel(destinations[2])} title="Start in flight over Port Alder">Fly city</button>
              <button onClick={() => changeMode(true)} title="Start on runway with manual controls">Runway</button>
            </>}
            <button className="sim-launch" onClick={() => runway ? changeMode(false) : changeMode(true,true)}
              title={runway ? "Return to hangar" : "Assisted takeoff"}>
              <Icon name={runway ? "hangar" : "fly"} />{runway ? "Hangar" : "Take off"}
            </button>
          </SceneHeading>}
          {view === "cockpit" && <PilotTools glance={glance} />}
          {view === "engine" &&
            <EngineTools data={data} settings={inspection} labels={labels} inspect={inspect} edit={edit} />}
          {runway && <div role="status" className={`flight-hint ${data.stallWarning ? "alert" : ""}`}>
            {flightHint(data)}
          </div>}
          <CameraBar items={items} view={view} select={camera} labels={cameras} hint={!runway && outside}
            symbols={{exterior:"orbit", side:"side", engine:"engine", chase:"chase", cockpit:"cockpit"}}/>
        </section>
        <FlightDeck data={data} edit={edit} held={held.current} />
      </main>
    </div>
  );
}
