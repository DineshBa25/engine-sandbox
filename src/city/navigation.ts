import { airfieldJunction, assignedTrack, bayOffsetAt, bayProgress, lanes, orchardJunction, reverseLane, ridgeJunction, turnSign, usesBay, type Junction, type Lane } from "./junctions";
import { drivewayHalf, forecourt, station as fuelStation, stationBlock, stationExits } from "./fuel";
import { airfieldParking, halfRoad, orchardParking, soundPier, terminalGate, type Point, type Pose } from "./plan";
import { approachMetres, gateExit, guideToBay, onVisitorDrive, toAirfield } from "./aviation/visitorDrive";
import { ranks, routesFrom } from "./taxi/routes";
import { railStops } from "./rail/line";
import { club } from "./harbor/course";
import { shopParking, returnParking } from "./books/plan";
import { roadName } from "./streetNames";
import { parkingAt } from "./architecture/trail";
import { course, edge, gateway, stops, trailStart } from "./highlands/route";
import { highwayOffset, passTurn } from "./highlands/highway";
import {garageStops,terraceStops} from "./parking/sites";
import {arrivals} from "./parking/hotels";
import {southport,viaOrchard} from "./orchardRoute";
import {atVisitorCurb,curbPath} from "./visitorGuide";
import {visitorRows} from "./architecture/pineLayout";

export type Driver=Pick<Pose,"x"|"z"|"heading"> & {
  speed?:number; body?:{length:number;width:number;offset:number};
};
export type Guidance={
  destination:string; points:Point[]; metres:number;
  instruction:"Turn left"|"Turn right"|"Turn around"|"Continue"|"Arrive"|"Arrived"|"Rejoin road"|
    "Park right"|"Park left"|"Stop here"|"Pull forward"|"Back up"|"Straighten";
  next:number; street?:string; stage?:number;
};
const distance=(a:Point,b:Point)=>Math.hypot(b.x-a.x,b.z-a.z);
const onLane=(lane:Lane,d:number,offset=lane.offset)=>({
  x:lane.from.x+lane.dx*d-lane.dz*offset,
  z:lane.from.z+lane.dz*d+lane.dx*offset,
});
const along=(lane:Lane,p:Point)=>Math.max(0,Math.min(lane.length,
  (p.x-lane.from.x)*lane.dx+(p.z-lane.from.z)*lane.dz));
function nearestTrack(lane:Lane,p:Point){
  if(!lane.outer)return lane.offset;
  const offset=(p.z-lane.from.z)*lane.dx-(p.x-lane.from.x)*lane.dz;
  return offset>(lane.offset+lane.outer)/2 ? lane.outer:lane.offset;
}

// Match position AND bearing, especially while cutting across an intersection.
// Bias the planned next lane just enough to avoid oscillating during a turn.
function match(p:Driver,route:Lane[]) {
  const vx=-Math.cos(p.heading),vz=-Math.sin(p.heading);
  let score=Infinity,matched=lanes[0];
  for(const lane of lanes) {
    const d=along(lane,p);
    const cost=distance(p,onLane(lane,d,nearestTrack(lane,p)))+9*(1-vx*lane.dx-vz*lane.dz)
      -(lane===route[1] ? 1.5:0);
    if(cost<score) {score=cost;matched=lane;}
  }
  return matched;
}

type Endpoint=(lane:Lane)=>Point;
function plan(start:Lane,d:number,target:Endpoint,goal:Lane|Junction) {
  // Either side of the destination block works. Never instruct drivers to
  // make a U-turn mid-block if they overshoot the destination.
  // A gate faces the junction itself. Any incoming road can reach it.
  const ends="exits" in goal ? goal.exits.map(reverseLane):[goal,reverseLane(goal)];
  if(ends.includes(start) && d<=along(start,target(start)))return [start];
  const route=routesFrom(start,new Set());
  const options=ends.map(route).filter((path):path is Lane[]=>!!path);
  return options.sort((a,b)=>routeCost(a,target)-routeCost(b,target))[0];
}

