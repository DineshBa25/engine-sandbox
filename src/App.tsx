import { streetSession } from "./city/walk";
import { TouchButton } from "./controls/TouchButton";
import { EngineeringPedals } from "./controls/EngineeringPedals";
import { cityEntry } from "./city/traffic";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { initEngine } from "./engine";
import { EngineeringTuning, TuningContext } from "./controls/TuningPanel";
import { vehicleTuning } from "./controls/vehicleTuning";
import EngineStartButton from "./components/EngineStartButton";
import PowertrainExplorer from "./components/PowertrainExplorer";
import { Icon, Tool } from "./components/SimulatorUI";
import SimulatorNav from "./components/SimulatorNav";
import { isTestDrive, selectedVehicle, type VehicleModel } from "./components/powertrain/vehicles";
import { engineLabel, testDrives } from "./components/powertrain/testDrives";
import { sticks } from "./components/powertrain/manual";

type DrawerPanel = "controls" | "telemetry" | "about" | "advanced";

export default function App() {
  const [{model,paint}, setCar] = useState(selectedVehicle);
  const [driving, setDriving] = useState(cityEntry);
  useEffect(() => {
    try {
      localStorage.setItem("sim.model", model);
      localStorage.setItem("sim.paint", paint);
    } catch { /* Storage is optional. */ }
  }, [model,paint]);
  const choose = (next: VehicleModel, paint="") => {
    const url = new URL(location.href);
    url.searchParams.set("vehicle", next);
    if (paint) url.searchParams.set("paint",paint);
    else url.searchParams.delete("paint");
    if (driving) url.searchParams.set("city", "");
    else url.searchParams.delete("city");
    history.replaceState(history.state, "", url);
    setCar({model:next,paint});
  };
  // Remount the engine controls and scene together, never carry rpm or
  // transmission settings from one drivetrain into the other.
  return <Simulator key={model+paint} model={model} paint={paint} choose={choose} driving={driving} setDriving={setDriving} />;
}

