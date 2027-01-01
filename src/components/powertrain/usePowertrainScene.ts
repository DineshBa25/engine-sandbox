import { roadRange } from "../../city/roadLens";
import {sierraV8,l84} from "../../sierraEngine";
import { useVehicleTuning } from "../../controls/TuningPanel";
import { graphicsPaused } from "../graphics";
import { useEffect, useRef } from "react";
import type { Dispatch, MutableRefObject, RefObject, SetStateAction } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { DrivetrainTelemetry } from "../../engine";
import { home, type Point } from "../../city/plan";
import { studioRedraw } from "./studioRedraw";
import { sceneResolution } from "../../city/resolution";
import { farmRoad, onGravel } from "../../city/aviation/farmGround";
import { groundAt, summit, trailStart } from "../../city/highlands/route";
import { pedestrianBrake, type FrontAlert } from "./pedestrianBrake";
import { rearAlert } from "./integra/rearView";
import { parkingGuides } from "./parkingGuides";
import { roadBodies } from "../../city/fleet/specs";
import { garageCamera } from "../../city/parking/camera";
import { chaseFraming, chaseSlope } from "./chaseFraming";
import { shifterChanged, studioReadoutChanged } from "./driveReadings";
import { positions, cityEntry } from "../../city/traffic";
import { captureRoad } from "../../city/roadFrame";
import { tireGrip, weather } from "../../city/weather/conditions";
import { delivery } from "../../city/motors/lot";
import { galleryPickup } from "../../city/parking/keys";
import type { StreetSession } from "../../city/walk";
import { integraLayout, vehicleLayout, unitsPerMetre } from "./layout";
import { positionLabels, type ComponentAnnotation } from "./annotations";
import { isTestDrive, type VehicleModel } from "./vehicles";
import { paintwork } from "../../city/fleet/controls";
import { driveHeight, frameDrive, frameVehicle, studio, viewpoints, type Viewpoint } from "./studio";
import { studioFraming } from "./studioFraming";
import { sticks } from "./manual";
import { createDriveControls } from "./createDriveControls";
import { normalLoad } from "./tractiveForce";
import { handling, chassisFor } from "./dynamics";
import { suspension } from "./suspension";
import { terrainRide, type WheelLifts } from "./terrainRide";
import { tailVapor } from "./exhaust";
import { roadContact, type BlockedTravel } from "./roadContact";
import { roadMotion } from "./roadMotion";
import { createDriveEnvironment } from "./createDriveEnvironment";
import { engineAssembly } from "./engineAssembly";
import { engineListener } from "./engineListener";
import { openFraction } from "./integra/moonroof";
import { inspection } from "./integra/inspection";
import { automaticWipers } from "./wipers";
import { autoDetail } from "./autoDetail";
import { vehicleLighting } from "./vehicleLighting";
import { vehicleContact } from "./vehicleContact";
import { createTestCar } from "./testCar";
import { takeaway } from "./takeaway";
import { shoot } from "../../city/architecture/album";

export type VehicleReadout=DrivetrainTelemetry & {rearAlert?:ReturnType<typeof rearAlert>;frontAlert?:FrontAlert;trail?:{travel:WheelLifts;grade:number;roll:number}};

export type PowertrainSceneOptions = {
  choose: (model:VehicleModel,paint?:string) => void;
  street:StreetSession;
  model: VehicleModel;
  paint: string;
  travelRef: MutableRefObject<((p: Point & { heading: number }) => void) | null>;
  frameRef: MutableRefObject<((view: Viewpoint) => void) | null>;
  mountRef: RefObject<HTMLDivElement>;
  labelsLayerRef: RefObject<HTMLDivElement>;
  labelsVisibleRef: MutableRefObject<boolean>;
  cutawayEnabledRef: MutableRefObject<boolean>;
  bodyVisibleRef: MutableRefObject<boolean>;
  driverViewRef: MutableRefObject<boolean>;
  sceneModeRef: MutableRefObject<PowertrainSceneMode>;
  telemetryRef: MutableRefObject<DrivetrainTelemetry>;
  setReadout: Dispatch<SetStateAction<VehicleReadout>>;
};

export type PowertrainSceneMode = "explore" | "drive";

