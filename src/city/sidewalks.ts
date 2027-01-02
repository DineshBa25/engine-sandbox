import {terminalPassengers,quayPassengers,alderPassengers} from "./aviation/groundTransport";
import * as T from "three";
import type { Point, Pose } from "./plan";
import { sidewalkRoutes, walkers } from "./footpaths";
import { atGreen } from "./park/crownGreen";
import { atSeaport } from "./park/seaport";
import {porchSeat} from "./aviation/farmhouse";
import { atTerrace } from "./crown/terrace";
import { atRunwayBench, atTrailSeat } from "./central";
import {atPineStop} from "./architecture/pineStop";
import { atOrchardSeat, atTrailGuide } from "./orchardEntry";
import { atMarina } from "./park/marinaWalk";
import { atMarketTable } from "./architecture/marketGarden";
import { atPavilion } from "./park/pavilion";
import { atStreetLevel } from "./paving";
import type { RoadUser } from "./fleet/footprint";
export { pedestrianRoute } from "./footpaths";
import type { Crosswalks } from "./crosswalks";
import { crowd, dogPosition, type Resident } from "./people";
import type { RoadFrame } from "./roadFrame";
import { buildNow } from "./entry";
import { buildMarket, type Meeting } from "./market";
import type { City } from "./scenery";
import { visitors } from "./harbor/visitors";
import { atPierSeat } from "./harbor/promenade";
import { atDirectory } from "./harbor/directory";
import { chowderCounter } from "./harbor/chowder";
import { commuters as ferryRiders } from "./ferry/passengers";
import { atPort, type Port } from "./ferry/line";
import { sailingNotice } from "./ferry/ride";
import { festivalGuests } from "./festival/visitors";
import { setAt, type SetTime } from "./festival/show";
import { concourse } from "./ballpark/concourse";
import { sightseeing } from "./crown/visitors";
import { salesFloor } from "./motors/visitors";
import { parkLife } from "./park/visitors";
import { cafeLife } from "./cafe/visitors";
import { reception } from "./parking/staff";
import { insideCafe } from "./cafe/plan";
import { bookClub } from "./books/visitors";
import type { Rider } from "./cycling/dispatch";
import { recipient } from "./cycling/orders";
import { insideBooks } from "./books/plan";
import { identity } from "./retail/identity";
import { entry, other } from "./rail/line";
import { commuters } from "./rail/riders";
import { passengers } from "./bus/passengers";
import { stopNotice } from "./bus/ride";
import type { Bus, BusStop } from "./bus/line";
import { atClub, club } from "./harbor/course";
import type { Toss } from "./park/fetch";
import type { RoadModel } from "./fleet/specs";
import type { Match } from "./ballpark/shootout";
import type { Drink, Service } from "./coffee";
import { timeOfDay } from "./timeOfDay";
import { shopTopics, type Locals } from "./conversation";
import { crew } from "./roadside/crew";
import type { Roadside } from "./roadside/dispatch";
import { flightSchool } from "./aviation/visitors";
import { byScope, type Track } from "./aviation/pattern";

