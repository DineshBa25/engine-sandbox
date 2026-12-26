import {l84,sierraV8} from "../sierraEngine";
import { TouchButton } from "../controls/TouchButton";
import { CityOpening } from "./CityOpening";
import "./PowertrainExplorer.css";
import { isPanelView, panelViews } from "./powertrain/integra/inspection";
import { CityMap } from "../city/CityMap";
import { StreetControls } from "../city/StreetControls";
import { DriveActions, ParkingBrake, RoadHud } from "./DriveActions";
import { Shifter } from "./Shifter";
import { gearLabel, sticks } from "./powertrain/manual";
import { roadMph, travelCue } from "./powertrain/driveReadings";
import type { StreetSession } from "../city/walk";
import { busParking } from "../city/bus/line";
import { cycleParking } from "../city/cycling/dispatch";
import { destinations, type Point } from "../city/plan";
import { weather } from "../city/weather/conditions";
import { parkingAt } from "../city/architecture/trail";
import { useEffect, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { CameraBar, Dial, Icon, PowerSlider, SceneHeading, Tool } from "./SimulatorUI";
import { testDrives } from "./powertrain/testDrives";
import type { DrivetrainTelemetry } from "../engine";
import { viewpoints, type Viewpoint } from "./powertrain/studio";
import { stoppedTelemetry } from "./powertrain/layout";
import { usePowertrainScene } from "./powertrain/usePowertrainScene";
import type { PowertrainSceneMode, VehicleReadout } from "./powertrain/usePowertrainScene";
import { isTestDrive, vehicles, type VehicleModel } from "./powertrain/vehicles";

function Readings({label,children}:{label:string;children:ReactNode}) {
  const list=useRef<HTMLDListElement>(null);
  function next() {
    const row=list.current;
    if(!row)return;
    const end=row.scrollLeft+row.clientWidth>=row.scrollWidth-1;
    row.scrollLeft=end ? 0 : row.scrollLeft+row.clientWidth;
  }
  return <div className="reading-window">
    <dl id="vehicle-readings" ref={list} aria-label={label} tabIndex={0}>{children}</dl>
    <TouchButton className="more-readings" onClick={next}
      aria-controls="vehicle-readings" aria-label="Next readings" title="Next readings">
      <Icon name="down"/>
    </TouchButton>
  </div>;
}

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

export default function PowertrainExplorer({ street, model, paint, driving, setDriving, choose, resetView, controlsHidden, roadTools, expand, restoreRoadTools }: {
  controlsHidden:boolean;
  roadTools:boolean;
  restoreRoadTools?:()=>void;
  expand:()=>void;
  resetView: MutableRefObject<(() => void) | null>;
  choose: (model:VehicleModel,paint?:string) => void;
  street: StreetSession;
  model: VehicleModel; paint:string; driving: boolean; setDriving: (on: boolean) => void;
}) {
  const vehicle = vehicles[model];
  const v8=sierraV8(model);
  const testDrive=isTestDrive(model);
  const variable=model==="integra" || ("gears" in vehicle && !vehicle.gears.length);
  const [view, setView] = useState<Viewpoint>("Overview");
  const travelRef = useRef<((p: Point & {heading: number}) => void) | null>(null);
  const frameRef = useRef<((view: Viewpoint) => void) | null>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const labelsLayerRef = useRef<HTMLDivElement>(null);
  const labelsVisibleRef = useRef(false);
  const cutawayEnabledRef = useRef(false);
  const bodyVisibleRef = useRef(true);
  const driverViewRef = useRef(false);
  const [driverView,setDriverView] = useState(false);
  useEffect(()=>{
    const detail=driving && driverView ? "cabin":!driving && view==="Engine" ? "engine":"exterior";
    window.dispatchEvent(new CustomEvent("engine:perspective",{detail}));
  },[driving,driverView,view]);
  const sceneModeRef = useRef<PowertrainSceneMode>(driving ? "drive" : "explore");
  const telemetryRef = useRef<DrivetrainTelemetry>(stoppedTelemetry);
  const [readout, setReadout] = useState<VehicleReadout>(stoppedTelemetry);
  const [labelsVisible, setLabelsVisible] = useState(false);
  const [cutawayEnabled, setCutawayEnabled] = useState(false);
  const [bodyVisible, setBodyVisible] = useState(true);
  const autoCutaway = useRef(false);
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
    resetView.current = () => {
      setDriverView(false);
      frameRef.current?.(view);
    };
    return () => { resetView.current = null; };
  }, [resetView, view]);

  usePowertrainScene({
    street,
    choose,
    model,
    paint,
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
  const speedMph = roadMph(readout);
  const direction = travelCue(readout);

  const exposed = !bodyVisible || cutawayEnabled;
  const roadView = driving && !street.pose && (!roadTools || !!restoreRoadTools) && !controlsHidden;
  const focused = roadView && !!restoreRoadTools;
  useEffect(()=>{
    if(!driving || roadTools) return;
    autoCutaway.current=false;
    setLabelsVisible(false);
    setBodyVisible(true);
    setCutawayEnabled(false);
    setPowertrainHudVisible(true);
    setTelemetryHudVisible(true);
  },[driving,roadTools]);
  const trail=driving && exposed ? readout.trail:undefined;
  const selectCamera = (view: Viewpoint) => {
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
    setView(view);
  };
  const options: Viewpoint[] = [
    ...Object.keys(viewpoints) as (keyof typeof viewpoints)[],
    ...(model === "integra" ? Object.keys(panelViews) as (keyof typeof panelViews)[] : model === "sierra" ? ["Doors" as const] : []),
    "Engine",
  ];
  const throttle = (value: number) => window.dispatchEvent(
    new CustomEvent("engine:drive-input", { detail: { throttle: value } })
  );
  const toggleMode = () => {
    throttle(0);
    setDriving(!driving);
  };
  const selector = (
    <label className="model-picker">
      {vehicle.name}<Icon name="down"/>
      <select className="vehicle-selector" aria-label="Vehicle model" value={model}
        onChange={event => {
          if (event.target.value === "fleet") location.assign("./fleet.html?car=" + model);
          else choose(event.target.value as VehicleModel);
        }}>
        <option value="sierra">Sierra 1500</option>
        <option value="integra">Integra A-Spec</option>
        <optgroup label="City test drives">
          {Object.entries(testDrives).map(([key,car]) =>
            <option key={key} value={key}>{car.label}</option>)}
        </optgroup>
        <option value="fleet">Traffic garage</option>
      </select>
    </label>
  );

  return (
    <section className={`powertrain-viewport ${driving ? "drive-mode" : "explore-mode"}${driverView ? " driver-view":""}`}>
      <div className="vehicle-scene sim-stage" data-driving-focus={focused}>
        <CityOpening backTo="studio" leave={()=>{if(driving)toggleMode();}}/>
        <div className="converter-stage" ref={mountRef} role="img"
          aria-label={testDrive ? "Interactive 3D "+vehicle.name : `Orbitable ${vehicle.name} with an interactive ${v8 ? "V8":"inline-four"} drivetrain`} />
        <div className="converter-stage-labels" ref={labelsLayerRef} aria-hidden="true" />
        {driving && <CityMap vehicle="truck" street={street} travel={p => travelRef.current?.(p)} />}
        {driving && <StreetControls street={street} speed={readout.vehicleSpeed} model={model}
          parkingBrake={!roadView && <ParkingBrake state={readout}/>}/>}
        {roadView && <RoadHud model={model} headlights={street.headlights} state={readout} speed={speedMph} driver={driverView}
          expand={restoreRoadTools ?? expand} focused={focused} camera={()=>setDriverView(!driverView)}/>}
        {!street.pose && !roadView && (powertrainHudVisible ? (
          <SceneHeading context={driving ? "Port Alder" : "Vehicle studio"} title={selector}
            spec={driving ? undefined : model==="sierra" ? (v8 ? "Elevation · 5.3 L V8 · 10AT":"Elevation · 2.7 L I4") : vehicle.edition.split(" / ").join(" · ")}>
              {driving && !exposed && (
                <TouchButton onClick={()=>setDriverView(!driverView)} aria-pressed={driverView}
                  title="Switch camera (C)">{driverView ? "Chase" : "Driver"}</TouchButton>
              )}
              {driving && !exposed && model==="integra" && (
                <TouchButton aria-pressed={street.roofOpen} aria-keyshortcuts="O"
                  title={street.parking?.wash?.active ? "Moonroof closed for wash":weather()==="Rain" ? "Moonroof closes in rain" : "Slide moonroof (O)"}
                  disabled={weather()==="Rain" || street.parking?.wash?.active} onClick={()=>street.roofOpen=!street.roofOpen}>
                  Roof
                </TouchButton>
              )}
              <TouchButton className="inspection-tool" title="Cutaway" onClick={() => {
                autoCutaway.current = false;
                if (cutawayEnabled && bodyVisible) setLabelsVisible(false);
                setCutawayEnabled(!cutawayEnabled);
              }} aria-pressed={cutawayEnabled}>
                <Icon name="layers"/><span>Cutaway</span>
              </TouchButton>
              <TouchButton className="inspection-tool" title={bodyVisible ? "Remove body" : "Restore body"} onClick={() => {
                if (!bodyVisible && !cutawayEnabled) setLabelsVisible(false);
                setBodyVisible(!bodyVisible);
              }} aria-pressed={!bodyVisible}>
                <Icon name="vehicle"/><span>{bodyVisible ? "Remove body" : "Restore body"}</span>
              </TouchButton>
              <TouchButton className="inspection-tool" title="Labels" onClick={() => {
                autoCutaway.current = false;
                if (!labelsVisible && !exposed) setCutawayEnabled(true);
                setLabelsVisible(!labelsVisible);
              }} aria-pressed={labelsVisible}>
                <Icon name="tag"/><span>Labels</span>
              </TouchButton>
              <TouchButton className="sim-launch" onClick={toggleMode}>
                <Icon name={driving ? "hangar" : "drive"}/>{driving ? "Explore" : "Drive"}
              </TouchButton>
              <Tool label="Hide vehicle tools" icon="close" action={() => setPowertrainHudVisible(false)} />
          </SceneHeading>
        ) : (
          <TouchButton className="restore-tools" onClick={() => setPowertrainHudVisible(true)}
            aria-label="Show vehicle tools">Show tools</TouchButton>
        ))}
        {!driving && powertrainHudVisible &&
          <CameraBar items={options} labels={{Overview:"Orbit"}} view={view} select={selectCamera} hint={!exposed && options.length <= 6}
            symbols={{Overview:"orbit", Front:"vehicle", Side:"profile", Rear:"rear", Doors:"doors", Engine:"engine"}}/>}
        {!street.pose && <div className="vehicle-overlay">
          {driving && <DriveActions street={street} state={readout} driverView={driverView} model={model}/>}
          {!driving && powertrainHudVisible && sticks[model] &&
            <div className="road-actions studio-shifter"><Shifter model={model} state={readout}/></div>}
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
      </div>
      {!street.pose && (telemetryHudVisible ? (
          <div className="vehicle-footer instrument-strip sim-console">
            <div className="vehicle-power">
              <Dial label="Engine speed" value={Math.round(readout.engineRpm)}
                max={testDrive ? testDrives[model].redline : model === "integra" ? 6500 : v8 ? l84.redline:6100} unit="RPM" />
              <div className="engine-switch">
                <span className="engine-state" data-on={readout.running}>Engine {readout.status ?? "Off"}</span>
                <TouchButton className="ignition" aria-label={readout.running ? "Stop engine" : "Start engine"} aria-pressed={readout.running}
                  onClick={() => document.getElementById("engineStart")?.click()}>
                  <Icon name="ignition"/><span>{readout.running ? "Stop" : "Start"}<span className="engine-word"> engine</span></span>
                </TouchButton>
              </div>
              {!driving && <PowerSlider name="Throttle" value={Math.round(readout.throttleTarget ?? 0)} change={throttle}/>}
            </div>
            <Readings label={trail ? "Live suspension travel":"Live drivetrain readings"}>
              <div><dt className={direction ? "motion-cue":undefined}>{direction ?? "Speed"}</dt><dd>{speedMph} <small>MPH</small></dd></div>
              <div><dt>Gear</dt><dd>{gearLabel(readout)}{!readout.manual && readout.transmission === "D" && (variable ? " CVT" : readout.gear)}</dd></div>
              {trail ? <SuspensionReadings trail={trail}/> : <>
              <div><dt>{readout.manual ? "Engine":"Impeller"}</dt><dd>{Math.round(readout.engineRpm)} <small>RPM</small></dd></div>
              <div><dt>{readout.manual ? "Input":"Turbine"}</dt><dd>{Math.round(readout.turbineRpm)} <small>RPM</small></dd></div>
              <div><dt>Slip</dt><dd>{Math.round(readout.slipRpm)} <small>RPM</small></dd></div>
              <div><dt>Torque</dt><dd>{readout.manual ? Math.round(readout.outputTorque)+" Nm":readout.torqueRatio.toFixed(2)+"x"}</dd></div>
              <div><dt>{readout.manual ? "Overall":"Coupling"}</dt><dd>{readout.manual ? (readout.reduction ?? 0).toFixed(2)+":1":speedRatio+"%"}</dd></div>
              <div><dt>{readout.manual ? "Clutch":"Lock-up"}</dt><dd>{lockup}%</dd></div>
              </>}
            </Readings>
            <Tool label="Hide telemetry data panel" icon="close" action={() => setTelemetryHudVisible(false)}/>
          </div>
        ) : (
          <TouchButton className="restore-data" onClick={() => setTelemetryHudVisible(true)}
            aria-label="Show telemetry data panel">Show data</TouchButton>
        ))}
    </section>
  );
}
