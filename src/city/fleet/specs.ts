import { bicycle } from "../cycling/dispatch";
// Body dimensions in metres (excluding mirrors). Keep the traffic simulator
// independent of Three.js, and use the same identity for both rendering paths.
export const bodies={
  camry:{length:4.894,width:1.84,height:1.445},
  bronco:{length:4.81,width:1.93,height:1.878},
  mustang:{length:4.82,width:1.916,height:1.379},
  prius:{length:4.54,width:1.76,height:1.475},
  sienna:{length:5.174,width:1.994,height:1.77},
  miata:{length:3.915,width:1.735,height:1.202},
  pickup:{length:5.885,width:2.029,height:1.961},
  mini:{length:3.858,width:1.727,height:1.414},
  carrera:{length:4.499,width:1.808,height:1.296},
  runner:{length:4.85902,width:1.92532,height:1.9558},
};
export type Model=keyof typeof bodies;
export const roadBodies={
  ...bodies,
  integra:{length:4.724,width:1.829,height:1.418},
  sierra:{length:6.023,width:2.08,height:1.939},
};
export type RoadModel=keyof typeof roadBodies;
// Traffic-only variants need collision and lighting footprints, but no
// player powertrain or entry in the test drive menu.
export const streetBodies={
  estate:{length:4.995,width:1.951,height:1.487},
  express:{length:6.18,width:2.16,height:3.12},
  electric:{length:4.635,width:1.89,height:1.605},
  classic:{length:4.724,width:1.88,height:1.303},
  camper:{length:4.505,width:1.72,height:2.055},
};
export type StreetModel=keyof typeof streetBodies;
export const trafficBodies={...roadBodies,...streetBodies};
export type TrafficModel=keyof typeof trafficBodies;
const mix:Model[]=["camry","sienna","prius","camry","bronco","mustang","camry","miata",
  "pickup","sienna","mini","camry","mustang","pickup","prius","bronco","miata",
  "mini","pickup","camry","bronco","prius","mini"];
export function modelFor(id:number,responder:boolean,cab:boolean):Model {
  if(responder) return "bronco";
  if(cab) return "prius";
  if(id%17===3) return "runner";
  if(id%17===9) return "carrera";
  return mix[(id*31+Math.floor(id/7))%mix.length];
}
export const parkedId=(slot:number)=>slot+3001;
type Driver={id:number;responder:boolean;cab?:boolean;bus?:unknown;bike?:unknown};
export const isTaxi=(car:Driver)=>!!car.cab || (!car.bus && !car.bike && !car.responder && car.id%19===16);
export const busBody={length:8,width:2.38,height:3.08};
export const trafficBody=(car:Driver)=>car.bike ? bicycle:car.bus ? busBody:trafficBodies[roadModel(car)];
export function roadModel(car:Driver):TrafficModel {
  const cab=isTaxi(car);
  if (!car.responder && !cab) {
    // Keep the same identities across camera changes, reloads and flight.
    if(car.id%13===12) return "integra";
    if(car.id%13===1) return "sierra";
    switch(car.id%29) {
      case 2: case 25: return "estate";
      case 4: case 18: return "express";
      case 5: case 20: case 27: return "electric";
      case 8: return "classic";
      case 23: return "camper";
    }
  }
  return modelFor(car.id,car.responder,cab);
}
