import type * as T from "three";
import type {WeatherFront} from "../city/weather/conditions";
import {wetPavement} from "../city/weather/pavement";

// Port Alder is already built when the 738 enters the city. Gannet's
// airfield is streamed later. Register both before their first render and
// leave the vehicle and Skyhawk materials free of aircraft uniforms.
type Receiver=(mat:T.MeshStandardMaterial)=>void;
const decks=new WeakMap<WeatherFront,Set<T.MeshStandardMaterial>|Receiver>();
export function airfieldSurface(mat:T.MeshStandardMaterial,front:WeatherFront,plane:"street"|"runway"|"apron"="street"){
  wetPavement(mat,front,plane==="runway" ? "runway":"street");
  if(plane==="apron")mat.customProgramCacheKey=()=>"wet-apron-shade";
  registerBeamReceiver(mat,front);
}

// Non-paved receivers supply their own roughness and wet uniform.
export function registerBeamReceiver(mat:T.MeshStandardMaterial,front:WeatherFront){
  const deck=decks.get(front);
  if(typeof deck==="function")deck(mat);
  else if(deck)deck.add(mat);
  else decks.set(front,new Set([mat]));
}

export function receiveAircraftLight(front:WeatherFront,apply:Receiver){
  const pending=decks.get(front);
  if(pending instanceof Set)pending.forEach(apply);
  decks.set(front,apply);
}
