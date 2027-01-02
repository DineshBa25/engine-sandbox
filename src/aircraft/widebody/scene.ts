import {audioOutput} from "../../audioOutput";
import {explore,visitRate,type WalkAxes} from "../jet/arrivals";
import {indoors} from "../jet/pier";
import {passengerView} from "../jet/passengerView";
import {tireGrip} from "../../city/weather/conditions";
import {widebodySound} from "./sound";
import {knot} from "./wind";
import * as T from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {studioEnvironment} from "../../components/studioEnvironment";
import {graphicsPaused} from "../../components/graphics";
import {createCityEntry,waitForCityFiles} from "../../city/entry";
import type {FlightCity} from "../flightCity";
import {coast} from "../../city/aviation/gannet";
import {soundWater} from "../../city/aviation/soundWater";
import {lighting,skyDome} from "../../city/lighting";
import {timeOfDay} from "../../city/timeOfDay";
import {obstacles} from "../../city/plan";
import {sceneResolution} from "../../city/resolution";
import {rainfall} from "../../city/weather/rain";
import {bayPoint} from "../gannet";
import {towModel} from "../jet/tractor";
import {tractorPose} from "./alderTaxi";
import {widebody} from "./airframe";
import {exteriorViews} from "./externalCameras";
import {signalLights} from "./signals";
import {tireShadows} from "./contact";
import {runwayBeams} from "./forwardLights";
import {tireMist} from "./tireMist";
import {tireTracks} from "./tireTracks";
import {condensation} from "./condensation";
import {b3,bodyGear,noseGear} from "./dimensions";
import {gearMotion} from "./landingGear";
import {Circuit} from "./circuit";
import {courseU} from "./circuitPath";
import {deckViews,flightDeck,interiorPose,type DeckView} from "./deck";
import {cabin,cabinViews,type CabinView} from "./cabin";
import {dockingBoard} from "./docking";
import {pivot} from "./taxiPath";
import {exteriorEye} from "./clearance";
import {Flyby} from "./flyby";
import type {EngineEar} from "./engineSound";
import {driveStation,flapHinge,section as wingSection,skin,WingBend} from "./wingPlan";

