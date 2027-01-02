import { loadPreferences, savePreferences, setting } from "./analog";

export type TiltProfile = "road" | "flight";
export type TiltStatus = "off" | "requesting" | "waiting" | "active" | "denied" | "unavailable" | "lost";
export const tiltDefaults = {range:30, smoothing:90, invertRoll:false};
// Profiles saved before independent axes used range for both directions.
type Tuning = typeof tiltDefaults & {pitchRange?:number};
type Pose = {roll:number; pitch:number};
type Reading = {status:TiltStatus; x:number; y:number; tuning:Tuning};
const signalTimeout = 1800;
const rad = Math.PI/180;
const wrap = (angle:number) => ((angle+540)%360)-180;
const limit = (x:number) => Math.min(1,Math.max(-1,x));

/** Project gravity onto screen axes, independent of compass heading and device rotation. */
export function screenPose(beta:number|null,gamma:number|null,angle:number):Pose | undefined {
  if (beta === null || gamma === null || !Number.isFinite(beta) || !Number.isFinite(gamma)) return;
  const x = Math.sin(gamma*rad)*Math.cos(beta*rad);
  const y = Math.sin(beta*rad);
  const z = Math.cos(gamma*rad)*Math.cos(beta*rad);
  return project(x,y,z,angle);
}

function project(x:number,y:number,z:number,angle:number):Pose | undefined {
  if (!Number.isFinite(angle)) return;
  const sin = Math.sin(angle*rad), cos = Math.cos(angle*rad);
  return {
    roll:Math.asin(limit(x*cos + y*sin))/rad,
    pitch:Math.atan2(y*cos - x*sin,z)/rad,
  };
}

function confirmsPose(target:Pose, gravity:Pose|undefined) {
  return gravity && Math.abs(gravity.roll-target.roll)<=2 && Math.abs(wrap(gravity.pitch-target.pitch))<=2;
}

export function tiltTargets(pose:Pose, center:Pose, tuning:Tuning) {
  const direction = tuning.invertRoll ? -1 : 1;
  return {
    x:limit(direction*(pose.roll-center.roll)/tuning.range),
    y:limit(wrap(pose.pitch-center.pitch)/(tuning.pitchRange ?? tuning.range)),
  };
}

export function tiltTuning(profile:TiltProfile):Tuning {
  return loadPreferences(key(profile),tiltDefaults,raw=>{
    const tuning:Tuning={
      range:setting(raw.range,15,60,tiltDefaults.range),
      smoothing:setting(raw.smoothing,0,250,tiltDefaults.smoothing),
      invertRoll:raw.invertRoll===true,
    };
    if(profile==="flight" && raw.pitchRange!==undefined)
      tuning.pitchRange=setting(raw.pitchRange,15,60,tuning.range);
    return tuning;
  });
}

function key(profile:TiltProfile) { return "sim.tilt."+profile+".v1"; }

export type Tilt = ReturnType<typeof tiltDevice>;
type Permission = {requestPermission?:()=>Promise<string>};

