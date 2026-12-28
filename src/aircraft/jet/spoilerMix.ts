import {wheelLimit} from "./controlWheel";
import {clamp,rad} from "./engines";
import type {Jet} from "./flight";
import {knots} from "../flight";

// All travel fractions refer to the full ground stroke. The four flight
// panels in each wing can mix roll with symmetric speed brake extension.
// The two ground panels on that side only respond beyond the flight stop.
export const flightStop=.48;
export const leverGates={down:.74,armed:.462,flight:.74-1.48*flightStop,up:-.74};
export type SpeedBrakeMode="manual"|"armed"|"automatic";

export function speedBrakeAngle(s:Jet){
  // When the auto mechanism fires, travel starts at the armed gate.
  const start=s.speedBrakeMode==="manual" ? leverGates.down:leverGates.armed;
  return start+(leverGates.up-start)*s.spoilers;
}

export function canArmSpeedBrake(s:Jet){
  return !s.failed && !s.auto && s.height>0 && s.throttle<.75 && !s.spoiler && s.spoilers<.02;
}

// The model has one contact event. Wheel spin-up is approximated by
// speed on the runway with the main gear locked down.
export function landingSpeedBrake(s:Jet){
  if(s.speedBrakeMode==="automatic"){
    if(s.throttle>.1 || s.height>0){
      s.spoiler=false;
      s.speedBrakeMode="manual";
    }
  }else if(s.speedBrakeMode==="armed"){
    if(s.failed || s.throttle>=.75){
      s.speedBrakeMode="manual";
    }else if(!s.height){
      if(s.gear<.98 || s.speed*knots<=60)s.speedBrakeMode="manual";
      else if(s.throttle<=.02){
        s.speedBrakeMode="automatic";
        s.spoiler=true;
      }
    }
  }
}
export const flightArc=40*rad,groundArc=.986;
const rollStart=10*rad/wheelLimit;
type Input=Pick<Jet,"spoilers"|"aileron">;
export function spoilerMix({spoilers,aileron}:Input){
  const roll=Math.sign(aileron)*clamp((Math.abs(aileron)-rollStart)/(1-rollStart));
  const left=clamp(spoilers-roll*.83),right=clamp(spoilers+roll*.83);
  const ground=clamp((spoilers-flightStop)/(1-flightStop));
  return {left,right,ground};
}

// Fitted aerodynamic contributions, not manufacturer coefficients. Each
// wing loses lift under its own panels. A larger right loss rolls right.
// Retain direct aileron response in the wheel's central ten degrees.
// With both banks extended the retracting side also contributes to roll.
export function spoilerForces(s:Input){
  const {left,right,ground}=spoilerMix(s);
  const flightShare=.56;
  const mean=flightShare*(left+right)*.5+(1-flightShare)*ground;
  const imbalance=flightShare*(right-left)*.5;
  const aileron=.298*s.aileron+.109*clamp(s.aileron,-rollStart,rollStart);
  return {mean,imbalance,roll:aileron+.11*(right-left)};
}

// Roll alone must not trigger the caution. Use actual speed brake travel
// beyond free play, with an 800 ft threshold or landing flaps selected.
export function speedBrakeCaution(s:Jet){
  return s.height>0 && (s.height<243.84 || s.flapAngle>=25) && s.spoilers>.025;
}