function routeCost(path:Lane[],target:Endpoint) {
  return path.reduce((sum,lane,i)=>sum+(i===path.length-1 ? along(lane,target(lane)):lane.length)+
    (i && turnSign(path[i-1],lane) ? 22:0),0);
}

// The highway joins the street graph at Westview. The map's uphill
// destination is on the other side of the median, past this junction.
const inbound=ridgeJunction.exits.find(lane=>lane.dz===-1)!;
const westview={...onLane(inbound,0),heading:Math.PI/2};
function highwayPath(from:number,to:number) {
  const path=course(from,to);
  const side=from<to ? -1:1;
  // Follow each painted lane around the island. Ease to a single path
  // over the last section where the pavement meets Forest Road 8.
  for(const point of path)if(point.z<trailStart) {
    point.x+=side*highwayOffset(point.z)*Math.min(1,(trailStart-point.z)/12);
  }
  return path;
}
function downhill(p:Driver,street:Guidance):Guidance{
  const path:Point[]=[p];
  for(const point of highwayPath(p.z,westview.z))if(point.z!==p.z && point.z!==westview.z)path.push(point);
  let length=0;
  for(let i=0;i<path.length;i++)length+=distance(path[i],path[i+1]??westview);
  const extra=Math.round(length);
  return {...street,points:path.concat(street.points),metres:street.metres+extra,next:street.next+extra};
}

// City-bound drivers already climbing the highway need the marked turn
// before the first street instruction. Never draw a shortcut through the
// double yellow or the hatched island.
const passExit={x:ridgeJunction.x+passTurn.radius,z:passTurn.z,heading:Math.PI/2};
function viaPass(p:Driver,descent:Guidance):Guidance {
  const path:Point[]=[p];
  const dz=p.z-passTurn.z;
  if(dz<0)path.push(...highwayPath(p.z,passTurn.z).slice(1));
  let remaining=0;
  for(let i=1;i<path.length;i++)remaining+=distance(path[i-1],path[i]);
  const angle=dz>0 ? Math.atan2(dz,ridgeJunction.x-p.x):0;
  for(let i=1;i<12;i++) {
    const a=angle+(Math.PI-angle)*i/12;
    path.push({x:ridgeJunction.x-passTurn.radius*Math.cos(a),z:passTurn.z+passTurn.radius*Math.sin(a)});
  }
  return {...descent,points:path.concat(descent.points),next:Math.round(remaining),
    metres:descent.metres+Math.round(remaining+(Math.PI-angle)*passTurn.radius),
    instruction:"Turn around",street:"Cedar Pass"};
}

export function directions(name:string,stop?:Driver & {name:string}) {
  const farm=name===southport.name;
  return viaOrchard(networkDirections(name,farm ? southport:stop),farm);
}

