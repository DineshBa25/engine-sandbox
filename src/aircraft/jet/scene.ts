import type {WheelAction} from "./controlWheel";
import {stationFor,type Dimmer} from "./dimmers";
import {hitLamp} from "./readingLights";
import {hitReadingKey} from "./seatback";
import {pickStandby} from "./standbyDisplay";
import type {StandbyControl} from "./standby";
import {nutSection} from "./nutSection";
import {trackBay,wingSide,type Track} from "./flapStations";
import type {Passenger} from "./arrivals";
import {stairMotion} from "./alderArrival";
import {atBay,serviceBay} from "../gannet";
import * as T from "three";
import { studioEnvironment } from "../../components/studioEnvironment";
import {type createCity} from "../../city/world";
import {createCityEntry,waitForCityFiles} from "../../city/entry";
import {sceneResolution} from "../../city/resolution";
import {type roadCompanion} from "../../city/companions";
import {tireGrip} from "../../city/weather/conditions";
import {groundLights} from "./groundLights";
import {aimNoseLight} from "./noseGear";
import {airliner} from "./airframe";
import {gearStands,standLift} from "./gearStands";
import {hangar} from "./hangar";
import {tugBay} from "../taxiways";
import {tractor} from "./tractor";
import {doorway} from "./doorway";
import {cabin} from "./cabin";
import {boardCamera,type DeckPanel} from "./lightBoard";
import {flightDeck} from "./cockpit";
import {efisControl} from "./avionics";
import {hitComputer,computerCamera} from "./computerLens";
import type {Computer} from "./dispatch";
import {hitGlass} from "./instruments";
import type {Pilot} from "./ranges";
import {section,stations,type Inspection} from "./engine/section";
import type {Jet} from "./flight";
import {fanX,fanY,fanZ} from "./shape";
import {views,atWindow,gearCamera,type View,type Seat,type FlapView} from "./views";
import {aircraftFraming} from "../hangarFraming";