export type Encounter = Point & {
  fruit?:import("./inside/shopping").Purchase;
  pick?:()=>boolean;
  pickHeight?:number;
  readingMap?:true;
  tray?:Point & {height:number};
  place?:import("./cafe/plan").Place;
  use?:()=>string;
  lift?:import("./parking/access").Lift;
  fob?:import("./parking/keys").KeyFob;
  atelier?:import("./parking/atelier").PaintControls;
  hotelLift?:boolean;
  book?:"reader"|"desk";
  busStop?:BusStop;
  port?:Port;
  spotting?:boolean;
  throughScope?:boolean;
  scope?:import("./highlands/observatory/eyepiece").Eyepiece;
  show?:"enter"|"cue"|"watch";
  name:string; line:string; action:string; reply:string; replyName?:string; locals?:Locals; aid?:number; acceptsCoffee?:boolean;
  cafe?:Drink; dog?:number; ride?:boolean; stadium?:boolean; tower?:boolean; lens?:number; demo?:RoadModel; fetch?:boolean; rail?:boolean; rowing?:boolean;
};
const chats = [
  ["Maya","Want the shady table?","Jo","Only if we're splitting a cinnamon roll."],
  ["Eli","Did you finish the lighthouse mystery?","Sam","One chapter left. Don't say a word."],
  ["Ina","Last box of peaches. Should we?","Sol","I'll get the ice cream."],
  ["June","The bridge was packed this morning.","Kai","Take the river path. It's quicker."],
  ["Nico","Is that our plane over the bay?","Ada","Not unless it's lost an engine."],
  ["Bo","How's the bike after the climb?","Ty","Better than my legs."],
  ["Eve","A gull stole half my bagel.","Kit","Half? You're getting faster."],
  ["Ana","Game at the stadium tonight?","Mo","Yep. Meet me under the clock."],
  ["Ali","Is that your dog barking?","Max","No, mine's the one chasing pigeons."],
  ["Kim","Another espresso?","Bea","Decaf this time. I mean it."],
];
const names=["Pip","Maple","Olive","Waffles","Juno","Basil","Bean","Biscuit"];
const showers=[
  ["Maya","Can we stay until the rain lets up?","Jo","Sure. I've got room for a second coffee."],
  ["Sam","My shoes are soaked.","Eli","You could've gone around that puddle."],
  ["Ada","Listen to that rain on the awning.","Nico","Let's wait here for the next cab."],
];
function lineAt(meeting:Meeting,seconds:number,rain:number) {
  const t=seconds+meeting.offset*1.7;
  const [a,line,b,answer]=Math.floor(t/16)%2 ? chats[6+meeting.offset%4] :
    rain>.5 ? showers[meeting.offset%showers.length]:chats[meeting.shop.kind];
  return t%8<4 ? {name:a,line,answer,replyName:b,first:true} : {name:b,line:answer,answer:line,replyName:a,first:false};
}

type StreetEvents={
  terminal?:boolean;
  alder?:boolean;
  quay?:boolean;
  buses?:Bus[];
  riders?:Rider[]; firstPerson?:Rider;
  aircraft?:Track[];
  horn?:boolean; match?:Match; toss?:Toss; remote?:RoadFrame["walker"];
  chat?:Locals; order?:Service; speaker?:number; broadcast?:SetTime;
};

export const sidewalks=buildNow(buildSidewalks);