const [driveX,driveY]=skin(wingSection(-driveStation),flapHinge,-1,0);
const views={
  ...exteriorViews,
  Front:[-56,9.4,-5.4,-32,5.96,0,34],
  Nose:[-36,6.6,0,-117,2,0,56],
  Orbit:[-23,17,-95,-3,6,0,32],
  Bridges:[-10,22,40,-22,5,9,34],
  // Keep both nacelles and the wingtip fence in view through rotation.
  Engines:[-32,5,-26,-8,4.3,-19.6,44],
  Intake:[-22.55,3.74,-16.52,-12.58,2.79,-14.8,39],
  // The plug ends 4 m aft of the aim point. A 6.81 m orbit needs a
  // horizontal half angle above 36 degrees even on a portrait phone.
  Reverse:[-7.28,3.69,-21.02,-10.05,3.21,-14.8,50],
  Gear:[12,-8,-14,1.5,1.84,-1,40],
  "Gear bay":[6.26,-1.38,-3.09,3.7,.53,-2.63,52],
  Bogie:[4.72,1.37,-10.2,1.87,.57,-2.63,36],
  "Nose gear":[-35.4,-2.45,-7.5,-30.7,.62,0,40],
  // Look down the slot from behind the moving lip, between engines 3 and 4.
  Slats:[-1.59,10.96,-17.06,-2.05,6.34,-20.49,39],
  Controls:[30.75,24.9,-15.15,6.4,3.55,-21,48.7],
  Spoilers:[10.27,8.06,-8.8,3.64,6.58,-16.4,33],
  "Flap tracks":[9.32,9.19,-9.6,6.62,5.24,-15.75,27],
  "Flap drive":[driveX-pivot+.154,driveY-.74,driveStation+2.23,driveX-pivot+.14,driveY-.542,driveStation,59],
  Ailerons:[22.75,13.87,-30.4,11.2,6.08,-32.96,45],
  Elevators:[42.92,14.77,-17.45,31.23,9.25,-8.63,36],
  APU:[40.96,11.87,-6.24,35,9.01,-.5,37],
  Tail:[55,18,-18,30,15.3,0,55],
  Chase:[102,26,-16,0,6.5,0,32],
  Wing:[-17.35,8.45,-4.18,1.7,3.15,-24,52],
  Bay:[6,55,146,0,6,0,33],
  Strait:[94,72,-133,-48,-67,104,43],
  Harbour:[-12,25,136,-2,4,0,32],
};
// Stand well ahead of the nose after the tug clears. All four fans
// are visible while the inboard pair starts, including engine 2.
// The pier occupies this position on arrival at B3.
const starting=[-77,4.45,0,-12,3.3,0,29.5];
type Preset=keyof typeof views|DeckView|CabinView|"Flyby";
function interior(target:Preset):target is DeckView|CabinView{return target!=="Flyby" && !(target in views);}
function mounted(target:Preset){
  return target==="Wing" || target==="Nose" || target in exteriorViews;
}
function passenger(target:Preset):target is CabinView{return target==="Main deck" || target==="Upper deck" || target==="Wing seat";}
export type Camera=Preset|"Tour";
function guided(s:Circuit,rate:number):Preset{
  if(s.pilot)return "Cockpit";
  if(s.towing18)return s.phase==="start" ? "Engines":s.phase==="push" || s.phase==="hold" ? "Tail cam":"Front";
  const phase=s.guide?.leg??s.phase;
  // Keep one continuous shot on accelerated playback. A chosen
  // inspection, cockpit or window camera always stays with its user.
  if(s.check.axis){
    if(rate>1)return "Controls";
    return s.check.axis==="pitch" ? "Elevators":s.check.axis==="roll" ? "Controls":"Tail";
  }
  if(phase==="parking" || phase==="parked")return "Cockpit";
  const along=courseU(s.u,s.eastbound);
  if(phase==="coast" && along>4800 && along<10400)return "Strait";
  if(phase==="final" && along<10000 && along>6040)return "Harbour";
  if(phase==="ready" || phase==="roll" || (phase==="final" && along<=6040) || phase==="flare")return "Cockpit";
  switch(phase){
    case "bridges":case "clear":case "off":case "boarding":case "complete":return "Bridges";
    case "start":case "shutdown":return "Engines";
    case "exit":case "inbound":return "Chase";
    case "taxi":case "lineup":case "hold":case "final":case "land":return "Chase";
    case "ridge":return "Wing";
    case "coast":return "Bay";
    default:return "Orbit";
  }
}
export const cameras=["Tour","Flyby",...deckViews,...cabinViews,...Object.keys(views)] as Camera[];