export function jetScene(host:HTMLElement,toggle:(code:string,right?:boolean)=>void,stepMap:(seat:Pilot,delta:-1|1)=>void,openComputer:(seat:Pilot)=>void,operateStandby:(key:StandbyControl)=>void,lamp:(column?:number)=>void,openDimmer:(key:Dimmer)=>void,press:(seat:Pilot,key:WheelAction)=>void){
  const renderer=new T.WebGLRenderer({logarithmicDepthBuffer:true,antialias:true});
  let dirty=true;
  const invalidate=()=>{dirty=true;};
  const resolution=sceneResolution(renderer,invalidate);
  const restore=()=>{key.shadow.needsUpdate=true;invalidate();resolution.invalidate();};
  renderer.domElement.addEventListener("webglcontextrestored",restore);
  renderer.toneMapping=T.NeutralToneMapping;
  renderer.toneMappingExposure=1.1;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  host.append(renderer.domElement);
  const callout=document.createElement("span"),pin=new T.Vector3();
  callout.className="station-pin";
  callout.hidden=true;
  callout.setAttribute("aria-hidden","true");
  host.append(callout);
  let station=-1,width=0,height=0;
  let bearing:ReturnType<typeof nutSection>|undefined,selectedScrew:T.Mesh|undefined;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.02,14000);
  const lens=views(camera,renderer.domElement,invalidate,(x,y,held):boolean=>{
    if((view!=="Pilot" && view!=="Cabin") || detailPanel || computer)return false;
    const rect=renderer.domElement.getBoundingClientRect();
    const ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height),camera);
    if(view==="Cabin"){
      if(!held && chair==="Galley" && seats?.cartHit(ray)){
        toggle("KeyM");
        return true;
      }
      if(held || !atWindow(chair))return false;
      const local=ray.ray.clone().applyMatrix4(craft.plane.matrixWorld.clone().invert());
      const button=hitLamp(local,chair);
      if(button!==undefined){
        lamp(button);
        return true;
      }
      if(!seats?.screen.visible)return false;
      if(hitReadingKey(local,chair)){
        lamp();
        return true;
      }
      if(!ray.intersectObject(seats.screen,false).length)return false;
      seatback();
      return true;
    }
    if(!deck)return false;
    const pilot=lens.wheelSeat();
    if(pilot!==undefined){
      if(held)return false;
      const detail=lens.wheelDetail();
      const picked=deck.wheels[pilot].pick(ray,detail);
      if(picked==="switches" || picked==="checklist" || picked==="memory")lens.inspectWheel(pilot,picked);
      else if(picked!==undefined)press(pilot,picked);
      else if(detail)lens.inspectWheel(pilot);
      else lens.glance("panel");
      return true;
    }
    // A distant tap only changes the view. A switch needs a separate,
    // deliberate press inside the magnified control wheel.
    if(!held)for(const seat of [0,1] as const){
      if(deck.wheels[seat].pick(ray)!==undefined){
        lens.inspectWheel(seat);
        return true;
      }
    }
    const action=pickStandby(deck.board,ray.ray);
    if(held && action!=="reset")return false;
    if(action){
      if(lens.preset()!=="standby"){
        if(!held)lens.glance("standby");
      }else if(action==="glass")lens.glance("panel");
      else if(action!=="reset" || held)operateStandby(action);
      return true;
    }
    const key=efisControl(craft.plane,ray.ray);
    if(key==="leftFD" || key==="rightFD"){
      toggle("KeyJ",key==="rightFD");
      return true;
    }
    if(key==="fpv" && flying){
      toggle("KeyP");
      return true;
    }
    if(key && key!=="fpv"){
      stepMap(key.seat,key.delta);
      return true;
    }
    const screen=hitGlass(deck.board,ray.ray);
    if(screen?.primary){
      const focus=screen.seat ? "pfdRight":"pfd";
      lens.glance(lens.preset()===focus ? "panel":focus);
      return true;
    }
    if(screen){
      const focus=screen.seat ? "ndRight":"nd";
      if(lens.preset()!==focus)lens.glance(focus);
      else if(Math.abs(screen.across)<1/6)lens.glance("panel");
      else stepMap(screen.seat,screen.across<0 ? -1:1);
      return true;
    }
    const dimmer=deck.dimmers.pick(ray.ray);
    if(dimmer){
      openDimmer(dimmer);
      return true;
    }
    const seat=hitComputer(craft.plane,ray.ray);
    if(seat!==undefined){
      openComputer(seat);
      return true;
    }
    if(!flying || !ray.intersectObject(deck.dial,false).length)return false;
    lens.toggleDial();
    return true;
  });
  function seatback(){
    if(view!=="Cabin" || !atWindow(chair))return;
    if(lens.preset()==="seatback")seats?.flip();
    else lens.glance("seatback");
    invalidate();
  }
  const framing=aircraftFraming(camera,host,invalidate);
  const env=studioEnvironment(scene,renderer);
  const key=new T.DirectionalLight(),lastSun=new T.Vector3();
  let stairsDeployed=false;
  key.castShadow=true;
  key.shadow.mapSize.set(2048,2048);
  // Offset the receiver by one shadow texel. A small depth allowance
  // covers the rest of the filter footprint on sloped metal skins.
  key.shadow.normalBias=52/key.shadow.mapSize.x;
  key.shadow.bias=-.00012;
  Object.assign(key.shadow.camera,{left:-26,right:26,bottom:-26,top:26,near:1,far:80});
  key.shadow.camera.updateProjectionMatrix();
  const rim=new T.DirectionalLight(0xc2daff,1.21);
  rim.position.set(1,3,-4);
  const sky=new T.HemisphereLight(0xf1f9ff,0x9c9ba7,1.42);
  let entryway:ReturnType<typeof doorway>|undefined,jacks:T.Mesh|undefined;
  const bay=hangar(),craft=airliner(),stand=new T.Group();
  // Let the aircraft write depth before the walls and concrete.
  bay.renderOrder=1;
  const surfaces=["flapAngle","leading","gear","spoilers","aileron","elevator","rudder","trim"] as const;
  const previous=new Float64Array(surfaces.length).fill(NaN);
  function refreshWingShadow(s:Jet){
    // On the jacks only the controls and landing gear can move. The fan
    // is enclosed by its cowl. Refresh it when orbiting past the inlets.
    let changed=camera.position.x<fanX+1;
    for(let i=0;i<surfaces.length;i++){
      const value=s[surfaces[i]];
      if(value!==previous[i])changed=true;
      previous[i]=value;
    }
    return changed;
  }
  const fog=new T.FogExp2("#c1d9ed",.00034);
  scene.background=new T.Color("#121c28");
  scene.add(craft.plane,bay,key,rim,sky,stand);
  const landing=new T.SpotLight(0xffefda,0,180,.321,.52);
  craft.plane.add(landing,landing.target);
  let tug:ReturnType<typeof tractor>|undefined;
  let cutaway:ReturnType<typeof section>|undefined;
  let seats:ReturnType<typeof cabin>|undefined,deck:ReturnType<typeof flightDeck>|undefined;
  let pavement:ReturnType<typeof groundLights>|undefined;
  let field:ReturnType<typeof createCity>|undefined,car:ReturnType<typeof roadCompanion>|undefined;
  const entry=createCityEntry(renderer.domElement,function*(){
    const {buildFlightCity}=yield* waitForCityFiles(import("../flightCity"));
    ({field,car}=yield* buildFlightCity());
    pavement=groundLights(field.light.front,craft.plane);
    scene.add(field.world);
  });
  let flying=false,view:View="Exterior",chair:Seat="10F";
  let detailPanel:DeckPanel|undefined;
  let motors:ReturnType<typeof craft.update>;
  let computer:Computer|undefined;
  const cduLens=new T.OrthographicCamera(-1,1,1,-1,.02,1.5);
  function inspectComputer(next?:Computer){
    computer=next;
    if(next)deck??=flightDeck(craft.plane);
    if(deck)deck.root.visible=view==="Pilot";
    invalidate();
  }
  const overheadLens=new T.PerspectiveCamera(55,1,.02,1.5);
  function inspectPanel(next?:DeckPanel){
    detailPanel=next;
    if(next)deck??=flightDeck(craft.plane);
    if(deck)deck.root.visible=view==="Pilot";
    invalidate();
  }
  let resizePending=false;
  function resize(){
    resizePending=false;
    const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);
    if(width!==w || height!==h)invalidate();
    width=w;height=h;
    resolution.resize(w,h,devicePixelRatio,flying);
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    bay.scale.setScalar(Math.max(1.12,1.2/camera.aspect));
    lens.fit();
    framing.resize();
  }
  // Resizing the WebGL buffer erases it. Apply the new bounds on the
  // next render, never between drawing a frame and presenting it.
  const observer=new ResizeObserver(()=>{resizePending=true;});
  observer.observe(host);
  resize();
  function set(s:Jet,next:View,seat:Seat,opts:Inspection,detail:FlapView,track:Track=3){
    framing.reset();
    key.shadow.needsUpdate=true;
    const dial=next==="Flaps" && detail==="Dial";
    view=dial ? "Pilot":next;chair=seat;
    flying=s.start!=="hangar";
    if(field){
      if(!flying && field.world.visible)field.pause();
      field.world.visible=flying;
    }
    const inspect=view==="Engine";
    const underside=view==="Flaps" && (detail==="Drive" || detail==="Track" || gearCamera(detail) || detail==="Krueger");
    // Enter the raised configuration on the maintenance cameras. If a
    // camera changes mid-stroke, retain support through the return stroke.
    const raised=!flying && ((view==="Flaps" && gearCamera(detail)) || s.gear<1);
    if(raised && !jacks){
      jacks=gearStands();
      scene.add(jacks);
    }
    bay.position.y=raised ? -standLift:0;
    const side=view==="Flaps" ? wingSide(track):1;
    selectedScrew=craft.exposeDrive(view==="Flaps" ? detail:undefined,side,trackBay(track));
    if(selectedScrew)bearing??=nutSection(scene);
    if(bearing)bearing.root.visible=!!selectedScrew;
    // Swing the existing rim light under the wing like a work lamp.
    if(underside)rim.position.set(-1.2,-3,1.8*side);
    else rim.position.set(1,3,-4);
    if(!inspect)callout.hidden=true;
    craft.plane.visible=!selectedScrew && (!inspect || opts.mounted);
    if(jacks)jacks.visible=raised && craft.plane.visible;
    bay.visible=!flying && craft.plane.visible;
    scene.fog=flying ? fog:null;
    if(!flying){
      key.color.set(0xfff5e1);key.intensity=2.08;key.position.set(-13,29,19);
      sky.color.set(0xf1f9ff);sky.groundColor.set(0x9c9ba7);sky.intensity=1.42;
      rim.intensity=underside ? 4.4:1.21;
      scene.environmentIntensity=.61;
      landing.intensity=0;
    }
    if(view==="Pilot")deck??=flightDeck(craft.plane);
    if(deck)deck.root.visible=view==="Pilot";
    if(inspect){
      cutaway??=section(stand);
      if(opts.mounted){
        craft.plane.add(cutaway.root);
        cutaway.root.position.set(fanX,fanY,fanZ);
      }else{
        stand.add(cutaway.root);
        cutaway.root.position.set(0,0,0);
      }
    }
    if(cutaway)cutaway.root.visible=inspect;
    resize();
    lens.set(s,view,seat,opts.mounted,detail,track);
    if(dial)lens.glance("dial");
  }
  function rainAtJet(s:Jet){
    return flying && field ? field.light.front.rain.value*(1-T.MathUtils.smoothstep(s.height,640,980)):0;
  }
  function draw(s:Jet,opts:Inspection,now:number|undefined,covered:boolean,still:boolean,passenger?:Passenger){
    if(resizePending)resize();
    const night=flying ? field?.light.lamps.value??0:0;
    // Render just the installed CDU or switch panel on input and resize.
    // The aircraft is paused. Neither view needs city or shadow passes.
    if(computer && deck){
      if(!dirty)return;
      dirty=false;
      deck.computers.update(s,computer);
      deck.computers.root.updateWorldMatrix(true,false);
      computerCamera(cduLens,craft.plane,width,height,computer.seat);
      renderer.render(deck.computers.root,cduLens);
      return;
    }
    if(detailPanel && deck){
      if(!dirty)return;
      dirty=false;
      if(detailPanel!=="Lights" && detailPanel!=="Wipers"){
        deck.lighting.update(s.dimmers,night);
        const face=deck.dimmers.frame(stationFor(detailPanel),cduLens,width,height,s.dimmers);
        renderer.render(face,cduLens);
        return;
      }
      const board=detailPanel==="Lights" ? deck.lights:deck.wipers;
      board.update(s,rainAtJet(s));
      board.panel.updateWorldMatrix(true,false);
      boardCamera(overheadLens,craft.plane,width,height,board.panel.position);
      renderer.render(board.panel,overheadLens);
      return;
    }
    if(!resolution.frame(now,covered))return;
    if((still || covered) && !dirty && !(flying && field?.light.transitioning()))return;
    dirty=false;
    if(!flying && view==="Exterior")framing.update("jet");
    if(flying && view==="Chase")framing.chase("jet");
    const swing=passenger?.alder ? stairMotion(passenger.extension).door:
      Number(passenger?.phase==="walking" && !passenger.ride && !passenger.shore && passenger.x<330);
    const open=swing>0;
    craft.entry.value=Number(open);
    if(open)entryway??=doorway(craft.plane);
    entryway?.(swing);
    if(open || view==="Cabin")seats??=cabin(craft.plane,craft.entry);
    motors=craft.update(s,view==="Cabin" || view==="Pilot",view==="Engine",
      flying ? field?.light.lamps.value:0,rainAtJet(s),view==="Pilot" && flying);
    if(selectedScrew)bearing?.update(selectedScrew);
    if(view==="Pilot")deck?.update(s,rainAtJet(s),night);
    const seat=lens.wheelSeat();
    const inspection=seat!==undefined && lens.wheelDetail() ? deck?.wheels[seat].wheel:undefined;
    lens.update(s,craft.plane,passenger,inspection);
    seats?.update(s,view==="Cabin" ? chair:undefined,open,camera,night);
    const park=atBay(s) ? serviceBay:tugBay;
    if(flying && s.height<100 && Math.abs(s.x-park.x)<175 && Math.abs(s.z-park.z)<175)
      tug??=tractor(scene);
    tug?.(s);
    if(view==="Engine")cutaway?.update(s.engines[0],s.phase,opts,camera);
    if(field && flying){
      field.world.position.set(-s.x,-s.height,-s.z);
      field.update(s,camera,{jet:s,passenger});
      field.light.illuminate(scene,sky,key,2);
      rim.intensity=.38-.24*field.light.lamps.value;
      aimNoseLight(landing,s,field.light.lamps.value);
      pavement?.(s,field.light.lamps.value,camera.position);
      if(!s.failed && (s.height<500 || atBay(s)) && field.blocked(s.x,s.z,s.height,2))s.failed="Terrain or obstacle";
    }
    // The 52 m shadow volume stays at the shut-down 738 while the passenger
    // travels elsewhere. Keep its depth texture, including when looking back
    // across the bay. Refresh immediately on approach or a change of sun.
    // At J1 neither the aircraft nor the stair chassis moves once the
    // feet are down. Include L1 on the first frame after the door opens.
    const parked=!!passenger?.alder && passenger.phase==="walking";
    key.shadow.autoUpdate=!flying && view==="Flaps" ? !selectedScrew && refreshWingShadow(s) :
      passenger?.phase!=="walking" || (!stairsDeployed && camera.position.lengthSq()<80**2) ||
      parked!==stairsDeployed || !key.shadow.map || !lastSun.equals(key.position);
    stairsDeployed=parked;
    lastSun.copy(key.position);
    entry.render(renderer,scene,camera);
    if(view==="Engine" && cutaway){
      if(station!==opts.selected){
        station=opts.selected;
        callout.textContent="0"+(station+1)+" / "+stations[station].name;
        callout.style.borderColor=stations[station].tone;
      }
      pin.setFromMatrixPosition(cutaway.marker.matrixWorld).project(camera);
      const x=(1+pin.x)*width/2,y=(1-pin.y)*height/2;
      callout.hidden=Math.abs(pin.z)>1 || x<64 || x>width-64 || y>height || y<(width<761 ? 157:132);
      if(!callout.hidden)callout.style.transform="translate("+x+"px,"+y+"px) translate(-50%,-100%)";
    }
  }
  function dispose(){
    renderer.domElement.removeEventListener("webglcontextrestored",restore);
    entry.dispose();
    observer.disconnect();
    framing.dispose();
    field?.dispose();car?.dispose();lens.dispose();
    const materials=new Set<T.Material>(),textures=new Set<T.Texture>();
    scene.traverse(o=>{
      if(!(o instanceof T.Mesh || o instanceof T.Sprite))return;
      if(o instanceof T.Mesh)o.geometry.dispose();
      if(o instanceof T.InstancedMesh)o.dispose();
      for(const m of [o.material].flat())materials.add(m);
    });
    for(const m of materials){
      for(const prop of Object.values(m))if(prop instanceof T.Texture)textures.add(prop);
      m.dispose();
    }
    textures.forEach(t=>t.dispose());
    key.shadow.dispose();env.dispose();renderer.dispose();renderer.domElement.remove();callout.remove();
  }
  return {prepare:entry.prepare,set,draw,dispose,lens,seatback,inspectPanel,inspectComputer,get grip(){return tireGrip(field?.light.front.wet.value??0);},
    rainAtJet,get motors(){return motors;}};
}
