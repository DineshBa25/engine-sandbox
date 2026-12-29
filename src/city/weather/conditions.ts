import { setting } from "../setting";

export const conditions=["Clear","Rain","Fog"] as const;
export type Conditions=typeof conditions[number];
export const { get:weather, set:setWeather, watch:watchWeather }=setting("port-alder.weather",conditions,"weather");

export function visibility(rain:number,fog:number) {
  return 1-rain*.18-fog*.31;
}

export function tireGrip(wet:number) { return 1-.26*wet; }

export type SurfaceState={rain:number;fog:number;wet:number};

// Moisture on the ground outlasts the shower. Keep that state independent of
// the viewer's altitude; clearing the cloud deck must not dry the runway.
export function weatherFront(initial:Conditions) {
  const rain={value:Number(initial==="Rain")};
  const fog={value:Number(initial==="Fog")};
  const wet={value:rain.value};
  const clock={value:0};
  // Local weather drift in world metres per second. Aircraft can
  // override the city's prevailing breeze for a practice flight.
  const wind={x:2.1,z:1.37};
  const snapshot=():SurfaceState=>({rain:rain.value,fog:fog.value,wet:wet.value});
  function restore(s:SurfaceState) {
    if(!s || ![s.rain,s.fog,s.wet].every(v=>Number.isFinite(v) && v>=0 && v<=1)
      || s.wet<s.rain || s.rain+s.fog>1.00001) return false;
    rain.value=s.rain;
    fog.value=s.fog;
    wet.value=s.wet;
    return true;
  }
  function step(next:Conditions,dt:number,seconds:number) {
    const rate=Math.max(0,Math.min(1,dt*.55));
    const move=(n:number,goal:number)=>n+Math.max(-rate,Math.min(rate,goal-n));
    rain.value=move(rain.value,Number(next==="Rain"));
    fog.value=move(fog.value,Number(next==="Fog"));
    wet.value=Math.max(rain.value,wet.value-Math.max(0,dt)/16);
    clock.value=seconds;
  }
  return { rain,fog,wet,wind,clock,step,snapshot,restore };
}
export type WeatherFront=ReturnType<typeof weatherFront>;
