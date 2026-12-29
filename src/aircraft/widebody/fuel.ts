import {coreLoad,type Core} from "./core";
import type {Circuit} from "./circuit";

// The three dispatches carry the same passengers and freight. Kilograms.
export const zeroFuel=315000,referenceMass=395000;
export const fuelLoads=[20000,80000,180000] as const;
export type FuelLoad=typeof fuelLoads[number];

// ICAO engine emissions databank, Trent 970-84 (01P18RR103).
// Measured fuel flow in kg/s at 7, 30, 85 and 100% static thrust.
export function fuelRate(thrust:number){
  if(thrust<.3)return .255+(.720-.255)*(thrust-.07)/.23;
  if(thrust<.85)return .720+(2.157-.720)*(thrust-.3)/.55;
  return 2.157+(2.605-2.157)*(Math.min(1,thrust)-.85)/.15;
}

// The HP shaft leads the fan during a power change. The mapping to
// equivalent static thrust, light-off and altitude lapse are estimates.
export function engineRate(core:Pick<Core,"lit"|"n3">,density:number){
  if(!core.lit)return 0;
  const thrust=.07+.93*Math.min(1,coreLoad(core.n3))**1.65;
  return density*fuelRate(thrust)*Math.min(1,core.n3/59);
}

export class Fuel{
  readonly flow=[0,0,0,0];
  auxiliary=0;
  block:FuelLoad=80000;
  used=0;
  get remaining(){return this.block-this.used;}
  get gross(){return zeroFuel+this.remaining;}
  get ratio(){return this.gross/referenceMass;}
  get speedScale(){return Math.sqrt(this.ratio);}
  // Freeze the pilot's takeoff reference at dispatch. The forces
  // continue to use the actual mass throughout the roll.
  get rotation(){return Math.round(145*Math.sqrt((zeroFuel+this.block)/referenceMass));}
  // Geometry can hold a 50 kg step (about 0.1 mm at the fence).
  // Avoid refreshing a stationary mesh for every gram of fuel burnt.
  get structure(){return Math.round((this.gross-referenceMass)/50)*50;}
  get staticLoad(){return 1+this.structure/referenceMass;}
  // Difference between the W1/W2 wing heights and the BF1 belly
  // heights at 300 t and MRW, Airbus AC A380 2-3-0 Fig. 001.
  // Symmetric wing fuel, fixed CG. The airframe is drawn at 395 t.
  get sag(){return -.56*this.structure/262000 || 0;}
  get stance(){return -.16*this.structure/262000 || 0;}

  advance(s:Circuit,dt:number){
    const density=Math.exp(-s.height/9700);
    let total=0;
    for(let i=0;i<4;i++){
      this.flow[i]=engineRate(s.cores[i],density);
      total+=this.flow[i];
    }
    const a=s.apu;
    this.auxiliary=a.lit ? (.047+.039*a.bleed)*Math.min(1,a.n2/86):0;
    this.used=Math.min(this.block,this.used+dt*(total+this.auxiliary));
  }
}
