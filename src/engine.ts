import {l84,l84Torque,sierraV8} from "./sierraEngine";
import { vehicleTuning } from "./controls/vehicleTuning";
import {graphicsPaused} from "./components/graphics";
import {createAudioEngine,type EngineListener} from "./engineAudio";
import type { BlockedTravel } from "./components/powertrain/roadContact";
import { chassisFor } from "./components/powertrain/dynamics";
import { serviceBrake } from "./components/powertrain/serviceBrake";
import { acceleration, converterTarget, roadDefaults, truckTorque } from "./components/powertrain/tractiveForce";
import { integraVariator } from "./components/powertrain/integra/stepShift";
import { cvt, integraTorque, isTestDrive, pulleyRatio, type VehicleModel } from "./components/powertrain/vehicles";
import { parkingLimit } from "./components/powertrain/driveReadings";
import { engineLabel, roadTorque, testDrives } from "./components/powertrain/testDrives";
import { clutchCapacity, sticks, stickShift, type ShiftCommand } from "./components/powertrain/manual";

export type DrivetrainTelemetry = {
  timeScale: number;
  engineRpm: number;
  crankAngle: number;
  throttle: number;
  throttleTarget?: number;
  status?: string;
  brake: number;
  brakePressure?:number;
  brakeSlip?:number;
  absActive?:boolean;
  absPulses?:number;
  parkingBrake?: boolean;
  vehicleSpeed: number;
  turbineRpm: number;
  outputRpm: number;
  slipRpm: number;
  speedRatio: number;
  torqueRatio: number;
  lockup: number;
  inputTorque: number;
  outputTorque: number;
  gear: number;
  manual?: boolean;
  clutchDown?: boolean;
  clutchPressure?: number;
  reduction?: number;
  inGear: boolean;
  transmission: "N" | "D" | "R";
  rollingGear: "D" | "R";
  running: boolean;
  firing?:boolean;
  load?:number;
  turbo: boolean;
  cylinders?:number;
  boost?: number;
};

