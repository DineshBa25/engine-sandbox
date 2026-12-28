import {canVisit} from "./arrivals";
import {clamp} from "./engines";
import type {Jet} from "./flight";

// Overall dimensions of an ATLAS half cart in metres. The counter face
// is behind the aft edges of both rear doors, including the rub rail.
export const cart={front:14.546,width:.301,depth:.405,height:1.03,radius:.034,stroke:.676};
export const serviceFloor=3.052;

export const canServe=(s:Jet)=>!s.failed && (s.start==="hangar" || canVisit(s));

export function toggleCart(s:Jet){
  if(!canServe(s))return false;
  s.cart.out=!s.cart.out;
  return true;
}

// Looking aft, red is on the left (negative Z). Negative rotation
// about the longitudinal axis puts that side down with the brake set.
export const pedalAngle=(release:number)=>.29*(2*release-1);

// Rotate the quarter-turn restraint clear, release the parking brake,
// ease the cart out, then set the brake. Reverse the sequence to stow.
function ease(x:number){
  const t=clamp(x);
  return t*t*(3-2*t);
}
export function cartMotion(progress:number){
  const travel=cart.stroke*ease((progress-.22)/.68);
  return {travel,turn:Math.PI/2*ease(progress/.16),roll:travel/cart.radius,
    pedal:ease((progress-.16)/.06)-ease((progress-.9)/.1)};
}

export function advanceCart(s:Jet,dt:number){
  if(!s.cart.out && !s.cart.progress)return;
  if(s.cart.out && !canServe(s))s.cart.out=false;
  s.cart.progress=clamp(s.cart.progress+(s.cart.out ? dt:-dt)/2.4);
}