function networkDirections(name:string,stop?:Driver & {name:string},through=false) {
  const garage=garageStops.find(d=>d.name===name)??terraceStops.find(d=>d.name===name)??arrivals.find(d=>d.name===name);
  const target=garage && garage.z>=edge ? garage:stops.find(d=>d.name===name);
  const city=streetDirections(target ? gateway.name:name,target ? gateway:garage??stop,through);
  const {state}=city;
  if(target) state.destination=name;
  let last:Driver|undefined;
  let returnLeg:Guidance|undefined;
  let passLeg:Guidance|undefined;
  function update(p:Driver) {
    if(last && distance(p,last)<.65 && Math.abs(last.heading-p.heading)<.13 &&
      !city.atCurb) return;
    last={...p};
    if(!target){
      const approach=p.z>westview.z && Math.abs(p.x-ridgeJunction.x)<halfRoad && Math.sin(p.heading)>.6;
      if(p.z<edge && !approach)return city.update(p);
      // Preserve the street distance and the first turn. Copy the
      // result once so successive fixes cannot accumulate distance.
      if(!returnLeg){
        city.update(westview);
        returnLeg={...state};
      }
      const climbing=p.z>=edge && p.z<=passTurn.z && Math.sin(p.heading)<-.5;
      const rounding=p.z>passTurn.z && p.z<=passTurn.z+passTurn.radius+2 &&
        Math.abs(p.x-ridgeJunction.x)<=passTurn.radius+2 &&
        (Math.cos(p.heading)<-.2 || p.x<ridgeJunction.x && Math.sin(p.heading)<-.5);
      if(climbing || rounding) {
        passLeg??=downhill(passExit,returnLeg);
        Object.assign(state,viaPass(p,passLeg));
      } else Object.assign(state,downhill(p,returnLeg));
      return;
    }
    const uphill=p.z>gateway.z-6 && Math.abs(p.x-gateway.x)<35 || p.z>=edge;
    if(!uphill && target.z<edge)return city.update(p);
    const goal=target;
    if(distance(p,goal)<(goal.name==="Glasshouse" ? 6:12)) {
      state.instruction="Arrived";
      state.points=[];
      state.metres=state.next=0;
      state.street=undefined;
      return;
    }
    const path=highwayPath(uphill ? p.z:gateway.z,goal.z);
    let length=0;
    for(let i=1;i<path.length;i++) length+=distance(path[i-1],path[i]);
    if(!uphill) {
      city.update(p);
      state.points.push(...path,goal);
      state.metres+=Math.round(length);
      if(state.instruction==="Arrive" || state.instruction==="Arrived") {
        state.instruction="Continue";
        state.street=gateway.name;
      }
      return;
    }
    state.points=[p,...path,goal];
    const drive=goal.name==="Glasshouse" || goal===garage;
    const gap=distance(path[path.length-1],goal);
    state.metres=Math.round(length+gap);
    state.next=Math.round(length);
    state.street=drive ? "Glasshouse drive":p.z>=trailStart ? "Cedar Pass":gateway.name;
    state.instruction=drive && length<180 ? (goal.z>=p.z ? "Turn left":"Turn right"):"Continue";
    if(length<8) {
      state.points=[p,goal];
      state.instruction="Arrive";
      state.metres=state.next=Math.round(distance(p,goal));
    }
  }
  return {state,update};
}

function onForecourt(p:Point) {
  return Math.abs(p.x-fuelStation.x)<stationBlock.length/2 && Math.abs(p.z-fuelStation.z)<16;
}

// Start with the driveway the car is facing. Compare the two legal
// directions on that street, counting only the portion past the exit.
function stationRoute(side:number,goal:Lane|Junction,target:Endpoint) {
  const gate=stationExits.find(e=>e.side===side)!;
  const choices=lanes.filter(l=>l.dz && l.from.x===gate.x &&
    (gate.z-l.from.z)*l.dz>0 && (gate.z-l.to.z)*l.dz<0);
  const options=choices.map(lane=>{
    const d=along(lane,gate);
    const path=plan(lane,d,target,goal);
    const turn=onLane(lane,d);
    return {side,turn,path,cost:routeCost(path,target)-d+Math.abs(turn.x-fuelStation.x)};
  });
  return options.sort((a,b)=>a.cost-b.cost)[0];
}

