import type {Controls} from "./jet/flight";

type Axes=Pick<Controls,"roll"|"pitch"|"yaw"|"rudderHeld"|"brakes">;

/** Scale the keys before combining them with touch, tilt or gamepad input.
 * A Shift shortcut must never reduce pressure on a held wheel brake. */
export function jetInputs(out:Controls,axes:Axes,keys:ReadonlySet<string>,lever=0) {
  const fine=keys.has("ShiftLeft") || keys.has("ShiftRight");
  const travel=fine ? .34:1;
  const right=keys.has("KeyD") || keys.has("ArrowRight");
  const left=keys.has("KeyA") || keys.has("ArrowLeft");
  out.roll=axes.roll || (Number(right)-Number(left))*travel;
  out.pitch=axes.pitch || (Number(keys.has("ArrowDown"))-Number(keys.has("ArrowUp")))*travel;
  out.yaw=axes.yaw || (Number(keys.has("KeyE"))-Number(keys.has("KeyQ")))*travel;
  out.rudderHeld=axes.rudderHeld;
  out.brakes=Math.max(axes.brakes,keys.has("KeyX") ? travel:0);
  out.throttle=(Number(keys.has("KeyW"))-Number(keys.has("KeyS")))*(fine ? .25:1) || lever;
  return out;
}
