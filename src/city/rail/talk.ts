import { line, type Transit } from "./line";
import { weather } from "../weather/conditions";
import { timeOfDay } from "../timeOfDay";
import { river } from "../plan";
import { menu, type Drink } from "../coffee";

// The two regulars occupy different ends of the train. Their coats and
// seats stay the same when the shuttle changes direction.
export const locals=[
  {id:95761,name:"Sal",end:-1,shirt:"#ce543b"},
  {id:95767,name:"Lena",end:1,shirt:"#3782ad"},
];

export function regular(t:Transit) {return locals[t.direction<0 ? 0:1];}

export function railSpeaker(t?:Transit) {
  return t?.phase==="riding" && t.reply ? regular(t).id : undefined;
}

export function reply(trip:Transit,x:number,drink?:Drink) {
  const north=trip.direction<0;
  const stop=trip.countdown>line.run;
  if(drink && !trip.chatted) return menu[drink].name+"? Good choice. Hang on to it when we hit the brakes.";
  if(trip.countdown<7) return north ?
    "My office is upstairs in the tower. The sky deck is worth the lift ride.":
    "I'm walking over to the roastery. Look for the orange umbrellas.";
  if(Math.abs(x-(river.north+river.south)/2)<115) return weather()==="Fog" ?
    "I can barely see the next bridge today. Listen for the boats." :
    "See those rowing crews on the river? There's a viewing spot at Alder Rowing Club.";
  if(!trip.chatted && weather()==="Rain") return "The platform roof leaks at the ends. Stand by the lift and you'll stay dry.";
  if(stop) return north ? "Last one on! I usually take the window for the bridge." :
    "I know every stop by heart. All two of them.";
  const lines=north ? [
    "That lift goes up 210 metres. On a clear day you can see the whole runway.",
    "My brother takes his dog to Paws Park. Maple keeps stealing their ball.",
    "I used to drive this route. The junction by the bridge cured me of that.",
  ]:[
    "The maple cortado is my usual. Two shots. Keeps me awake on the ride back.",
    "Look for the yellow cars by the curb. Maya's cab will take you to the pier.",
    "I pick up a bag of beans every Friday. My kitchen smells like that place.",
  ];
  if(timeOfDay()==="Night" && !trip.chatted)
    return "I always take the late train. The best part is watching the city lights on the river.";
  return lines[(trip.chatted??0)%lines.length];
}
