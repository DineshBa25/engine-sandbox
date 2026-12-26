import { setting } from "./setting";

export const times = ["Day","Sunset","Night"] as const;
export type TimeOfDay = typeof times[number];
export const {get:timeOfDay, set:setTimeOfDay, watch:watchTime}=setting("port-alder.light",times,"time");
