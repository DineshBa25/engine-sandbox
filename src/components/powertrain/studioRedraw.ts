import { Matrix4, Quaternion, Vector3, type PerspectiveCamera } from "three";
import type { DrivetrainTelemetry } from "../../engine";

/** Keep the last image of a parked vehicle. Physics and orbit controls still
 * run, so a control change or the end of an animation can be drawn immediately. */
export function studioRedraw(camera:PerspectiveCamera) {
  const position = new Vector3();
  const rotation = new Quaternion();
  const lens = new Matrix4();
  let last:DrivetrainTelemetry | undefined;

  function invalidate() {
    last = undefined;
  }

  function needed(state:DrivetrainTelemetry, animated:boolean) {
    if (animated || state.running || state.engineRpm || state.vehicleSpeed ||
        state.turbineRpm || state.outputRpm) {
      invalidate();
      return true;
    }
    // Compare against the last rendered pose, not the previous callback.
    // Tiny damping corrections accumulate until the camera has actually moved.
    if (last && last.brake === state.brake && last.transmission === state.transmission &&
        last.gear === state.gear && last.manual === state.manual &&
        last.clutchPressure === state.clutchPressure && last.clutchDown === state.clutchDown &&
        position.distanceToSquared(camera.position) < 1e-12 &&
        1-Math.abs(rotation.dot(camera.quaternion)) < 1e-12 && lens.equals(camera.projectionMatrix)) {
      return false;
    }
    last = state;
    position.copy(camera.position);
    rotation.copy(camera.quaternion);
    lens.copy(camera.projectionMatrix);
    return true;
  }
  return {needed,invalidate};
}
