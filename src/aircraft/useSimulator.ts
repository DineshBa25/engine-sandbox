import { audioOutput } from "../audioOutput";
import type { PilotController } from "../controls/pilotController";
import { graphicsPaused } from "../components/graphics";
import { useEffect, useRef, useState } from "react";
import { cityEntry, positions } from "../city/traffic";
import { destinations, inWater } from "../city/plan";
import { tireGrip } from "../city/weather/conditions";
import { advance, depart, flyover, newFlight, released, type Control, type Flight, type View } from "./flight";
import { createScene } from "./scene";
import type { Glance } from "./pilotLook";
import { newInspection, type Inspection } from "./engineCycle";

const bindings: Record<string, Control> = {
  KeyW: "more", KeyS: "less", KeyA: "left", KeyD: "right",
  KeyQ: "yawLeft", KeyE: "yawRight",
  ShiftLeft:"fine",ShiftRight:"fine",KeyX:"brakes",
  ArrowLeft: "left", ArrowRight: "right", ArrowUp: "down", ArrowDown: "up",
};

function engineSound(context:AudioContext) {
  const gain = context.createGain();
  const motor = context.createOscillator();
  const horn = context.createOscillator();
  const warning = context.createGain();
  const wind = context.createBufferSource();
  const windGain = context.createGain();
  const filter = context.createBiquadFilter();
  const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  wind.buffer = noise;
  wind.loop = true;
  windGain.gain.value = 0;
  filter.type = "lowpass";
  wind.connect(filter).connect(windGain).connect(context.destination);
  wind.start();
  horn.frequency.value = 865;
  warning.gain.value = 0;
  horn.connect(warning).connect(context.destination);
  horn.start();
  motor.setPeriodicWave(context.createPeriodicWave(
    new Float32Array(9), new Float32Array([0, 0.72, 1, 0.18, 0.35, 0.11, 0.08, 0.12, 0.045])
  ));
  gain.gain.value = 0;
  motor.connect(gain).connect(context.destination);
  motor.start();
  return {
    update(s: Flight,rain:number) {
      motor.frequency.setTargetAtTime(s.rpm / 30, context.currentTime, 0.05);
      const volume = Math.min(s.rpm / 700, 1) * (0.065 + s.power / 1500);
      gain.gain.setTargetAtTime(volume, context.currentTime, 0.05);
      warning.gain.setTargetAtTime(s.stallWarning ? 0.05 : 0, context.currentTime, 0.025);
      filter.frequency.setTargetAtTime(290 + 4 * s.ias + 580*rain, context.currentTime, 0.15);
      windGain.gain.setTargetAtTime(Math.min(0.32, (s.ias / 220) ** 2+.12*rain), context.currentTime, 0.15);
    },
    quiet() {
      for (const node of [gain,warning,windGain]) {
        node.gain.setTargetAtTime(0,context.currentTime,.025);
      }
    },
  };
}