export function* buildSidewalks(city:City,pedestrians?:Crosswalks,service?:Roadside) {
  const shops=yield* buildMarket(city);
  yield;
  const actors=crowd(city);
  const chowder=chowderCounter(city.world);
  const walks=sidewalkRoutes();
  const near:Resident[]=[];
  const passage={city,nearby:[] as Resident[]};
  const dogs:Point[]=[];
  let encounter:Encounter|undefined;
  let best:number;
  let pet:number|undefined;
  let excitedUntil=0;
  // Collisions, dogs and conversations need every nearby resident during
  // movement. Wait for the walking camera only to pose their models.
  const pending:{person:Resident; close:boolean; alert:boolean}[]=[];
  let count=0,queued=false,frameTime=0;
  function draw(person:Resident,close:boolean,alert:boolean) {
    if(city.view.sees(person.x,(person.height??0)+1,person.z,person.dog ? 4:2))
      actors.draw(person,frameTime,close,alert);
  }
  function finish() {
    for(let i=0;i<count;i++) {
      const entry=pending[i];
      draw(entry.person,entry.close,entry.alert);
    }
    queued=false;
    actors.finish();
  }
  function update(eye:Pose,time:number,driver:RoadUser,walking:boolean,events:StreetEvents={}) {
    const {horn=false,match,toss,remote,chat,order,speaker,broadcast}=events;
    actors.begin();
    frameTime=time;
    count=0;
    queued ||= city.view.waitForCamera(finish);
    const onFoot=walking && atStreetLevel(eye.height);
    chowder.update(eye,time,onFoot);
    passage.nearby.length=0;
    for(const p of near)passage.nearby.push(p);
    near.length=dogs.length=0;
    best=walking ? 5.3 : 16;
    encounter=undefined;
    const candidates:Encounter[]=[];
    const room=(p:Point)=>insideCafe(p) ? "coffee":insideBooks(p) ? "books":undefined;
    const indoors=room(eye);
    function say(e:Encounter) {
      if(indoors===room(e)) candidates.push(e);
    }
    function appear(person:Resident) {
      const d=Math.hypot(person.x-eye.x,person.z-eye.z);
      if (d>86 || Math.abs((person.height??0)-eye.height)>78) return;
      if(person.barista) {
        const active=order && order.drink===(person.drink??"house") && Math.hypot(order.x-person.x,order.z-person.z)<2.6;
        person.speaking=walking && d<4 && !active;
        if(active) {
          person.serving=order.progress;
          person.drink=order.drink;
          person.look=.48*(1-person.serving);
        }
      }
      if(chat && (person.id===chat.listener || person.id===chat.speaker) && d<8 && indoors===room(person)) {
        const target=Math.atan2(eye.z-person.z,eye.x-person.x)-person.facing;
        const look=Math.atan2(Math.sin(target),Math.cos(target));
        person.speaking=person.id===chat.listener;
        if(!person.seated) person.facing+=look*.7;
        person.look=T.MathUtils.clamp(person.seated ? look:look*.3,-1.1,1.1);
      }
      const alert=((person.height??0)<2 && Math.hypot(person.x-driver.x,person.z-driver.z)<(horn ? 15:3.4)) ||
        (time<excitedUntil && pet===person.id);
      if(queued) {
        const entry=pending[count++];
        if(entry) {
          entry.person=person;
          entry.close=d<35;
          entry.alert=alert;
        } else pending.push({person,close:d<35,alert});
      } else draw(person,d<35,alert);
      // At 25 mph the truck can need almost 20 m to stop in rain.
      // Keep the pedestrian approach visible beyond the front bumper.
      if (d<(walking ? 11:27) && Math.abs((person.height??0)-eye.height)<2) near.push(person);
      if (person.dog) {
        const {x,z}=dogPosition(person,time);
        dogs.push({x,z});
        if (Math.hypot(x-eye.x,z-eye.z)<best) {
          const name=names[person.id%names.length];
          say({x,z,dog:person.id,name: "Dog walker",line:alert ? "Easy, "+name+"!" : "This is "+name+". Friendly, just very nosy.",
            action:"Pet "+name,reply:name+" leans against your leg and wags a little faster."});
        }
      }
    }
    shops.update(eye);
    if(events.riders) {
      actors.cyclists(events.riders,eye,time,events.firstPerson);
      for(const rider of events.riders) if(rider.bike.drop) recipient(rider,appear);
    }
    commuters(eye,time,appear,speaker);
    ferryRiders(eye,time,appear,speaker);
    if(events.alder)alderPassengers(time,appear);
    else if(events.quay)quayPassengers(time,appear);
    else if(events.terminal)terminalPassengers(time,appear);
    if(events.buses) passengers(events.buses,eye,appear,speaker);
    // Street walkers share the player's paving survey. Keep the crossing
    // height over the road markings when there is no slab below the feet.
    function onPaving(person:Resident) {
      if(Math.abs(person.x-eye.x)>86 || Math.abs(person.z-eye.z)>86)return;
      person.height=city.pavingTops.height(person.x,person.z)??person.height;
      appear(person);
    }
    if (eye.height<78) {
      walkers(walks,time,eye,driver,onFoot,time<excitedUntil ? pet:undefined,onPaving,passage);
      pedestrians?.draw(eye,onPaving);
      if(service?.call) crew(service.call,eye,appear,say);
      for (const m of shops.meetings) {
        if (Math.abs(m.x-eye.x)>88 || Math.abs(m.z-eye.z)>88) continue;
        const chat=lineAt(m,time,city.front.rain.value);
        const pair=100003+m.offset*11;
        for (const s of [-1,1]) {
          const x=m.x+s*(m.seated ? .85:.59);
          const speaking=(s<0)===chat.first;
          appear({x,z:m.z,seated:m.seated,coffee:m.seated,id:pair+s,walking:false,speaking,
            facing:s>0 ? Math.PI:0});
          if (speaking) say({x,z:m.z,name:chat.name,line:chat.line,reply:chat.answer,replyName:chat.replyName,action:"Listen in",
            locals:{topic:shopTopics[m.shop.kind],speaker:pair+s,listener:pair-s}});
        }
      }
      for (const shop of city.storefronts) {
        if (shop.kind!==0 || Math.abs(shop.x-eye.x)>90 || Math.abs(shop.z-eye.z)>90) continue;
        const x=shop.x,z=shop.z+shop.side*1.4;
        appear({x,z,id:100+Math.abs(Math.round(x)),barista:true,walking:false,speaking:true,facing:shop.side*Math.PI/2});
        say({x,z:z+shop.side*1.32,name:identity(shop).name,line:timeOfDay()==="Day" ? "Morning! What can I get you?":"Evening! Coffee for the road?",
          action:"Order coffee",reply:"One house roast, fresh off the machine. Enjoy!",cafe:"house"});
      }
      visitors(eye,time,appear,say,chowder);
      festivalGuests(eye,broadcast??setAt(time),time,appear,say);
      if(events.aircraft) flightSchool(eye,time,events.aircraft,appear,say,events.alder);
      salesFloor(eye,time,appear,say);
      parkLife(eye,time,actors,dogs,appear,say,toss);
      cafeLife(eye,time,appear,say);
      if(Math.abs(eye.height)<1.9)reception(eye,time,appear,say,city.salons);
      bookClub(eye,time,appear,say);
      if(match) concourse(eye,time,match,appear,say);
    }
    sightseeing(eye,time,appear,say);
    for (const e of candidates) {
      if(e.show && walking) { encounter=e; break; }
      if (e.ride || e.stadium || e.tower || e.demo || e.fetch || e.lens!==undefined) { encounter=e; break; }
      const dx=e.x-eye.x,dz=e.z-eye.z;
      const d=Math.hypot(dx,dz);
      if(indoors && !e.cafe && d>2.75) continue;
      if (walking && d>2.4 && Math.cos(eye.heading)*dx+Math.sin(eye.heading)*dz>0) continue;
      if (e.dog!==undefined && d>2.8) continue;
      const priority=e.book && walking ? d*.105 : e.aid!==undefined ? d*.18 : e.cafe && walking && d<3.65 ? d*.24 : d;
      if (priority<best) { best=priority; encounter=e; }
    }
    if(onFoot)encounter=shops.offer(eye)??atDirectory(eye)??atPierSeat(eye)??atMarketTable(eye)??atPavilion(eye)??atTrailSeat(eye)??atPineStop(eye)??atOrchardSeat(eye)??atTrailGuide(eye)??atMarina(eye)??atRunwayBench(eye)??atGreen(eye)??atSeaport(eye)??atTerrace(eye)??encounter;
    // Farm porches sit above the sidewalk height range, even on a level pad.
    if(walking)encounter=porchSeat(eye)??encounter;
    const station=onFoot && entry(eye);
    if(onFoot && events.buses) encounter=stopNotice(events.buses,eye)??encounter;
    if(station) encounter={...station,rail:true,name:"River Line / "+station.name,
      line:"Elevated train to "+other(station).name,action:"Take train",reply:""};
    if(onFoot && atClub(eye)) encounter={x:eye.x,z:eye.z,rowing:true,name:club.name,
      line:"Doubles and quads on the river",action:"Watch crews",reply:""};
    if(onFoot && byScope(eye)) encounter={x:eye.x,z:eye.z,spotting:true,
      name:"Port Alder / Runway 36",line:"Live aircraft in the pattern",action:"Follow aircraft",reply:""};
    const port=onFoot && atPort(eye);
    if(port) encounter=sailingNotice(port,time);
    if(remote && Math.hypot(remote.x-eye.x,remote.z-eye.z,remote.height-eye.height)<130) {
      actors.draw({...remote,id:203,shirt:"#27726f"},time,true);
    }
    if(!queued) actors.finish();
    return encounter;
  }
  function blocked(x:number,z:number,radius:number) {
    return near.some(p=>Math.hypot(p.x-x,p.z-z)<radius+.26) ||
      dogs.some(p=>Math.hypot(p.x-x,p.z-z)<radius+.27);
  }
  function greetDog(id:number,seconds:number) { pet=id; excitedUntil=seconds+3; }
  return {update,blocked,dogs,near,greetDog};
}