export function usePowertrainScene({
  choose,
  street,
  model,
  paint,
  frameRef,
  travelRef,
  mountRef,
  labelsLayerRef,
  labelsVisibleRef,
  cutawayEnabledRef,
  bodyVisibleRef,
  driverViewRef,
  sceneModeRef,
  telemetryRef,
  setReadout,
}: PowertrainSceneOptions) {
  const tuning=useVehicleTuning();
  const chooseRef=useRef(choose);
  useEffect(()=>{chooseRef.current=choose;},[choose]);
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    const integra = model === "integra";
    const v8=sierraV8(model);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({logarithmicDepthBuffer:true, antialias: true, alpha: true });
    const parkedImage = studioRedraw(camera);
    const resolution = sceneResolution(renderer,parkedImage.invalidate,"road");
    const restored = () => {
      parkedImage.invalidate();
      resolution.invalidate();
    };
    renderer.domElement.addEventListener("webglcontextrestored",restored);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    mount.appendChild(renderer.domElement);

    const test = isTestDrive(model) ? createTestCar(model,paint) : undefined;
    const layout = test?.layout ?? (integra ? integraLayout : vehicleLayout);
    const motion = roadMotion(layout.rearAxleX-layout.frontAxleX, layout.wheelCenterZ,
      test?.preset.frontDrive ?? integra, test?.preset.lock);
    const annotations: ComponentAnnotation[] = [];
    const addAnnotation = (
      anchor: THREE.Object3D,
      label: string,
      taggedObjects: THREE.Object3D[],
      offset: THREE.Vector3
    ) => {
      const element = document.createElement("div");
      element.className = "component-label";
      element.textContent = label;
      labelsLayerRef.current?.appendChild(element);
      const annotation = { anchor, element, offset };
      annotations.push(annotation);
      taggedObjects.forEach((taggedObject) => {
        taggedObject.traverse((child) => {
          child.userData.componentAnnotation = annotation;
        });
      });
    };

    const orbit = new OrbitControls(camera, renderer.domElement);
    const garageView=garageCamera(camera,orbit.target,roadBodies[model]);
    const chase = chaseFraming(camera, mount);
    const parked = sticks[model] && studioFraming(camera, mount, layout);
    orbit.enableDamping = true;
    orbit.dampingFactor = 0.07;
    orbit.minDistance = integra || test ? 4.6 : 9;
    orbit.maxDistance = 70;
    orbit.zoomSpeed = 1.25;
    orbit.zoomToCursor = true;
    orbit.target.set(layout.chassisFrameCenterX, -0.3, 0);
    const driveControls = createDriveControls({
      manual:()=>!!telemetryRef.current.manual,
      touch:street.drivePad,
      isEnabled: () => sceneModeRef.current === "drive" && !street.pose,
    });

    const driveEnvironment = createDriveEnvironment(scene, model,camera,renderer.domElement,street,paint,layout);

    const vehicleRig = new THREE.Group();
    vehicleRig.name = model + "-rig";
    scene.add(vehicleRig);

    const assembly = new THREE.Group();
    const showroom = studio(scene, renderer, vehicleRig, layout);
    // Steering pivots in the horizontal plane. Place both the spring mounts
    // and the body on a separate slope pivot, through the tire contact plane.
    const incline=new THREE.Group();
    vehicleRig.add(incline);
    incline.add(assembly);
    const contact=new THREE.Vector3(0,vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius,0);
    const chassis=chassisFor(model);
    const sampleTerrain=terrainRide(layout,chassis,driveEnvironment.paving);
    let grade=0;
    let travel:WheelLifts;
    const tires={speed:0,radius:chassis.radius,lateral:0,slip:0,brakeSlip:0,absPulses:0,bump:0,gravel:false,cabin:false,opening:0,
      grooves:{left:0,right:0,alignment:0}};
    const previousTravel={fl:0,fr:0,rl:0,rr:0};
    function settle(dt=0,reset=true) {
      const scale=unitsPerMetre,yaw=vehicleRig.rotation.y;
      const x=vehicleRig.position.x/scale,z=vehicleRig.position.z/scale;
      const road=sampleTerrain(x,z,yaw,dt,reset,vehicleRig.position.y/scale);
      const {pitch,bank}=road;
      grade=road.grade;
      tires.grooves=road.grooves;
      vehicleRig.position.y=road.height*scale;
      shadow.place(road.groundPlane);
      incline.rotation.set(bank,0,pitch,"ZXY");
      incline.position.copy(contact).applyQuaternion(incline.quaternion).negate().add(contact);
      vehicleRig.userData.pitch=-pitch;
      vehicleRig.userData.bank=-bank;
      travel=applyRide(dynamics.ride,road.lifts);
      const compression=Math.max(travel.fl-previousTravel.fl,travel.fr-previousTravel.fr,
        travel.rl-previousTravel.rl,travel.rr-previousTravel.rr,0);
      tires.bump=!reset && dt>0 ? compression/dt:0;
      Object.assign(previousTravel,travel);
    }

    const car = test ? test.install(assembly, motion, camera, renderer.domElement,addAnnotation)
      : engineAssembly(integra, assembly, layout, motion, camera, renderer, addAnnotation,v8);
    const {body,cockpit} = car;
    const shadow=vehicleContact(vehicleRig,body,model,layout);
    const guides=parkingGuides(scene,model,layout.rearAxleX);
    const vapor=tailVapor(scene,assembly,model);
    const dynamics=handling(chassis,motion,layout.wheelCenterZ/unitsPerMetre);
    const applyRide=suspension(assembly,car.wheels.map(w=>test ? w:w.parent!),layout,chassis);
    function level() {
      dynamics.reset();
      settle();
    }
    level();
    const wipers=automaticWipers(body,model==="sierra");
    const detail=autoDetail(body,parkedImage.invalidate);
    const illuminateCar=vehicleLighting(body,car.wheels,model,layout);
    const road=captureRoad(model,paint,car.wheels,motion,street);
    const capture=()=>road(telemetryRef.current,wipers?.phase,wipers?.motion.water);
    const cup=takeaway(body,model,street);
    const movePanels=test ? undefined:inspection(body);
    const roof=integra ? body.getObjectByName("Moonroof"):undefined;
    const listen="engine" in car ? engineListener(camera,assembly,car.engine,model,body.getObjectByName("Hood")):undefined;
    if(!test) paintwork(body,paint);
    assembly.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      // A camera-facing halo has no opaque surface in the sun pass.
      if (object.material.blending===THREE.AdditiveBlending) return;
      object.castShadow = true;
      object.receiveShadow = true;
    });
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let hoveredAnnotation: ComponentAnnotation | null = null;
    const findAnnotation = (object: THREE.Object3D) => {
      let current: THREE.Object3D | null = object;
      while (current) {
        const annotation = current.userData.componentAnnotation as ComponentAnnotation | undefined;
        if (annotation) return annotation;
        current = current.parent;
      }
      return null;
    };
    const onPointerMove = (event: PointerEvent) => {
      if (body.visible && !appliedCutaway) return;
      const bounds = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
        -((event.clientY - bounds.top) / bounds.height) * 2 + 1
      );
      raycaster.setFromCamera(pointer, camera);
      hoveredAnnotation = null;
      for (const hit of raycaster.intersectObjects(assembly.children, true)) {
        let node:THREE.Object3D|null=hit.object;
        while(node?.visible) node=node.parent;
        if(node) continue;
        const annotation = findAnnotation(hit.object);
        if (annotation) {
          hoveredAnnotation = annotation;
          break;
        }
      }
      renderer.domElement.style.cursor = hoveredAnnotation ? "pointer" : "grab";
    };
    const onPointerLeave = () => {
      hoveredAnnotation = null;
      renderer.domElement.style.cursor = "grab";
    };
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerleave", onPointerLeave);

    const followSlope=chaseSlope(camera.position,orbit.target,vehicleRig.quaternion);
    function frameChase() {
      frameDrive(camera, orbit, vehicleRig, layout);
      followSlope(incline.rotation.z);
    }
    let view: Viewpoint = "Overview";
    frameRef.current = (next) => {
      if (sceneModeRef.current === "drive") {
        if (!street.pose) frameChase();
        return;
      }
      view = next;
      frameVehicle(camera, orbit, vehicleRig, view, layout,v8);
      if (view in viewpoints) parked?.frame();
      else if(view==="Engine" && integra) parked?.frame(camera.position.distanceTo(orbit.target));
      else parked?.clear();
    };
    const sizeBuffer = () => {
      const width = Math.max(mount.clientWidth, 1);
      const height = Math.max(mount.clientHeight, 1);
      resolution.resize(width,height,window.devicePixelRatio,sceneModeRef.current==="drive",performance.now());
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const resize = () => {
      sizeBuffer();
      if (street.pose || seated) return;
      if (sceneModeRef.current === "drive") frameChase();
      else frameRef.current?.(view);
    };
    let seated=false;
    // Changing the drawing buffer erases the last frame. A layout change
    // such as entering Walk can arrive after rendering, just before paint.
    let resizePending = false;
    const resizeObserver = new ResizeObserver(() => { resizePending = true; });
    resizeObserver.observe(mount);
    resize();

    const onDrivetrain = (event: Event) => {
      telemetryRef.current = (event as CustomEvent<DrivetrainTelemetry>).detail;
    };
    window.addEventListener("engine:drivetrain", onDrivetrain);

    let frameId = 0;
    let lastFrame = performance.now();
    let lastReadout = 0, showedRear=false;
    let displayed:DrivetrainTelemetry | undefined;
    let labelsActive = false;
    let appliedCutaway = false;
    let appliedSceneMode: PowertrainSceneMode | null = null;
    let lastDriveThrottle = -1;
    let lastDriveBrake = -1;
    const onPowerCut = () => {
      // A new touch at the same pressure must reach the engine even if
      // both actions happened between two frames.
      lastDriveThrottle = 0;
      driveControls.cutPower();
    };
    window.addEventListener("engine:power-cut", onPowerCut);
    let lastRoad: {lateral:number; grip:number; grade:number} | undefined;
    const finalDrive = document.getElementById("finalDrive") as HTMLInputElement | null;
    const driveForward = new THREE.Vector3();
    const driveFocus = new THREE.Vector3();
    const driveCameraDelta = new THREE.Vector3();
    const driveRearAxleLocal = new THREE.Vector3(layout.rearAxleX, 0, 0);
    const driveRearAxleBeforeTurn = new THREE.Vector3();
    const driveRearAxleAfterTurn = new THREE.Vector3();
    const lastPosition = new THREE.Vector3();
    let start = cityEntry || sceneModeRef.current === "drive" ? positions.truck : home.truck;
    const crossing=model==="integra" || model==="sierra" ? pedestrianBrake(model,layout.rearAxleX/unitsPerMetre):undefined;
    const obstacle=roadContact(driveEnvironment.blocked,()=>{
      window.dispatchEvent(new CustomEvent("engine:drive-input",{detail:{blockedTravel:null}}));
    });
    const stop = (blockedTravel?:BlockedTravel) => {
      crossing?.clear();
      const brake=blockedTravel ? driveControls.impact() : 0;
      if (!blockedTravel) driveControls.clear();
      window.dispatchEvent(new CustomEvent("engine:drive-input", { detail: { reset:true, throttle:0, brake, blockedTravel } }));
      lastDriveThrottle=lastDriveBrake=-1;
    };
    function holdWhileAway(held:boolean) {
      crossing?.clear();
      obstacle.clear();
      window.dispatchEvent(new CustomEvent("engine:drive-input",{detail:{reset:true,throttle:0,brake:held?100:0}}));
      driveControls.changeSeat();
      level();
      lastDriveThrottle=lastDriveBrake=-1;
    }
    function leaveStreet() {
      if (!street.pose) return;
      driveEnvironment.exit();
      holdWhileAway(false);
      orbit.enabled=true;
      frameChase();
    }
    const place = (p: Point & { heading: number; height?:number }) => {
      leaveStreet();
      obstacle.clear();
      vehicleRig.position.set(p.x * unitsPerMetre, (p.height??farmRoad(p.x,p.z)??groundAt(p.x,p.z)) * unitsPerMetre, p.z * unitsPerMetre);
      vehicleRig.rotation.set(0,-p.heading,0);
      level();
      frameChase();
      street.indicators.select(null);
    };
    function relocate(p:Point & {heading:number;height?:number}) {
      street.guidance=undefined;
      start = { ...home.truck, ...p, height:p.height??farmRoad(p.x,p.z)??groundAt(p.x,p.z) };
      place(start);
      stop();
    }
    travelRef.current = p=>relocate({x:p.x,z:p.z,heading:p.heading});
    const syncSceneMode = () => {
      const mode = sceneModeRef.current;
      if (mode === appliedSceneMode) return;
      if (appliedSceneMode !== null) sizeBuffer();
      appliedSceneMode = mode;
      displayed = undefined;
      const driving = mode === "drive";
      if (!driving) {
        crossing?.clear();
        obstacle.clear();
        leaveStreet();
      }
      driveControls.clear();
      driveEnvironment.setVisible(driving);
      showroom.setVisible(!driving);
      camera.near = driving ? 0.55 : 0.1;
      camera.far = driving ? roadRange * unitsPerMetre : 1000;
      orbit.maxPolarAngle = driving ? Math.PI / 2 : Math.PI;
      orbit.zoomToCursor = !driving;
      if (driving) {
        parked?.clear();
        place(start);
      } else {
        street.indicators.select(null);
        vehicleRig.position.set(0,0,0);
        vehicleRig.rotation.set(0,0,0);
        level();
        if (lastRoad) {
          window.dispatchEvent(new CustomEvent("engine:drive-input", { detail: { throttle: 0, brake: 0, parkingBrake: false, tuning:{grip:1,grade:0,lateral:0} } }));
          lastRoad=undefined;
          lastDriveThrottle=lastDriveBrake=-1;
        }
        frameRef.current?.(view);
      }
    };
    const updateDriveMode = (state: DrivetrainTelemetry, dt: number) => {
      if (sceneModeRef.current !== "drive") return;
      const travelMode=street.boardLoop || street.joinRide || street.joinFerry || street.album.start;
      street.album.start=false;
      if(!street.pose && street.valet.pending && driveEnvironment.handOver(vehicleRig,state.vehicleSpeed)){
        holdWhileAway(true);
        orbit.enabled=false;
        street.guidance=undefined;
      }
      if(street.valet.transfer)street.toggle=false;
      if (street.toggle || street.valet.drive || travelMode && !street.pose) {
        street.toggle=false;
        if (street.pose) leaveStreet();
        else if ((travelMode || Math.abs(state.vehicleSpeed)<.65) && driveEnvironment.enter(vehicleRig)) {
          holdWhileAway(true);
          orbit.enabled=false;
        } else street.boardLoop=street.joinRide=street.joinFerry=false;
      }
      if (street.pose) {
        const fob=street.pickup;
        const next=fob?.display??street.demo;
        if(next) {
          // Place the outgoing rig before the city publishes its final pose.
          // The next drivetrain starts at that pose, including basement height.
          relocate(fob ? fob.pickup??galleryPickup:delivery);
          chooseRef.current(next,fob?.paint.slice(1));
          return;
        }
        if (state.brake<98 || state.throttle>0) holdWhileAway(true);
        return;
      }
      const input = driveControls.read();
      // Hold the stationary car against idle creep. Throttle releases it.
      if (street.parking?.wash?.active && !input.throttle) input.brake=100;
      if (input.reset) {
        street.guidance=undefined;
        place(home.truck);
        stop();
        return;
      }
      lastPosition.copy(vehicleRig.position);
      const lastYaw = vehicleRig.rotation.y;
      const lateral = Math.round(Math.abs(dynamics.lateral)*5)/5;
      const gravel=onGravel(vehicleRig.position.x/unitsPerMetre,vehicleRig.position.z/unitsPerMetre);
      const grip=tireGrip(Math.round(driveEnvironment.wetAt(vehicleRig)*50)/50)*
        (vehicleRig.position.z>=trailStart*unitsPerMetre ? .72:gravel ? .81:1);
      // Slip slows the wheels relative to the vehicle. Integrate the road
      // position from the chassis velocity, not the shaft tachometer.
      const speed=state.vehicleSpeed*(state.rollingGear==="R" ? -1:1);
      if(crossing?.update(driveEnvironment.surroundings,driveEnvironment.sightLine,dt,
        vehicleRig.position.x/unitsPerMetre,vehicleRig.position.z/unitsPerMetre,-lastYaw,
        state.running && state.transmission==="D" && state.rollingGear==="D",
        speed,motion.curvature*unitsPerMetre,grip)==="Brake") {
        if(input.throttle)driveControls.cutPower();
        input.throttle=0;
        input.brake=100;
      }
      const roadGrade = THREE.MathUtils.clamp(Math.round(grade*200)/200,-.42,.42);
      if (
        input.throttle !== lastDriveThrottle ||
        input.brake !== lastDriveBrake ||
        !lastRoad || lastRoad.lateral!==lateral || lastRoad.grip!==grip || lastRoad.grade!==roadGrade
      ) {
        lastRoad={lateral,grip,grade:roadGrade};
        window.dispatchEvent(
          new CustomEvent("engine:drive-input", {
            detail: {
              throttle:input.throttle!==lastDriveThrottle ? input.throttle:undefined,
              brake:input.brake!==lastDriveBrake ? input.brake:undefined,
              tuning:lastRoad,
            },
          })
        );
        lastDriveThrottle = input.throttle;
        lastDriveBrake = input.brake;
      }

      const path=dynamics.step(dt,speed,input.steering,grip*normalLoad(roadGrade),tuning.read().steering,0,0,roadGrade);
      const travel=path.distance*unitsPerMetre*Math.cos(incline.rotation.z);
      const yawDelta=-path.rotation;
      if (Math.abs(yawDelta) > 0.000001) {
        vehicleRig.localToWorld(driveRearAxleBeforeTurn.copy(driveRearAxleLocal));
        vehicleRig.rotation.y += yawDelta;
        vehicleRig.localToWorld(driveRearAxleAfterTurn.copy(driveRearAxleLocal));
        vehicleRig.position.add(driveRearAxleBeforeTurn.sub(driveRearAxleAfterTurn));
      }
      // The vehicle's front axle is on the negative X side of the existing model.
      // Driving forward must therefore use local -X, not local +X.
      driveForward.set(-1, 0, 0).applyQuaternion(vehicleRig.quaternion).normalize();
      // Translate along the chord of the rear axle's arc, not its final tangent.
      const half=yawDelta*.5;
      const chord=half ? travel*Math.sin(half)/half:travel;
      vehicleRig.position.addScaledVector(driveForward.applyAxisAngle(vehicleRig.up,-half),chord);
      vehicleRig.position.x-=driveForward.z*path.drift*unitsPerMetre;
      vehicleRig.position.z+=driveForward.x*path.drift*unitsPerMetre;
      driveForward.applyAxisAngle(vehicleRig.up,half);

      const hit=obstacle.hit(vehicleRig.position,vehicleRig.rotation.y,speed);
      if (hit) {
        vehicleRig.position.copy(lastPosition);
        vehicleRig.rotation.y = lastYaw;
        level();
        driveForward.set(-1,0,0).applyQuaternion(vehicleRig.quaternion);
        stop(hit);
      }
      settle(dt,false);
      // Rotate the chase offset along with the vehicle; preserve manual orbit.
      const turn = vehicleRig.rotation.y - lastYaw;
      if (turn) camera.position.sub(orbit.target).applyAxisAngle(vehicleRig.up,turn).add(orbit.target);
      if (orbit.enabled) followSlope(incline.rotation.z,dt);
      driveFocus.copy(vehicleRig.position).addScaledVector(driveForward, -layout.chassisFrameCenterX);
      driveFocus.y += driveHeight(layout);
      // Translate the existing orbit camera by the target delta. This retains
      // the angle the user chose with drag while keeping the vehicle centered.
      driveCameraDelta.copy(driveFocus).sub(orbit.target);
      camera.position.add(driveCameraDelta);
      orbit.target.copy(driveFocus);
    };
    const animate = (now: number) => {
      const elapsed = (now-lastFrame)/1000;
      const realDt = Math.min(elapsed, 0.05);
      lastFrame = now;
      if (graphicsPaused() || !driveEnvironment.prepare(sceneModeRef.current==="drive")) {
        frameId = requestAnimationFrame(animate);
        return;
      }
      const state = telemetryRef.current;
      const dt = Math.min(elapsed,.1)*state.timeScale;
      if (resizePending) {
        resizePending = false;
        resize();
      }
      syncSceneMode();
      // A brake hold still needs the live drivetrain, contact checks and city.
      // Limit only the two camera passes, and only once the car has stopped.
      const inactive = document.hidden || (street.drivePad.held() && !street.drivePad.panelPressure());
      const covered = inactive && state.vehicleSpeed===0 && !street.album.shutter;
      const walker=street.pose && !street.keys.size && !street.lookDrag && !street.walkBlocked &&
        !street.trip && !street.bus && !street.cycle && !street.ride ? street.pose:undefined;
      const draw = resolution.frame(inactive && !covered ? undefined : now,covered,walker);
      const outputSpeed = state.outputRpm * Math.PI / 30;
      const wheelAngularSpeed = outputSpeed * (state.rollingGear==="R" ? -1:1);
      updateDriveMode(state, dt);
      const inSeat=!!cockpit && driverViewRef.current && sceneModeRef.current==="drive" && !street.pose;
      const rearCamera=inSeat && state.transmission==="R" && street.drivePad.rearCamera();
      vehicleRig.visible=!rearCamera && !(inSeat && street.drivePad.clearDriver());
      guides(rearCamera && street.drivePad.parkingGuides(),incline,motion.curvature*unitsPerMetre);
      if(car.driver) car.driver.visible=sceneModeRef.current==="drive" && !street.pose && !inSeat;
      if(seated!==inSeat) {
        seated=inSeat;
        cockpit?.setActive(seated);
        orbit.enabled=!seated && !street.pose;
        if(!seated && orbit.enabled && sceneModeRef.current==="drive") {
          camera.near=.55;
          frameChase();
        }
      }
      street.indicators.tick(elapsed,motion.steer);
      appliedCutaway=cutawayEnabledRef.current;
      car.cutaway(appliedCutaway);
      body.visible = bodyVisibleRef.current;
      car.update(state,dt,wheelAngularSpeed,street.indicators,Number(finalDrive?.value ?? (v8 ? l84.finalDrive:3.8)),
        sceneModeRef.current==="drive" && !labelsVisibleRef.current && street.inspection.open!=="Hood",
        sceneModeRef.current==="drive" ? street.headlights.mode(model,state.running):"auto",
        sceneModeRef.current==="drive" ? driveEnvironment.lampLevel:0);
      const exhaust=vapor(state,dt,(driveEnvironment.front?.rain.value ?? 0)>.2);
      if (body.visible && !appliedCutaway && hoveredAnnotation) onPointerLeave();

      if (orbit.enabled) orbit.update();
      chase.update(sceneModeRef.current === "drive" && orbit.enabled && !street.pose && !inSeat);
      parked?.update();
      const front=driveEnvironment.front;
      const wash=front ? street.parking?.wash:undefined;
      const spray=detail(wash,elapsed);
      if(front && (weather()==="Rain" || wash?.active)) street.roofOpen=false;
      wipers?.update(wash ? spray:driveEnvironment.glassRain(vehicleRig),front?.clock.value??0,
        front ? realDt:2,!!front && !street.pose,undefined,state.vehicleSpeed);
      if (sceneModeRef.current === "drive") {
        if (orbit.enabled && !street.pose && !inSeat) garageView.frame(vehicleRig,driveEnvironment.bay(vehicleRig),driveEnvironment.cameraReach);
        const mirror=cockpit?.pose(vehicleRig,state.transmission==="R",rearCamera);
        tires.speed=state.vehicleSpeed;
        tires.lateral=dynamics.lateral;
        tires.slip=dynamics.slip;
        tires.brakeSlip=state.brakeSlip??0;
        tires.absPulses=state.absActive ? state.absPulses??0:0;
        tires.gravel=vehicleRig.position.z>=trailStart*unitsPerMetre ||
          onGravel(vehicleRig.position.x/unitsPerMetre,vehicleRig.position.z/unitsPerMetre);
        tires.cabin=inSeat;
        tires.opening=inSeat ? openFraction(roof):0;
        driveEnvironment.update(vehicleRig,realDt,body.visible && !appliedCutaway,capture,state,mirror,inSeat,tires,wipers?.motion);
        if(draw) cockpit?.update(vehicleRig,state,now,renderer,scene,street.indicators,
          driveEnvironment.surroundings,motion.curvature*unitsPerMetre,street.guidance?.state,driveEnvironment.station);
        start = positions.truck;
      }
      const onStreet=sceneModeRef.current==="drive";
      listen?.(inSeat ? "cabin":!onStreet && view==="Engine" ? "engine":"exterior",
        tires.opening,onStreet && !!street.pose,driveEnvironment.sightLine);
      // Show gear changes on the next frame. Ordinary readings remain sampled.
      if (!displayed || showedRear!==rearCamera || now - lastReadout > 100 || shifterChanged(displayed,state)) {
        if (sceneModeRef.current==="drive") {
          const z=vehicleRig.position.z/unitsPerMetre;
          const showTravel=(appliedCutaway || !body.visible) && z>=trailStart && z<=summit;
          const trail=showTravel ? {travel:{...travel},grade:-Math.tan(incline.rotation.z),
            roll:incline.rotation.x+dynamics.ride.roll}:undefined;
          const alert=rearCamera ? rearAlert(vehicleRig,model,driveEnvironment.surroundings,
            motion.curvature*unitsPerMetre,layout.rearAxleX/unitsPerMetre):undefined;
          setReadout({ ...state,trail,rearAlert:alert,frontAlert:crossing?.alert });
        } else if (!displayed || studioReadoutChanged(displayed,state)) {
          setReadout(state);
        }
        showedRear=rearCamera;
        displayed = state;
        lastReadout = now;
      }
      let movingPanel=false;
      if(movePanels) {
        const intact=body.visible && !appliedCutaway;
        const driving=sceneModeRef.current==="drive";
        const panel=driving ? street.inspection.open ?? "":view;
        movingPanel=!!movePanels(intact ? panel:"",intact ? realDt:2,intact && (driving ? street.roofOpen:view==="Roof"));
      }
      const showCar=sceneModeRef.current==="drive" && body.visible && !appliedCutaway;
      shadow.update(showCar,driveEnvironment.lampLevel);
      illuminateCar(vehicleRig,showCar,driveEnvironment.lampLevel,street.inspection.open,state.running,realDt,
        driveEnvironment.nearbyLamps,driveEnvironment.daylight);
      cup(now,camera,seated,showCar,state.vehicleSpeed);
      const showLabels = labelsVisibleRef.current || !!hoveredAnnotation;
      if (showLabels || labelsActive)
        positionLabels(annotations, camera, mount, labelsVisibleRef.current, hoveredAnnotation);
      labelsActive = showLabels;
      // Keep live inspection, city motion and the last exhaust puffs visible.
      const animated = sceneModeRef.current==="drive" || !(view in viewpoints) ||
        appliedCutaway || !body.visible || movingPanel || exhaust || !!street.indicators.mode;
      if(draw && parkedImage.needed(state,animated)) driveEnvironment.render(renderer,vehicleRig);
      garageView.restore();
      if(street.album.shutter) shoot(street,renderer.domElement);
      frameId = requestAnimationFrame(animate);
    };
    frameId = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("engine:drivetrain", onDrivetrain);
      window.removeEventListener("engine:power-cut", onPowerCut);
      renderer.domElement.removeEventListener("webglcontextrestored",restored);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      resizeObserver.disconnect();
      chase.dispose();
      parked?.clear();
      cancelAnimationFrame(frameId);
      car.cutaway(false);
      orbit.dispose();
      cockpit?.dispose();
      obstacle.clear();
      driveControls.dispose();
      frameRef.current = null;
      travelRef.current = null;
      showroom.dispose();
      driveEnvironment.dispose();
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        if (object instanceof THREE.InstancedMesh) object.dispose();

        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => {
          for (const value of Object.values(material)) if (value instanceof THREE.Texture) value.dispose();
          material.dispose();
        });
      });
      annotations.forEach(({ element }) => element.remove());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [model,paint,street,tuning]);

}
