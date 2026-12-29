import {pressWheel,type WheelAction} from "./controlWheel";
import type {Dimmer} from "./dimmers";
import {changeLamp} from "./readingLights";
import {toggleCart} from "./galleyCart";
import {changeStandby,type StandbyControl} from "./standby";
import type {Track} from "./flapStations";
import type {DeckPanel} from "./lightBoard";
import {walkCodes,visitRate,canVisit,passenger,walkTerminal,atDoor,type Passenger} from "./arrivals";
import { cityEntry } from "../../city/traffic";
import { audioOutput } from "../../audioOutput";
import { flightClock } from "../flightClock";
import {applyJetSwitch,jetInputs} from "./inputs";
import { flightShortcut } from "../flightKeys";
import type { PilotController } from "../../controls/pilotController";
import { graphicsPaused } from "../../components/graphics";
import {beginTaxiIn,beginTaxiOut,beginLineup} from "./taxiGuide";
import {returnToRunway} from "./recovery";
import {callTug,towing} from "./pushback";
import {advanceJet,beginGoAround,jetFlight,jetFlyover,sticks,type Flyover,type Start} from "./flight";
import {clamp} from "./engines";
import {hangarReadout} from "./hangarReadout";
import {inspection} from "./engine/section";
import {openComputer,type Computer} from "./dispatch";
import {stepRange,type Pilot} from "./ranges";
import {jetScene} from "./scene";
import {jetSound} from "./sound";
import {atWindow,gearCamera,type Seat,type View,type FlapView} from "./views";
import type {Glance} from "../pilotLook";