export function flightScene(host:HTMLDivElement,s:Circuit,notify:()=>void,unavailable:()=>void,sample:()=>void,pad:()=>WalkAxes|undefined){
  const audio=audioOutput(ctx=>widebodySound(ctx,ctx.destination,
    new URL("./heightCalls.mp3",import.meta.url).href),unavailable);
  let muted=true;
  const scene=new T.Scene(),world=new T.Group(),aircraft=new T.Group();
  const camera=new T.PerspectiveCamera(36,1,.28,17500);
  const renderer=new T.WebGLRenderer({logarithmicDepthBuffer:true,antialias:true});
  renderer.toneMapping=T.NeutralToneMapping;
  renderer.toneMappingExposure=1.1;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const canvas=renderer.domElement;
  host.append(canvas);
  const resolution=sceneResolution(renderer);
  const env=studioEnvironment(scene,renderer);
  const light=lighting(),sky=s.alder ? undefined:skyDome(light),fill=new T.HemisphereLight(),key=new T.DirectionalLight();
  key.castShadow=true;
  key.shadow.mapSize.set(1536,1536);
  key.shadow.normalBias=.062;
  key.shadow.bias=-.00022;
  Object.assign(key.shadow.camera,{left:-53,right:53,top:53,bottom:-53,near:6,far:193});
  key.shadow.camera.updateProjectionMatrix();
  scene.fog=new T.FogExp2(0xc9d4dd,.0002);
  scene.add(aircraft,world,fill,key);
  if(sky)scene.add(sky);
  const jet=widebody(),tug=towModel(scene);
  const contact=tireShadows(scene,jet.wheels);
  const mist=tireMist(scene);
  const tracks=tireTracks(scene);
  const vortices=condensation(scene,jet.root);
  aircraft.add(jet.root);
  jet.root.position.x=-pivot;
  const signals=signalLights(jet.root);
  const beams=runwayBeams(light.front,aircraft,jet.root);
  const apron=new T.SpotLight(0xffdba0,0,108,1.04,.76,1.68);
  const [mast,stand]=bayPoint(b3.u-29,318);
  apron.position.set(mast,17.4,stand);
  apron.target.position.set(mast-34,3,stand-25);
  if(!s.alder)world.add(apron,apron.target);
  const solids=obstacles();
  const harbor=s.alder ? undefined:coast(world,light,solids);
  const standGuide=s.alder ? undefined:dockingBoard(world);
  const sea=s.alder ? undefined:soundWater(world);
  const rain=s.alder ? undefined:rainfall(world,light.front);
  let city:FlightCity;
  const entry=createCityEntry(canvas,function*(){
    const {buildFlightCity}=yield* waitForCityFiles(import("../flightCity"));
    city=yield* buildFlightCity(light);
    scene.add(city.field.world);
  });

  // Keep the orbit in aircraft coordinates. Banking and pitch move the
  // model independently of the horizon, except at the window seat.
  const rig=new T.PerspectiveCamera();
  const support=new WingBend(driveStation);
  const orbit=new OrbitControls(rig,canvas);
  orbit.enablePan=false;
  orbit.minDistance=4;
  orbit.maxDistance=525;
  orbit.zoomSpeed=1.12;
  const yaw=new T.Quaternion(),unbank=new T.Quaternion(),up=new T.Vector3(0,1,0);
  const clear=exteriorEye();
  const ear=new T.Vector3(),right=new T.Vector3(),local=new T.Quaternion();
  const observerEar:EngineEar={x:0,y:0,z:0,rightX:0,rightZ:0};
  const pass=new Flyby(),velocity=new T.Vector3();
  let gain=1;
  let view:Preset="Orbit",tour=true,startView=false,frame=0,paused=false,rate=1,dirty=true;
  let wingLookDown=0,tailLookDown=0,taxiLookDown=0,shortEngine=0;
  let deck:ReturnType<typeof flightDeck>|undefined;
  const cabins:Partial<Record<CabinView,ReturnType<typeof cabin>>>={};
  let section:ReturnType<typeof cabin>|undefined;
  const reduced=typeof matchMedia==="function" ? matchMedia("(prefers-reduced-motion: reduce)"):undefined;
  let pointer:{id:number;x:number;y:number;drag:boolean;adjust?:(y:number)=>void}|undefined;
  function down(e:PointerEvent){
    if(!interior(view) || !e.isPrimary || e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,drag:false};
    if(!paused && view==="Pedestal" && deck){
      const r=canvas.getBoundingClientRect();
      pointer.adjust=deck.grab(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height,s);
    }
  }
  function move(e:PointerEvent){
    if(pointer?.id!==e.pointerId)return;
    const x=e.clientX-pointer.x,y=e.clientY-pointer.y;
    if(!pointer.drag && Math.hypot(x,y)<5)return;
    pointer.drag=true;pointer.x=e.clientX;pointer.y=e.clientY;
    if(pointer.adjust){
      if(paused)return;
      const r=canvas.getBoundingClientRect();
      pointer.adjust(1-2*(e.clientY-r.top)/r.height);
      notify();invalidate();
      return;
    }
    (section??deck)?.drag(x/host.clientHeight,y/host.clientHeight);invalidate();
  }
  function upPointer(e:PointerEvent){
    if(pointer?.id!==e.pointerId)return;
    if(!pointer.drag && e.type==="pointerup"){
      const r=canvas.getBoundingClientRect();
      if(section)section.tap();
      else deck?.tap(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height,s,paused);
      notify();invalidate();
    }
    pointer=undefined;
  }
  canvas.addEventListener("pointerdown",down);
  canvas.addEventListener("pointermove",move);
  canvas.addEventListener("pointerup",upPointer);
  canvas.addEventListener("pointercancel",upPointer);
  function invalidate(){dirty=true;}
  function resize(){
    const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);
    resolution.resize(w,h,devicePixelRatio,true);
    camera.aspect=w/h;
    // In landscape the nearer inlet used to sit behind the flight
    // controls. Look down from the same seat and retain the outboard
    // tip in the extra vertical field. Portrait already has ample room.
    const wide=view==="Wing" ? T.MathUtils.smoothstep(camera.aspect,.95,1.73):0;
    wingLookDown=.134*wide;
    // The pedal and yoke borders meet the wheel contact patch on short
    // portrait phones. Look a little farther down to keep the stripe in view.
    taxiLookDown=.1*(1-T.MathUtils.smoothstep(h,500,700))*(1-T.MathUtils.smoothstep(camera.aspect,.86,1.2));
    const landscape=T.MathUtils.smoothstep(camera.aspect,1,1.7);
    shortEngine=(1-T.MathUtils.smoothstep(h,320,460))*landscape;
    // Keep the outer trailing edge above the gear and thrust controls
    // even with full down elevator and the stabilizer at its down stop.
    tailLookDown=(.03+.1*(1-T.MathUtils.smoothstep(h,320,570)))*landscape;
    if(interior(view))(section??deck)!.resize(camera.aspect,h);
    else if(view!=="Flyby"){
      // Include the trailing edge at full stick even above the short
      // landscape thrust and gear controls.
      const extra=startView ? 5*shortEngine:
        view==="Elevators" ? 4*landscape+6*shortEngine:
        view==="Tail" ? 6*shortEngine:
        view==="Intake" ? 12*shortEngine:
        view==="Reverse" ? 4*shortEngine:
        view==="Flap drive" && h<400 ? 11*T.MathUtils.smoothstep(camera.aspect,1,1.7):
        view==="Ailerons" && h<400 ? 6*T.MathUtils.smoothstep(camera.aspect,1,1.7):4*wide;
      // The tall fin needs less horizontal room than the main wings.
      // Preserve the contact patch and a usable stretch of taxiway on
      // narrow screens without stretching the edges of the fin camera.
      const fit=view==="Tail cam" ? 1.34:view==="Taxi cam" ? 1.1:view==="Tail" ? 1.31:1.76;
      const lens=startView ? starting[6]:views[view][6];
      camera.fov=2*T.MathUtils.radToDeg(Math.atan(Math.tan((lens+extra)*Math.PI/360)*Math.max(1,fit/camera.aspect)));
    }
    camera.updateProjectionMatrix();
    invalidate();
  }
  function look(target:Camera){
    camera.near=.28;
    tour=target==="Tour";
    view=tour ? guided(s,rate):target as Preset;
    startView=tour && s.phase==="start" && view==="Engines";
    pointer=undefined;
    section=undefined;
    jet.root.visible=!interior(view) || passenger(view);
    orbit.minDistance=view==="Flap drive" ? 2:4;
    orbit.enabled=!interior(view) && !mounted(view) && view!=="Flyby" && view!=="Flap drive";
    canvas.style.cursor=view==="Panel" || view==="Pedestal" || view==="Fuel" ? "pointer":"";
    if(view==="Flyby"){pass.reset();resize();return;}
    if(interior(view)){
      if(passenger(view)){
        const upper=view!=="Main deck";
        section=cabins[upper ? "Upper deck":"Main deck"]??=cabin(upper);
        section.look(view==="Wing seat");
      }else{
        deck??=flightDeck();
        deck.look(view);
      }
      resize();
      return;
    }
    const [x,y,z,a,b,c]=startView ? starting:views[view];
    rig.position.set(x,y,z);
    orbit.target.set(a,b,c);
    orbit.update();
    resize();
  }
  look("Tour");
  const observer=new ResizeObserver(resize);
  observer.observe(host);
  orbit.addEventListener("change",invalidate);
  canvas.addEventListener("webglcontextrestored",invalidate);
  function position(){
    yaw.setFromAxisAngle(up,s.yaw);
    aircraft.rotation.set(s.gearState.bank,s.yaw,-s.gearState.pitch,"YZX");
    aircraft.position.y=s.gearState.lift;
    if(section){
      section.ride(s,!reduced?.matches && (!!s.pilot || rate===1));
      interiorPose(camera,section.eye,aircraft,section.offset);
    }else if(interior(view))interiorPose(camera,deck!.eye,aircraft);
    else if(view==="Flyby"){
      const shot=pass.frame(s,camera.aspect,host.clientHeight<400);
      camera.position.set(shot.x,shot.y,shot.z);
      camera.lookAt(0,shot.aim,0);
      camera.near=shot.range*.028;
      camera.fov=shot.fov;
      camera.updateProjectionMatrix();
    }
    else if(view==="Flap drive"){
      // Stay in the open section, just outside the neighbouring cover.
      // Apply the same bend and washout as the support to the whole eye.
      support.set(s.controls.tip(driveStation));
      const h=support.height(driveX,driveY);
      camera.quaternion.setFromEuler(ribAngles.set(-Math.asin(support.sin),0,Math.asin(support.twistSin)));
      camera.position.copy(rig.position).sub(driveOrigin).applyQuaternion(camera.quaternion);
      camera.position.x+=support.x(driveX,driveY)-pivot;
      camera.position.y+=support.y(h);
      camera.position.z+=support.z(h);
      camera.position.applyQuaternion(aircraft.quaternion).add(aircraft.position);
      camera.quaternion.premultiply(aircraft.quaternion).multiply(rig.quaternion);
      // Align the sloping track and lift the aft joint above the brake.
      camera.rotateZ(-.243);
    }else if(mounted(view)){
      camera.position.copy(rig.position).applyQuaternion(aircraft.quaternion).add(aircraft.position);
      camera.quaternion.copy(aircraft.quaternion).multiply(rig.quaternion);
      if(view==="Wing")camera.rotateX(-wingLookDown);
      if(view==="Taxi cam")camera.rotateX(-taxiLookDown);
    }else{
      // Keep the full right wing above the pedals while banking. The
      // inspection orbit stays in body axes so the relative movement
      // comes from flex and the controls. Other orbits stay level.
      const wing=view==="Controls",attached=wing || view==="Elevators" || view==="Tail";
      if(attached)camera.position.copy(rig.position);
      else{
        unbank.copy(aircraft.quaternion).invert().multiply(yaw);
        camera.position.subVectors(rig.position,orbit.target).applyQuaternion(unbank).add(orbit.target);
      }
      focus.copy(orbit.target);
      if(view==="Gear bay"){
        // Keep the rear axle in view as the truck swings aft. Translate
        // the orbit with the leg so reversing the lever retraces the shot.
        const {fold}=gearMotion(s.gear),aft=1.74*Math.sin(fold*Math.PI/2);
        camera.position.x+=aft;
        focus.x+=aft;
        focus.y+=1.68*fold+.37*(1-T.MathUtils.smoothstep(s.height,0,3));
      }else if((view==="Bogie" || view==="Nose gear") && s.gear<1){
        // Follow each trunnion arc toward its own bay. The nose leg
        // folds forward and the main truck aft. End on the doors while
        // the wheels are hidden, including when reversing mid-cycle.
        const nose=view==="Nose gear",angle=gearMotion(s.gear).fold*Math.PI/2;
        const dx=(nose ? -1.23:2.23)*Math.sin(angle);
        const rise=1-Math.cos(angle);
        focus.x+=dx;
        camera.position.x+=dx;
        focus.y+=((nose ? 2.38:2.04)-.36*shortEngine)*rise;
        // Lower the side view to see under the opening body doors.
        // Fade this offset away if the user orbits above the wing.
        if(!nose)camera.position.y-=3.8*rise*(1-T.MathUtils.smoothstep(rig.position.y,1.4,4.8));
      }
      const gear=view==="Gear" || view==="Bogie" || view==="Gear bay" || view==="Nose gear";
      const inspection=rig.position.y>=4.8 ? "free":gear ? "gear":view==="Reverse" ? "engine":"free";
      clear(camera.position,focus,s.controls,inspection).applyQuaternion(aircraft.quaternion).add(aircraft.position);
      // Keep a free camera out of the pier and above the ramp.
      const ramp=view==="Gear bay" ? 1.31:.57;
      camera.position.y=Math.max(camera.position.y,ramp-s.height);
      if(!s.alder && s.v>242 && s.v<325 && Math.abs(s.u-b3.u)<145 && s.height+camera.position.y<45){
        // The boarding pier is immediately ahead when parked. Slide
        // along it to preserve a useful view instead of zooming into
        // the skin as the eye approaches the terminal wall.
        const limit=317-s.v;
        if(camera.position.x>limit){
          const dx=camera.position.x-limit;
          camera.position.x=limit;
          camera.position.z=Math.sign(camera.position.z || 1)*Math.hypot(camera.position.z,dx*.82);
        }
      }
      // The gate prompt sits above the parked inlet. The park brake
      // and rotation cues sit below it on a short screen. Follow the
      // bridges through the transition so the camera never snaps.
      if(view==="Intake")focus.y+=T.MathUtils.lerp(-.23-.32*shortEngine,.64+.16*shortEngine,s.bridge);
      if(view==="Ailerons")focus.y+=.52*s.controls.tip(-1);
      if(view==="Tail")focus.y-=.85*shortEngine;
      if(wing)focus.y+=.33*s.controls.tip(-1);
      if(attached)camera.up.copy(up).applyQuaternion(aircraft.quaternion);
      camera.lookAt(focus.applyQuaternion(aircraft.quaternion).add(aircraft.position));
      if(attached)camera.up.copy(up);
      if(view==="Elevators")camera.rotateX(-tailLookDown);
    }
    sky?.position.copy(camera.position);
    if(jet.root.visible){
      jet.fans(s.rotation,s.n1,paused || !!s.manual?.failed);
      jet.wheels(s.gear,s.steering,s.wheelDistance,s.gearState);
      jet.flaps(s.flaps,s.controls,s.slats,view==="Flap drive");
      jet.inlet(s.apu.door);
    }
    tug.root.visible=s.tow<1;
    if(s.alder){
      const t=tractorPose(s);
      tug.root.visible=s.height<100 && Math.hypot(t.v-s.v,t.u-s.u)<300;
      if(tug.root.visible){
        tug.root.position.set(t.v-s.v,-s.height,s.u-t.u);
        tug.root.rotation.y=t.yaw;
        tug.move(t.roll,t.steer,s.tow<1 && (s.elapsed*1.5)%1<.25);
      }
    }else if(tug.root.visible){
      // Clear the nose toward the apron on either pushback heading.
      const side=s.eastbound ? -1:1;
      const turn=T.MathUtils.smoothstep(s.tow,.06,.61)*Math.PI/2;
      tug.root.position.set(noseGear-pivot-12*Math.sin(turn)-3.2*Math.min(1,s.tow*7),
        0,-side*(12*(1-Math.cos(turn))+41*Math.max(0,(s.tow-.61)/.39))).applyQuaternion(yaw);
      tug.root.rotation.y=s.yaw+s.steering-side*turn;
      tug.move(-s.distance+64*s.tow,turn>0 && turn<Math.PI/2 ? side*.24:0,(s.elapsed*1.5)%1<.25);
    }
  }
  const focus=new T.Vector3(),upRight=new T.Vector3();
  const driveOrigin=new T.Vector3(driveX-pivot,driveY,driveStation),ribAngles=new T.Euler();
  function quiet(){audio.current?.(s,0,false,true);}
  function visibility(){if(document.hidden)quiet();else invalidate();}
  document.addEventListener("visibilitychange",visibility);
  let last=0,refresh=0;
  function draw(now:number){
    frame=requestAnimationFrame(draw);
    const dt=last ? Math.max(0,Math.min(.12,(now-last)*.001)):0;
    last=now;
    if(graphicsPaused() || document.hidden){quiet();return;}
    if(!entry.prepare(s.alder)){last=0;return;}
    if((paused || s.manual?.failed) && !dirty && !light.transitioning())return;
    dirty=false;
    const prior=s.phase;
    const person=s.passenger,wet=light.front.wet.value;
    if(!paused){
      if(person){
        const elapsed=dt*visitRate(person);
        s.step(elapsed,wet);
        explore(person,s.elapsed,elapsed,pad(),tireGrip(wet));
      }else{
        sample();
        s.step(dt*(s.pilot ? 1:rate),wet,light.front.rain.value);
      }
    }
    const [x,z]=s.alder ? [s.v,-s.u]:bayPoint(s.u,s.v);
    if(s.manual && !s.manual.failed && (harbor ?
      harbor.elevation(x,z)>s.height+1 || solids.blocked(x,z,s.height+2,3.5):city.field.blocked(x,z,s.height,3.5))){
      s.manual.failed="Terrain or obstacle";
      if(s.guide)s.takeControls();
    }
    if(prior!==s.phase || s.manual?.failed || now-refresh>=110){
      notify();refresh=now;
    }
    if(tour && view!==guided(s,rate))look("Tour");
    if(person){
      passengerView(camera,{x,z},person);
      if(view==="Flap drive")jet.flaps(s.flaps,s.controls,s.slats);
      jet.root.visible=true;
      sky?.position.copy(camera.position);
    }else position();
    contact(aircraft,s,jet.root.visible && s.gear===1);
    tracks(s);
    const pan=interior(view) ? -.72:upRight.set(1,0,0).applyQuaternion(rig.quaternion).z;
    if((jet.root.visible && s.gear>0) || (audio.current && !person && !muted)){
      local.copy(aircraft.quaternion).invert();
      ear.copy(camera.position).sub(aircraft.position).applyQuaternion(local);
      if(view==="Flyby")right.copy(pass.right);
      else right.set(1,0,0).applyQuaternion(camera.quaternion);
      right.applyQuaternion(local);
      observerEar.x=ear.x+pivot;observerEar.y=ear.y;observerEar.z=ear.z;
      observerEar.rightX=right.x;observerEar.rightZ=right.z;
      observerEar.rightY=right.y;
      observerEar.velocity=view==="Flyby" ? velocity.copy(pass.velocity).applyQuaternion(local):undefined;
      const scale=canvas.height*camera.projectionMatrix.elements[5];
      jet.wheels.main.detail(scale,Math.hypot(observerEar.x-bodyGear,ear.y-1,ear.z)-8);
      jet.wheels.front.detail(scale,Math.hypot(observerEar.x-noseGear,ear.y-1,ear.z)-1);
    }
    audio.current?.(s,pan,view==="Wing",muted||paused||!!s.manual?.failed,interior(view),section?.listener,gain,light.front.rain.value,observerEar,view==="Nose");
    const air=s.motion;
    light.front.wind.x=air.south*knot;
    light.front.wind.z=-air.east*knot;
    if(s.alder){
      city.field.world.position.set(-x,-s.height,-z);
      city.field.update({x,z,height:s.height,heading:-s.yaw,pitch:s.pitch,bank:s.bank},camera);
    }else{
      world.position.set(-x,-s.height,-z);
      light.step(timeOfDay(),dt,s.elapsed,s.height);
    }
    light.illuminate(scene,fill,key);
    // Extend the shadow volume to the tips without changing sun direction.
    key.position.multiplyScalar(4.5);
    if(scene.fog instanceof T.FogExp2)scene.fog.density*=.47-.25*T.MathUtils.smoothstep(s.height,20,990);
    const eyeX=x+camera.position.x,eyeZ=z+camera.position.z;
    harbor?.update(person ? eyeX:x,person ? eyeZ:z,person,s.elapsed,s.bridge);
    standGuide?.(s);
    apron.intensity=s.alder ? 0:light.lamps.value*1860;
    const enginesOn=s.n1.some(n=>n>0);
    const night=light.lamps.value;
    jet.film.set(s.wingWake.film,s.wingWake.runback,Math.min(1,s.airspeed/82),night);
    mist(s,camera,night);
    const lamps=signals(s,paused || s.manual?.failed ? 0:dt,canvas.height,night);
    if(jet.root.visible)jet.fog?.(s.wingWake,s.elapsed,night,lamps.scan);
    vortices(s,camera,lamps);
    jet.windows(night*(enginesOn && s.height<250 ? .17:1.14),!!person,lamps.beacon*night);
    if(jet.root.visible)jet.wipers(s.windshield.state,s.elapsed,night);
    const detail=view==="Spoilers" || view==="Flap tracks" || view==="Ailerons" || view==="Elevators";
    const bay=view==="Taxi cam" && s.gear>0 ? "taxi":
      view==="Gear bay" || view==="Bogie" || view==="Nose gear" ? "gear":view==="Flap drive" && "flap";
    jet.lamps?.update(camera,lamps,!person && bay,!person && (view==="Controls" ? "full":detail && "detail"));
    beams(lamps.forward,camera.position,night,s.height);
    if(sea)sea.tide.value=s.elapsed;
    const shelter=!!person && (person.ride ? person.ride.inside:person.shore && indoors(person));
    // In a passenger seat the eye focuses through a wet side window.
    // Long, fast streaks outside contribute much less than the beads.
    const throughGlass=section && !person ? .49-.31*s.windshield.panes.flow:1;
    rain?.(eyeX,eyeZ,s.elapsed,s.height+camera.position.y,undefined,shelter,throughGlass);
    resolution.frame(now);
    jet.heat?.(s,camera,canvas,!person && !interior(view) && !reduced?.matches);
    entry.render(renderer,scene,camera);
    if(person)return;
    if(section)section.update(renderer,s,light.lamps.value);
    else if(interior(view))deck!.update(renderer,s,light.lamps.value);
  }
  frame=requestAnimationFrame(draw);
  return {look,invalidate,forwardView:()=>view==="Chase" || view==="Nose" || (view==="Cockpit" && deck?.forwardView()),
    holdView:()=>{tour=false;return view;},volume:(v:number)=>{gain=v;},sound:(on:boolean)=>{
      muted=!on;
      if(on)audio.start();else quiet();
      invalidate();
    },play:(hold:boolean,speed:number)=>{paused=hold;rate=speed;invalidate();},
    dispose(){
      cancelAnimationFrame(frame);
      observer.disconnect();
      entry.dispose();
      city?.field.dispose();city?.car.dispose();
      audio.dispose();
      document.removeEventListener("visibilitychange",visibility);
      orbit.removeEventListener("change",invalidate);
      orbit.dispose();
      canvas.removeEventListener("pointerdown",down);
      canvas.removeEventListener("pointermove",move);
      canvas.removeEventListener("pointerup",upPointer);
      canvas.removeEventListener("pointercancel",upPointer);
      canvas.removeEventListener("webglcontextrestored",invalidate);
      for(const root of [scene,deck?.scene,...Object.values(cabins).map(c=>c.scene)])root?.traverse(o=>{
        if(o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Line){
          if(o instanceof T.InstancedMesh)o.dispose();
          o.geometry.dispose();
          for(const m of Array.isArray(o.material) ? o.material:[o.material]){
            for(const item of Object.values(m))if(item instanceof T.Texture)item.dispose();
            m.dispose();
          }
        }
      });
      key.shadow.dispose();env.dispose();renderer.dispose();canvas.remove();
    }};
}
