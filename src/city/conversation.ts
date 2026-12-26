import { vehicles, type VehicleModel } from "../components/powertrain/vehicles";
import { match, type Choice } from "./ballpark/shootout";
import { directions } from "./navigation";
import { soundPier, type Point, type Pose } from "./plan";
import type { StreetSession } from "./walk";
import { timeOfDay, type TimeOfDay } from "./timeOfDay";
import { weather } from "./weather/conditions";
import { insideCafe } from "./cafe/plan";
import { insideBooks, shopParking, returnParking } from "./books/plan";
import { railStops } from "./rail/line";
import { parkingAt } from "./architecture/trail";

export const shopTopics=["coffee","books","market","bank","hotel","bike"] as const;
type Topic=typeof shopTopics[number] | "pier" | "sky" | "park" | "cars" | "match" | "music";
export type Locals={topic:Topic; speaker:number; listener:number};
export type Conversation=Point & {
  height:number; from:Locals; name:string; line:string;
  options:[Tip,Tip]; place?:string; routed?:boolean;
};
type Tip={ask:string; answer:string; place:string};
const tip=(ask:string,place:string,answer:string):Tip=>({ask,place,answer});

// A snapshot of what was happening when the player joined, not a new
// conversation each time the ambient speakers swap turns.
function recommendations(topic:Topic,kind:VehicleModel,seconds:number,book:Choice[],light:TimeOfDay) {
  const night=light==="Night";
  const views=tip("Best view?","Crown Center",night ?
    "Ride the glass lift at Crown Center. Try the binoculars on the airfield side. The runway lights look like a zipper." :
    "Crown Center, up on the sky deck. Use the binoculars facing the bay to watch the ferry.");
  const sea=tip("By the water?","Harbor Pier",light==="Sunset" ?
    "Go to Harbor Pier now. You can catch the last light from the top of the Alder Eye." :
    "Get a Bay Blend on Harbor Pier, then follow the red rails to the wheel. I always sit facing the city.");
  const park=tip("Meet the dogs?","Paws Park","Ask Sasha for a ball at Paws Park. Maple loves to chase it.");
  const coffee=tip("Coffee stop?","Market Street","Walk into the roastery on Market Street and order a maple cortado. You can see the whole street from the window seats.");
  const art=tip("Street art?",parkingAt(0).name,"Start at First Light on Exchange. Take a photo, then walk east on the same sidewalk. There are six murals on the way to Stadium Road.");
  const train=tip("Ride across town?",railStops[0].name,"Take the lift under the teal River Line sign at Market Street. Grab a window seat for the bridge to Crown Exchange.");
  const cars=tip("Know my car?","Alder Motors",kind==="integra" ?
    "An Integra A-Spec! Need more room? Try the Sierra at Alder Motors." :
    "You drive the "+vehicles[kind].name+", right? Try the "+(kind==="miata" ? "MINI":"Miata")+" at Alder Motors. You'll feel the difference on the first turn.");
  const score=match(seconds,book);
  const game=tip("Who's winning?","Ballpark","Alder "+score.score[0]+", Rovers "+score.score[1]+". "+
    (score.finished ? "That's the final whistle!":"It's a shootout!")+" You can join in at Gate 04.");
  const exchange=tip("Borrow a story?",shopParking.name,"At Central Books! Go past the Market Station lift to the red awning. Ask Nell at the desk inside.");
  const cart=tip("Where's Tess?",returnParking.name,"Take bus 7 to Library Street. The book cart is just past the shelter, under the striped canopy.");
  const quiet=tip("Somewhere quiet?","Pine Hills",weather()==="Clear" ?
    "Try Pine Hills across town. Low houses, long streets. Leave the windows down." :
    "Try Pine Hills. Keep the low beams on and give yourself a little extra stopping room.");
  const gig=tip("Live music?",soundPier.name,"Sound Pier, down Harbor Drive. Ask for a turn at the mixing desk. You get to cue the fireworks.");
  const options:Record<Topic,[Tip,Tip]>={
    coffee:[park,cars],books:[exchange,cart],market:[coffee,game],bank:[views,train],hotel:[train,art],bike:[quiet,park],
    pier:[views,gig],sky:[sea,art],park:[cars,sea],cars:[park,views],match:[coffee,views],music:[sea,train],
  };
  const choices=options[topic];
  if(weather()==="Rain" && topic!=="cars" && !choices.includes(cars)) {
    choices[1]=tip("Somewhere dry?","Alder Motors","Head inside Alder Motors. There's an espresso bar at the back under the glass roof.");
  } else if(weather()==="Fog" && choices.includes(views)) {
    choices[choices.indexOf(views)]=tip("How's the view?","Crown Center",
      "You might catch the tops of the towers through the fog. Take the lift up at Crown Center.");
  }
  return choices;
}

export function join(street:StreetSession,kind:VehicleModel,seconds:number,book:Choice[]) {
  const e=street.encounter;
  if(!e?.locals || !street.pose) return;
  const {x,z,locals}=e;
  street.chat={x,z,height:street.pose.height,from:locals,
    name:e.replyName??e.name,line:e.reply,options:recommendations(locals.topic,kind,seconds,book,timeOfDay())};
  street.reply=undefined;
}

export function ask(street:StreetSession,option:0|1) {
  const chat=street.chat;
  if(!chat) return;
  street.action=false;
  const {answer,place}=chat.options[option];
  chat.place=place;
  chat.line=answer;
  chat.routed=false;
}

// A queued Set GPS tap belongs to this conversation. Do not pass it on to
// the next doorway, counter or group if the walker leaves between frames.
export function leaveChat(street:StreetSession) {
  street.chat=undefined;
  street.action=false;
}

export function talk(street:StreetSession,p:Pose) {
  const chat=street.chat;
  if(!chat) return;
  if(street.taxiMenu || street.tower?.descend || insideCafe(chat)!==insideCafe(p) || insideBooks(chat)!==insideBooks(p) ||
      Math.hypot(chat.x-p.x,chat.z-p.z,chat.height-p.height)>5.6) {
    leaveChat(street);
    return;
  }
  if(street.action) {
    if(chat.routed) leaveChat(street);
    else if(chat.place) {
      street.guidance=directions(chat.place);
      chat.routed=true;
      chat.line=chat.place+" is on your GPS. Head back to the car for directions.";
    } else ask(street,0);
    street.action=false;
  }
}
