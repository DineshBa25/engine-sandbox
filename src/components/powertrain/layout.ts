import type { DrivetrainTelemetry } from "../../engine";
import { vehicles } from "./vehicles";

export const stoppedTelemetry: DrivetrainTelemetry = {
  timeScale: 1,
  engineRpm: 0,
  crankAngle: 0,
  throttle: 0,
  brake: 0,
  vehicleSpeed: 0,
  turbineRpm: 0,
  outputRpm: 0,
  slipRpm: 0,
  speedRatio: 0,
  torqueRatio: 1,
  lockup: 0,
  inputTorque: 0,
  outputTorque: 0,
  gear: 1,
  inGear: true,
  transmission: "D",
  rollingGear:"D",
  running: false,
  turbo: false,
};

// Shared by the suspension, body stamping, road contact and camera framing.
const wheelCenterZ = 4;
const frontAxleX = -6.15;
const rearAxleX = 11.6;

export const vehicleLayout = {
  wheelCenterY: -1.28,
  wheelCenterZ,
  tireSectionHalfWidth: 0.68,
  rollingRadius: 2.1,
  frontAxleX,
  rearAxleX,
  chassisFrameLength: rearAxleX - frontAxleX + 7.6,
  chassisFrameCenterX: (frontAxleX + rearAxleX) / 2 + 0.7,
  frontUprightZ: wheelCenterZ - 0.7,
  rearCvJointZ: wheelCenterZ - 0.3,
  turboCenterZ: 2.45,
  collectorZ: 2.34,
  exhaustTunnelZ: 2.78,
};

export const tireRadiusMetres = vehicles.sierra.radius;
export const unitsPerMetre = vehicleLayout.rollingRadius / tireRadiusMetres;
const integraRadius = vehicles.integra.radius * unitsPerMetre;
const axle = vehicles.integra.wheelbase * unitsPerMetre / 2;
export const integraLayout = {
  frontAxleX: -axle, rearAxleX: axle,
  wheelCenterY: vehicleLayout.wheelCenterY - vehicleLayout.rollingRadius + integraRadius,
  wheelCenterZ: .779 * unitsPerMetre,
  rollingRadius: integraRadius,
  chassisFrameCenterX: 0,
};
export type RoadLayout = typeof integraLayout & {
  dimensions?: {length:number; width:number; height:number};
  rearTrackHalf?:number;
};