export function session(refresh:()=>void,controller:PilotController,showComputer:(c:Computer)=>void,showPanel:(key:DeckPanel)=>void){
  const panel=hangarReadout();
  function redraw(){
    // A direct action can show a new value between scheduled samples.
    panel.invalidate();
    refresh();
  }
  let display:ReturnType<typeof jetScene>|undefined;
  let active=false;
  const held=new Set<string>(),c=sticks();
  // A page load has no user gesture for audio. Start silently as in
  // the Skyhawk and reserve audio startup for a pilot action.
  const sim={
    state:jetFlight(cityEntry ? "city":"hangar"),view:(cityEntry ? "Chase":"Exterior") as View,
    passenger:undefined as Passenger|undefined,
    seat:"10F" as Seat,opts:inspection(),flapView:"Wing" as FlapView,flapStation:3 as Track,
    volume:.68,muted:true,audioUnavailable:false,paused:false,rate:1,windEastKt:0,
    editing:false, generation:0, input:{roll:0,pitch:0,yaw:0,rudderHeld:false,brakes:0},
  };
  const gearInspection=()=>sim.state.start==="hangar" && sim.view==="Flaps" && gearCamera(sim.flapView);
  const resetView=()=>{
    if(sim.state.start==="hangar" && !gearInspection())sim.state.gearDown=true;
    display?.set(sim.state,sim.view,sim.seat,sim.opts,sim.flapView,sim.flapStation);
    redraw();
  };
  const output=audioOutput(ctx=>jetSound(ctx,ctx.destination),()=>{
    sim.muted=true;
    sim.audioUnavailable=true;
    redraw();
  });
  function audio(on:boolean){
    if(on){
      if(!sim.volume)sim.volume=.68;
      sim.audioUnavailable=false;
      sim.muted=!output.start();
    }else{
      sim.muted=true;
      output.current?.quiet();
    }
    redraw();
  }
  function view(v:View,seat=sim.seat){
    sim.view=v;sim.seat=seat;resetView();
  }
  function release(){
    held.clear();sim.passenger?.keys.clear();
    sim.input.rudderHeld=false;
    sim.input.roll=sim.input.pitch=sim.input.yaw=sim.input.brakes=0;
  }
  function start(at:Start | Flyover,v:View){
    release();
    sim.generation++;sim.passenger=undefined;
    if(!output.current && !sim.audioUnavailable && at!=="hangar")audio(true);
    sim.state=typeof at==="string" ? jetFlight(at,sim.state) : jetFlyover(at);
    sim.paused=false;sim.rate=1;
    view(v);
  }
  function recover(shortcut:boolean){
    if(sim.passenger || (shortcut && (sim.paused || sim.editing)) || !returnToRunway(sim.state,shortcut))return;
    release();
    sim.generation++;
    sim.rate=1;
    redraw();
  }
  function disembark(){
    if(sim.paused || sim.passenger || !canVisit(sim.state))return;
    release();
    sim.generation++;
    sim.state.cart.out=false;
    sim.passenger=passenger(sim.state);
    sim.rate=1;
    view("Exterior");
  }
  function board(){
    const p=sim.passenger;
    if(!p || sim.paused || p.phase!=="walking" || !atDoor(p))return;
    release();
    p.phase="boarding";
    redraw();
  }
  function manual(){
    sim.rate=1;
    sim.state.auto=false;
  }
  function guide(begin:typeof beginGoAround){
    if(sim.passenger || sim.paused || !begin(sim.state))return false;
    // Keep the same aircraft, clock and camera. Retire any held lever
    // or yoke contacts before handing the controls back to guidance.
    release();
    sim.generation++;
    sim.rate=1;
    redraw();
    return true;
  }
  const goAround=()=>guide(beginGoAround);
  const taxiIn=()=>guide(beginTaxiIn);
  const taxiOut=()=>guide(beginTaxiOut);
  const lineUp=()=>guide(beginLineup);
  const lineUpEast=()=>guide(s=>beginLineup(s,true));
  function requestTug(){
    if(sim.passenger || sim.paused || !callTug(sim.state))return false;
    release();
    sim.generation++;
    sim.rate=1;
    // The tow pin is hidden by the glare shield and the chase view.
    // Frame the connection as on a cold start, keeping the live aircraft.
    view("Exterior");
    return true;
  }
  function takeControls(){
    if(sim.paused || sim.state.failed || !sim.state.auto)return;
    manual();
    // Keep the selected instrument and pilot's eye through the handoff.
    // Cabin, exterior and other inspection views still return to the runway.
    const focus=sim.view==="Pilot" && display?.lens.preset();
    if(sim.view==="Nose" || focus==="yoke" || focus==="yokeRight" || focus==="standby" || focus==="pfd" || focus==="pfdRight" || focus==="nd" || focus==="ndRight")redraw();
    else view("Pilot");
  }
  function power(lever:number){
    if(sim.passenger || sim.paused || sim.state.failed || towing(sim.state))return;
    manual();
    controller.takePower();
    sim.state.reverse=false;
    sim.state.throttle=clamp(lever);
    redraw();
  }
  function mapSeat():Pilot|undefined{
    if(sim.view!=="Pilot")return;
    const preset=display?.lens.preset();
    if(preset==="nd" || preset==="ndRight")return preset==="nd" ? 0:1;
  }
  function stepMap(seat:Pilot,delta:-1|1){
    if(sim.paused || sim.editing || sim.passenger || sim.state.failed)return;
    stepRange(sim.state,seat,delta);
    redraw();
  }
  const standbyFocused=()=>sim.view==="Pilot" && display?.lens.preset()==="standby";
  function operateStandby(key:StandbyControl){
    if(sim.paused || sim.editing || sim.passenger || sim.state.failed)return;
    changeStandby(sim.state,key);
    redraw();
  }
  function readComputer(seat:Pilot=0){
    if(!sim.passenger && !sim.state.failed)showComputer(openComputer(sim.state,seat));
  }
  function openDimmer(key:Dimmer){
    if(sim.view==="Pilot" && !sim.editing && !sim.passenger && !sim.state.failed)showPanel(key);
  }
  function lamp(column?:number){
    if(sim.view!=="Cabin" || sim.paused || sim.editing || sim.passenger)return;
    if(changeLamp(sim.state,sim.seat,column))redraw();
  }
  function press(seat:Pilot,key:WheelAction){
    const s=sim.state;
    if(sim.paused || sim.editing || s.failed || sim.passenger)return;
    if(key==="down" || key==="up")return toggle(key==="down" ? "BracketLeft":"BracketRight",seat===1);
    pressWheel(s,seat,key);
    if(key==="disconnect")manual();
    redraw();
  }
  function toggle(code:string,back=false){
    const s=sim.state;
    if(s.failed || (sim.passenger && code!=="Space"))return;
    if((code==="Comma" || code==="Period") && standbyFocused())
      return operateStandby(code==="Comma" ? "decrease":"increase");
    if(code==="Comma" || code==="Period")return stepMap(back ? 1:0,code==="Period" ? 1:-1);
    if(code==="KeyL"){
      if(sim.view==="Pilot")return openDimmer(back ? "rightMain":"main");
      if(!back)return lamp();
      if(!sim.paused && !sim.editing && sim.view==="Cabin" && atWindow(sim.seat)){
        display?.lens.glance(cabinFocus()==="reading" ? "rear":"reading");
        redraw();
      }
      return;
    }
    if(code==="KeyM"){
      if(!sim.paused && !sim.editing && sim.view==="Cabin"){
        if(sim.seat==="Galley"){
          if(toggleCart(s))redraw();
        }else display?.seatback();
      }
      return;
    }
    if(code==="KeyU")return readComputer(back ? 1:0);
    if(code==="KeyJ"){
      if(sim.paused)return;
      const seat=back ? 1:0;
      s.fd.on[seat]=!s.fd.on[seat];
      redraw();
      return;
    }
    if(code==="KeyY"){
      if(sim.paused || sim.editing)return;
      if(sim.view!=="Pilot")view("Pilot");
      display?.lens.inspectWheel(back ? 1:0);
      redraw();
      return;
    }
    if(code==="KeyN" || code==="KeyI" || code==="KeyK"){
      if(sim.paused || sim.editing)return;
      if(sim.view!=="Pilot")view("Pilot");
      const focus=code==="KeyK" ? "standby":code==="KeyI" ? back ? "pfdRight":"pfd":back ? "ndRight":"nd";
      display?.lens.glance(display.lens.preset()===focus ? "panel":focus);
      return;
    }
    if(code==="KeyP"){
      if(s.start==="hangar" || sim.paused)return;
      s.flightPathVector=!s.flightPathVector;
      redraw();
      return;
    }
    if(code==="KeyO"){goAround();return;}
    if(code==="KeyG" && gearInspection()){
      s.gearDown=!s.gearDown;
      redraw();
      return;
    }
    if(code==="Space"){
      sim.paused=!sim.paused;release();
    }else{
      if((code==="BracketLeft" || code==="BracketRight") && display?.lens.wheelSeat()===1)back=true;
      if(sim.paused || !applyJetSwitch(s,code,back))return;
      // A passenger who takes over needs the runway in view. Leave
      // exterior and pilot camera choices alone. Validate the switch first.
      if(s.auto && sim.view==="Cabin")return takeControls();
      manual();
    }
    redraw();
  }
  function mount(host:HTMLElement){
    const scene=jetScene(host,(key,right)=>{if(!sim.editing)toggle(key,right);},stepMap,readComputer,operateStandby,lamp,openDimmer,press);
    const unsubscribe=controller.subscribe(()=>{
      if(controller.read()!=="active") release();
    });
    display=scene;
    resetView();
    const events=new AbortController(),options={signal:events.signal};
    const keys=["KeyA","KeyD","KeyQ","KeyE","KeyW","KeyS","KeyX","ShiftLeft","ShiftRight",
      "ArrowUp","ArrowDown","ArrowLeft","ArrowRight"];
    const actions=["KeyB","KeyV","KeyG","KeyF","KeyZ","BracketLeft","BracketRight","Digit1","Digit2","KeyO","KeyP","KeyN","KeyU","KeyJ","KeyI","KeyK","KeyY","KeyM","KeyL","Comma","Period","Space"];
    window.addEventListener("keydown",e=>{
      if(!keys.includes(e.code) && !actions.includes(e.code))return;
      if(clock.away() || graphicsPaused() || !flightShortcut(e) || document.querySelector("dialog[open]"))return;
      if(e.code==="Space" && sim.state.start==="hangar")return;
      e.preventDefault();
      if(e.repeat || sim.state.failed || (sim.paused && e.code!=="Space"))return;
      if(sim.passenger && e.code!=="Space"){
        if(walkCodes[e.code] && sim.passenger.phase==="walking")sim.passenger.keys.press(e.code,walkCodes[e.code]);
        return;
      }
      if(keys.includes(e.code))held.add(e.code);
      else toggle(e.code,e.shiftKey);
    },options);
    window.addEventListener("keyup",e=>{
      if(held.delete(e.code) && sim.state.start==="hangar" && wheelSeat()!==undefined)redraw();
      sim.passenger?.keys.release(e.code);
    },options);
    const interrupt=()=>{
      release();
      output.current?.quiet();
      active=false;
    };
    document.addEventListener("webglcontextlost",interrupt,{...options,capture:true});
    let hud=0,raf=0,focused:Pilot|"yoke"|"yokeRight"|"standby"|"rear"|"seatback"|"reading"|undefined;
    const clock=flightClock(.125,interrupt);
    function step(now:number){
      raf=requestAnimationFrame(step);
      const dt=clock.tick(now);
      const s=sim.state;
      if(dt===undefined || graphicsPaused() || !scene.prepare(s.start!=="hangar"))return;
      const inspect=sim.view==="Engine";
      // Physics or the terrain check can end the flight during this frame.
      // Draw the final position once before treating the view as stationary.
      const finished=!!s.failed;
      const running=!sim.paused && !sim.editing && !finished;
      if(running){
        const person=sim.passenger;
        const pad=person || s.auto || s.start==="hangar" ? undefined : controller.flight();
        if(pad) {
          sim.input.pitch=pad.pitch;
          sim.input.roll=pad.roll;
          sim.input.yaw=pad.yaw;
          sim.input.brakes=pad.brake;
          if(pad.park)toggle("KeyB");
          if(pad.trim)toggle(pad.trim>0 ? "BracketRight":"BracketLeft");
          if(pad.flaps)toggle("KeyF",pad.flaps<0);
        }
        jetInputs(c,sim.input,held,pad?.lever);
        if(s.auto && (c.pitch || c.roll || c.yaw || c.throttle || c.brakes))manual();
        const animation=!inspect ? 1:sim.opts.paused ? 0:sim.opts.slow ? .008:1;
        const guided=s.auto;
        const elapsed=dt*(person ? visitRate(person):sim.rate);
        advanceJet(s,c,elapsed,scene.grip,animation,sim.windEastKt,dt);
        if(person){
          walkTerminal(person,s,elapsed,controller.poll(),scene.grip);
          if(person.phase==="boarding" && !person.extension){
            sim.passenger=undefined;
            sim.generation++;
            release();
            view("Exterior");
          }
        }
        if(guided && (!s.auto || s.leg==="Hold short" || s.leg==="Arrived"))sim.rate=1;
      }
      scene.draw(s,sim.opts,running || sim.editing ? now : undefined,sim.editing,sim.paused || finished,sim.passenger);
      if(!finished && s.failed){
        release();
        sim.paused=false;
        redraw();
        hud=now;
      }
      const play=!sim.muted && running && !s.failed;
      if(play)output.current?.update(s,scene.lens.eye,scene.lens.sound,sim.volume,scene.rainAtJet(s),sim.passenger,scene.motors);
      else if(active)output.current?.quiet();
      active=play;
      if(running && now-hud>86){
        const seat=wheelSeat();
        const next=seat!==undefined ? seat ? "yokeRight":"yoke":cabinFocus()??(standbyFocused() ? "standby":mapSeat());
        if(sim.passenger || panel.changed(s) || focused!==next || (seat!==undefined && held.size))refresh();
        focused=next;
        hud=now;
      }
    }
    raf=requestAnimationFrame(step);
    return ()=>{
      unsubscribe();
      cancelAnimationFrame(raf);events.abort();clock.dispose();release();output.dispose();scene.dispose();
      display=undefined;
    };
  }
  // Read touch updates between physics frames without changing either source.
  const command=()=>held.size ? jetInputs(sticks(),sim.input,held):sim.input;
  const cabinFocus=()=>sim.view==="Cabin" && sim.seat!=="Aisle" ? display?.lens.cabinFocus():undefined;
  const wheelSeat=()=>sim.view==="Pilot" ? display?.lens.wheelSeat():undefined;
  return Object.assign(sim,{mount,wheelSeat,cabinFocus,lamp,command,mapSeat,stepMap,standbyFocused,operateStandby,readComputer,inspectComputer:(c?:Computer)=>display?.inspectComputer(c),
    inspectPanel:(next?:DeckPanel)=>display?.inspectPanel(next),rain:()=>display?.rainAtJet(sim.state)??0,
    assistFlare:(enable:boolean)=>{c.flareAssist=enable;},viewAs:view,resetView,glance(g:Glance){
      if(g==="yoke" && display?.lens.wheelSeat()===0)g="yokeRight";
      display?.lens.glance(g);
      if(sim.view==="Cabin" || sim.view==="Pilot")redraw();
    },
    forwardView:()=>sim.view==="Chase" || ((sim.view==="Pilot" || sim.view==="Nose") && display?.lens.forwardView()),
    disembark,board,start,recover,power,takeControls,requestTug,taxiIn,taxiOut,lineUp,lineUpEast,goAround,toggle,release,audio,redraw});
}
export type Session=ReturnType<typeof session>;
