import "./PowertrainExplorer.css";
import { isPanelView, panelViews } from "./powertrain/integra/inspection";
import { CityMap } from "../city/CityMap";
import { StreetControls } from "../city/StreetControls";
import { DriveActions } from "./DriveActions";
import { Shifter } from "./Shifter";
import { gearLabel, sticks } from "./powertrain/manual";
import { streetSession } from "../city/walk";
import { busParking } from "../city/bus/line";
import { cycleParking } from "../city/cycling/dispatch";
import { destinations, type Point } from "../city/plan";
import { weather } from "../city/weather/conditions";
import { parkingAt } from "../city/architecture/trail";
import { useEffect, useRef, useState } from "react";
import type { DrivetrainTelemetry } from "../engine";
import { viewpoints, type Viewpoint } from "./powertrain/studio";
import { stoppedTelemetry } from "./powertrain/layout";
import { usePowertrainScene } from "./powertrain/usePowertrainScene";
import type { PowertrainSceneMode, VehicleReadout } from "./powertrain/usePowertrainScene";
import { isTestDrive, vehicles, type VehicleModel } from "./powertrain/vehicles";

function SuspensionReadings({trail}:{trail:NonNullable<VehicleReadout["trail"]>}) {
  return <>
    <div><dt>Grade</dt><dd>{Math.round(trail.grade*100)}%</dd></div>
    {(["fl","fr","rl","rr"] as const).map(corner=>{
      const mm=Math.round(trail.travel[corner]*1000);
      return <div key={corner} title="Positive: compression. Negative: extension.">
        <dt>{corner.toUpperCase()} spring</dt>
        <dd>{mm>0 ? "+":""}{mm} <small>mm</small></dd>
        <span className="travel-track" aria-hidden="true">
          <i style={{width:Math.min(50,Math.abs(mm)/4)+"%"}} data-bump={mm>=0}/>
        </span>
      </div>;
    })}
    <div><dt>Roll</dt><dd>{(trail.roll*180/Math.PI).toFixed(1)}&deg;</dd></div>
  </>;
}