function Simulator({model, paint, choose, driving, setDriving}: {
  model: VehicleModel;
  paint: string;
  choose: (model: VehicleModel, paint?:string) => void;
  driving: boolean;
  setDriving: (on: boolean) => void;
}) {
  const integra = model === "integra";
  const preset = isTestDrive(model) ? testDrives[model] : undefined;
  const [street] = useState(streetSession);
  const [tuning] = useState(()=>vehicleTuning(model));
  const [layout, setLayout] = useState<"normal" | "clean" | "drive">("normal");
  const clean = layout==="clean";
  const resetView = useRef<(() => void) | null>(null);
  const [drawersOpen, setDrawersOpen] = useState(false);
  const [roadTools, setRoadTools] = useState(()=>{
    try { return localStorage.getItem("sim.road-panel.v1")==="full"; } catch { return false; }
  });
  function showRoadTools(open:boolean) {
    setRoadTools(open);
    if (!open) setDrawersOpen(false);
    try { localStorage.setItem("sim.road-panel.v1",open ? "full":"compact"); } catch { /* Session only. */ }
  }
  function setClean(hide:boolean) {
    const keep = driving && !street.pose && !drawersOpen && street.drivePad.keepControls();
    setLayout(!hide ? "normal" : keep ? "drive" : "clean");
  }
  const [panelBrake, setPanelBrake] = useState(false);
  const [choosing, setChoosing] = useState(false);
  useLayoutEffect(()=>{
    if (!driving || !choosing) return;
    return street.pose ? street.holdWalking("picker") : street.drivePad.hold("picker");
  },[driving, choosing, street]);
  useLayoutEffect(() => {
    if (!driving || !drawersOpen || street.pose) return;
    const compact = matchMedia("(max-width: 760px), (any-pointer: coarse)");
    let release: (() => void) | undefined;
    const protect = () => {
      // Rotating to a wider screen must never release a stopped car.
      if (!compact.matches || release) return;
      release = street.drivePad.hold("panel");
      setPanelBrake(true);
    };
    protect();
    compact.addEventListener("change", protect);
    return () => {
      compact.removeEventListener("change", protect);
      release?.();
      setPanelBrake(false);
    };
  }, [driving, drawersOpen, street]);
  useLayoutEffect(()=>{
    // The compact drawer already holds the brake and resets the axes.
    // A second clear would also disconnect the driver's chosen device.
    if(clean || (drawersOpen && !street.drivePad.held())) street.drivePad.clear();
  },[clean,drawersOpen,street]);
  const [openPanels, setOpenPanels] = useState<Record<DrawerPanel, boolean>>({
    controls: true,
    telemetry: false,
    about: false,
    advanced: false,
  });

  const setPanelOpen = (panel: DrawerPanel, open: boolean) => {
    setOpenPanels((current) => ({ ...current, [panel]: open }));
  };

  const expandAllPanels = () => {
    setOpenPanels({ controls: true, telemetry: true, about: true, advanced: true });
  };

  const collapseAllPanels = () => {
    setOpenPanels({ controls: false, telemetry: false, about: false, advanced: false });
  };

  useEffect(() => {
    return initEngine(model,tuning);
  }, [model,tuning]);

  return (
    <TuningContext.Provider value={tuning}>
    <div className={`app sim-shell ${drawersOpen ? "drawers-visible" : "drawers-hidden"}${clean ? " clean" : ""}`}>
      <SimulatorNav active="vehicle" city={driving} clean={clean} onClean={setClean}
        onPickerChange={setChoosing} pickerStatus={street.pose ? undefined : "Brakes on"}
        returnToView={driving && roadTools ? ()=>showRoadTools(false) : undefined}>
        <TouchButton id="muteToggle" className="mute-button" type="button" aria-label="Mute">
          <span className="icon-on"><Icon name="volume" /></span>
          <span className="icon-off"><Icon name="muted" /></span>
        </TouchButton>
        <Tool label="Reset view" icon="reset" action={() => resetView.current?.()} />
        <TouchButton
          className="drawer-rail-toggle"
          type="button"
          aria-controls="simulator-drawers"
          aria-expanded={drawersOpen}
          aria-label={drawersOpen ? "Hide simulator panels" : "Show simulator panels"}
          onClick={() => setDrawersOpen((open) => !open)}
        >
          <span>{drawersOpen ? "Hide panels" : "Show panels"}</span>
          <span className="drawer-rail-icon" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path className="panel-icon" d="M2 2h12v12H2zM10 2v12" />
              <path className="panel-chevron" d="M2 11l6-6 6 6" />
            </svg>
          </span>
        </TouchButton>
      </SimulatorNav>
      <main className="workspace" data-panel-brake={panelBrake}>
        <PowertrainExplorer street={street} controlsHidden={clean || drawersOpen} resetView={resetView} model={model} paint={paint}
          restoreRoadTools={layout==="drive" ? ()=>setClean(false) : undefined}
          driving={driving} setDriving={setDriving} choose={choose} roadTools={roadTools} expand={()=>showRoadTools(true)}/>
        <aside
          id="simulator-drawers"
          className={`dashboard-drawers ${drawersOpen ? "is-open" : "is-collapsed"}`}
          aria-label="Simulator controls and telemetry"
        >
        <div className="drawer-deck-toolbar" aria-label="Panel visibility">
          <button type="button" className="drawer-deck-button" onClick={expandAllPanels}>
            Expand all
          </button>
          <button type="button" className="drawer-deck-button" onClick={collapseAllPanels}>
            Collapse all
          </button>
        </div>
        <details
          className="panel collapsible-panel telemetry-panel"
          open={openPanels.telemetry}
          onToggle={(event) => {
            if (event.target === event.currentTarget) setPanelOpen("telemetry", event.currentTarget.open);
          }}
        >
          <summary className="drawer-summary">
            <span className="panel-title">Telemetry</span>
            <Icon name="down" />
          </summary>
          <div className="drawer-content">
          <div className="cards">
            <div className="card rpm-card">
              <div className="card-header">
                <div className="card-label">RPM</div>
                <div className="toggle-group compact" data-group="rpmDisplay">
                  <button className="toggle small active" data-value="BAR">
                    BAR
                  </button>
                  <button className="toggle small" data-value="GAUGE">
                    GAUGE
                  </button>
                </div>
              </div>
              <div className="rpm-readout">
                <span id="rpmValue">0000</span>
                <span className="rpm-unit">RPM</span>
              </div>
              <div className="rpm-band" data-rpm-display="BAR">
                <div className="rpm-fill" id="rpmFill"></div>
                <div className="rpm-redline"></div>
              </div>
              <div className="rpm-gauge" data-rpm-display="GAUGE">
                <svg viewBox="0 0 200 120" role="img" aria-label="RPM gauge">
                  <path
                    className="gauge-track"
                    d="M20 100 A80 80 0 0 1 180 100"
                  />
                  <path
                    className="gauge-redline"
                    d="M140 44 A80 80 0 0 1 180 100"
                  />
                  <line
                    className="gauge-needle"
                    id="rpmNeedle"
                    x1="100"
                    y1="100"
                    x2="100"
                    y2="30"
                  />
                  <circle className="gauge-center" cx="100" cy="100" r="6" />
                </svg>
              </div>
            </div>

            <div className="card">
              <div className="card-label">ENGINE STATE</div>
              <div className="state-grid">
                <div className="state-item">
                  <div className="state-label">MODE</div>
                  <div className="state-value" id="modeValue">
                    I4
                  </div>
                </div>
                <div className="state-item">
                  <div className="state-label">GEAR</div>
                  <div className="state-value" id="gearValue">
                    1
                  </div>
                </div>
                <div className="state-item">
                  <div className="state-label">TRANS</div>
                  <div className="state-value" id="transValue">
                    D
                  </div>
                </div>
                <div className="state-item">
                  <div className="state-label">DRIVE</div>
                  <div className="state-value" id="driveValue">
                    NORMAL
                  </div>
                </div>
                <div className="state-item">
                  <div className="state-label">EXHAUST</div>
                  <div className="state-value" id="exhaustValue">
                    STOCK
                  </div>
                </div>
                <div className="state-item">
                  <div className="state-label">LIMITER</div>
                  <div className="state-value" id="limiterValue">
                    ON
                  </div>
                </div>
                <div className="state-item">
                  <div className="state-label">LOAD</div>
                  <div className="state-value" id="loadValue">
                    0%
                  </div>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-label">TORQUE / POWER</div>
              <div className="bars">
                <div className="bar">
                  <div className="bar-label">TORQUE</div>
                  <div className="bar-track">
                    <div className="bar-fill" id="torqueFill"></div>
                  </div>
                </div>
                <div className="bar">
                  <div className="bar-label">POWER</div>
                  <div className="bar-track">
                    <div className="bar-fill" id="powerFill"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          </div>
        </details>

        <details
          className="panel collapsible-panel controls-panel"
          open={openPanels.controls}
          onToggle={(event) => {
            if (event.target === event.currentTarget) setPanelOpen("controls", event.currentTarget.open);
          }}
        >
          <summary className="drawer-summary">
            <span className="panel-title">Controls</span>
            <Icon name="down" />
          </summary>
          <div className="drawer-content">
            <div className="controls">
          {panelBrake && <p className="panel-brake-hint">Lift both pedals to apply the brakes.</p>}
          <div className="controls-primary">
            <EngineeringPedals street={street} driving={driving}
              enabled={drawersOpen && !clean && openPanels.controls} />
            <div className="control-block">
              <div className="control-label">IGNITION</div>
              <EngineStartButton />
            </div>
            <div className="control-block">
              <div className="control-label">GEAR</div>
              <div className="toggle-group" data-group="trans" role="group" aria-label="Panel transmission">
                <TouchButton className="toggle" data-value="R" aria-label="Panel reverse" aria-pressed={false}>R</TouchButton>
                <TouchButton className="toggle" data-value="N" aria-label="Panel neutral" aria-pressed={false}>N</TouchButton>
                <TouchButton className="toggle active" data-value="D" aria-label="Panel drive" aria-pressed={true}>D</TouchButton>
              </div>
            </div>
          </div>

          <div className="controls-secondary">
            <div className="control-block">
              <div className="control-label">ENGINE CONFIG</div>
              {preset ? <div className="toggle-group">
                <span className="toggle active">{engineLabel(preset)}{preset.turbo ? " Turbo" : ""}</span>
                <span className="toggle">{preset.gears.length ? preset.gears.length+"AT" : "Hybrid CVT"}{sticks[model] && " / "+sticks[model]!.gears.length+"MT"}</span>
              </div> : <>
              <div className="toggle-group" data-group="engine">
                <button className="toggle active" data-value="I4">
                  I4
                </button>
              </div>
              <div className="toggle-group" data-group="induction">
                <button className="toggle" disabled={integra} data-value="NA">
                  NA
                </button>
                <button className="toggle active" data-value="TURBO">
                  TURBO
                </button>
              </div>
              </>}
              <div className="toggle-group" data-group="exhaust">
                <button className="toggle active" data-value="STOCK">
                  STOCK
                </button>
                <button className="toggle" data-value="STRAIGHT">
                  STRAIGHT
                </button>
              </div>
            </div>
            <div className="control-block">
              <div className="control-label">DRIVE MODE</div>
              <div className="toggle-group" data-group="drive">
                <button className="toggle" data-value="ECO">
                  ECO
                </button>
                <button className="toggle active" data-value="NORMAL">
                  NORMAL
                </button>
                <button className="toggle" data-value="SPORT">
                  SPORT
                </button>
                <button className="toggle" data-value="SPORT_PLUS">
                  SPORT+
                </button>
              </div>
            </div>
            {!preset && <div className="control-block">
              <div className="control-label">VIEW</div>
              <button id="singleCylinderToggle" className="toggle small" data-value="OFF">
                SINGLE CYLINDER
              </button>
            </div>}
          </div>

          <details
            className="controls-advanced"
            open={openPanels.advanced}
            onToggle={(event) => {
              if (event.target === event.currentTarget) setPanelOpen("advanced", event.currentTarget.open);
            }}
          >
            <summary className="advanced-title">
              <span>Advanced settings</span>
              <Icon name="down" />
            </summary>
            <div className="advanced-grid">
              <div className="control-block" id="audioBlock" data-audio-mode="SYNTH">
                <div className="control-label">AUDIO</div>
                <div className="toggle-group" data-group="audioMode">
                  <button className="toggle active" data-value="SYNTH">
                    SYNTH
                  </button>
                  <button className="toggle" data-value="COMBUSTION">
                    COMBUSTION
                  </button>
                </div>
                <div className="slider-row audio-common">
                  <label htmlFor="volume">MASTER</label>
                  <input
                    id="volume"
                    className="mini-slider"
                    type="range"
                    min="0"
                    max="100"
                    defaultValue="30"
                  />
                  <span className="slider-value" id="volumeValue">
                    30
                  </span>
                </div>
                <div className="slider-row audio-synth">
                  <label htmlFor="resonance">RESONANCE</label>
                  <input
                    id="resonance"
                    className="mini-slider"
                    type="range"
                    min="0"
                    max="100"
                    defaultValue="40"
                  />
                  <span className="slider-value" id="resonanceValue">
                    40
                  </span>
                </div>
                <div className="slider-row audio-synth">
                  <label htmlFor="rumble">RUMBLE</label>
                  <input
                    id="rumble"
                    className="mini-slider"
                    type="range"
                    min="0"
                    max="100"
                    defaultValue="70"
                  />
                  <span className="slider-value" id="rumbleValue">
                    70
                  </span>
                </div>
                <div className="slider-row audio-synth">
                  <label htmlFor="growl">GROWL</label>
                  <input
                    id="growl"
                    className="mini-slider"
                    type="range"
                    min="0"
                    max="100"
                    defaultValue="55"
                  />
                  <span className="slider-value" id="growlValue">
                    55
                  </span>
                </div>
                <div className="slider-row audio-synth">
                  <label htmlFor="burble">BURBLE</label>
                  <input
                    id="burble"
                    className="mini-slider"
                    type="range"
                    min="0"
                    max="100"
                    defaultValue="60"
                  />
                  <span className="slider-value" id="burbleValue">
                    60
                  </span>
                </div>
                <div className="slider-row audio-synth">
                  <label htmlFor="dirt">DIRT</label>
                  <input
                    id="dirt"
                    className="mini-slider"
                    type="range"
                    min="0"
                    max="100"
                    defaultValue="55"
                  />
                  <span className="slider-value" id="dirtValue">
                    55
                  </span>
                </div>
                <div className="slider-row audio-synth">
                  <label htmlFor="noise">NOISE</label>
                  <input
                    id="noise"
                    className="mini-slider"
                    type="range"
                    min="0"
                    max="100"
                    defaultValue="35"
                  />
                  <span className="slider-value" id="noiseValue">
                    35
                  </span>
                </div>
                <div className="slider-row audio-combustion">
                  <label htmlFor="combustion">COMBUSTION LVL</label>
                  <input
                    id="combustion"
                    className="mini-slider"
                    type="range"
                    min="0"
                    max="100"
                    defaultValue="40"
                  />
                  <span className="slider-value" id="combustionValue">
                    40
                  </span>
                </div>
                <button
                  id="limiterToggle"
                  className="toggle small active"
                  data-value="ON"
                >
                  REV LIMITER
                </button>
              </div>
              {!integra && !preset && <div className="control-block">
                <div className="control-label">SHIFT TUNING</div>
                <div className="slider-row">
                  <label htmlFor="upshiftBase">UPSHIFT BASE</label>
                  <input
                    id="upshiftBase"
                    className="mini-slider"
                    type="range"
                    min="1800"
                    max="5200"
                    defaultValue="3000"
                  />
                  <span className="slider-value" id="upshiftBaseValue">
                    3000
                  </span>
                </div>
                <div className="slider-row">
                  <label htmlFor="upshiftSpan">UPSHIFT SPAN</label>
                  <input
                    id="upshiftSpan"
                    className="mini-slider"
                    type="range"
                    min="300"
                    max="2500"
                    defaultValue="1100"
                  />
                  <span className="slider-value" id="upshiftSpanValue">
                    1100
                  </span>
                </div>
                <div className="slider-row">
                  <label htmlFor="downshiftBase">DOWNSHIFT BASE</label>
                  <input
                    id="downshiftBase"
                    className="mini-slider"
                    type="range"
                    min="900"
                    max="2600"
                    defaultValue="1700"
                  />
                  <span className="slider-value" id="downshiftBaseValue">
                    1700
                  </span>
                </div>
                <div className="slider-row">
                  <label htmlFor="downshiftSpan">DOWNSHIFT SPAN</label>
                  <input
                    id="downshiftSpan"
                    className="mini-slider"
                    type="range"
                    min="200"
                    max="1400"
                    defaultValue="600"
                  />
                  <span className="slider-value" id="downshiftSpanValue">
                    600
                  </span>
                </div>
                <div className="slider-row">
                  <label htmlFor="desiredRpm">TARGET RPM</label>
                  <input
                    id="desiredRpm"
                    className="mini-slider"
                    type="range"
                    min="1500"
                    max="3200"
                    defaultValue="2200"
                  />
                  <span className="slider-value" id="desiredRpmValue">
                    2200
                  </span>
                </div>
                <div className="slider-row">
                  <label htmlFor="shiftDuration">SHIFT SPEED</label>
                  <input
                    id="shiftDuration"
                    className="mini-slider"
                    type="range"
                    min="100"
                    max="600"
                    defaultValue="250"
                  />
                  <span className="slider-value" id="shiftDurationValue">
                    250ms
                  </span>
                </div>
                <div className="slider-row">
                  <label htmlFor="upshiftCooldown">UPSHIFT GAP</label>
                  <input
                    id="upshiftCooldown"
                    className="mini-slider"
                    type="range"
                    min="400"
                    max="2000"
                    defaultValue="1000"
                  />
                  <span className="slider-value" id="upshiftCooldownValue">
                    1000ms
                  </span>
                </div>
                <div className="slider-row">
                  <label htmlFor="downshiftCooldown">DOWNSHIFT GAP</label>
                  <input
                    id="downshiftCooldown"
                    className="mini-slider"
                    type="range"
                    min="100"
                    max="1000"
                    defaultValue="200"
                  />
                  <span className="slider-value" id="downshiftCooldownValue">
                    200ms
                  </span>
                </div>
              </div>}
              <EngineeringTuning/>
              {!integra && !preset && <div className="control-block">
                <div className="control-label">GEAR RATIOS</div>
                <div className="slider-row">
                  <label htmlFor="gear1">GEAR 1</label>
                  <input
                    id="gear1"
                    className="mini-slider"
                    type="range"
                    min="2.0"
                    max="4.5"
                    step="0.05"
                    defaultValue="3.2"
                  />
                  <span className="slider-value" id="gear1Value">
                    3.20
                  </span>
                </div>
                <div className="slider-row">
                  <label htmlFor="gear2">GEAR 2</label>
                  <input
                    id="gear2"
                    className="mini-slider"
                    type="range"
                    min="1.4"
                    max="2.8"
                    step="0.05"
                    defaultValue="2.1"
                  />
                  <span className="slider-value" id="gear2Value">
                    2.10
                  </span>
                </div>
                <div className="slider-row">
                  <label htmlFor="gear3">GEAR 3</label>
                  <input
                    id="gear3"
                    className="mini-slider"
                    type="range"
                    min="1.0"
                    max="2.0"
                    step="0.05"
                    defaultValue="1.5"
                  />
                  <span className="slider-value" id="gear3Value">
                    1.50
                  </span>
                </div>
                <div className="slider-row">
                  <label htmlFor="gear4">GEAR 4</label>
                  <input
                    id="gear4"
                    className="mini-slider"
                    type="range"
                    min="0.8"
                    max="1.6"
                    step="0.05"
                    defaultValue="1.1"
                  />
                  <span className="slider-value" id="gear4Value">
                    1.10
                  </span>
                </div>
                <div className="slider-row">
                  <label htmlFor="gear5">GEAR 5</label>
                  <input
                    id="gear5"
                    className="mini-slider"
                    type="range"
                    min="0.6"
                    max="1.2"
                    step="0.05"
                    defaultValue="0.9"
                  />
                  <span className="slider-value" id="gear5Value">
                    0.90
                  </span>
                </div>
                <div className="slider-row">
                  <label htmlFor="gear6">GEAR 6</label>
                  <input
                    id="gear6"
                    className="mini-slider"
                    type="range"
                    min="0.5"
                    max="1.0"
                    step="0.05"
                    defaultValue="0.75"
                  />
                  <span className="slider-value" id="gear6Value">
                    0.75
                  </span>
                </div>
                <div className="slider-row">
                  <label htmlFor="finalDrive">FINAL DRIVE</label>
                  <input
                    id="finalDrive"
                    className="mini-slider"
                    type="range"
                    min="2.5"
                    max="4.5"
                    step="0.05"
                    defaultValue="3.8"
                  />
                  <span className="slider-value" id="finalDriveValue">
                    3.80
                  </span>
                </div>
              </div>}
              <div className="control-block">
                <div className="control-label">TIME</div>
                <div className="slider-row">
                  <label htmlFor="timeScale">SLOW-MO</label>
                  <input
                    id="timeScale"
                    className="mini-slider"
                    type="range"
                    min="5"
                    max="200"
                    defaultValue="100"
                  />
                  <span className="slider-value" id="timeScaleValue">
                    1.00x
                  </span>
                </div>
              </div>
            </div>
          </details>
            </div>
          </div>
        </details>
      <details
        className="summary intro-drawer"
        open={openPanels.about}
        onToggle={(event) => {
          if (event.target === event.currentTarget) setPanelOpen("about", event.currentTarget.open);
        }}
      >
        <summary className="drawer-summary">
          <span className="panel-title">How to use</span>
          <Icon name="down" />
        </summary>
        <div className="summary-body">
          {preset ? "Select Driver or press C in Drive for the view from the seat. Drag to look around. Pinch or scroll to zoom. Double-tap or double-click to face forward and reset zoom."
            : "Control throttle and brake, start/stop the engine, and watch the 4-stroke cycle in real time. Choose Engine for a close-up of the working parts."}
          {" In Drive, press Z or V to signal left or right, X for hazards, H to honk and R to reset. Stop before switching direction."}
          {" Use WASD or the arrow keys. Hold Shift for fine control. In automatic select reverse, neutral or drive with 1, 2 or 3."}
          {sticks[model] && " At a stop, press M or tap "+sticks[model]!.gears.length+"MT for manual. Shift with the numbered gears, comma / period or the minus / plus buttons. N selects neutral, B reverse. Clutch assist handles launch and shifts; hold Q or Clutch to disconnect the engine. Unsafe downshifts are blocked."}
          {preset ? " Use Engine or Remove body to inspect the schematic powertrain."
            : integra ? " The CVT adjusts its ratio continuously with speed, throttle and drive mode."
            : " Adjust shift points and gear ratios in Advanced Settings."}
        </div>
      </details>
        </aside>
      </main>
    </div>
    </TuningContext.Provider>
  );
}