/** No access before a gesture. Never persist permission, calibration or live commands. */
export function tiltDevice(profile:TiltProfile) {
  let state:Reading = {status:"off",x:0,y:0,tuning:tiltTuning(profile)};
  const listeners = new Set<()=>void>();
  let center:Pose|undefined, latest:Pose|undefined;
  let angle = 0, previousTime = 0, x = 0, y = 0;
  let source:"orientation"|"motion"|undefined, gravitySign=0, fallbackAt=0;
  let session:AbortController|undefined, timeout:ReturnType<typeof setTimeout>|undefined;
  let onFirstReading:(()=>void)|undefined;

  function publish(status:TiltStatus, horizontal=0, vertical=0, tuning=state.tuning) {
    // Keep sub-percent motion out of React and the control surfaces.
    const nextX = Math.round(horizontal*100)/100;
    const nextY = profile==="flight" ? Math.round(vertical*100)/100 : 0;
    if (status===state.status && nextX===state.x && nextY===state.y && tuning===state.tuning) return;
    state = {status,x:nextX,y:nextY,tuning};
    listeners.forEach(notify=>notify());
  }
  function reset() {
    center = latest = undefined;
    previousTime = x = y = 0;
  }
  function close(status:TiltStatus) {
    session?.abort();
    session = undefined;
    onFirstReading=undefined;
    source = undefined;
    gravitySign = 0;
    clearTimeout(timeout);
    reset();
    publish(status);
  }
  function stop() { close("off"); }
  function checkSignal() {
    if (!center) return close("unavailable");
    const remaining = signalTimeout - (performance.now()-previousTime);
    if (remaining<=0) close("lost");
    else timeout = setTimeout(checkSignal,Math.ceil(remaining));
  }
  function recenter(axis?:keyof Pose) {
    if (!latest) return;
    if (axis && center) {
      center = {...center,[axis]:latest[axis]};
      if (axis==="roll") x=0;
      else y=0;
    } else {
      center = latest;
      x = y = 0;
    }
    publish("active",x,y);
  }
  function rotation() {
    reset();
    // A screen turn discards the fused pose that gravity could confirm.
    // Give orientation the same first chance as at startup. A quiet phone
    // may now send only acceleration in the new screen coordinates.
    if (source!=="motion") {
      source=undefined;
      fallbackAt=performance.now()+(window.DeviceOrientationEvent ? 400 : 0);
    }
    publish("waiting");
    clearTimeout(timeout);
    timeout = setTimeout(checkSignal,3500);
  }
  const screenAngle = ()=>window.screen.orientation?.angle ?? window.orientation ?? 0;
  function orientationSample(event:DeviceOrientationEvent) {
    if (source==="motion") return;
    const angle = screenAngle();
    const pose = screenPose(event.beta,event.gamma,angle);
    if (pose) {
      source="orientation";
      sample(pose,angle);
    }
  }
  function motionSample(event:DeviceMotionEvent) {
    const now = performance.now();
    if (source==="orientation") {
      const elapsed = now-previousTime;
      if (elapsed<50 || elapsed>=signalTimeout) return;
    } else if (now<fallbackAt) return;
    const gravity = event.accelerationIncludingGravity;
    if (!gravity || gravity.x===null || gravity.y===null || gravity.z===null) return;
    const {x,y,z} = gravity;
    const length = Math.hypot(x,y,z);
    if (!Number.isFinite(length) || length < 7 || length > 13) return;
    const rotation = screenAngle();
    if (source==="orientation") {
      // Some phones only send orientation changes. Keep smoothing toward
      // the last fused angle while fresh gravity confirms a steady hold.
      // A mismatch must never steer, set a center or reset the lost timer.
      if (!latest || rotation!==angle || Math.abs(length-9.81)>.6) return;
      // Match either browser polarity once, then keep it for the session.
      const scale = (gravitySign || 1)/length;
      if (!confirmsPose(latest,project(-x*scale,y*scale,z*scale,angle))) {
        if (gravitySign || !confirmsPose(latest,project(x*scale,-y*scale,-z*scale,angle))) return;
        gravitySign=-1;
      } else gravitySign ||= 1;
      sample(latest,angle);
      return;
    }
    // Browsers differ on the sign of gravity. Calibrate with the display facing up.
    // A jolt during rotation should not become the new neutral. Retain
    // the gravity sign if this device already confirmed it in this session.
    if (!center && Math.abs(length-9.81)>.6) return;
    if (!gravitySign) gravitySign = z<0 ? -1 : 1;
    const scale = gravitySign/length;
    const pose = project(-x*scale,y*scale,z*scale,rotation);
    if (pose) {
      source="motion";
      sample(pose,rotation);
    }
  }
  function sample(pose:Pose,screenAngle:number) {
    if (angle!==screenAngle) reset();
    angle = screenAngle;
    latest = pose;
    const now = performance.now();
    if (!center) {
      clearTimeout(timeout);
      timeout=setTimeout(checkSignal,signalTimeout);
      // Keep the current input until tilt can supply a neutral reading.
      // Rotation recalibrates without taking over the controls again.
      const ready=onFirstReading;
      onFirstReading=undefined;
      ready?.();
      recenter();
    } else {
      const target = tiltTargets(pose,center,state.tuning);
      const delay = state.tuning.smoothing;
      const weight = delay ? 1-Math.exp(-Math.max(0,now-previousTime)/delay) : 1;
      x += (target.x-x)*weight;
      y += (target.y-y)*weight;
      publish("active",x,y);
    }
    previousTime = now;
  }
  async function start(onReady?:()=>void) {
    stop();
    const orientation = window.DeviceOrientationEvent as Permission|undefined;
    const motion = window.DeviceMotionEvent as Permission|undefined;
    if (!window.isSecureContext || (!orientation && !motion)) return close("unavailable");
    session = new AbortController();
    const {signal} = session;
    window.addEventListener("pagehide",stop,{signal});
    document.addEventListener("visibilitychange",()=>{if (document.hidden) stop();},{signal});
    document.addEventListener("webglcontextlost",stop,{signal,capture:true});
    const permission = orientation?.requestPermission ? orientation : motion;
    if (permission?.requestPermission) {
      publish("requesting");
      try {
        const result = await permission.requestPermission();
        if (signal.aborted) return;
        if (result!=="granted") return close("denied");
      } catch {
        if (!signal.aborted) close("denied");
        return;
      }
    }
    if (document.hidden) return stop();
    onFirstReading=onReady;
    window.addEventListener("blur",stop,{signal});
    if (orientation) window.addEventListener("deviceorientation",orientationSample,{signal});
    if (motion) window.addEventListener("devicemotion",motionSample,{signal});
    window.screen.orientation?.addEventListener("change",rotation,{signal});
    window.addEventListener("orientationchange",rotation,{signal});
    rotation();
  }
  function tune(tuning:Tuning) {
    publish(state.status,state.x,state.y,tuning);
    savePreferences(key(profile),tuning);
  }
  return {
    profile, start, stop, tune, recenter,
    read:()=>state,
    subscribe(notify:()=>void) {
      listeners.add(notify);
      return ()=>{listeners.delete(notify);};
    },
  };
}