export default function PowertrainExplorer({ model, driving, setDriving, choose }: {
  choose: (model:VehicleModel,paint?:string) => void;
  model: VehicleModel; driving: boolean; setDriving: (on: boolean) => void;
}) {
  const vehicle = vehicles[model];
  const testDrive=isTestDrive(model);
  const variable=model==="integra" || ("gears" in vehicle && !vehicle.gears.length);
  const [street] = useState(streetSession);
  const viewportRef = useRef<HTMLElement>(null);
  const travelRef = useRef<((p: Point & {heading: number}) => void) | null>(null);
  const frameRef = useRef<((view: Viewpoint) => void) | null>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const labelsLayerRef = useRef<HTMLDivElement>(null);
  const labelsVisibleRef = useRef(false);
  const cutawayEnabledRef = useRef(false);
  const bodyVisibleRef = useRef(true);
  const driverViewRef = useRef(false);
  const [driverView,setDriverView] = useState(false);
  const sceneModeRef = useRef<PowertrainSceneMode>(driving ? "drive" : "explore");
  const telemetryRef = useRef<DrivetrainTelemetry>(stoppedTelemetry);
  const [readout, setReadout] = useState<VehicleReadout>(stoppedTelemetry);
  const [labelsVisible, setLabelsVisible] = useState(false);
  const [cutawayEnabled, setCutawayEnabled] = useState(false);
  const [bodyVisible, setBodyVisible] = useState(true);
  const autoCutaway = useRef(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [powertrainHudVisible, setPowertrainHudVisible] = useState(true);
  const [telemetryHudVisible, setTelemetryHudVisible] = useState(true);

  useEffect(() => {
    labelsVisibleRef.current = labelsVisible;
  }, [labelsVisible]);

  useEffect(() => {
    cutawayEnabledRef.current = cutawayEnabled;
  }, [cutawayEnabled]);

  useEffect(() => {
    bodyVisibleRef.current = bodyVisible;
  }, [bodyVisible]);

  useEffect(() => {
    sceneModeRef.current = driving ? "drive" : "explore";
  }, [driving]);

  useEffect(()=>{
    if(!driving || cutawayEnabled || !bodyVisible) {
      setDriverView(false);
      driverViewRef.current=false;
      return;
    }
    driverViewRef.current=driverView;
    const key=(e:KeyboardEvent)=>{
      if (street.pose || e.repeat || e.metaKey || e.altKey || e.ctrlKey ||
        e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if(e.code==="KeyC") setDriverView(current=>!current);
      if(e.code==="KeyO" && model==="integra" && weather()!=="Rain" && !street.parking?.wash?.active) street.roofOpen=!street.roofOpen;
    };
    window.addEventListener("keydown",key);
    return ()=>window.removeEventListener("keydown",key);
  },[driverView,driving,model,cutawayEnabled,bodyVisible,street]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === viewportRef.current);
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
      return;
    }
    void viewportRef.current?.requestFullscreen();
  };

  usePowertrainScene({
    street,
    choose,
    model,
    frameRef,
    travelRef,
    mountRef,
    labelsLayerRef,
    labelsVisibleRef,
    cutawayEnabledRef,
    bodyVisibleRef,
    driverViewRef,
    sceneModeRef,
    telemetryRef,
    setReadout,
  });

  useEffect(()=>{
    const url=new URL(location.href);
    const ride=url.searchParams.get("ride");
    if(!driving || (ride!=="7" && ride!=="bike" && ride!=="art" && ride!=="ferry")) return;
    const id=requestAnimationFrame(()=>{
      travelRef.current?.(ride==="7" ? busParking:ride==="art" ? parkingAt(0):ride==="ferry" ? destinations[1]:cycleParking);
      if(ride==="art") street.album.start=true;
      else if(ride==="7") street.boardLoop=true;
      else if(ride==="ferry") street.joinFerry=true;
      else street.joinRide=true;
      url.searchParams.delete("ride");
      history.replaceState(history.state,"",url);
    });
    return ()=>cancelAnimationFrame(id);
  },[driving,street]);

  const speedRatio = Math.round(readout.speedRatio * 100);
  const lockup = Math.round(readout.lockup * 100);
  const speedMph = Math.round(readout.vehicleSpeed * 2.23694);

  const exposed = !bodyVisible || cutawayEnabled;
  const trail=driving && exposed ? readout.trail:undefined;
  const toggleMode = () => setDriving(!driving);

  return (
    <section className={`powertrain-viewport ${driving ? "drive-mode" : "explore-mode"}${driverView ? " driver-view":""}`} ref={viewportRef}>
      <div className="converter-stage" ref={mountRef} role="img"
        aria-label={testDrive ? "Interactive 3D "+vehicle.name : `Orbitable ${vehicle.name} with an interactive inline-four drivetrain`} />
      <div className="converter-stage-labels" ref={labelsLayerRef} aria-hidden="true" />
      {driving && <CityMap vehicle="truck" street={street} travel={p => travelRef.current?.(p)} />}
      {driving && <StreetControls street={street} speed={readout.vehicleSpeed} model={model} />}
      {!street.pose && (powertrainHudVisible ? (
        <div className="vehicle-toolbar">
          <div className="vehicle-name">
            <span>{driving ? "Port Alder" : vehicle.edition}</span>
            <strong>{vehicle.name}</strong>
          </div>
          <div className="vehicle-actions" role="group" aria-label="Powertrain scene controls">
            <button type="button" className="drive-toggle" onClick={toggleMode}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M3 11q9-4 18 0M4 12q7 0 7 9m9-9q-7 0-7 9" />
              </svg>
              {driving ? "Explore" : "Drive"}
            </button>
            {driving && !exposed && (
              <button type="button" onClick={()=>setDriverView(!driverView)} aria-pressed={driverView}
                title="Switch camera (C)">{driverView ? "Chase" : "Driver"}</button>
            )}
            {driving && !exposed && model==="integra" && (
              <button type="button" aria-pressed={street.roofOpen} aria-keyshortcuts="O"
                title={street.parking?.wash?.active ? "Moonroof closed for wash":weather()==="Rain" ? "Moonroof closes in rain" : "Slide moonroof (O)"}
                disabled={weather()==="Rain" || street.parking?.wash?.active} onClick={()=>street.roofOpen=!street.roofOpen}>
                Roof
              </button>
            )}
            <button type="button" onClick={() => {
              autoCutaway.current = false;
              if (cutawayEnabled && bodyVisible) setLabelsVisible(false);
              setCutawayEnabled(!cutawayEnabled);
            }} aria-pressed={cutawayEnabled}>
              Cutaway
            </button>
            <button type="button" onClick={() => {
              if (!bodyVisible && !cutawayEnabled) setLabelsVisible(false);
              setBodyVisible(!bodyVisible);
            }} aria-pressed={!bodyVisible}>
              {bodyVisible ? "Remove body" : "Restore body"}
            </button>
            <button type="button" onClick={() => {
              autoCutaway.current = false;
              if (!labelsVisible && !exposed) setCutawayEnabled(true);
              setLabelsVisible(!labelsVisible);
            }} aria-pressed={labelsVisible}>
              Labels
            </button>
            {document.fullscreenEnabled && (
              <button type="button" onClick={toggleFullscreen} aria-pressed={isFullscreen}
                aria-label={isFullscreen ? "Exit full screen" : "Full screen"}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6" />
                </svg>
              </button>
            )}
            <button type="button" onClick={() => setPowertrainHudVisible(false)} aria-label="Hide live powertrain panel">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M5 19 19 5" /></svg>
            </button>
          </div>
        </div>
      ) : (
        <button className="restore-tools" type="button" onClick={() => setPowertrainHudVisible(true)}
          aria-label="Show live powertrain panel">Show tools</button>
      ))}
      {!street.pose && <div className="vehicle-footer">
        {driving && powertrainHudVisible && <DriveActions street={street} state={readout} driverView={driverView} model={model}/>}
        {!driving && powertrainHudVisible && sticks[model] &&
          <div className="road-actions studio-shifter"><Shifter model={model} state={readout}/></div>}
        {powertrainHudVisible && !driving && (
          <div className="camera-tools">
              <div className="camera-presets" role="group" aria-label="Camera views">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 7h4l2-3h6l2 3h4v12H3z" /><circle cx="12" cy="13" r="4" />
                </svg>
                {([...Object.keys(viewpoints), ...(model==="integra" ? Object.keys(panelViews):model==="sierra" ? ["Doors"]:[]),"Engine"] as Viewpoint[]).map(view =>
                  <button key={view} type="button" onClick={() => {
                    if (isPanelView(view)) {
                      autoCutaway.current = false;
                      setBodyVisible(true);
                      setLabelsVisible(false);
                      setCutawayEnabled(false);
                    } else if (view === "Engine" && !exposed) {
                      autoCutaway.current = true;
                      setCutawayEnabled(true);
                    } else if (view !== "Engine" && autoCutaway.current) {
                      autoCutaway.current = false;
                      setCutawayEnabled(false);
                    }
                    frameRef.current?.(view);
                  }}>{view}</button>
                )}
              </div>
            <span className="orbit-tip">Drag to orbit · Scroll to zoom</span>
          </div>
        )}
        {telemetryHudVisible ? (
          <div className="instrument-strip">
            <button className="ignition" type="button" aria-pressed={readout.running}
              onClick={() => document.getElementById("engineStart")?.click()}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v10M7 5a9 9 0 1 0 10 0" /></svg>
              {readout.running ? "Stop engine" : "Start engine"}
            </button>
            <dl aria-label={trail ? "Live suspension travel":"Live drivetrain readings"} tabIndex={0}>
              <div><dt>Speed</dt><dd>{speedMph} <small>MPH</small></dd></div>
              <div><dt>Gear</dt><dd>{gearLabel(readout)}{!readout.manual && readout.transmission === "D" && (variable ? " CVT" : readout.gear)}</dd></div>
              {trail ? <SuspensionReadings trail={trail}/> : <>
              <div><dt>{readout.manual ? "Engine":"Impeller"}</dt><dd>{Math.round(readout.engineRpm)} <small>RPM</small></dd></div>
              <div><dt>{readout.manual ? "Input":"Turbine"}</dt><dd>{Math.round(readout.turbineRpm)} <small>RPM</small></dd></div>
              <div><dt>Slip</dt><dd>{Math.round(readout.slipRpm)} <small>RPM</small></dd></div>
              <div><dt>Torque</dt><dd>{readout.manual ? Math.round(readout.outputTorque)+" Nm":readout.torqueRatio.toFixed(2)+"x"}</dd></div>
              <div><dt>{readout.manual ? "Overall":"Coupling"}</dt><dd>{readout.manual ? (readout.reduction ?? 0).toFixed(2)+":1":speedRatio+"%"}</dd></div>
              <div><dt>{readout.manual ? "Clutch":"Lock-up"}</dt><dd>{lockup}%</dd></div>
              </>}
            </dl>
            <button type="button" onClick={() => setTelemetryHudVisible(false)} aria-label="Hide telemetry data panel">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M5 19 19 5" /></svg>
            </button>
          </div>
        ) : (
          <button type="button" className="restore-data" onClick={() => setTelemetryHudVisible(true)}
            aria-label="Show telemetry data panel">Show data</button>
        )}
        {telemetryHudVisible && exposed && !readout.manual && !trail && (
          <div className="converter-legend" aria-label="Torque converter legend">
            <span><i className="legend-pump" />Pump</span>
            <span><i className="legend-turbine" />Turbine</span>
            <span><i className="legend-fluid" />ATF flow</span>
            <span><i className="legend-stator" />Stator</span>
            <span><i className="legend-exhaust" />Exhaust</span>
          </div>
        )}
      </div>}
    </section>
  );
}
