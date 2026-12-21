import type { Model } from "../../city/fleet/specs";

// Road presets for the garage models, in SI units. Ratios, curb weights,
// torque envelopes and steering stops approximate the particular trims.
// A hybrid uses an effective continuous ratio, not a simulated battery.
interface RoadPreset {
  name:string;
  label:string;
  edition:string;
  radius:number;
  wheelbase:number;
  frontDrive:boolean;
  lock:number;
  mass:number;
  drag:number;
  cylinders:number;
  layout?:"Flat";
  turbo:boolean;
  torque:number;
  peak:number;
  redline:number;
  gears:number[];
  final:number;
  reverse:number;
}

const tenSpeed=[4.696,2.985,2.146,1.769,1.52,1.275,1,.854,.689,.636];
export const testDrives:Record<Model,RoadPreset>={
  carrera:{
    name:"Porsche 911 Carrera S", label:"911 Carrera S", edition:"2017 / Coupe / 3.0T Flat-6",
    radius:.342625, wheelbase:2.45, frontDrive:false, lock:.517, mass:1460, drag:.35,
    cylinders:6, layout:"Flat", turbo:true, torque:499, peak:1700, redline:7500,
    gears:[3.91,2.29,1.58,1.18,.94,.79,.62], final:3.59, reverse:3.55,
  },
  runner:{
    name:"Toyota 4Runner TRD Pro", label:"4Runner", edition:"2023 / TRD Pro / 4.0 V6",
    radius:.4014, wheelbase:2.78892, frontDrive:false, lock:.528, mass:2155, drag:.69,
    cylinders:6, turbo:false, torque:377, peak:4400, redline:6100,
    gears:[3.52,2.042,1.4,1,.716], final:3.727, reverse:3.224,
  },
  pickup:{
    name:"Ford F-150 Lariat", label:"F-150 Lariat", edition:"2021 / SuperCrew / 3.5T V6",
    radius:.419, wheelbase:3.69316, frontDrive:false, lock:.43, mass:2280, drag:.74,
    cylinders:6, turbo:true, torque:678, peak:3100, redline:6100,
    gears:tenSpeed, final:3.55, reverse:4.866,
  },
  mini:{
    name:"MINI Cooper S", label:"Cooper S", edition:"2021 / Hardtop / 2.0T I4",
    radius:.31045, wheelbase:2.495, frontDrive:true, lock:.61, mass:1295, drag:.37,
    cylinders:4, turbo:true, torque:280, peak:1350, redline:6500,
    gears:[3.786,2.423,1.678,1.161,.915,.756,.659], final:3.944, reverse:3.588,
  },
  mustang:{
    name:"Ford Mustang GT", label:"Mustang GT", edition:"2020 / Fastback / 5.0 V8",
    radius:.345, wheelbase:2.72, frontDrive:false, lock:.52, mass:1690, drag:.46,
    cylinders:8, turbo:false, torque:569, peak:4600, redline:7500,
    gears:tenSpeed, final:3.15, reverse:4.866,
  },
  miata:{
    name:"Mazda MX-5 Miata", label:"MX-5 Miata", edition:"2020 / Grand Touring / 2.0 I4",
    radius:.30815, wheelbase:2.31, frontDrive:false, lock:.59, mass:1106, drag:.36,
    cylinders:4, turbo:false, torque:205, peak:4000, redline:7500,
    gears:[3.538,2.06,1.404,1,.713,.582], final:3.583, reverse:3.168,
  },
  bronco:{
    name:"Ford Bronco Badlands", label:"Bronco", edition:"2023 / Badlands / 2.7T V6",
    radius:.415, wheelbase:2.949, frontDrive:false, lock:.50, mass:2200, drag:.84,
    cylinders:6, turbo:true, torque:563, peak:3100, redline:6000,
    gears:tenSpeed, final:4.46, reverse:4.866,
  },
  camry:{
    name:"Toyota Camry XSE", label:"Camry XSE", edition:"2023 / XSE / 2.5 I4",
    radius:.335, wheelbase:2.824, frontDrive:true, lock:.51, mass:1620, drag:.39,
    cylinders:4, turbo:false, torque:252, peak:5000, redline:6800,
    gears:[5.25,3.028,1.95,1.456,1.22,1,.808,.673], final:2.802, reverse:4.014,
  },
  prius:{
    name:"Toyota Prius", label:"Prius", edition:"2017 / Two Eco / 1.8 Hybrid",
    radius:.31725, wheelbase:2.7, frontDrive:true, lock:.53, mass:1360, drag:.33,
    cylinders:4, turbo:false, torque:174, peak:2300, redline:5400,
    gears:[], final:4.45, reverse:1.75,
  },
  sienna:{
    name:"Toyota Sienna", label:"Sienna", edition:"2022 / XLE / 2.5 Hybrid",
    radius:.36865, wheelbase:3.061, frontDrive:true, lock:.52, mass:2110, drag:.51,
    cylinders:4, turbo:false, torque:290, peak:3000, redline:6100,
    gears:[], final:4.72, reverse:1.75,
  },
};

export function engineLabel(p:RoadPreset) {
  if(p.layout) return p.layout+"-"+p.cylinders;
  return (p.cylinders===4 ? "I":"V")+p.cylinders;
}

export function roadTorque(p:RoadPreset,rpm:number) {
  const rise=Math.min(1,Math.max(0,rpm/p.peak));
  const plateau=Math.max(p.peak,p.redline*(p.turbo ? .72:.63));
  const fall=Math.max(0,(rpm-plateau)/(p.redline-plateau));
  return p.torque*Math.max(0,1-.48*(1-rise)**2-.23*fall**2);
}
