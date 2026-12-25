import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { studioEnvironment } from "../components/studioEnvironment";
import { createAirframe } from "./airframe";
import { createCity } from "../city/world";
import { createCityEntry } from "../city/entry";
import { sceneResolution } from "../city/resolution";
import { roadCompanion } from "../city/companions";
import { studioGrid } from "../components/studioGrid";
import { mesh } from "./geometry";
import type { Flight, View } from "./flight";
import { pilotLook } from "./pilotLook";
import { engineDisplay, type Inspection } from "./engineCycle";
import { projectLabels } from "./engineLabels";
import { fitHangar, hangarDistance } from "./hangarFraming";

function studioFloor() {
  const floor = new T.Group();
  floor.add(studioGrid(32, .53));
  const shadow = mesh(floor, new T.PlaneGeometry(32, 32),
    new T.ShadowMaterial({ opacity: 0.49, depthWrite: false }), [0, 0.001, 0]);
  shadow.rotation.x = -Math.PI / 2;
  shadow.receiveShadow = true;
  return floor;
}

export function createScene(mount: HTMLDivElement) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  const resolution = sceneResolution(renderer);
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.toneMappingExposure = 0.85;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  mount.appendChild(renderer.domElement);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(32, 1, 0.055, 14000);
  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.14;
  orbit.zoomToCursor = true;
  orbit.maxDistance = 65;
  orbit.minDistance = 0.65;
  const studio = studioFloor();
  const craft = createAirframe();
  const heading = new T.Group();
  const attitude = new T.Group();
  craft.plane.position.y = -1.18;
  craft.engine.position.y = craft.plane.position.y;
  attitude.add(craft.plane, craft.engine);
  const landing=new T.SpotLight("#ffefdb",0,114,.31,.68,1);
  landing.position.set(-2.57,.35,0);
  landing.target.position.set(-30,-1.18,0);
  attitude.add(landing,landing.target);
  heading.add(attitude);
  scene.add(studio, heading);
  let field: ReturnType<typeof createCity> | undefined;
  let car: ReturnType<typeof roadCompanion> | undefined;
  const entry=createCityEntry(renderer.domElement,()=>{
    car = roadCompanion();
    field = createCity("plane",car.root,car.update);
    scene.add(field.world);
  });
  const haze = new T.FogExp2("#c1d9ed", 0.00034);
  const skyLight = new T.HemisphereLight("#ebf2ff", "#9da9c0", 1.08);
  const sun = new T.DirectionalLight("#fff6ea", 1.96);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.1, far: 64 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.012;
  sun.shadow.radius = 3;
  const rim = new T.DirectionalLight("#c2dcff", 1.07);
  rim.position.set(3, 3, -6);
  scene.add(skyLight, sun, sun.target, rim);
  const environment = studioEnvironment(scene,renderer);
  scene.environmentIntensity = 0.52;

  let view: View = "exterior";
  let lastHeading = 0;
  const pivot = new T.Vector3();
  const offset = new T.Vector3();
  const up = new T.Vector3(0, 1, 0);
  let dirty = true;
  // An idle, parked aircraft normally skips drawing until something changes.
  const invalidate = () => { dirty = true; };
  const restore = () => { invalidate(); resolution.invalidate(); };
  renderer.domElement.addEventListener("webglcontextrestored",restore);
  const look = pilotLook(camera, renderer.domElement, invalidate);
  let engineAspect = 1;
  let layoutChanged = true;
  const tools = new ResizeObserver(() => { layoutChanged = dirty = true; });
  let headingBar: Element | null = null;
  let cameraBar: Element | null = null;
  function frameOutside(angle: "side" | "exterior") {
    // The engine view unmounts the heading. Bind after React restores it.
    if (!headingBar?.isConnected || !cameraBar?.isConnected) {
      tools.disconnect();
      headingBar = mount.parentElement?.querySelector(".sim-heading") ?? null;
      cameraBar = mount.parentElement?.querySelector(".sim-camera-row") ?? null;
      if (!headingBar || !cameraBar) return;
      tools.observe(headingBar);
      tools.observe(cameraBar);
    }
    const stage = mount.getBoundingClientRect();
    if (!stage.width || !stage.height) return;
    const heading = headingBar.getBoundingClientRect();
    const cameras = cameraBar.getBoundingClientRect();
    fitHangar(camera, angle, stage.width, stage.height,
      heading.height ? heading.bottom-stage.top : 0,
      cameras.height ? cameras.top-stage.top : stage.height);
    layoutChanged = false;
  }
  const resetCamera = (next: View, state: Flight, mounted = false) => {
    view = next;
    layoutChanged = dirty = true;
    if (camera.view?.enabled) camera.clearViewOffset();
    if (state.runway || (view !== "side" && view !== "exterior")) {
      tools.disconnect();
      headingBar = cameraBar = null;
    }
    orbit.enabled = view !== "cockpit";
    camera.fov = view === "cockpit" ? 72 : view === "chase" ? 54 : 32;
    camera.near = view === "cockpit" ? 0.025 : state.runway ? 0.22 : 0.055;
    camera.updateProjectionMatrix();
    look.enable(!orbit.enabled);
    if (!orbit.enabled) return;
    lastHeading = state.heading;
    const fit = (width: number, height: number) =>
      Math.max(width / camera.aspect, height) / (2 * Math.tan(camera.fov * Math.PI / 360));
    orbit.enableDamping = false;
    orbit.update();
    orbit.enableDamping = true;
    orbit.enablePan = !state.runway;
    orbit.zoomToCursor = !state.runway;
    orbit.maxPolarAngle = state.runway ? Math.PI * 0.52 : Math.PI;
    switch (view) {
      case "side":
        pivot.set(1.88, 1.35, 0);
        offset.set(0, 0.025, 1).setLength(hangarDistance(view,camera.aspect));
        break;
      case "engine":
        if (mounted) {
          pivot.set(-1.43, 1.18, 0);
          offset.set(-0.25, 0.55, 1).setLength(fit(2.16, 2.24));
          engineAspect = 2.16 / 2.24;
        } else {
          pivot.set(-1.51, 1.17, 0);
          offset.set(-0.21, 1, 0.53).setLength(fit(1.68, 2.03));
          engineAspect = 1.68 / 2.03;
        }
        break;
      case "chase":
        pivot.set(-2, 1.54, 0);
        offset.set(1, state.height > 50 ? 0.49 : 0.17, 0).setLength(fit(18, 12) + 7);
        break;
      case "exterior":
        pivot.set(1.57, 1.31, 0);
        offset.set(-0.78, 0.087, 1).setLength(hangarDistance(view,camera.aspect));
        break;
    }
    pivot.applyAxisAngle(up, -state.heading);
    offset.applyAxisAngle(up, -state.heading);
    orbit.target.copy(pivot);
    camera.position.copy(pivot).add(offset);
    orbit.update();
  };
  orbit.addEventListener("change",invalidate);
  let inCity = false;
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = mount;
    if (!w || !h) return;
    const aspect = w / h;
    if (orbit.enabled && camera.aspect !== aspect && camera.position.lengthSq() > 1) {
      const fitAspect = view === "engine" ? engineAspect : view === "exterior" ? 9.7 / 5.8 : 1.8;
      const scale = !inCity && (view === "exterior" || view === "side")
        ? hangarDistance(view,aspect) / hangarDistance(view,camera.aspect)
        : Math.min(fitAspect, camera.aspect) / Math.min(fitAspect, aspect);
      camera.position.sub(orbit.target).multiplyScalar(scale).add(orbit.target);
    }
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    look.resize();
    resolution.resize(w,h,window.devicePixelRatio,inCity);
    layoutChanged = dirty = true;
  };
  const observer = new ResizeObserver(resize);
  observer.observe(mount);
  resize();

  let previous: number[] = [];
  let lastInspection: Inspection | undefined;
  function draw(s: Flight, inspection: Inspection, labels: HTMLDivElement | null,
    now:number, covered:boolean, paused:boolean) {
    if (inCity !== s.runway) {
      inCity = s.runway;
      resize();
    }
    const still = paused && !covered;
    if (!resolution.frame(still ? undefined : now,covered)) return;
    if (layoutChanged && !s.runway && (view==="exterior" || view==="side")) frameOutside(view);
    if (inspection !== lastInspection) dirty = true;
    lastInspection = inspection;
    // A manually paused aircraft only needs a new frame when the pilot
    // changes the view or the canvas is resized or restored.
    if (still && !dirty) return;
    if (!s.runway && s.rpm === 0 && !s.ignition) {
      const parts = [s.propAngle, s.flapAngle, s.aileron, s.elevator, s.rudder, s.throttle, s.mixture, +s.brake];
      if (!dirty && parts.every((v,i) => Math.abs(v - previous[i]) < 0.0001)) return;
      previous = parts;
    }
    dirty = false;
    const display = engineDisplay(view, inspection);
    studio.visible = !s.runway && display.showPlane;
    landing.visible=s.runway;
    scene.fog = s.runway ? haze : null;
    if (field) {
      if (field.world.visible && !s.runway) field.pause();
      field.world.visible = s.runway;
      // Keep the aircraft and orbit camera near the origin, even on long flights.
      field.world.position.set(-s.x, -s.height, -s.z);
    }
    const gearDrop = (s.pitch < 0 ? -1.56 : 0.32) * Math.sin(s.pitch) + 1.27 * Math.abs(Math.sin(s.bank));
    const wheelClearance = Math.max(0, gearDrop - s.height);
    attitude.position.y = 1.18 + wheelClearance;
    attitude.rotation.set(-s.bank, 0, -s.pitch, "ZXY");
    heading.rotation.y = -s.heading;
    if(!s.runway) {
      skyLight.color.set("#ebf2ff");
      skyLight.groundColor.set("#9da9c0");
      skyLight.intensity=1.08;
      sun.color.set("#fff6ea");
      sun.intensity=1.96;
      sun.position.set(-5,10,4);
      rim.intensity=1.07;
      scene.environmentIntensity=.52;
    }
    if (view === "cockpit") {
      craft.plane.updateWorldMatrix(true, false);
      look.update(craft.plane.matrixWorld);
    } else if (s.runway) {
      const yaw = lastHeading - s.heading;
      camera.position.applyAxisAngle(up, yaw);
      orbit.target.applyAxisAngle(up, yaw);
      lastHeading = s.heading;
      camera.position.y = Math.max(camera.position.y, 0.2 - s.height);
    }
    craft.update(s, display, view === "cockpit");
    if (orbit.enabled) orbit.update();
    if (field && s.runway) {
      field.update(s,camera);
      field.light.illuminate(scene,skyLight,sun);
      rim.intensity=.38-.24*field.light.lamps.value;
      landing.intensity=field.light.lamps.value*640;
    }
    renderer.render(scene, camera);
    if (view === "engine" && inspection.labels && labels) projectLabels(labels, camera, s.propAngle, inspection.cutaway);
  }

  function dispose() {
    entry.dispose();
    tools.disconnect();
    observer.disconnect();
    renderer.domElement.removeEventListener("webglcontextrestored",restore);
    field?.dispose();
    car?.dispose();
    look.dispose();
    orbit.dispose();
    const materials = new Set<T.Material>();
    scene.traverse((obj) => {
      if (!(obj instanceof T.Mesh || obj instanceof T.Sprite)) return;
      if (obj instanceof T.Mesh) obj.geometry.dispose();
      if (obj instanceof T.InstancedMesh) obj.dispose();
      materials.add(obj.material);
    });
    const textures = new Set<T.Texture>();
    for (const material of materials) {
      for (const prop of Object.values(material)) {
        if (prop instanceof T.Texture) textures.add(prop);
      }
      material.dispose();
    }
    textures.forEach(texture => texture.dispose());
    sun.shadow.dispose();
    environment.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  }
  const obstructed = (s: Flight) => field?.blocked(s.x,s.z,s.height,2);
  return { prepare:entry.prepare, draw, resetCamera, glance: look.glance, dispose, obstructed,
    get wet(){return field?.light.front.wet.value??0;},
    get rain(){return field?.light.front.rain.value??0;} };
}
