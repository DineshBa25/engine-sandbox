import { chassisFor } from "./components/powertrain/dynamics";
import { acceleration, converterTarget, roadDefaults, truckTorque } from "./components/powertrain/tractiveForce";
import { cvt, integraTorque, isTestDrive, pulleyRatio, type VehicleModel } from "./components/powertrain/vehicles";
import { engineLabel, roadTorque, testDrives } from "./components/powertrain/testDrives";
import { sticks, stickShift, type ShiftCommand } from "./components/powertrain/manual";

export type DrivetrainTelemetry = {
  timeScale: number;
  engineRpm: number;
  crankAngle: number;
  throttle: number;
  brake: number;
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
  reduction?: number;
  inGear: boolean;
  transmission: "N" | "D" | "R";
  rollingGear: "D" | "R";
  running: boolean;
  turbo: boolean;
  boost?: number;
};

// Keep the sound preference when a vehicle swap replaces the engine controls.
let muted=false;
export function initEngine(model: VehicleModel = "sierra") {
  const integra = model === "integra";
  const preset=isTestDrive(model) ? testDrives[model]:undefined;
  const variable=integra || preset?.gears.length===0;
  let variableRatio = cvt.low;
  const rpmValue = document.getElementById("rpmValue");
  const rpmFill = document.getElementById("rpmFill") as HTMLDivElement | null;
  const throttle = document.getElementById("throttle") as HTMLInputElement | null;
  const throttleValue = document.getElementById("throttleValue");
  const brake = document.getElementById("brake") as HTMLInputElement | null;
  const brakeValue = document.getElementById("brakeValue");
  const muteToggle = document.getElementById("muteToggle") as HTMLButtonElement | null;
  const statusText = document.getElementById("statusText");
  const modeValue = document.getElementById("modeValue");
  const exhaustValue = document.getElementById("exhaustValue");
  const limiterValue = document.getElementById("limiterValue");
  const loadValue = document.getElementById("loadValue");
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
  const throttleRampUpSlider = document.getElementById("throttleRampUp") as HTMLInputElement | null;
  const throttleRampDownSlider = document.getElementById("throttleRampDown") as HTMLInputElement | null;
  const coastFactorSlider = document.getElementById("coastFactor") as HTMLInputElement | null;
  const gear1Slider = document.getElementById("gear1") as HTMLInputElement | null;
  const gear2Slider = document.getElementById("gear2") as HTMLInputElement | null;
  const gear3Slider = document.getElementById("gear3") as HTMLInputElement | null;
  const gear4Slider = document.getElementById("gear4") as HTMLInputElement | null;
  const gear5Slider = document.getElementById("gear5") as HTMLInputElement | null;
  const gear6Slider = document.getElementById("gear6") as HTMLInputElement | null;
  const finalDriveSlider = document.getElementById("finalDrive") as HTMLInputElement | null;
  const timeScaleSlider = document.getElementById("timeScale") as HTMLInputElement | null;
  const timeScaleValue = document.getElementById("timeScaleValue");
  const engineStartButton = document.getElementById("engineStart");
  const singleCylinderToggle = document.getElementById("singleCylinderToggle");
  const gearValue = document.getElementById("gearValue");
  const driveValue = document.getElementById("driveValue");
  const transValue = document.getElementById("transValue");
  const throttlePedal = document.getElementById("throttlePedal");
  const pedalFace = document.getElementById("pedalFace");
  const brakePedal = document.getElementById("brakePedal");
  const brakeFace = document.getElementById("brakeFace");
  const pedalLimit = document.getElementById("pedalLimit");
  const audioBlock = document.getElementById("audioBlock");

  const engineConfigs = {
    I4: { cylinders: preset?.cylinders ?? 4, redline: preset?.redline ?? (integra ? 6500 : 6100), idle: 750 },
  };

  const state = {
    rpm: 0,
    throttle: 0,
    throttleTarget: 0,
    throttleLimit: 100,
    brake: 0,
    brakeTarget: 0,
    crank: 0,
    mode: "I4" as keyof typeof engineConfigs,
    exhaust: "STOCK",
    induction: !preset || preset.turbo ? "TURBO" : "NA",
    boost: 0,
    limiter: true,
    limiterBounce: 0,
    time: 0,
    last: 0,
    rpmDisplay: "BAR" as "BAR" | "GAUGE",
    timeScale: 1,
    prevTimeScale: 1,
    running: false,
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
    driveTuning: { ...roadDefaults },
    muted,
    startupStage: null as null | "prime" | "crank" | "flare",
    startupStageTimer: 0,
    audioMode: "SYNTH" as "SYNTH" | "COMBUSTION",
  };
  if (audioBlock) audioBlock.dataset.audioMode = state.audioMode;

  const transmission = {
    gears: [3.2, 2.1, 1.5, 1.1, 0.9, 0.75],
    finalDrive: 3.8,
    upshift: 6200,
    downshift: 1700,
  };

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
  const spec=sticks[model];
  const stick=spec && stickShift(spec,engineConfigs.I4.redline);
  let manual=false;
  const upshiftCooldown = 1.0;
  const downshiftCooldown = 0.2;
  const shiftDuration = 0.25;
  const throttleRampUp = 70;
  const throttleRampDown = 120;

  const audio = createAudioEngine();
  const listeners = new AbortController();
  let rollingGear:"D"|"R"="D";

  function setActive(group: string, value: string) {
    document
      .querySelectorAll(`.toggle-group[data-group='${group}'] .toggle`)
      .forEach((btn) => {
        btn.classList.toggle("active", (btn as HTMLElement).dataset.value === value);
      });
  }

  function clamp(value: number, min: number, max: number) {
    return Math.min(Math.max(value, min), max);
  }

  function setRunning(running: boolean) {
    const wasRunning = state.running;
    state.running = running;
    engineStartButton?.classList.toggle("active", running);
    if (engineStartButton) engineStartButton.dataset.value = running ? "ON" : "OFF";
    if (running && !wasRunning) {
      state.startupStage = "prime";
      state.startupStageTimer = startupPrimeDuration;
      state.rpm = Math.max(state.rpm, 400);
      audio.triggerStartup?.(startupPrimeDuration, startupCrankDuration, startupFlareDuration);
    }
  }

  function setThrottle(value: number) {
    state.throttleTarget = clamp(value, 0, 100);
    if (state.throttleTarget > 0 && !state.running) {
      setRunning(true);
      audio.resume();
    }
    if (throttle) throttle.value = String(state.throttleTarget);
  }

  function setBrake(value: number) {
    state.brakeTarget = clamp(value, 0, 100);
    if (brake) brake.value = String(state.brakeTarget);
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
    if(command==="press" || command==="release") return;
    const n=stick.selected;
    state.transmission=n<0 ? "R":n ? "D":"N";
    if(state.transmission!=="N" && state.transmission!==rollingGear) {
      rollingGear=state.transmission;
      state.vehicleSpeed=state.outputRpm=0;
    }
    state.gear=Math.max(1,n);
    state.inGear=n!==0;
    state.shiftBlend=state.shiftTimer=state.converterLockup=0;
    setActive("trans",state.transmission);
  }
  window.addEventListener("engine:shift",e=>changeGear((e as CustomEvent<ShiftCommand>).detail),{signal:listeners.signal});
  window.addEventListener("blur",()=>changeGear("release"),{signal:listeners.signal});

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
        // Coasting in neutral must not allow an instant change of direction.
        if (groupName === "trans" && (value==="D" || value==="R") && value!==rollingGear) {
          if (state.vehicleSpeed>.65) return;
          rollingGear=value;
          state.vehicleSpeed=0;
        }
        setActive(groupName, value);

        if (groupName === "engine") {
          state.mode = value as keyof typeof engineConfigs;
        }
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

  function updateUI() {
    const config = engineConfigs[state.mode];
    const rpm = Math.round(state.rpm);
    if (rpmValue) rpmValue.textContent = rpm.toString().padStart(4, "0");
    if (rpmFill) {
      const ratio = clamp(rpm / config.redline, 0, 1);
      (rpmFill as HTMLDivElement).style.transform = `scaleX(${ratio})`;
    }
    if (throttleValue) throttleValue.textContent = Math.round(state.throttle).toString();
    if (brakeValue) brakeValue.textContent = Math.round(state.brake).toString();
    if (modeValue) modeValue.textContent = preset ? engineLabel(preset) : state.mode;
    if (exhaustValue) exhaustValue.textContent = state.exhaust;
    if (limiterValue) limiterValue.textContent = state.limiter ? "ON" : "OFF";

    const load = Math.round(clamp(state.throttle + (rpm / config.redline) * 40, 0, 100));
    if (loadValue) loadValue.textContent = `${load}%`;

    const torqueNm = torqueCurve(rpm, state.throttle / 100);
    const powerHp = (torqueNm * rpm) / 7121;
    const maxTorque = preset?.torque ?? (integra ? 260:583);
    const maxPower = preset ? preset.torque*preset.redline*.8/7121 : integra ? 200:310;
    if (torqueFill) torqueFill.style.width = `${clamp((torqueNm / maxTorque) * 100, 0, 100)}%`;
    if (powerFill) powerFill.style.width = `${clamp((powerHp / maxPower) * 100, 0, 100)}%`;

    if (statusText) {
      const idleDisplay = config.idle + (state.inGear && !integra && !preset ? 450 : 0);
      if (!state.running) {
        statusText.textContent = "OFF";
      } else if (state.startupStage === "prime") {
        statusText.textContent = "PRIME";
      } else if (state.startupStage === "crank") {
        statusText.textContent = "CRANK";
      } else if (state.startupStage === "flare") {
        statusText.textContent = "START";
      } else if (rpm < idleDisplay + 100) {
        statusText.textContent = "IDLE";
      } else if (state.limiter && rpm > config.redline - 200) {
        statusText.textContent = "LIMIT";
      } else {
        statusText.textContent = "LOAD";
      }
    }

    if (rpmNeedle) {
      const ratio = clamp(rpm / config.redline, 0, 1);
      const angle = -90 + ratio * 180;
      rpmNeedle.style.transform = `rotate(${angle}deg)`;
    }

    if (timeScaleValue) {
      timeScaleValue.textContent = `${state.timeScale.toFixed(2)}x`;
    }

    if (gearValue) {
      gearValue.textContent = state.inGear
        ? state.transmission==="R" ? "R":manual ? "M"+state.gear:variable ? "D CVT":"D"+state.gear : "N";
    }
    if (driveValue) {
      driveValue.textContent = state.driveMode === "SPORT_PLUS" ? "SPORT+" : state.driveMode;
    }
    if (transValue) {
      transValue.textContent = manual ? spec!.gears.length+"MT":state.transmission;
    }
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
    if (pedalLimit) {
      const travel = 1 - state.throttleLimit / 100;
      pedalLimit.style.top = `calc(${100 * travel}% + ${19 - 24 * travel}px)`;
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

    const rampUp =
      (throttleRampUpSlider ? Number(throttleRampUpSlider.value) : throttleRampUp) * 1.6;
    const rampDown =
      (throttleRampDownSlider ? Number(throttleRampDownSlider.value) : throttleRampDown) * 1.6;
    const requestedThrottle = state.brakeTarget>1 || state.brake>4 || state.startupStage ? 0:state.throttleTarget;
    const throttleDiff = requestedThrottle - state.throttle;
    const throttleStep = (throttleDiff > 0 ? rampUp : state.brakeTarget>1 ? 600:rampDown*1.6) * dt;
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
      baseTarget = Math.min(baseTarget, 120);
    } else if (state.startupStage === "crank") {
      baseTarget = Math.min(baseTarget, 520);
    } else if (state.startupStage === "flare") {
      const progress = 1 - state.startupStageTimer / startupFlareDuration;
      const envelope = Math.sin(Math.min(progress, 1) * Math.PI);
      const startupTarget = idle + 1650 * envelope;
      baseTarget = Math.max(baseTarget, startupTarget);
    }
    const roughness = state.running && state.throttle < 5 ? 1 : 0.25;
    const wobble =
      Math.sin(state.time * 6.2) * 0.6 + Math.sin(state.time * 13.1 + 1.4) * 0.4;
    const jitter = wobble * (idle * 0.03) * roughness;
    const target = baseTarget + jitter;
    const throttleFactor = state.brake>1 || state.brakeTarget>1 ? 0:clamp(state.throttle / 100,0,1);
    const spool=state.running && state.induction==="TURBO" ? throttleFactor*clamp((state.rpm-850)/1250,0,1):0;
    state.boost+=(spool-state.boost)*(1-Math.exp(-dt*(spool>state.boost ? 4.5:8)));
    const gearRatios = manual ? spec!.gears : preset?.gears ?? [
      gear1Slider ? Number(gear1Slider.value) : transmission.gears[0],
      gear2Slider ? Number(gear2Slider.value) : transmission.gears[1],
      gear3Slider ? Number(gear3Slider.value) : transmission.gears[2],
      gear4Slider ? Number(gear4Slider.value) : transmission.gears[3],
      gear5Slider ? Number(gear5Slider.value) : transmission.gears[4],
      gear6Slider ? Number(gear6Slider.value) : transmission.gears[5],
    ];
    const finalDrive = manual ? spec!.final : preset?.final ?? (integra ? cvt.final :
      finalDriveSlider ? Number(finalDriveSlider.value) : transmission.finalDrive);
    const coasting = throttleFactor < 0.02 && state.running;
    const coastFactor = coastFactorSlider ? Number(coastFactorSlider.value) / 100 : 0.18;
    const accel = state.throttle > 0 ? 6.5 : 1.6;
    const brake = state.throttle > 0 ? 0.6 : 0.35;
    const coastSlow = coasting ? coastFactor : 1;

    let rpm = state.rpm;
    const inStartup = Boolean(state.startupStage);
    const reverse=rollingGear==="R";
    let reduction=0;
    function roll(thrust=0,overrun=0) {
      const a=acceleration(car,state.driveTuning,state.vehicleSpeed,reverse,thrust,state.brake/100,overrun);
      state.vehicleSpeed=Math.max(0,state.vehicleSpeed+a*dt);
    }

    if (!state.running) {
      rpm *= Math.max(0, 1 - dt * 4);
      roll();
      state.turbineRpm += (0 - state.turbineRpm) * Math.min(dt * 8, 1);
      state.converterLockup += (0 - state.converterLockup) * Math.min(dt * 8, 1);
      state.converterInputTorque = 0;
      state.converterOutputTorque = 0;
    } else if (manual && stick && !inStartup) {
      const wheelRpm=state.vehicleSpeed*30/(Math.PI*car.radius);
      const drive=stick.step(dt,wheelRpm,rpm,throttleFactor,torqueCurve(rpm,throttleFactor),idle);
      reduction=drive.reduction;
      const leverage=reduction*.92/car.radius;
      roll(drive.output*leverage,drive.overrun*leverage);
      state.turbineRpm=state.vehicleSpeed*30*reduction/(Math.PI*car.radius);
      rpm=drive.locked ? state.turbineRpm:drive.rpm;
      state.converterLockup=drive.bite;
      state.converterTorqueRatio=1;
      state.converterInputTorque=drive.input;
      state.converterOutputTorque=drive.output;
    } else if (!state.inGear || inStartup) {
      rpm += (target - rpm) * accel * dt * coastSlow;
      rpm -= rpm * brake * dt * (1 - throttleFactor) * 0.06;
      roll();
      state.turbineRpm += (0 - state.turbineRpm) * Math.min(dt * 5, 1);
      state.converterLockup += (0 - state.converterLockup) * Math.min(dt * 7, 1);
      state.converterInputTorque = 0;
      state.converterOutputTorque = 0;
    } else {
      const wheelRpm =
        (state.vehicleSpeed / (Math.PI * 2 * car.radius)) * 60;
      if (variable) {
        const reverse = state.transmission === "R";
        const cruise = driveModes[state.driveMode].desiredRpm - 700;
        const desired = pulleyRatio(wheelRpm, cruise + (redline-500-cruise) * throttleFactor, reverse, finalDrive);
        variableRatio += (desired - variableRatio) * (1 - Math.exp(-6 * dt));
        if (reverse) variableRatio = clamp(variableRatio, 1.265, 1.859);
      }
      const ratio = reverse && !variable ? preset?.reverse ?? 3.06 :
        variable ? variableRatio : gearRatios[state.gear-1];
      const gearRatio = ratio * finalDrive;
      reduction=gearRatio;
      const turbineRpm = Math.max(0, wheelRpm * gearRatio);
      const rawSpeedRatio = turbineRpm / Math.max(rpm, 1);
      const speedRatio = clamp(rawSpeedRatio, 0, 1);
      const lockupTarget =
        !reverse && turbineRpm>idle+260 && (variable ? state.vehicleSpeed > 6 : state.gear > 1) &&
        speedRatio > 0.88 &&
        throttleFactor < 0.76 &&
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
      const intervention=state.shiftBlend>0 ? 1-.65*Math.sin(Math.PI*state.shiftBlend/state.shiftBlendTotal):1;
      const fuel=state.limiter ? clamp((redline-turbineRpm)/240,0,1):1;
      const engineTorque=torqueCurve(Math.max(rpm,idleTarget),throttleFactor)*intervention*fuel;
      const creep=state.driveTuning.creep;
      const idleForce=car.mass*creep*1.6*clamp(1-state.vehicleSpeed/1.75,0,1)*(1-throttleFactor);
      const turbineTorque=engineTorque*torqueRatio+idleForce*car.radius/(gearRatio*.92);
      const overrun=clamp((turbineRpm-idle)/650,0,1)*clamp(1-throttleFactor*8,0,1);
      const engineBrake=overrun*(12+.005*rpm)*gearRatio;
      roll(turbineTorque*gearRatio*.92/car.radius,engineBrake/car.radius);

      const wheelRpmNext =
        (state.vehicleSpeed / (Math.PI * 2 * car.radius)) * 60;
      const turbineRpmNext = Math.max(0, wheelRpmNext * gearRatio);
      const rpmTarget=converterTarget(idleTarget,turbineRpmNext,throttleFactor,state.converterLockup);
      const response=6+22*state.converterLockup;
      rpm+=(rpmTarget-rpm)*(1-Math.exp(-response*dt));
      rpm=Math.max(idleTarget,rpm);

      state.turbineRpm = turbineRpmNext;
      state.converterTorqueRatio = torqueRatio;
      state.converterInputTorque = engineTorque;
      state.converterOutputTorque = turbineTorque;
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
    state.outputRpm = state.vehicleSpeed * 60 / (Math.PI * 2 * car.radius);
    state.converterSlip = manual ? Math.abs(state.rpm-state.turbineRpm):Math.max(0, state.rpm - state.turbineRpm);
    state.converterSpeedRatio = clamp(state.turbineRpm / Math.max(state.rpm, 1), 0, 1);
    if (!state.running || !state.inGear || inStartup) state.converterTorqueRatio = 1;

    if(publish) window.dispatchEvent(
      new CustomEvent<DrivetrainTelemetry>("engine:drivetrain", {
        detail: {
          timeScale: state.timeScale,
          engineRpm: state.rpm,
          crankAngle: state.crank,
          throttle: state.throttle,
          brake: state.brake,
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
          clutchDown: manual && stick?.pedal,
          reduction,
          inGear: state.inGear,
          transmission: state.transmission,
          rollingGear,
          running: state.running,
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
      throttle: state.throttle,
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
    const peak = preset ? roadTorque(preset,rpm):integra ? integraTorque(rpm):truckTorque(rpm,state.induction==="TURBO");
    const fill=state.induction==="TURBO" ? 1-.34*Math.max(0,throttle-state.boost):1;
    return peak*throttle*fill;
  }

  let lastDisplay = -Infinity;
  function loop(timestamp: number) {
    if (!state.last) state.last = timestamp;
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

  function onThrottleInput(event: Event) {
    const target = event.target as HTMLInputElement;
    state.throttleLimit = clamp(Number(target.value), 0, 100);
    setThrottle(Number(target.value));
    audio.resume();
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
  }
  function reflectMute() {
    if (muteToggle) {
      muteToggle.classList.toggle("muted", state.muted);
      muteToggle.dataset.value = state.muted ? "OFF" : "ON";
      muteToggle.setAttribute("aria-label", state.muted ? "Unmute" : "Mute");
    }
  }

  function onEngineStartToggle() {
    setRunning(!state.running);
    if (state.running) {
      audio.resume();
    } else {
      state.throttle = 0;
      if (throttle) throttle.value = "0";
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
  bindSliderValue("throttleRampUp");
  bindSliderValue("throttleRampDown");
  bindSliderValue("coastFactor");
  bindSliderValue("driveSteeringLock", (value) => `${Math.round(value)}°`);
  bindSliderValue("driveHighSpeedSteer", (value) => `${Math.round(value)}%`);
  bindSliderValue("driveSteeringResponse", (value) => `${value.toFixed(1)}x`);
  bindSliderValue("driveTurnRate", (value) => `${(value / 10).toFixed(1)}x`);
  bindSliderValue("driveLaunchGain", (value) => `${Math.round(value)}%`);
  bindSliderValue("driveBrakeForce", (value) => `${Math.round(value)}%`);
  bindSliderValue("driveCoastDecay", (value) => `${(value / 100).toFixed(2)}x`);
  bindSliderValue("driveCreep", (value) => `${Math.round(value)}%`);
  bindSliderValue("driveSpeedLimit", value=>Math.round(value*2.23694)+" mph");
  bindSliderValue("gear1", (value) => Number(value).toFixed(2));
  bindSliderValue("gear2", (value) => Number(value).toFixed(2));
  bindSliderValue("gear3", (value) => Number(value).toFixed(2));
  bindSliderValue("gear4", (value) => Number(value).toFixed(2));
  bindSliderValue("gear5", (value) => Number(value).toFixed(2));
  bindSliderValue("gear6", (value) => Number(value).toFixed(2));
  bindSliderValue("finalDrive", (value) => Number(value).toFixed(2));

  const DEBUG_PEDAL = false;
  let pedalActive = false;
  let brakeActive = false;

  function isTouchEvent(event: Event): event is TouchEvent {
    return "touches" in event;
  }

  function getEventClientY(event: Event): number | null {
    if (event instanceof PointerEvent || event instanceof MouseEvent) {
      return event.clientY;
    }
    if (isTouchEvent(event) && event.touches.length > 0) {
      return event.touches[0].clientY;
    }
    if (isTouchEvent(event) && event.changedTouches.length > 0) {
      return event.changedTouches[0].clientY;
    }
    return null;
  }

  function applyPedalLimit(event: Event) {
    if (!throttlePedal) return;
    const clientY = getEventClientY(event);
    if (clientY === null) return;
    const rect = throttlePedal.getBoundingClientRect();
    const normalized = clamp(1 - (clientY - rect.top) / rect.height, 0, 1);
    state.throttleLimit = Math.round(normalized * 100);
    setThrottle(state.throttleLimit);
  }

  function onPedalDown(event: Event) {
    pedalActive = true;
    applyPedalLimit(event);
    if (DEBUG_PEDAL) {
      // eslint-disable-next-line no-console
      console.log("[pedal] down");
    }
    if (event instanceof PointerEvent && event.currentTarget instanceof HTMLElement) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    audio.resume();
  }

  function onPedalMove(event: Event) {
    if (!pedalActive) return;
    applyPedalLimit(event);
  }

  function onPedalUp(event?: Event) {
    if (!pedalActive) return;
    pedalActive = false;
    setThrottle(0);
    if (DEBUG_PEDAL) {
      // eslint-disable-next-line no-console
      console.log("[pedal] up");
    }
    if (event instanceof PointerEvent && event.currentTarget instanceof HTMLElement) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function onBrakeDown(event: Event) {
    brakeActive = true;
    setBrake(100);
    if (event instanceof PointerEvent && event.currentTarget instanceof HTMLElement) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  }

  function onBrakeUp(event?: Event) {
    if (!brakeActive) return;
    brakeActive = false;
    setBrake(0);
    if (event instanceof PointerEvent && event.currentTarget instanceof HTMLElement) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  // Drive Mode feeds keyboard/controller intent through one narrow event
  // boundary. The engine remains the source of truth for throttle ramping,
  // braking, converter slip, shifting, and resulting wheel RPM.
  function onDriveInput(event: Event) {
    const detail = (event as CustomEvent<{
      throttle?: number;
      brake?: number;
      reset?: boolean;
      tuning?: Partial<typeof state.driveTuning>;
    }>).detail;
    if (!detail) return;
    if (typeof detail.throttle === "number") setThrottle(detail.throttle);
    if (typeof detail.brake === "number") setBrake(detail.brake);
    if (detail.reset) {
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
    if ((detail.throttle ?? 0) > 0) {
      if (!state.running) setRunning(true);
      audio.resume();
    }
  }


  let rafId = 0;

  throttle?.addEventListener("input", onThrottleInput);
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
  throttleRampUpSlider?.addEventListener("input", onVolumeChange);
  throttleRampDownSlider?.addEventListener("input", onVolumeChange);
  coastFactorSlider?.addEventListener("input", onVolumeChange);
  timeScaleSlider?.addEventListener("input", onTimeScaleChange);
  singleCylinderToggle?.addEventListener("click", onSingleCylinderToggle);
  engineStartButton?.addEventListener("click", onEngineStartToggle);
  reflectMute();
  muteToggle?.addEventListener("click", onMuteToggle);
  throttlePedal?.addEventListener("pointerdown", onPedalDown);
  throttlePedal?.addEventListener("pointermove", onPedalMove);
  throttlePedal?.addEventListener("pointerup", onPedalUp);
  throttlePedal?.addEventListener("pointerleave", onPedalUp);
  throttlePedal?.addEventListener("pointercancel", onPedalUp);
  window.addEventListener("pointerup", onPedalUp);
  throttlePedal?.addEventListener("mousedown", onPedalDown);
  throttlePedal?.addEventListener("mousemove", onPedalMove);
  throttlePedal?.addEventListener("mouseup", onPedalUp);
  throttlePedal?.addEventListener("mouseleave", onPedalUp);
  throttlePedal?.addEventListener("touchstart", onPedalDown, { passive: true });
  throttlePedal?.addEventListener("touchmove", onPedalMove, { passive: true });
  throttlePedal?.addEventListener("touchend", onPedalUp);
  throttlePedal?.addEventListener("touchcancel", onPedalUp);
  brakePedal?.addEventListener("pointerdown", onBrakeDown);
  brakePedal?.addEventListener("pointerup", onBrakeUp);
  brakePedal?.addEventListener("pointerleave", onBrakeUp);
  brakePedal?.addEventListener("pointercancel", onBrakeUp);
  window.addEventListener("pointerup", onBrakeUp);
  brakePedal?.addEventListener("mousedown", onBrakeDown);
  brakePedal?.addEventListener("mouseup", onBrakeUp);
  brakePedal?.addEventListener("mouseleave", onBrakeUp);
  brakePedal?.addEventListener("touchstart", onBrakeDown, { passive: true });
  brakePedal?.addEventListener("touchend", onBrakeUp);
  brakePedal?.addEventListener("touchcancel", onBrakeUp);
  window.addEventListener("engine:drive-input", onDriveInput);

  handleToggleGroup();
  setupRpmDisplayToggles();
  rafId = requestAnimationFrame(loop);

  return () => {
    listeners.abort();
    throttle?.removeEventListener("input", onThrottleInput);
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
    throttleRampUpSlider?.removeEventListener("input", onVolumeChange);
    throttleRampDownSlider?.removeEventListener("input", onVolumeChange);
    coastFactorSlider?.removeEventListener("input", onVolumeChange);
    timeScaleSlider?.removeEventListener("input", onTimeScaleChange);
    singleCylinderToggle?.removeEventListener("click", onSingleCylinderToggle);
    engineStartButton?.removeEventListener("click", onEngineStartToggle);
    muteToggle?.removeEventListener("click", onMuteToggle);
    window.removeEventListener("pointerup", onPedalUp);
    throttlePedal?.removeEventListener("pointerdown", onPedalDown);
    throttlePedal?.removeEventListener("pointermove", onPedalMove);
    throttlePedal?.removeEventListener("pointerup", onPedalUp);
    throttlePedal?.removeEventListener("pointerleave", onPedalUp);
    throttlePedal?.removeEventListener("pointercancel", onPedalUp);
    window.removeEventListener("pointerup", onPedalUp);
    throttlePedal?.removeEventListener("mousedown", onPedalDown);
    throttlePedal?.removeEventListener("mousemove", onPedalMove);
    throttlePedal?.removeEventListener("mouseup", onPedalUp);
    throttlePedal?.removeEventListener("mouseleave", onPedalUp);
    throttlePedal?.removeEventListener("touchstart", onPedalDown);
    throttlePedal?.removeEventListener("touchmove", onPedalMove);
    throttlePedal?.removeEventListener("touchend", onPedalUp);
    throttlePedal?.removeEventListener("touchcancel", onPedalUp);
    brakePedal?.removeEventListener("pointerdown", onBrakeDown);
    brakePedal?.removeEventListener("pointerup", onBrakeUp);
    brakePedal?.removeEventListener("pointerleave", onBrakeUp);
    brakePedal?.removeEventListener("pointercancel", onBrakeUp);
    window.removeEventListener("pointerup", onBrakeUp);
    brakePedal?.removeEventListener("mousedown", onBrakeDown);
    brakePedal?.removeEventListener("mouseup", onBrakeUp);
    brakePedal?.removeEventListener("mouseleave", onBrakeUp);
    brakePedal?.removeEventListener("touchstart", onBrakeDown);
    brakePedal?.removeEventListener("touchend", onBrakeUp);
    brakePedal?.removeEventListener("touchcancel", onBrakeUp);
    window.removeEventListener("engine:drive-input", onDriveInput);
    sliderValueCleanups.forEach((cleanup) => cleanup());
    cancelAnimationFrame(rafId);
    audio.dispose();
  };
}

type AudioUpdate = {
  rpm: number;
  cylinders: number;
  throttle: number;
  running: boolean;
  audioMode: "SYNTH" | "COMBUSTION";
  volume: number;
  resonance: number;
  rumble: number;
  growl: number;
  burble: number;
  dirt: number;
  noise: number;
  combustion: number;
  exhaust: string;
};

function createAudioEngine() {
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  const master = audioContext.createGain();
  const tone = audioContext.createOscillator();
  const tone2 = audioContext.createOscillator();
  const pulse = audioContext.createOscillator();
  const sub = audioContext.createOscillator();
  const noise = audioContext.createBufferSource();
  const fireNoiseGain = audioContext.createGain();
  const fireNoiseFilter = audioContext.createBiquadFilter();
  const noiseFilter = audioContext.createBiquadFilter();
  const fireThump = audioContext.createOscillator();
  const fireThumpGain = audioContext.createGain();
  const driveGain = audioContext.createGain();
  const drive = audioContext.createWaveShaper();
  const filter = audioContext.createBiquadFilter();
  const compressor = audioContext.createDynamicsCompressor();
  const noiseGain = audioContext.createGain();
  const toneGain = audioContext.createGain();
  const tone2Gain = audioContext.createGain();
  const pulseGain = audioContext.createGain();
  const subGain = audioContext.createGain();

  filter.type = "lowpass";
  filter.frequency.value = 850;
  filter.Q.value = 0.9;

  compressor.threshold.value = -22;
  compressor.knee.value = 24;
  compressor.ratio.value = 4;
  compressor.attack.value = 0.004;
  compressor.release.value = 0.18;

  master.gain.value = 0.0;
  tone.type = "triangle";
  tone2.type = "sine";
  pulse.type = "triangle";
  sub.type = "sine";
  tone.frequency.value = 80;
  tone2.frequency.value = 140;
  pulse.frequency.value = 40;
  sub.frequency.value = 40;

  toneGain.gain.value = 0.1;
  tone2Gain.gain.value = 0.07;
  pulseGain.gain.value = 0.03;
  subGain.gain.value = 0.22;
  noiseGain.gain.value = 0.02;
  fireNoiseGain.gain.value = 0.0001;
  fireThumpGain.gain.value = 0.0001;
  driveGain.gain.value = 0.55;

  drive.curve = makeDistortionCurve(11);
  drive.oversample = "4x";

  const noiseBuffer = audioContext.createBuffer(1, audioContext.sampleRate, audioContext.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  noise.buffer = noiseBuffer;
  noise.loop = true;

  tone.connect(toneGain);
  tone2.connect(tone2Gain);
  pulse.connect(pulseGain);
  sub.connect(subGain);
  toneGain.connect(driveGain);
  tone2Gain.connect(driveGain);
  pulseGain.connect(driveGain);
  subGain.connect(driveGain);
  noiseFilter.type = "bandpass";
  noiseFilter.frequency.value = 420;
  noiseFilter.Q.value = 0.65;
  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(driveGain);
  fireNoiseFilter.type = "lowpass";
  fireNoiseFilter.frequency.value = 220;
  fireNoiseFilter.Q.value = 0.7;
  noise.connect(fireNoiseFilter);
  fireNoiseFilter.connect(fireNoiseGain);
  fireNoiseGain.connect(driveGain);
  fireThump.type = "sine";
  fireThump.frequency.value = 90;
  fireThump.connect(fireThumpGain);
  fireThumpGain.connect(driveGain);
  driveGain.connect(drive);
  drive.connect(filter);
  filter.connect(compressor);
  compressor.connect(master);
  master.connect(audioContext.destination);

  tone.start();
  tone2.start();
  pulse.start();
  sub.start();
  noise.start();
  fireThump.start();

  let started = false;
  let nextFireTime = 0;
  const clampValue = (value: number, min: number, max: number) =>
    Math.min(Math.max(value, min), max);

  function resume() {
    if (audioContext.state !== "running") {
      audioContext.resume();
    }
    started = true;
  }

  function triggerStartup(
    primeDuration = 0.45,
    crankDuration = 0.75,
    flareDuration = 0.9
  ) {
    resume();
    const t = audioContext.currentTime;
    const primeEnd = t + primeDuration;
    const crankEnd = primeEnd + crankDuration;
    const igniteTime = crankEnd - 0.12;
    const flareEnd = crankEnd + flareDuration;

    const pumpOsc = audioContext.createOscillator();
    const pumpGain = audioContext.createGain();
    pumpOsc.type = "square";
    pumpOsc.frequency.setValueAtTime(120, t);
    pumpGain.gain.setValueAtTime(0.0001, t);
    pumpGain.gain.linearRampToValueAtTime(0.22, t + 0.05);
    pumpGain.gain.exponentialRampToValueAtTime(0.0001, primeEnd);
    pumpOsc.connect(pumpGain);
    pumpGain.connect(driveGain);

    const starterOsc = audioContext.createOscillator();
    const starterGain = audioContext.createGain();
    starterOsc.type = "sawtooth";
    starterOsc.frequency.setValueAtTime(105, primeEnd);
    starterOsc.frequency.exponentialRampToValueAtTime(55, crankEnd);
    starterGain.gain.setValueAtTime(0.0001, primeEnd);
    starterGain.gain.linearRampToValueAtTime(0.65, primeEnd + 0.05);
    starterGain.gain.exponentialRampToValueAtTime(0.0001, crankEnd + 0.08);
    starterOsc.connect(starterGain);
    starterGain.connect(driveGain);

    const starterNoise = audioContext.createBufferSource();
    const starterNoiseGain = audioContext.createGain();
    const starterNoiseFilter = audioContext.createBiquadFilter();
    starterNoise.buffer = noiseBuffer;
    starterNoiseFilter.type = "lowpass";
    starterNoiseFilter.frequency.value = 380;
    starterNoiseGain.gain.setValueAtTime(0.0001, primeEnd);
    starterNoiseGain.gain.linearRampToValueAtTime(0.18, primeEnd + 0.04);
    starterNoiseGain.gain.exponentialRampToValueAtTime(0.0001, crankEnd + 0.1);
    starterNoise.connect(starterNoiseFilter);
    starterNoiseFilter.connect(starterNoiseGain);
    starterNoiseGain.connect(driveGain);

    const click = audioContext.createBufferSource();
    const clickGain = audioContext.createGain();
    click.buffer = noiseBuffer;
    clickGain.gain.setValueAtTime(0.45, igniteTime);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, igniteTime + 0.08);
    click.connect(clickGain);
    clickGain.connect(driveGain);

    const cough1 = audioContext.createBufferSource();
    const coughGain = audioContext.createGain();
    const coughFilter = audioContext.createBiquadFilter();
    cough1.buffer = noiseBuffer;
    coughFilter.type = "bandpass";
    coughFilter.frequency.value = 220;
    coughGain.gain.setValueAtTime(0.35, igniteTime + 0.05);
    coughGain.gain.exponentialRampToValueAtTime(0.0001, igniteTime + 0.18);
    cough1.connect(coughFilter);
    coughFilter.connect(coughGain);
    coughGain.connect(driveGain);

    const cough2 = audioContext.createBufferSource();
    const cough2Gain = audioContext.createGain();
    const cough2Filter = audioContext.createBiquadFilter();
    cough2.buffer = noiseBuffer;
    cough2Filter.type = "bandpass";
    cough2Filter.frequency.value = 180;
    cough2Gain.gain.setValueAtTime(0.28, igniteTime + 0.14);
    cough2Gain.gain.exponentialRampToValueAtTime(0.0001, igniteTime + 0.28);
    cough2.connect(cough2Filter);
    cough2Filter.connect(cough2Gain);
    cough2Gain.connect(driveGain);

    const flareOsc = audioContext.createOscillator();
    const flareGain = audioContext.createGain();
    flareOsc.type = "sine";
    flareOsc.frequency.setValueAtTime(90, crankEnd);
    flareOsc.frequency.exponentialRampToValueAtTime(60, flareEnd);
    flareGain.gain.setValueAtTime(0.0001, crankEnd);
    flareGain.gain.linearRampToValueAtTime(0.18, crankEnd + Math.min(flareDuration * 0.2, 0.15));
    flareGain.gain.exponentialRampToValueAtTime(0.0001, flareEnd);
    flareOsc.connect(flareGain);
    flareGain.connect(driveGain);

    pumpOsc.start(t);
    pumpOsc.stop(primeEnd + 0.05);
    starterOsc.start(primeEnd);
    starterOsc.stop(crankEnd + 0.12);
    starterNoise.start(primeEnd);
    starterNoise.stop(crankEnd + 0.12);
    click.start(igniteTime);
    click.stop(igniteTime + 0.12);
    cough1.start(igniteTime + 0.05);
    cough1.stop(igniteTime + 0.2);
    cough2.start(igniteTime + 0.14);
    cough2.stop(igniteTime + 0.32);
    flareOsc.start(crankEnd);
    flareOsc.stop(flareEnd + 0.1);
  }

  function update({
    rpm,
    cylinders,
    throttle,
    running,
    audioMode,
    volume,
    resonance,
    rumble,
    growl,
    burble,
    dirt,
    noise,
    combustion,
    exhaust,
  }: AudioUpdate) {
    if (!started) return;
    const engineOn = running && rpm > 0.1;
    const synthOn = audioMode === "SYNTH";
    const combustionOn = audioMode === "COMBUSTION";
    // Base frequency follows actual RPM (rev-synced)
    const firingPerSecond = Math.max((rpm / 60) * (cylinders / 2), 10);
    const base = firingPerSecond;

    const load = throttle / 100;
    const exhaustFactor = exhaust === "STRAIGHT" ? 1.2 : 0.85;
    const burbleLevel = clampValue((1 - load) * (rpm / 3500), 0, 1) * burble;
    const rumbleMix = 0.42 + rumble * 0.35;
    const growlMix = 0.4 + growl * 0.55;

    tone.frequency.setTargetAtTime(base * rumbleMix, audioContext.currentTime, 0.06);
    tone2.frequency.setTargetAtTime(base * (0.92 + growlMix * 0.18), audioContext.currentTime, 0.06);
    pulse.frequency.setTargetAtTime(
      base * (1.45 + growlMix * 0.2),
      audioContext.currentTime,
      0.08
    );
    sub.frequency.setTargetAtTime(Math.max(base * (0.3 + rumble * 0.16), 18), audioContext.currentTime, 0.1);

    toneGain.gain.setTargetAtTime(
      synthOn ? 0.045 + growl * 0.11 : 0.0001,
      audioContext.currentTime,
      0.08
    );
    tone2Gain.gain.setTargetAtTime(
      synthOn ? 0.025 + growl * 0.07 : 0.0001,
      audioContext.currentTime,
      0.08
    );
    pulseGain.gain.setTargetAtTime(
      synthOn ? 0.01 + growl * 0.03 : 0.0001,
      audioContext.currentTime,
      0.08
    );
    subGain.gain.setTargetAtTime(
      synthOn ? 0.17 + rumble * 0.19 + (1 - load) * 0.08 : 0.0001,
      audioContext.currentTime,
      0.1
    );

    driveGain.gain.setTargetAtTime(0.22 + dirt * 0.48 + load * 0.24, audioContext.currentTime, 0.08);
    noiseFilter.frequency.setTargetAtTime(260 + rpm / 18 + load * 160, audioContext.currentTime, 0.1);
    noiseGain.gain.setTargetAtTime(
      engineOn && synthOn ? (0.002 + noise * 0.016) * (0.25 + burbleLevel * 0.9) : 0.0001,
      audioContext.currentTime,
      0.12
    );
    const combustionLevel = engineOn && combustionOn ? clampValue(combustion, 0, 1) : 0;
    if (combustionLevel <= 0.001 || firingPerSecond < 1) {
      fireNoiseGain.gain.setTargetAtTime(0.0001, audioContext.currentTime, 0.03);
      fireThumpGain.gain.setTargetAtTime(0.0001, audioContext.currentTime, 0.03);
      nextFireTime = audioContext.currentTime;
    } else {
      const noiseIntensity = (0.02 + combustionLevel * 0.12) * (0.2 + load * 0.8);
      const thumpIntensity = (0.04 + combustionLevel * 0.2) * (0.35 + load * 0.9);
      const now = audioContext.currentTime;
      const interval = 1 / firingPerSecond;
      const lookAhead = 0.12;
      if (nextFireTime < now) nextFireTime = now;
      const rpmNorm = clampValue(rpm / 7000, 0, 1);
      const thumpFreq = clampValue(base * 0.9, 55, 120);
      fireThump.frequency.setTargetAtTime(thumpFreq, now, 0.04);
      fireNoiseFilter.frequency.setTargetAtTime(
        180 + load * 140 + rpmNorm * 100,
        now,
        0.06
      );
      fireNoiseFilter.Q.setTargetAtTime(0.35 + combustionLevel * 0.35, now, 0.06);
      while (nextFireTime < now + lookAhead) {
        const g = fireNoiseGain.gain;
        g.setValueAtTime(0.0001, nextFireTime);
        g.linearRampToValueAtTime(noiseIntensity, nextFireTime + 0.002);
        g.exponentialRampToValueAtTime(0.0001, nextFireTime + 0.018);
        const g2 = fireThumpGain.gain;
        g2.setValueAtTime(0.0001, nextFireTime);
        g2.linearRampToValueAtTime(thumpIntensity, nextFireTime + 0.004);
        g2.exponentialRampToValueAtTime(0.0001, nextFireTime + 0.06);
        nextFireTime += interval;
      }
    }
    const idleBoost = (1 - load) * 0.35;
    master.gain.setTargetAtTime(
      engineOn ? volume * 0.55 * (0.36 + load * 0.85 + idleBoost) : 0,
      audioContext.currentTime,
      0.06
    );
    filter.frequency.setTargetAtTime(
      (120 + resonance * 1200 + load * 650 + burbleLevel * 240) * exhaustFactor,
      audioContext.currentTime,
      0.1
    );
    filter.Q.setTargetAtTime(0.9 + resonance * 2.1 + burbleLevel * 0.4, audioContext.currentTime, 0.1);
  }

  function dispose() {
    tone.stop();
    tone2.stop();
    pulse.stop();
    sub.stop();
    noise.stop();
    fireThump.stop();
    audioContext.close();
  }

  return { update, resume, dispose, triggerStartup };
}

function makeDistortionCurve(amount: number) {
  const samples = 44100;
  const curve = new Float32Array(samples);
  const k = Math.max(1, amount);
  for (let i = 0; i < samples; i += 1) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
  }
  return curve;
}
