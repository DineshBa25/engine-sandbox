import type { View } from "./flight";

export const cycle = Math.PI * 4;
export const strokes = [
  { name: "Power", color: "#ff9445" },
  { name: "Exhaust", color: "#a9a1b8" },
  { name: "Intake", color: "#58bbff" },
  { name: "Compression", color: "#60e3cb" },
];
export const shaftY = 1.24;
export const crankRadius = 0.063;
export const rodLength = 0.22;
export const firingOrder = [1, 3, 2, 4];
export const cylinders = [1, 2, 3, 4].map(number => ({
  number, side: number % 2 ? -1 : 1, x: -1.748 + (number - 1) * 0.127,
}));

export function stepCrank(angle: number) {
  // Use a whole-degree grid for repeated manual steps across stroke boundaries.
  return ((Math.round(angle * 180 / Math.PI) + 15) % 720) * Math.PI / 180;
}

export function cylinderPose(angle: number, cylinder: number) {
  // Each cylinder fires once in two revolutions. Opposite cylinders reach
  // top dead centre together but are on different strokes.
  const { side } = cylinders[cylinder - 1];
  const offset = angle - firingOrder.indexOf(cylinder) * Math.PI;
  const phase = offset < 0 ? offset + cycle : offset % cycle;
  const stroke = Math.floor(phase / Math.PI);
  const rise = Math.sin(phase) * crankRadius * side;
  const throwZ = Math.cos(phase) * crankRadius * side;
  const pistonZ = throwZ + side * Math.sqrt(rodLength ** 2 - rise ** 2);
  const lift = Math.sin(phase % Math.PI) ** 2 * 0.014;
  return { phase, stroke, rise, throwZ, pistonZ,
    intake: stroke === 2 ? lift : 0, exhaust: stroke === 1 ? lift : 0 };
}

export function newInspection() {
  return { mounted: false, cutaway: true, labels: true, flow: true, paused: false };
}

export type Inspection = ReturnType<typeof newInspection>;

export function engineDisplay(view: View, settings: Inspection) {
  const inspecting = view === "engine";
  const external = view === "exterior" || view === "side" || view === "chase";
  return {
    inspecting,
    showPlane: !inspecting || settings.mounted,
    exposed: inspecting || (external && settings.mounted),
    flow: settings.flow && (external || inspecting),
    cutaway: settings.cutaway,
  };
}

export type EngineDisplay = ReturnType<typeof engineDisplay>;
