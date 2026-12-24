import type { PointerEvent } from "react";
import { Instruments, Tachometer } from "./Instruments";
import type { Flight, Control } from "./flight";

type Edit = (values: Partial<Flight>) => void;
type Props = { data: Flight; edit: Edit; held: Set<Control> };

function Slider({ name, value, set, trim, keys }: {
  name: string; value: number; set: (n: number) => void; trim?: boolean; keys?: string;
}) {
  return (
    <label className="flight-slider">
      <span>{name} {keys && <kbd>{keys}</kbd>}</span>
      <output>{trim && value > 0 ? "+" : ""}{trim ? value : Math.round(value)}{trim ? "°" : "%"}</output>
      <input type="range" aria-label={name} min={trim ? -10 : 0} max={trim ? 10 : 100} step={trim ? 0.25 : 1}
        value={value} style={{ backgroundSize: `${trim ? 50 + value * 5 : value}% 100%` }}
        onChange={(e) => set(Number(e.target.value))} onPointerUp={(e) => e.currentTarget.blur()} />
    </label>
  );
}

function Yoke({ data, edit }: Pick<Props, "data" | "edit">) {
  const steer = (e: PointerEvent<HTMLDivElement>) => {
    const pad = e.currentTarget;
    if (!pad.hasPointerCapture(e.pointerId)) return;
    const rect = pad.getBoundingClientRect();
    const axis = (n: number) => Math.sign(n) * Math.min(1, Math.max(0, Math.abs(n) - 0.06) / 0.74);
    edit({ stickX: axis(2 * (e.clientX - rect.left) / rect.width - 1),
      stickY: axis(2 * (e.clientY - rect.top) / rect.height - 1) });
  };
  return (
    <div className="yoke">
      <div className="section-label">Yoke <span>Drag</span></div>
      <div className="stick" role="group" aria-label="Drag to steer or bank. Pull down for nose up, push up for nose down."
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); steer(e); }}
        onPointerMove={steer} onLostPointerCapture={() => edit({ stickX: 0, stickY: 0 })}
        onContextMenu={(e) => e.preventDefault()}>
        <span>↑ Dive</span><span>A</span><span>D</span><span>↓ Climb</span>
        <i style={{ left: `${50 + data.aileron * 39}%`, top: `${50 + data.elevator * 39}%` }}>
          <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
            <path d="M5 9v8q0 3 4 3l7-2 7 2q4 0 4-3V9M16 19v4" />
          </svg>
        </i>
      </div>
    </div>
  );
}

export default function FlightDeck({ data, edit, held }: Props) {
  const { ignition, brake } = data;
  return (
    <section className="flight-deck sim-console" aria-label="Aircraft controls">
      <div className="engine-block">
        <Tachometer rpm={data.rpm} />
        <div className="engine-info">
          <div className="section-label"><i className={ignition ? "on" : ""} />{ignition ? "Running" : "Engine off"}</div>
          <div className="engine-stats">
            <span className="digital-rpm">{Math.round(data.rpm)} RPM</span>
            <span>{Math.round(data.power)} HP</span>
            <span>{data.fuel.toFixed(1)} GAL</span>
            <span>{data.flow.toFixed(1)} GPH</span>
          </div>
        </div>
        <button className="ignition" aria-keyshortcuts="I" disabled={!ignition && (data.mixture <= 5 || !data.fuel)}
          onClick={() => edit({ ignition: !ignition })}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v10M6 5a9 9 0 1 0 12 0" /></svg>
          {ignition ? "Stop engine" : !data.fuel ? "Empty tank" : data.mixture <= 5 ? "Mixture low" : "Start engine"}<kbd aria-hidden="true">I</kbd>
        </button>
      </div>
      <div className="levers">
        <Slider name="Throttle" value={data.throttle} set={(throttle) => edit({ throttle })} keys="W / S" />
        <Slider name="Mixture" value={data.mixture} set={(mixture) => edit({ mixture })} />
        <Slider name="Pitch trim" value={data.trim} set={(trim) => edit({ trim })} trim keys="[ / ]" />
      </div>
      <Instruments data={data} />
      <div className="switches">
        <div className="section-label" title="F extends one notch. Shift+F retracts one notch.">Flaps <kbd>F / ⇧F</kbd><output>{Math.round(data.flapAngle)}°</output></div>
        <div className="flaps" role="group" aria-label="Flaps">
          {[0, 10, 20, 30].map((flaps) =>
            <button key={flaps} aria-pressed={flaps === data.flaps} onClick={() => edit({ flaps })}>{flaps}°</button>)}
        </div>
        <button className="brake" title="B toggles parking brake. Hold X to brake, Shift+X for light braking."
          aria-keyshortcuts="B" aria-pressed={brake} onClick={() => edit({ brake: !brake })}>
          Brake <kbd aria-hidden="true">B / X</kbd><span>{brake ? "Park" : data.pedal>.03 ? Math.round(data.pedal*100)+"%":"Off"}</span>
        </button>
        <div className="pedals" role="group" aria-label="Rudder">
          {(["yawLeft", "yawRight"] as const).map((id, i) =>
            <button key={id} aria-label={i ? "Right rudder" : "Left rudder"} aria-pressed={held.has(id)}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                held.add(id);
              }} onLostPointerCapture={() => held.delete(id)} onContextMenu={(e) => e.preventDefault()}>
              {i ? "E ›" : "‹ Q"}
            </button>)}
          <span>Rudder</span>
        </div>
      </div>
      <Yoke data={data} edit={edit} />
    </section>
  );
}