export function useSimulator(editing:boolean, clean:boolean, controller:PilotController) {
  const paused = useRef(editing);
  const mount = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<typeof createScene>>();

  const state = useRef<Flight>(cityEntry ? flyover(260,-555) : newFlight());
  const held = useRef(new Set<Control>());
  const generation = useRef(0);
  useEffect(() => {
    paused.current = editing;
    if (editing || clean) {
      held.current.clear();
      Object.assign(state.current,released);
    }
  }, [editing,clean]);
  const [data, setData] = useState({ ...state.current });
  const slow = useRef(false);
  const labels = useRef<HTMLDivElement>(null);
  const settings = useRef(newInspection());
  const [inspection, setInspection] = useState(settings.current);
  const inspect = (patch: Partial<Inspection>) => {
    settings.current = { ...settings.current, ...patch };
    setInspection(settings.current);
    if (patch.mounted !== undefined && slow.current) {
      scene.current?.resetCamera("engine", state.current, patch.mounted);
    }
  };
  const glance = (next: Glance) => scene.current?.glance(next);
  const [view, setView] = useState<View>(cityEntry ? "chase" : "exterior");
  const [audible, setAudible] = useState(false);
  const [audioUnavailable,setAudioUnavailable] = useState(false);
  const [sound] = useState(()=>audioOutput(engineSound,()=>{
    setAudible(false);
    setAudioUnavailable(true);
  }));
  const edit = (patch: Partial<Flight>) => {
    Object.assign(state.current, patch);
    setData({ ...state.current });
  };
  // The yoke follows the simulated surfaces on the existing instrument refresh.
  const moveYoke = (roll:number,pitch:number) => {
    state.current.stickX = roll;
    state.current.stickY = pitch;
  };
  const camera = (next: View) => {
    slow.current = next === "engine";
    scene.current?.resetCamera(next, state.current, settings.current.mounted);
    setView(next);
  };
  const changeMode = (runway: boolean, assist = false) => {
    held.current.clear();
    generation.current++;
    if (state.current.runway === runway) {
      settings.current = newInspection();
      setInspection(settings.current);
    }
    const taxi = !state.current.runway && runway && !assist;
    state.current = taxi ? { ...state.current, runway, ...released }
      : assist ? depart() : { ...newFlight(), runway };
    setData({ ...state.current });
    camera(runway ? view === "cockpit" ? "cockpit" : "chase" : "exterior");
  };
  const travel = (p: typeof destinations[number]) => {
    held.current.clear();
    generation.current++;
    const runwayStart = p.name === "Airfield";
    const spawn = runwayStart ? { ...newFlight(), runway:true } :
      flyover(p.x + 595*Math.cos(p.heading), p.z + 595*Math.sin(p.heading), p.heading,p.z>2100 ? 655:325);
    state.current = spawn;
    setData({ ...spawn });
    camera("chase");
  };
  const toggleSound = () => {
    setAudioUnavailable(false);
    if (sound.current) sound.dispose();
    else sound.start();
    setAudible(!!sound.current);
  };

  useEffect(() => {
    if (!mount.current) return;
    const display = createScene(mount.current);
    scene.current = display;
    if (cityEntry && positions.plane.height > 30 && Math.abs(positions.plane.x+950)<1850 && Math.abs(positions.plane.z)<1600) {
      const {x,z,heading,height} = positions.plane;
      state.current = flyover(x,z,heading,height);
    }
    display.resetCamera(view, state.current);
    const controls = held.current;
    const unsubscribe = controller.subscribe(()=>{
      if (controller.read()!=="active") Object.assign(state.current,released);
    });
    const physical=new Set<string>();
    const onKey = (event: KeyboardEvent) => {
      if (paused.current || graphicsPaused() || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof HTMLElement && event.target.isContentEditable ||
          event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement ||
          event.target instanceof HTMLInputElement && (event.target.type!=="range" || event.code.startsWith("Arrow"))) return;
      const key = bindings[event.code];
      if (key) {
        if(key!=="fine") event.preventDefault();
        physical.add(event.code);
        controls.add(key);
      } else if (event.code==="BracketLeft" || event.code==="BracketRight") {
        event.preventDefault();
        const step=event.shiftKey ? .25:.5;
        const trim=state.current.trim+(event.code==="BracketLeft" ? -step:step);
        edit({trim:Math.max(-10,Math.min(10,trim))});
      } else if (!event.repeat && event.code === "KeyB") {
        edit({ brake: !state.current.brake });
      } else if (!event.repeat && event.code === "KeyF") {
        edit({ flaps: Math.min(30,Math.max(0,state.current.flaps+(event.shiftKey ? -10:10))) });
      } else if (!event.repeat && event.code === "KeyI") {
        edit({ ignition: !state.current.ignition && state.current.mixture > 5 && !!state.current.fuel });
      }
    };
    const release = (event: KeyboardEvent) => {
      if(!physical.delete(event.code)) return;
      const key=bindings[event.code];
      for(const other of physical) if(bindings[other]===key) return;
      controls.delete(key);
    };
    const clear = () => {
      physical.clear();
      controls.clear();
      edit(released);
    };
    const onLoss = () => {
      clear();
      sound.current?.quiet();
    };
    document.addEventListener("webglcontextlost",onLoss,true);
    const onVisibility = () => { if (document.hidden) onLoss(); };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", clear);
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", release);
    window.addEventListener("blur", clear);
    let frame = 0;
    let prev = performance.now();
    let lastReadout = 0;
    const loop = (now: number) => {
      const s = state.current;
      let dt = Math.max(0, Math.min(0.1, (now - prev) / 1000));
      prev = now;
      if (document.hidden || graphicsPaused() || !display.prepare(s.runway)) {
        frame = requestAnimationFrame(loop);
        return;
      }
      const pad = paused.current ? undefined : controller.flight();
      if (pad) {
        s.stickX = pad.roll;
        s.stickY = pad.pitch;
        s.yawInput = pad.yaw;
        s.brakeInput = pad.brake;
        if (pad.park) s.brake = !s.brake;
        if (pad.flaps) s.flaps = Math.max(0,Math.min(30,s.flaps+pad.flaps*10));
        if (pad.lever) s.throttle = Math.max(0,Math.min(100,s.throttle+pad.lever*40*dt));
      }
      while (dt > 0 && !paused.current) {
        const step = Math.min(dt, 1 / 90);
        advance(s, controls, step, slow.current ? settings.current.paused ? 0 : 0.035 : 1,tireGrip(display.wet));
        dt -= step;
      }
      if (s.runway && (display.obstructed(s) || (!s.height && inWater(s.x,s.z)))) {
        // Recover above the skyline rather than letting a low pass clip through it.
        held.current.clear();
        generation.current++;
        Object.assign(s,flyover(260,-555));
        display.resetCamera("chase",s);
        setView("chase");
        slow.current = false;
      }
      display.draw(s, settings.current, labels.current);
      if (now - lastReadout > 50) {
        lastReadout = now;
        sound.current?.update(s,s.runway ? display.rain*Math.min(1,Math.max(0,(980-s.height)/340)):0);
        setData({ ...s });
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      unsubscribe();
      cancelAnimationFrame(frame);
      document.removeEventListener("webglcontextlost",onLoss,true);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", clear);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", release);
      window.removeEventListener("blur", clear);
      sound.dispose();
      display.dispose();
    };
  }, []);
  return { generation:generation.current, mount, moveYoke, travel, data, view, audible, audioUnavailable, toggleSound, camera, changeMode, edit,
    glance, labels, inspection, inspect };
}