// Keep the sound preference when a vehicle swap replaces the engine controls.
let muted=false;
export function initEngine(model: VehicleModel = "sierra", tuning = vehicleTuning(model)) {
  const integra = model === "integra";
  const v8=sierraV8(model);
  const preset=isTestDrive(model) ? testDrives[model]:undefined;
  // Compare combustion work per cycle with the same engine at peak torque.
  const ratedTorque=preset?.torque ?? (integra ? integraTorque(1800):v8 ? l84Torque(4100):truckTorque(2100,true));
  const variable=integra || preset?.gears.length===0;
  let variableRatio = cvt.low;
  const variator=integra ? integraVariator():undefined;
  const rpmValue = document.getElementById("rpmValue");
  const rpmFill = document.getElementById("rpmFill") as HTMLDivElement | null;
  const throttleValue = document.getElementById("throttleValue");
  const brakeValue = document.getElementById("brakeValue");
  const muteToggle = document.getElementById("muteToggle") as HTMLButtonElement | null;
  const modeValue = document.getElementById("modeValue");
  const exhaustValue = document.getElementById("exhaustValue");
  const limiterValue = document.getElementById("limiterValue");
  const loadValue = document.getElementById("loadValue");
  const torqueValue = document.getElementById("torqueValue");
  const powerValue = document.getElementById("powerValue");
  const torqueFill = document.getElementById("torqueFill") as HTMLDivElement | null;
  const powerFill = document.getElementById("powerFill") as HTMLDivElement | null;
  const limiterToggle = document.getElementById("limiterToggle");
  const rpmNeedle = document.getElementById("rpmNeedle") as SVGLineElement | null;
  const rpmDisplayButtons = document.querySelectorAll(
    ".toggle-group[data-group='rpmDisplay'] .toggle"
  );
  const rpmDisplays = document.querySelectorAll("[data-rpm-display]");
  const volumeSlider = document.getElementById("volume") as HTMLInputElement | null;
  const resonanceSlider = document.getElementById("resonance") as HTMLInputElement | null;
  const rumbleSlider = document.getElementById("rumble") as HTMLInputElement | null;
  const growlSlider = document.getElementById("growl") as HTMLInputElement | null;
  const burbleSlider = document.getElementById("burble") as HTMLInputElement | null;
  const dirtSlider = document.getElementById("dirt") as HTMLInputElement | null;
  const noiseSlider = document.getElementById("noise") as HTMLInputElement | null;
  const combustionSlider = document.getElementById("combustion") as HTMLInputElement | null;
  const upshiftBaseSlider = document.getElementById("upshiftBase") as HTMLInputElement | null;
  const upshiftSpanSlider = document.getElementById("upshiftSpan") as HTMLInputElement | null;
  const downshiftBaseSlider = document.getElementById("downshiftBase") as HTMLInputElement | null;
  const downshiftSpanSlider = document.getElementById("downshiftSpan") as HTMLInputElement | null;
  const desiredRpmSlider = document.getElementById("desiredRpm") as HTMLInputElement | null;
  const shiftDurationSlider = document.getElementById("shiftDuration") as HTMLInputElement | null;
  const upshiftCooldownSlider = document.getElementById("upshiftCooldown") as HTMLInputElement | null;
  const downshiftCooldownSlider = document.getElementById("downshiftCooldown") as HTMLInputElement | null;
  const steps=v8 ? l84.gears:[3.2,2.1,1.5,1.1,.9,.75];
  const ratios=steps.map((_,i)=>document.getElementById("gear"+(i+1)) as HTMLInputElement|null);
  const finalDriveSlider = document.getElementById("finalDrive") as HTMLInputElement | null;
  const timeScaleSlider = document.getElementById("timeScale") as HTMLInputElement | null;
  const timeScaleValue = document.getElementById("timeScaleValue");
  const engineStartButton = document.getElementById("engineStart");
  const singleCylinderToggle = document.getElementById("singleCylinderToggle");
  const gearValue = document.getElementById("gearValue");
  const driveValue = document.getElementById("driveValue");
  const transValue = document.getElementById("transValue");
  const pedalFace = document.getElementById("pedalFace");
  const brakeFace = document.getElementById("brakeFace");
  const audioBlock = document.getElementById("audioBlock");

  const engineConfigs = {
    V8: l84,
    I4: { cylinders: preset?.cylinders ?? 4, redline: preset?.redline ?? (integra ? 6500 : 6100), idle: 750 },
  };

  const state = {
    rpm: 0,
    throttle: 0,
    throttleTarget: 0,
    brake: 0,
    brakeTarget: 0,
    parkingBrake: false,
    openingRoad: false,
    crank: 0,
    mode: (v8 ? "V8":"I4") as keyof typeof engineConfigs,
    exhaust: "STOCK",
    induction: !v8 && (!preset || preset.turbo) ? "TURBO" : "NA",
    boost: 0,
    limiter: true,
    limiterBounce: 0,
    time: 0,
    last: 0,
    rpmDisplay: "BAR" as "BAR" | "GAUGE",
    timeScale: 1,
    prevTimeScale: 1,
    running: false,
    load: 0,
    torqueNm: 0,
    singleCylinder: false,
    gear: 1,
    driveMode: "NORMAL" as "ECO" | "NORMAL" | "SPORT" | "SPORT_PLUS",
    transmission: "D" as "N" | "D" | "R",
    inGear: true,
    shiftTimer: 0,
    shiftBlend: 0,
    shiftBlendTotal: 0,
    shiftFrom: 0,
    shiftTo: 0,
    vehicleSpeed: 0,
    turbineRpm: 0,
    outputRpm: 0,
    converterSlip: 0,
    converterSpeedRatio: 0,
    converterTorqueRatio: 1,
    converterLockup: 0,
    converterInputTorque: 0,
    converterOutputTorque: 0,
    driveTuning: { ...roadDefaults, ...tuning.read().road },
    muted,
    startupStage: null as null | "prime" | "crank" | "flare",
    startupStageTimer: 0,
    audioMode: "SYNTH" as "SYNTH" | "COMBUSTION",
  };
  if (audioBlock) audioBlock.dataset.audioMode = state.audioMode;

  const transmission = {
    finalDrive: v8 ? l84.finalDrive:3.8,
    upshift: 6200,
    downshift: 1700,
  };

  const unsubscribeTuning = tuning.subscribe(()=>{
    Object.assign(state.driveTuning, tuning.read().road);
  });

  const driveModes = {
    ECO: {
      upshiftBase: 2200,
      upshiftSpan: 700,
      downshiftBase: 1400,
      downshiftSpan: 500,
      desiredRpm: 1900,
      downshiftCooldown: 0.18,
    },
    NORMAL: {
      upshiftBase: 3000,
      upshiftSpan: 1100,
      downshiftBase: 1700,
      downshiftSpan: 600,
      desiredRpm: 2200,
      downshiftCooldown: 0.2,
    },
    SPORT: {
      upshiftBase: 3800,
      upshiftSpan: 1700,
      downshiftBase: 1900,
      downshiftSpan: 700,
      desiredRpm: 2600,
      downshiftCooldown: 0.24,
    },
    SPORT_PLUS: {
      upshiftBase: 5200,
      upshiftSpan: 1200,
      downshiftBase: 2200,
      downshiftSpan: 800,
      desiredRpm: 3000,
      downshiftCooldown: 0.28,
    },
  };

  const startupPrimeDuration = 0.18;
  const startupCrankDuration = 0.4;
  const startupFlareDuration = 0.46;
  const car = chassisFor(model);
  // Approximate reflected wheel inertia / (vehicle mass * radius squared).
  const hydraulic=serviceBrake(car.radius>.4 ? .049:.036);
  const wheelSpeed=(speed:number)=>speed*(1-hydraulic.slip)*30/(Math.PI*car.radius);
  const spec=sticks[model];
  const stick=spec && stickShift(spec,engineConfigs.I4.redline);
  let manual=false;
  const upshiftCooldown = 1.0;
  const downshiftCooldown = 0.2;
  const shiftDuration = 0.25;

  const audio = createAudioEngine(integra ? "integra":v8 ? "sierra":model==="sierra" ? "sierraTurbo":undefined);
  const listeners = new AbortController();
  let listener:EngineListener={perspective:"exterior",opening:0,hood:0,
    frontL:1,frontR:1,tailL:1,tailR:1,frontWall:0,tailWallL:0,tailWallR:0};
  window.addEventListener("engine:perspective",e=>{
    listener=(e as CustomEvent<EngineListener>).detail;
  },{signal:listeners.signal});
  let rollingGear:"D"|"R"="D";
  let blockedTravel:BlockedTravel|null=null;
  let emptyTank=false;

  function setActive(group: string, value: string) {
    document
      .querySelectorAll(`.toggle-group[data-group='${group}'] .toggle`)
      .forEach((btn) => {
        const selected = (btn as HTMLElement).dataset.value === value;
        btn.classList.toggle("active", selected);
        if (group === "trans") btn.setAttribute("aria-pressed", String(selected));
      });
  }

  function clamp(value: number, min: number, max: number) {
    return Math.min(Math.max(value, min), max);
  }

  function setRunning(running: boolean) {
    if (running && emptyTank) return;
    const wasRunning = state.running;
    state.running = running;
    engineStartButton?.classList.toggle("active", running);
    if (engineStartButton) {
      engineStartButton.dataset.value = running ? "ON" : "OFF";
      engineStartButton.setAttribute("aria-label", running ? "Stop engine from panel" : "Start engine from panel");
    }
    if (running && !wasRunning) {
      state.startupStage = "prime";
      state.startupStageTimer = startupPrimeDuration;
      if(!integra && !v8)state.rpm = Math.max(state.rpm,400);
      audio.triggerStartup(startupPrimeDuration, startupCrankDuration, startupFlareDuration);
    }
  }

  function setThrottle(value: number) {
    state.throttleTarget = state.parkingBrake || state.openingRoad || emptyTank ? 0 : clamp(value, 0, 100);
    if (state.throttleTarget > 0) {
      if (!state.running) setRunning(true);
      audio.resume();
    }
  }

  function cutPower() {
    state.throttle = 0;
    setThrottle(0);
    window.dispatchEvent(new Event("engine:power-cut"));
  }

  function setBrake(value: number) {
    state.brakeTarget = clamp(value, 0, 100);
  }

  function changeGear(command:ShiftCommand) {
    if(!stick) return;
    if(command==="toggle") {
      if(state.vehicleSpeed>.15) return;
      manual=!manual;
      stick.reset();
      state.vehicleSpeed=state.outputRpm=state.turbineRpm=0;
      variableRatio=cvt.low;
      rollingGear="D";
    } else if(!manual || !stick.select(command,state.outputRpm,state.vehicleSpeed,rollingGear)) return;
    if(command==="press" || command==="release" || command==="clearClutch" || typeof command==="object")return;
    const n=stick.selected;
    state.transmission=n<0 ? "R":n ? "D":"N";
    // Only a stationary axle takes its direction from the selector.
    if(state.transmission!=="N" && !state.vehicleSpeed) rollingGear=state.transmission;
    state.gear=Math.max(1,n);
    state.inGear=n!==0;
    state.shiftBlend=state.shiftTimer=state.converterLockup=0;
    setActive("trans",state.transmission);
  }
  window.addEventListener("engine:shift",e=>changeGear((e as CustomEvent<ShiftCommand>).detail),{signal:listeners.signal});
  window.addEventListener("blur",()=>changeGear("clearClutch"),{signal:listeners.signal});

  function handleToggleGroup() {
    document.querySelectorAll(".toggle-group").forEach((group) => {
      group.addEventListener("click", (event) => {
        const button = (event.target as HTMLElement).closest("button");
        if (!button) return;
        const value = button.dataset.value ?? "";
        const groupName = (group as HTMLElement).dataset.group ?? "";
        if(groupName==="trans" && manual) {
          changeGear(value==="R" ? -1:value==="N" ? 0:1);
          return;
        }
        // At walking speed the converter can take up the load in the
        // opposite direction. The wheels keep turning until torque stops them.
        if (groupName === "trans" && (value==="D" || value==="R") && value!==rollingGear) {
          if (state.vehicleSpeed>.65) return;
          if (!state.vehicleSpeed) rollingGear=value;
        }
        setActive(groupName, value);

        if (groupName === "exhaust") {
          state.exhaust = value;
        }
        if (groupName === "induction") {
          state.induction = value;
        }
        if (groupName === "drive") {
          state.driveMode = value as typeof state.driveMode;
        }
        if (groupName === "trans") {
          state.transmission = value as typeof state.transmission;
          state.inGear = value !== "N";
          if (value === "R" || state.vehicleSpeed<.65) state.gear = 1;
          state.shiftBlend=state.shiftTimer=state.converterLockup=0;
        }
        if (groupName === "audioMode") {
          state.audioMode = value as typeof state.audioMode;
          if (audioBlock) audioBlock.dataset.audioMode = state.audioMode;
        }
      }, { signal: listeners.signal });
    });
  }

  // Reassigning textContent replaces the text node even when the value
  // is unchanged. Keep stable readings intact in the engineering drawer.
  function writeReading(element:HTMLElement | null, text:string) {
    if (element && element.textContent!==text) element.textContent=text;
  }

  function updateUI() {
    const config = engineConfigs[state.mode];
    const rpm = Math.round(state.rpm);
    writeReading(rpmValue, rpm.toString().padStart(4, "0"));
    if (rpmFill) {
      const ratio = clamp(rpm / config.redline, 0, 1);
      (rpmFill as HTMLDivElement).style.transform = `scaleX(${ratio})`;
    }
    writeReading(throttleValue, Math.round(state.throttle).toString());
    writeReading(brakeValue, Math.round(state.brake).toString());
    writeReading(modeValue, preset ? engineLabel(preset) : state.mode);
    writeReading(exhaustValue, state.exhaust);
    writeReading(limiterValue, state.limiter ? "ON" : "OFF");

    const {torqueNm,load}=state;
    const powerHp = torqueNm * state.rpm / 7121;
    writeReading(loadValue, `${Math.round(load*100)}%`);
    writeReading(torqueValue, `${Math.round(torqueNm)} N·m`);
    writeReading(powerValue, `${Math.round(powerHp)} hp`);
    const maxPower = preset ? preset.torque*preset.redline*.8/7121 : integra ? 200:v8 ? 355:310;
    if (torqueFill) torqueFill.style.width = `${load*100}%`;
    if (powerFill) powerFill.style.width = `${clamp((powerHp / maxPower) * 100, 0, 100)}%`;

    if (rpmNeedle) {
      const ratio = clamp(rpm / config.redline, 0, 1);
      const angle = -90 + ratio * 180;
      rpmNeedle.style.transform = `rotate(${angle}deg)`;
    }

    writeReading(timeScaleValue, `${state.timeScale.toFixed(2)}x`);
    writeReading(gearValue, state.inGear
      ? state.transmission==="R" ? "R":manual ? "M"+state.gear:variable ? "D CVT":"D"+state.gear : "N");
    writeReading(driveValue, state.driveMode === "SPORT_PLUS" ? "SPORT+" : state.driveMode);
    writeReading(transValue, manual ? spec!.gears.length+"MT":state.transmission);
    if (pedalFace) {
      const press = clamp(state.throttle / 100, 0, 1);
      const translate = 6 + press * 12;
      const tilt = press * 10;
      (pedalFace as HTMLElement).style.transform = `translateY(${translate}px) rotateX(${tilt}deg)`;
    }
    if (brakeFace) {
      const press = clamp(state.brake / 100, 0, 1);
      const translate = 6 + press * 12;
      const tilt = press * 10;
      (brakeFace as HTMLElement).style.transform = `translateY(${translate}px) rotateX(${tilt}deg)`;
    }
  }

  function updateEngine(dt: number, publish: boolean) {
    const config = engineConfigs[state.mode];
    const idle = config.idle;
    const redline = config.redline;

    if (state.startupStage) {
      state.startupStageTimer = Math.max(0, state.startupStageTimer - dt);
      if (state.startupStageTimer === 0) {
        if (state.startupStage === "prime") {
          state.startupStage = "crank";
          state.startupStageTimer = startupCrankDuration;
        } else if (state.startupStage === "crank") {
          state.startupStage = "flare";
          state.startupStageTimer = startupFlareDuration;
        } else {
          state.startupStage = null;
        }
      }
    }

    const {rampUp, rampDown, coastFactor} = tuning.read();
    const requestedThrottle = state.brakeTarget>1 || state.brake>4 || state.startupStage ? 0:state.throttleTarget;
    const throttleDiff = requestedThrottle - state.throttle;
    const throttleStep = (throttleDiff > 0 ? rampUp : state.brakeTarget>1 ? 600:rampDown) * dt;
    if (Math.abs(throttleDiff) <= throttleStep) {
      state.throttle = requestedThrottle;
    } else {
      state.throttle += Math.sign(throttleDiff) * throttleStep;
    }

    const brakeRampUp = 230;
    const brakeRampDown = 260;
    const brakeDiff = state.brakeTarget - state.brake;
    const brakeStep = (brakeDiff > 0 ? brakeRampUp : brakeRampDown) * dt;
    if (Math.abs(brakeDiff) <= brakeStep) {
      state.brake = state.brakeTarget;
    } else {
      state.brake += Math.sign(brakeDiff) * brakeStep;
    }

    const idleTarget = idle;
    let baseTarget = state.running
      ? idleTarget + (state.throttle / 100) * (redline - idleTarget)
      : 0;

    if (state.startupStage === "prime") {
      baseTarget = integra || v8 ? 0:Math.min(baseTarget,120);
    } else if (state.startupStage === "crank") {
      baseTarget = Math.min(baseTarget, v8 ? 185:integra ? 235:520);
    } else if (state.startupStage === "flare") {
      const progress = 1 - state.startupStageTimer / startupFlareDuration;
      const envelope = Math.sin(Math.min(progress, 1) * Math.PI);
      const startupTarget = idle + (v8 ? 1000:integra ? 1230:1650) * envelope;
      baseTarget = Math.max(baseTarget, startupTarget);
    }
    const roughness = state.running && state.throttle < 5 ? 1 : 0.25;
    const wobble =
      Math.sin(state.time * 6.2) * 0.6 + Math.sin(state.time * 13.1 + 1.4) * 0.4;
    const jitter = wobble * (idle * 0.03) * roughness;
    const target = state.startupStage==="prime" && (integra || v8) ? 0:baseTarget+jitter;
    const throttleFactor = state.brake>1 || state.brakeTarget>1 ? 0:clamp(state.throttle / 100,0,1);
    const spool=state.running && state.induction==="TURBO" ? throttleFactor*clamp((state.rpm-850)/1250,0,1):0;
    state.boost+=(spool-state.boost)*(1-Math.exp(-dt*(spool>state.boost ? 4.5:8)));
    const gearRatios = manual ? spec!.gears : preset?.gears ?? steps.map((ratio,i)=>
      ratios[i] ? Number(ratios[i].value):ratio);
    const finalDrive = manual ? spec!.final : preset?.final ?? (integra ? cvt.final :
      finalDriveSlider ? Number(finalDriveSlider.value) : transmission.finalDrive);
    const coasting = throttleFactor < 0.02 && state.running;
    const accel = state.throttle > 0 ? 6.5 : 1.6;
    const brake = state.throttle > 0 ? 0.6 : 0.35;
    const coastSlow = coasting ? coastFactor : 1;

    let rpm = state.rpm;
    const inStartup = Boolean(state.startupStage);
    const reverse=state.transmission==="R";
    const velocity=state.vehicleSpeed*(rollingGear==="R" ? -1:1);
    const openClutch=manual && stick && clutchCapacity(stick.pedal)===0;
    let reduction=0, clutchLocked=false;
    if(!state.running || manual || state.transmission!=="D" || inStartup)variator?.reset();
    function roll(thrust=0,overrun=0) {
      if (state.openingRoad) return;
      // A stopped or cranking automatic has no drive torque. Selecting a
      // direction does not hold it against gravity.
      const canRollBack=!manual || (state.running && !inStartup);
      const a=acceleration(car,state.driveTuning,velocity,openClutch ? "N":state.transmission,
        thrust,state.brake/100,overrun,canRollBack,state.parkingBrake,hydraulic,dt);
      // Stop at zero for one step before starting in the opposite direction.
      const next=velocity+a*dt;
      // A solid resists motion into it, including gravity and idle creep.
      // Use actual wheel direction so the driver can back away on a hill.
      const blocked=blockedTravel==="both" || (next>0 ? blockedTravel==="D":blockedTravel==="R");
      state.vehicleSpeed=blocked || next*velocity<0 ? 0:Math.abs(next);
      if(state.vehicleSpeed)rollingGear=next<0 ? "R":"D";
      else hydraulic.reset(state.brake/100);
    }

    if (!state.running) {
      rpm *= Math.max(0, 1 - dt * 4);
      roll();
      state.turbineRpm += (0 - state.turbineRpm) * Math.min(dt * 8, 1);
      state.converterLockup += (0 - state.converterLockup) * Math.min(dt * 8, 1);
      state.converterInputTorque = 0;
      state.converterOutputTorque = 0;
    } else if (manual && stick && !inStartup) {
      // Backward input-shaft rotation cannot lock the engine to the wheels.
      const wheelRpm=wheelSpeed(velocity)*(reverse ? -1:1);
      const drive=stick.step(dt,wheelRpm,rpm,throttleFactor,torqueCurve(rpm,throttleFactor),idle);
      const leverage=drive.reduction*.92/car.radius;
      roll(drive.output*leverage,drive.overrun*leverage);
      clutchLocked=drive.locked;
      rpm=drive.rpm;
      state.converterLockup=drive.bite;
      state.converterTorqueRatio=1;
      state.converterInputTorque=drive.input;
      state.converterOutputTorque=drive.output;
    } else if (!state.inGear || inStartup) {
      if(inStartup && (integra || v8)){
        // Starter and combustion torque must not use the slow neutral-coast
        // rate. The starter turns the crank only after priming is complete.
        const response=state.startupStage==="crank" ? 23:target>rpm ? 14:8;
        rpm+=(target-rpm)*(1-Math.exp(-dt*response));
      }else{
        rpm += (target - rpm) * accel * dt * coastSlow;
        rpm -= rpm * brake * dt * (1 - throttleFactor) * 0.06;
      }
      roll();
      state.turbineRpm += (0 - state.turbineRpm) * Math.min(dt * 5, 1);
      state.converterLockup += (0 - state.converterLockup) * Math.min(dt * 7, 1);
      state.converterInputTorque = 0;
      state.converterOutputTorque = 0;
    } else {
      // The converter can slip while gravity turns the turbine backwards.
      // Use signed speed for the gearbox, with stall as the low end of the map.
      const alongGear=reverse ? -velocity : velocity;
      const wheelRpm=wheelSpeed(alongGear);
      if (variable) {
        const cruise = driveModes[state.driveMode].desiredRpm - 700;
        if(variator && !reverse){
          variableRatio=variator.advance(wheelRpm,variableRatio,throttleFactor,state.brake/100,cruise,dt);
        }else{
          const desired = pulleyRatio(wheelRpm, cruise + (redline-500-cruise) * throttleFactor, reverse, finalDrive);
          variableRatio += (desired - variableRatio) * (1 - Math.exp(-6 * dt));
          if (reverse) variableRatio = clamp(variableRatio, 1.265, 1.859);
        }
      }
      const ratio = reverse && !variable ? preset?.reverse ?? (v8 ? l84.reverse:3.06) :
        variable ? variableRatio : gearRatios[state.gear-1];
      const gearRatio = ratio * finalDrive;
      reduction=gearRatio;
      const turbineRpm = wheelRpm * gearRatio;
      const rawSpeedRatio = turbineRpm / Math.max(rpm, 1);
      const speedRatio = clamp(rawSpeedRatio, 0, 1);
      const lockupTarget =
        !reverse && turbineRpm>idle+260 && (variable ? state.vehicleSpeed > 6 : state.gear > 1) &&
        speedRatio > 0.88 &&
        (throttleFactor < 0.76 || (integra && turbineRpm>3800)) &&
        state.shiftBlend === 0
          ? 1
          : 0;
      const lockupRate = lockupTarget > state.converterLockup ? 1.6 : 3.8;
      state.converterLockup +=
        (lockupTarget - state.converterLockup) * Math.min(dt * lockupRate, 1);

      // A compact converter map: multiplication is strongest at stall and fades toward coupling.
      const fluidTorqueRatio = 2.18 - 1.18 * Math.pow(speedRatio, 0.72);
      const torqueRatio = fluidTorqueRatio * (1 - state.converterLockup) + state.converterLockup;
      // Launch multiplication decays toward direct coupling. Cut engine
      // torque briefly while the clutches exchange load on a ratio change.
      const intervention=state.shiftBlend>0 ? 1-.65*Math.sin(Math.PI*state.shiftBlend/state.shiftBlendTotal):variator?.torque??1;
      const fuel=state.limiter ? clamp((redline-turbineRpm)/240,0,1):1;
      const engineTorque=torqueCurve(Math.max(rpm,idleTarget),throttleFactor)*intervention*fuel;
      const creep=state.driveTuning.creep;
      const idleForce=car.mass*creep*1.6*clamp(1-alongGear/1.75,0,1)*(1-throttleFactor);
      const turbineTorque=engineTorque*torqueRatio+idleForce*car.radius/(gearRatio*.92);
      const overrun=clamp((turbineRpm-idle)/650,0,1)*clamp(1-throttleFactor*8,0,1);
      const engineBrake=overrun*(12+.005*rpm)*gearRatio;
      roll(turbineTorque*gearRatio*.92/car.radius,engineBrake/car.radius);

      const wheelRpmNext=wheelSpeed(state.vehicleSpeed);
      const turbineRpmNext=wheelRpmNext*gearRatio*(rollingGear===state.transmission ? 1:-1);
      const rpmTarget=converterTarget(idleTarget,Math.max(0,turbineRpmNext),throttleFactor,state.converterLockup);
      const response=6+22*state.converterLockup;
      rpm+=(rpmTarget-rpm)*(1-Math.exp(-response*dt));
      rpm=Math.max(idleTarget,rpm);

      state.turbineRpm = turbineRpmNext;
      state.converterTorqueRatio = torqueRatio;
      state.converterInputTorque = engineTorque;
      state.converterOutputTorque = turbineTorque;
    }

    if (manual && stick) {
      // The wheels still turn the gearbox input with the clutch open,
      // even during startup or with the engine stopped.
      reduction=stick.reduction;
      const opposed=state.inGear && rollingGear!==state.transmission;
      state.turbineRpm=wheelSpeed(state.vehicleSpeed)*reduction*(opposed ? -1:1);
      if(clutchLocked)rpm=state.turbineRpm;
      if(openClutch)state.converterLockup=0;
    }

    if (state.limiter && rpm > redline) {
      state.limiterBounce += dt * 22;
      rpm = redline - 140 + Math.sin(state.limiterBounce) * 80;
    } else {
      state.limiterBounce = 0;
    }

    if (state.shiftBlend > 0) {
      state.shiftBlend = Math.max(0, state.shiftBlend - dt);
      const total = state.shiftBlendTotal || shiftDuration;
      const t = 1 - state.shiftBlend / total;
      const eased = t * t * (3 - 2 * t);
      rpm = state.shiftFrom + (state.shiftTo - state.shiftFrom) * eased;
      if (state.shiftBlend === 0) {
        rpm = state.shiftTo;
      }
    }

    state.rpm = clamp(rpm, 0, redline + 800);
    state.crank += (state.rpm / 60) * Math.PI * 2 * dt;
    // Coasting, shifting and switching off must not freeze the last loaded readings.
    state.outputRpm = wheelSpeed(state.vehicleSpeed);
    state.converterSlip = manual ? Math.abs(state.rpm-state.turbineRpm):Math.max(0, state.rpm - state.turbineRpm);
    state.converterSpeedRatio = clamp(state.turbineRpm / Math.max(state.rpm, 1), 0, 1);
    if (!state.running || !state.inGear || inStartup) state.converterTorqueRatio = 1;

    // One combustion state feeds the gauges, audio, fuel meter and cutaway.
    // The wheels cannot drive a free-revving engine through an open clutch.
    const cut=coasting && state.inGear && !openClutch && state.vehicleSpeed>2 && state.rpm>1550;
    const firing=state.running && state.startupStage!=="prime" && state.startupStage!=="crank" &&
      !cut && !state.limiterBounce;
    // Input torque already includes spool, shift intervention and fuel
    // limiting. In neutral, estimate crank output with the unloaded curve.
    state.torqueNm=!firing || inStartup ? 0:state.inGear ?
      state.converterInputTorque:torqueCurve(state.rpm,throttleFactor);
    state.load=clamp(state.torqueNm/ratedTorque,0,1);
    const idleDisplay = config.idle;
    const status = !state.running ? "Off" : state.startupStage === "flare" ? "Start" :
      state.startupStage || (cut ? "Cut":rpm < idleDisplay + 100 ? "Idle" :
        state.limiter && rpm > config.redline - 200 ? "Limit" : "Load");
    if(publish) window.dispatchEvent(
      new CustomEvent<DrivetrainTelemetry>("engine:drivetrain", {
        detail: {
          timeScale: state.timeScale,
          engineRpm: state.rpm,
          crankAngle: state.crank,
          throttle: state.throttle,
          throttleTarget: state.throttleTarget,
          status,
          firing,
          load:state.load,
          brake: state.brake,
          brakePressure:hydraulic.pressure,
          brakeSlip:hydraulic.slip,
          absActive:hydraulic.active,
          absPulses:hydraulic.pulses,
          parkingBrake: state.parkingBrake,
          vehicleSpeed: state.vehicleSpeed,
          turbineRpm: state.turbineRpm,
          outputRpm: state.outputRpm,
          slipRpm: state.converterSlip,
          speedRatio: state.converterSpeedRatio,
          torqueRatio: state.converterTorqueRatio,
          lockup: state.converterLockup,
          inputTorque: state.converterInputTorque,
          outputTorque: state.converterOutputTorque,
          gear: state.gear,
          manual,
          clutchDown: manual && !!stick?.pedal,
          clutchPressure: manual && stick ? stick.pedal : 0,
          reduction,
          inGear: state.inGear,
          transmission: state.transmission,
          rollingGear,
          running: state.running,
          cylinders:config.cylinders,
          turbo: state.induction === "TURBO",
          boost: state.boost,
        },
      })
    );

    // Automatic shifting (with cooldown + rpm drop)
    if (!manual && !variable && state.running && !inStartup && state.transmission === "D") {
      state.shiftTimer = Math.max(0, state.shiftTimer - dt);
      const profile = driveModes[state.driveMode];
      const shiftDurationValue = shiftDurationSlider
        ? Number(shiftDurationSlider.value) / 1000
        : shiftDuration;
      const upshiftCooldownValue = upshiftCooldownSlider
        ? Number(upshiftCooldownSlider.value) / 1000
        : upshiftCooldown;
      const downshiftCooldownValue = downshiftCooldownSlider
        ? Number(downshiftCooldownSlider.value) / 1000
        : profile.downshiftCooldown ?? downshiftCooldown;
      const upshiftBase = upshiftBaseSlider
        ? Number(upshiftBaseSlider.value)
        : profile.upshiftBase;
      const upshiftSpan = upshiftSpanSlider
        ? Number(upshiftSpanSlider.value)
        : profile.upshiftSpan;
      const downshiftBase = downshiftBaseSlider
        ? Number(downshiftBaseSlider.value)
        : profile.downshiftBase;
      const downshiftSpan = downshiftSpanSlider
        ? Number(downshiftSpanSlider.value)
        : profile.downshiftSpan;
      const desiredRpmBase = desiredRpmSlider
        ? Number(desiredRpmSlider.value)
        : profile.desiredRpm;

      const modeBias=profile.upshiftBase-driveModes.NORMAL.upshiftBase;
      const base=upshiftBase+(upshiftBaseSlider ? modeBias:0);
      const upshiftRpm = Math.min(base + throttleFactor*upshiftSpan + throttleFactor**4*(redline-4300)*.75,redline-300);
      const downshiftRpm = downshiftBase + throttleFactor * downshiftSpan;
      // Shift on road load, not on a throttle flare at a stop.
      const shiftRpm=state.turbineRpm;
      if (state.vehicleSpeed<.65) {
        state.gear=1;
        state.shiftTimer=state.shiftBlend=0;
      } else if (state.shiftTimer === 0 && !state.shiftBlend) {
        if (shiftRpm > upshiftRpm && state.gear < gearRatios.length) {
          const oldGear = state.gear;
          state.gear += 1;
          const ratio = gearRatios[state.gear - 1] / gearRatios[oldGear - 1];
          const shiftTime = state.rpm > redline - 800 ? 0.15 : shiftDurationValue;
          state.shiftFrom = state.rpm;
          state.shiftTo = clamp(shiftRpm * ratio, idle, redline);
          state.shiftBlend = shiftTime;
          state.shiftBlendTotal = shiftTime;
          state.shiftTimer = upshiftCooldownValue;
        } else if (shiftRpm < downshiftRpm && state.gear > 1) {
          const oldGear = state.gear;
          let targetGear = oldGear;
          const desiredRpm = desiredRpmBase + throttleFactor * 300;
          for (let g = state.gear - 1; g >= 1; g -= 1) {
            const ratio = gearRatios[g - 1] / gearRatios[oldGear - 1];
            const rpmAfter = shiftRpm * ratio;
            if (rpmAfter > upshiftRpm-180) break;
            targetGear = g;
            if (rpmAfter >= desiredRpm || g === 1) break;
          }
          if(targetGear!==oldGear) {
            state.gear = targetGear;
            const ratio = gearRatios[targetGear - 1] / gearRatios[oldGear - 1];
            state.shiftFrom = state.rpm;
            state.shiftTo = clamp(shiftRpm * ratio, idle, redline);
            state.shiftBlend = shiftDurationValue;
            state.shiftBlendTotal = shiftDurationValue;
            state.shiftTimer = downshiftCooldownValue;
          }
        }
      }
    }

    if(!publish) return;
    audio.update({
      rpm: state.rpm,
      cylinders: config.cylinders,
      stage:state.startupStage,
      ...listener,
      boost: state.induction==="TURBO" ? state.boost:0,
      load: state.load,
      firing,
      throttle: preset ? state.throttle:throttleFactor*100,
      running: state.running || Boolean(state.startupStage),
      audioMode: state.audioMode,
      volume: state.muted ? 0 : volumeSlider ? Number(volumeSlider.value) / 100 : 0.3,
      resonance: resonanceSlider ? Number(resonanceSlider.value) / 100 : 0.4,
      rumble: rumbleSlider ? Number(rumbleSlider.value) / 100 : 0.7,
      growl: growlSlider ? Number(growlSlider.value) / 100 : 0.55,
      burble: burbleSlider ? Number(burbleSlider.value) / 100 : 0.6,
      dirt: dirtSlider ? Number(dirtSlider.value) / 100 : 0.55,
      noise: noiseSlider ? Number(noiseSlider.value) / 100 : 0.35,
      combustion: combustionSlider ? Number(combustionSlider.value) / 100 : 0.4,
      exhaust: state.exhaust,
    });
  }

  function torqueCurve(rpm:number,throttle:number) {
    const peak = preset ? roadTorque(preset,rpm):integra ? integraTorque(rpm):v8 ? l84Torque(rpm):truckTorque(rpm,state.induction==="TURBO");
    const fill=state.induction==="TURBO" ? 1-.34*Math.max(0,throttle-state.boost):1;
    return peak*throttle*fill;
  }

  let lastDisplay = -Infinity;
  let suspended = false;
  function loop(timestamp: number) {
    if (graphicsPaused()) {
      if (!suspended) audio.quiet();
      suspended = true;
      state.last = timestamp;
      rafId = requestAnimationFrame(loop);
      return;
    }
    if (!state.last || suspended) state.last = timestamp;
    suspended = false;
    const dt = Math.min((timestamp - state.last) / 1000, .1) * state.timeScale;
    state.last = timestamp;
    const steps=Math.max(1,Math.ceil(dt*120));
    for(let i=0;i<steps;i++) {
      state.time+=dt/steps;
      updateEngine(dt/steps,i===steps-1);
    }
    // The instruments need not rewrite the DOM on every physics frame.
    if (timestamp - lastDisplay >= 1000 / 30) {
      updateUI();
      lastDisplay = timestamp;
    }

    rafId = requestAnimationFrame(loop);
  }

  function onLimiterToggle() {
    state.limiter = !state.limiter;
    limiterToggle?.classList.toggle("active", state.limiter);
    if (limiterToggle) limiterToggle.dataset.value = state.limiter ? "ON" : "OFF";
    audio.resume();
  }

  function onMuteToggle() {
    state.muted = !state.muted;
    muted=state.muted;
    reflectMute();
    if (!muted) {
      audio.retry();
      window.dispatchEvent(new Event("engine:unmute"));
    }
  }
  function reflectMute() {
    if (muteToggle) {
      muteToggle.classList.toggle("muted", state.muted);
      muteToggle.dataset.value = state.muted ? "OFF" : "ON";
      muteToggle.title = state.muted ? "Unmute" : "Mute";
      muteToggle.setAttribute("aria-label", state.muted ? "Unmute" : "Mute");
    }
  }

  function onEngineStartToggle() {
    setRunning(!state.running);
    if (state.running) {
      audio.resume();
    } else {
      state.startupStage = null;
      state.startupStageTimer = 0;
      audio.cancelStartup();
      cutPower();
    }
  }

  function onTimeScaleChange(event: Event) {
    const target = event.target as HTMLInputElement;
    state.timeScale = Number(target.value) / 100;
    if (!state.singleCylinder) {
      state.prevTimeScale = state.timeScale;
    }
  }

  function onSingleCylinderToggle() {
    state.singleCylinder = !state.singleCylinder;
    singleCylinderToggle?.classList.toggle("active", state.singleCylinder);
    if (singleCylinderToggle) {
      singleCylinderToggle.dataset.value = state.singleCylinder ? "ON" : "OFF";
    }
    if (state.singleCylinder) {
      state.prevTimeScale = state.timeScale;
      state.timeScale = 0.25;
      if (timeScaleSlider) timeScaleSlider.value = "25";
    } else {
      state.timeScale = state.prevTimeScale || 1;
      if (timeScaleSlider) timeScaleSlider.value = String(Math.round(state.timeScale * 100));
    }
  }

  function setRpmDisplay(value: "BAR" | "GAUGE") {
    state.rpmDisplay = value;
    rpmDisplays.forEach((el) => {
      const mode = (el as HTMLElement).dataset.rpmDisplay;
      (el as HTMLElement).style.display = mode === value ? "block" : "none";
    });
    rpmDisplayButtons.forEach((btn) => {
      (btn as HTMLElement).classList.toggle("active", (btn as HTMLElement).dataset.value === value);
    });
  }

  function setupRpmDisplayToggles() {
    rpmDisplayButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const value = (btn as HTMLElement).dataset.value as "BAR" | "GAUGE";
        if (!value) return;
        setRpmDisplay(value);
        audio.resume();
      }, { signal: listeners.signal });
    });
    setRpmDisplay(state.rpmDisplay);
  }

  function onVolumeChange() {
    audio.resume();
  }

  const sliderValueCleanups: Array<() => void> = [];

  function bindSliderValue(id: string, format?: (value: number) => string) {
    const slider = document.getElementById(id) as HTMLInputElement | null;
    const output = document.getElementById(`${id}Value`);
    if (!slider || !output) return;
    const formatter = format ?? ((value: number) => `${Math.round(value)}`);
    const update = () => {
      output.textContent = formatter(Number(slider.value));
    };
    update();
    slider.addEventListener("input", update);
    sliderValueCleanups.push(() => slider.removeEventListener("input", update));
  }

  bindSliderValue("volume");
  bindSliderValue("resonance");
  bindSliderValue("rumble");
  bindSliderValue("growl");
  bindSliderValue("burble");
  bindSliderValue("dirt");
  bindSliderValue("noise");
  bindSliderValue("combustion");
  bindSliderValue("upshiftBase");
  bindSliderValue("upshiftSpan");
  bindSliderValue("downshiftBase");
  bindSliderValue("downshiftSpan");
  bindSliderValue("desiredRpm");
  bindSliderValue("shiftDuration", (value) => `${Math.round(value)}ms`);
  bindSliderValue("upshiftCooldown", (value) => `${Math.round(value)}ms`);
  bindSliderValue("downshiftCooldown", (value) => `${Math.round(value)}ms`);
  steps.forEach((_,i)=>bindSliderValue("gear"+(i+1),value=>Number(value).toFixed(2)));
  bindSliderValue("finalDrive", (value) => Number(value).toFixed(2));

  // Drive Mode feeds keyboard/controller intent through one narrow event
  // boundary. The engine remains the source of truth for throttle ramping,
  // braking, converter slip, shifting, and resulting wheel RPM.
  function onDriveInput(event: Event) {
    const detail = (event as CustomEvent<{
      throttle?: number;
      brake?: number;
      parkingBrake?: boolean | "toggle";
      emptyTank?: boolean;
      openingRoad?: boolean;
      blockedTravel?: BlockedTravel|null;
      reset?: boolean;
      tuning?: Partial<typeof state.driveTuning>;
    }>).detail;
    if (!detail) return;
    if (detail.emptyTank!==undefined) {
      emptyTank=detail.emptyTank;
      if(emptyTank && state.running) onEngineStartToggle();
    }
    // Keep the first pose still through scene preparation and the input
    // guard. Preserve the selected gear and any deliberate parking brake.
    if (typeof detail.openingRoad === "boolean" && detail.openingRoad !== state.openingRoad) {
      hydraulic.reset();
      state.openingRoad = detail.openingRoad;
      // The first live tick must not integrate the final loading interval.
      if (!state.openingRoad) state.last = 0;
      state.vehicleSpeed = state.outputRpm = state.turbineRpm = state.converterLockup = 0;
      state.shiftTimer = state.shiftBlend = 0;
      cutPower();
    }
    // Use the current brake and speed even between instrument updates.
    const park = detail.parkingBrake === "toggle" ? !state.parkingBrake : detail.parkingBrake;
    if (typeof park === "boolean" && park !== state.parkingBrake &&
        (!park || state.vehicleSpeed <= parkingLimit)) {
      state.parkingBrake = park;
      cutPower();
    } else if (typeof detail.throttle === "number") setThrottle(detail.throttle);
    if (typeof detail.brake === "number") setBrake(detail.brake);
    if (detail.reset || detail.blockedTravel!==undefined) blockedTravel=detail.blockedTravel??null;
    if (detail.reset) {
      hydraulic.reset();
      state.vehicleSpeed = 0;
      if(manual && stick) {
        stick.reset();
        state.transmission=rollingGear="D";
        state.inGear=true;
        setActive("trans","D");
      }
      state.gear=1;
      state.shiftTimer=state.shiftBlend=state.converterLockup=0;
      variableRatio = cvt.low;
      state.outputRpm = 0;
      state.turbineRpm = 0;
    }
    if (detail.tuning) {
      state.driveTuning.lateral = clamp(detail.tuning.lateral ?? state.driveTuning.lateral,0,14);
      state.driveTuning.grip = clamp(detail.tuning.grip ?? state.driveTuning.grip, .5, 1);
      state.driveTuning.grade = clamp(detail.tuning.grade ?? 0,-.42,.42);
      state.driveTuning.launchGain = clamp(detail.tuning.launchGain ?? state.driveTuning.launchGain, 0.35, 2.2);
      state.driveTuning.brakeForce = clamp(detail.tuning.brakeForce ?? state.driveTuning.brakeForce, 0.35, 2.2);
      state.driveTuning.coastDecay = clamp(detail.tuning.coastDecay ?? state.driveTuning.coastDecay, 0.08, 1.5);
      state.driveTuning.creep = clamp(detail.tuning.creep ?? state.driveTuning.creep, 0, 1.4);
      state.driveTuning.speedLimit = clamp(detail.tuning.speedLimit ?? state.driveTuning.speedLimit, 2, 50);
    }
  }


  let rafId = 0;

  limiterToggle?.addEventListener("click", onLimiterToggle);
  volumeSlider?.addEventListener("input", onVolumeChange);
  resonanceSlider?.addEventListener("input", onVolumeChange);
  rumbleSlider?.addEventListener("input", onVolumeChange);
  growlSlider?.addEventListener("input", onVolumeChange);
  burbleSlider?.addEventListener("input", onVolumeChange);
  dirtSlider?.addEventListener("input", onVolumeChange);
  noiseSlider?.addEventListener("input", onVolumeChange);
  combustionSlider?.addEventListener("input", onVolumeChange);
  upshiftBaseSlider?.addEventListener("input", onVolumeChange);
  upshiftSpanSlider?.addEventListener("input", onVolumeChange);
  downshiftBaseSlider?.addEventListener("input", onVolumeChange);
  downshiftSpanSlider?.addEventListener("input", onVolumeChange);
  desiredRpmSlider?.addEventListener("input", onVolumeChange);
  shiftDurationSlider?.addEventListener("input", onVolumeChange);
  upshiftCooldownSlider?.addEventListener("input", onVolumeChange);
  downshiftCooldownSlider?.addEventListener("input", onVolumeChange);
  timeScaleSlider?.addEventListener("input", onTimeScaleChange);
  singleCylinderToggle?.addEventListener("click", onSingleCylinderToggle);
  engineStartButton?.addEventListener("click", onEngineStartToggle);
  reflectMute();
  muteToggle?.addEventListener("click", onMuteToggle);
  window.addEventListener("engine:drive-input", onDriveInput);

  handleToggleGroup();
  setupRpmDisplayToggles();
  rafId = requestAnimationFrame(loop);

  return () => {
    listeners.abort();
    unsubscribeTuning();
    limiterToggle?.removeEventListener("click", onLimiterToggle);
    volumeSlider?.removeEventListener("input", onVolumeChange);
    resonanceSlider?.removeEventListener("input", onVolumeChange);
    rumbleSlider?.removeEventListener("input", onVolumeChange);
    growlSlider?.removeEventListener("input", onVolumeChange);
    burbleSlider?.removeEventListener("input", onVolumeChange);
    dirtSlider?.removeEventListener("input", onVolumeChange);
    noiseSlider?.removeEventListener("input", onVolumeChange);
    combustionSlider?.removeEventListener("input", onVolumeChange);
    upshiftBaseSlider?.removeEventListener("input", onVolumeChange);
    upshiftSpanSlider?.removeEventListener("input", onVolumeChange);
    downshiftBaseSlider?.removeEventListener("input", onVolumeChange);
    downshiftSpanSlider?.removeEventListener("input", onVolumeChange);
    desiredRpmSlider?.removeEventListener("input", onVolumeChange);
    shiftDurationSlider?.removeEventListener("input", onVolumeChange);
    upshiftCooldownSlider?.removeEventListener("input", onVolumeChange);
    downshiftCooldownSlider?.removeEventListener("input", onVolumeChange);
    timeScaleSlider?.removeEventListener("input", onTimeScaleChange);
    singleCylinderToggle?.removeEventListener("click", onSingleCylinderToggle);
    engineStartButton?.removeEventListener("click", onEngineStartToggle);
    muteToggle?.removeEventListener("click", onMuteToggle);
    window.removeEventListener("engine:drive-input", onDriveInput);
    sliderValueCleanups.forEach((cleanup) => cleanup());
    cancelAnimationFrame(rafId);
    audio.dispose();
  };
}