function streetDirections(name:string,stop:Driver & {name:string}|undefined,through:boolean) {
  // The taxi rank on Airport Road and the public visitor bays are
  // different destinations. Route cars through the vehicle gate.
  const airport=name===airfieldParking.name;
  const fuel=name===fuelStation.name;
  const station=stop??[...railStops,club,{...forecourt,x:stationExits[1].x,heading:-Math.PI/2},soundPier,orchardParking,shopParking,returnParking,parkingAt(0)].find(s=>s.name===name);
  const goal=airport ? {...terminalGate,name,lane:airfieldJunction}:
    station ? {...station,lane:match(station,[])}:ranks.find(r=>r.name===name)!;
  const destination=goal.name;
  const rows=stop || (through && name==="Pine Hills") ? []:visitorRows.filter(v=>v.name===name);
  const park=rows.length>0;
  const target:Endpoint=lane=>park ? rows.find(v=>v.lane===lane)!.stalls[0]:goal;
  // South Inlet is the walking stop. Accept either travel lane alongside
  // the parking bay so drivers can arrive from both ends of Marina Way.
  const arrivalRadius=station===orchardParking ? halfRoad+1:station ? 3:18;
  const state:Guidance={destination,points:[],metres:0,instruction:"Continue",next:0};
  let route:Lane[]=[];
  let exit:ReturnType<typeof stationRoute>|undefined;
  let leaving:ReturnType<typeof gateExit>|undefined;
  let atCurb=false;
  function update(p:Driver) {
    state.street=undefined;
    const drive=onVisitorDrive(p);
    if(airport && drive){
      atCurb=true;
      guideToBay(p,state);
      return;
    }
    if(drive){
      // Choose the first public lane once. Matching the car's heading
      // while backing out would send it through the hangar or along a fence.
      if(!leaving){
        const options=airfieldJunction.exits.map(lane=>plan(lane,0,target,goal.lane));
        route=options.sort((a,b)=>routeCost(a,target)-routeCost(b,target))[0];
        leaving=gateExit(p);
      }
      exit=undefined;
    }else leaving=undefined;
    // Route to the actual curb cut, then onto the forecourt. Off-road
    // matching would otherwise send a driver at a pump back to the grid.
    const inside=fuel && onForecourt(p);
    if(inside || (!airport && !park && !fuel && distance(goal,p)<arrivalRadius)) {
      state.instruction="Arrived";
      state.metres=state.next=0;
      state.points=[];
      return;
    }
    // The closest road at a dispenser is Willow St, behind the pumps
    // and a continuous curb. Keep the exit cue across the sidewalk and
    // the near traffic lane until the driver has turned onto the street.
    if(!fuel && onForecourt(p)) {
      const side=Math.cos(p.heading)>0 ? -1:1;
      if(!exit || exit.side!==side && Math.abs(Math.cos(p.heading))>.5) {
        exit=stationRoute(side,goal.lane,target);
        route=exit.path;
      }
    } else if(exit && (Math.abs(p.z-fuelStation.z)>drivewayHalf+2 ||
        Math.abs(Math.sin(p.heading))>.9 || (p.x-exit.turn.x)*exit.side>1)) {
      exit=undefined;
    }
    const road=leaving || exit ? route[0]:match(p,route);
    const row=park && rows.find(v=>v.lane===road);
    atCurb=!!row && atVisitorCurb(p,row,state,through);
    if(atCurb)return;
    // Across the curb let the cue follow the car into the lane, even
    // as the driver starts to turn before reaching the lane centre.
    const turning=exit && (p.z-exit.turn.z)*road.dz>0 &&
      (p.x-fuelStation.x)*exit.side>=stationBlock.length/2;
    const origin=leaving ? onLane(road,0):exit && turning ? {x:exit.turn.x,z:p.z}:exit?.turn??p;
    const d=along(road,origin);
    // Keep the cue on the near edge of the inbound pump lane through
    // the turn. Small overshoots are still inside the curb cut.
    const east=Math.sin(p.heading)>0;
    const ahead=(p.z-forecourt.z)*(east ? 1:-1);
    if(fuel && Math.abs(p.x-goal.x)<12 && ahead>=-5 && ahead<18) {
      const entered=Math.abs(Math.sin(p.heading))<.5;
      const turn={x:p.x,z:forecourt.z};
      state.points=entered ? [p,forecourt]:[p,turn,forecourt];
      state.instruction=entered ? "Arrive":east ? "Turn left":"Turn right";
      state.street=entered ? undefined:forecourt.name;
      state.metres=Math.round(entered ? distance(p,forecourt):Math.max(0,ahead)+distance(turn,forecourt));
      state.next=entered ? state.metres:Math.round(Math.max(0,ahead));
      return;
    }
    if(road===route[1]) route.shift();
    if(road!==route[0] || (route.length===1 && d>along(road,target(road)))) route=plan(road,d,target,goal.lane);
    const end=route[route.length-1];
    const finish=target(end);
    const bay=route[1] && usesBay(road,route[1]);
    const snapped=onLane(road,d,bay ? bayOffsetAt(road,bayProgress(road,d)):nearestTrack(road,origin));
    const gap=distance(snapped,origin);
    state.points=[snapped];
    if(road.outer && route[1]){
      const track=assignedTrack(road,route[1]);
      if(track!==undefined && road.length-d>22)state.points.push(onLane(road,road.length-18,track));
    }
    if(bay) for(let i=0;i<=4;i++) {
      const u=road.length-road.leftBay!.entry+road.leftBay!.taper*i/4;
      if(u>d)state.points.push(onLane(road,u,bayOffsetAt(road,i/4)));
    }
    state.points.push(...route.slice(1).map(l=>l.from));
    if(park)state.points.push(...curbPath(end,finish));
    else state.points.push(onLane(end,along(end,finish)));
    if(fuel)state.points.push(forecourt);
    if(airport)state.points.push(...toAirfield);
    state.instruction="Arrive";
    let metres=0;
    for(const [i,lane] of route.entries()) {
      const next=route[i+1];
      metres+=(next ? lane.length:along(lane,finish))-(i ? 0:d);
      if(!next) break;
      // From either direction on Southport, continue onto the farm
      // entrance across the junction from the final public lane.
      const rural=station===southport && next.from===orchardJunction && i===route.length-2;
      const turn=rural ? -lane.dz:turnSign(lane,next);
      if(turn && state.instruction==="Arrive") {
        state.street=rural ? "Orchard Walk":roadName(next);
        state.next=Math.round(metres);
        state.instruction=turn>0 ? "Turn right":"Turn left";
      }
    }
    const driveway=airport ? approachMetres:fuel ? distance(onLane(end,along(end,goal)),forecourt):0;
    state.metres=Math.round(metres+gap+driveway);
    if(state.instruction==="Arrive") {
      // Library Street is the final public road. Give the driver the
      // driveway turn as soon as it is the next manoeuvre.
      if(airport){
        state.instruction=end.dx>0 ? "Turn right":end.dx<0 ? "Turn left":"Continue";
        state.street="Visitor bays";
        state.next=Math.round(metres);
      }else if(fuel) {
        state.instruction=end.dz>0 ? "Turn right":"Turn left";
        state.street=forecourt.name;
        state.next=Math.round(metres+gap);
      }else{
        if(park)state.instruction="Park right";
        state.next=state.metres;
      }
    }
    if(leaving)leaving(p,state,road.dx);
    else if(exit) {
      const {side}=exit;
      // Hold the current pump aisle until the last bollard is clear.
      // The open apron then leads to the outbound half of the driveway.
      const clear=fuelStation.x+side*13;
      const line=fuelStation.x+side*32;
      const approach:Point[]=[{x:p.x,z:p.z}];
      if(Math.abs(p.z-origin.z)>.1) {
        if((clear-p.x)*side>0)approach.push({x:clear,z:p.z});
        if((line-p.x)*side>0)approach.push({x:line,z:origin.z});
      }
      let length=0;
      for(let i=0;i<approach.length;i++)length+=distance(approach[i],approach[i+1]??origin);
      state.points.unshift(...approach);
      state.next=Math.round(length);
      state.metres+=state.next;
      state.street=roadName(road);
      state.instruction=side*road.dz>0 ? "Turn right":"Turn left";
    }else if(gap>12) {
      state.points.unshift({x:p.x,z:p.z});
      state.instruction="Rejoin road";
      state.street=roadName(road);
      state.next=Math.round(gap);
    }
  }
  return {state,update,get atCurb(){return atCurb;}};
}
// The map, dash screen and standalone destinations share one lane planner.
// Intermediate arrivals advance the trip without pausing or moving the car.
export const scenicStops=["Pine Hills","Crown Center",fuelStation.name,"Harbor Pier",gateway.name];
export function harborDrive() {
  let index=0;
  const nextLeg=()=>viaOrchard(networkDirections(scenicStops[index],undefined,true),false);
  let leg=nextLeg();
  const state:Guidance={...leg.state,stage:1};

  function update(p:Driver) {
    if(state.instruction==="Arrived")return;
    leg.update(p);
    if(leg.state.instruction==="Arrived" && index<scenicStops.length-1) {
      index++;
      leg=nextLeg();
      state.destination=leg.state.destination;
      state.stage=index+1;
      leg.update(p);
    }
    Object.assign(state,leg.state);
  }
  return {state,update};
}

export const metric=(m:number)=>m>=1000 ? (m/1000).toFixed(1)+" km" : m+" m";
