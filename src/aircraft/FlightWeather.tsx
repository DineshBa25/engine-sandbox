import {useSyncExternalStore} from "react";
import {TouchButton} from "../controls/TouchButton";
import {setTimeOfDay,timeOfDay,times,watchTime} from "../city/timeOfDay";
import {conditions,setWeather,watchWeather,weather} from "../city/weather/conditions";

export function FlightWeather(){
  const time=useSyncExternalStore(watchTime,timeOfDay);
  const sky=useSyncExternalStore(watchWeather,weather);
  return <div className="weather">
    <TouchButton onClick={()=>setTimeOfDay(times[(times.indexOf(time)+1)%times.length])}>{time}</TouchButton>
    <TouchButton onClick={()=>setWeather(conditions[(conditions.indexOf(sky)+1)%conditions.length])}>{sky}</TouchButton>
  </div>;
}
