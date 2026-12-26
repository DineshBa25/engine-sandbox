import * as T from "three";
import { canvasMap, mesh, paint, type Point, type Shapes } from "./geometry";
import { cycle, cylinderPose, cylinders, type EngineDisplay } from "./engineCycle";
import type { Flight } from "./flight";

const colors = { air: "#59d7ff", fuel: "#ffce4d", exhaust: "#ff694b" };
type Stream = keyof typeof colors;

function path(points: Point[]) {
  return new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
}

// The tube's U coordinate follows the actual manifold from inlet to outlet.
// One travelling highlight map per fluid, shared by all four branches.
function streamMap() {
  const map = canvasMap(256, 4, c => {
    const pulse = c.createLinearGradient(0, 0, 256, 0);
    pulse.addColorStop(0, "#222");
    pulse.addColorStop(0.55, "#222");
    pulse.addColorStop(0.88, "#fff");
    pulse.addColorStop(0.96, "#fff");
    pulse.addColorStop(1, "#222");
    c.fillStyle = pulse;
    c.fillRect(0, 0, 256, 4);
  });
  map.wrapS = T.RepeatWrapping;
  map.repeat.x = 3;
  return map;
}

function exhaustMist(engine: T.Group) {
  const cloud = canvasMap(128, 128, c => {
    for (let i = 0; i < 18; i++) {
      const x = 64 + 22 * Math.sin(i * 4.6), y = 64 + 24 * Math.cos(i * 2.1);
      const puff = c.createRadialGradient(x, y, 1, x, y, 38);
      puff.addColorStop(0, "#ffffff8c");
      puff.addColorStop(1, "#ffffff00");
      c.fillStyle = puff;
      c.fillRect(0,0,128,128);
    }
  });
  const plumes = new T.Group();
  engine.add(plumes);
  const wisps = [-1,1].flatMap(side => Array.from({length: 12}, (_, i) => {
    const mat = new T.SpriteMaterial({ map: cloud, depthWrite: false, color: "#d5e1eb" });
    const sprite = new T.Sprite(mat);
    plumes.add(sprite);
    return { side, i, sprite };
  }));
  return (phase: number, strength: number, speed: number) => {
    plumes.visible = strength > 0;
    if (!plumes.visible) return;
    for (const { side, i, sprite } of wisps) {
      const age = (phase + i / 12 + (side > 0 ? 0.5 : 0)) % 1;
      const drift = Math.sin(9 * age + i * 2.4);
      const size = 0.12 + age * 0.52;
      sprite.scale.set(size, size, 1);
      sprite.material.rotation = i + age * 2;
      sprite.material.opacity = strength * (1 - age) ** 1.35 * (0.32 + 0.13 * Math.cos(phase * 4 * Math.PI - age * 11));
      sprite.position.set(
        -1.017 + age * (0.96 + Math.min(1.5, speed / 32)),
        0.606 - 0.28 * (1 - Math.exp(-age * 5)) + age * (0.12 + drift * 0.055),
        side * (0.15 + age * (0.38 + drift * 0.085))
      );
    }
  };
}

export function addEngineFlow(engine: T.Group, cowling: T.Group, model: T.Group, shapes: Shapes) {
  const { rod } = shapes;
  const maps = { air: streamMap(), fuel: streamMap(), exhaust: streamMap() };
  const steel = paint("#9da9b4", 0.64);
  const dark = paint("#151c23", 0.42);
  const pipes: { material: T.MeshStandardMaterial; kind: Stream; number?: number }[] = [];
  function conduit(kind: Stream, radius: number, points: Point[], number?: number) {
    const material = paint({air:"#94afc3", fuel:"#b28041", exhaust:"#aa6242"}[kind], 0.54, 0.35);
    material.emissive.set(colors[kind]);
    material.emissiveMap = maps[kind];
    mesh(engine, new T.TubeGeometry(path(points), 40, radius, 12, false), material);
    pipes.push({material, kind, number});
  }

  // Air box below the prop shaft; fuel divider on the accessory end of the case.
  rod(engine, dark, [-1.96,1.038,0],[-1.856,1.038,0],0.071);
  rod(engine, steel, [-1.951,1.038,0],[-1.929,1.038,0],0.075);
  conduit("air", 0.052, [[-1.92,1.038,0],[-1.82,1.02,0],[-1.74,0.925,0],[-1.53,0.91,0]]);
  rod(engine, steel, [-1.53,0.905,0],[-1.53,0.96,0],0.073);
  rod(engine, dark, [-1.228,1.41,-0.09],[-1.228,1.464,-0.09],0.048);
  rod(engine, steel, [-1.228,1.46,-0.09],[-1.228,1.475,-0.09],0.052);
  for (const { x, side, number } of cylinders) {
    conduit("air", 0.024, [[-1.53,0.922,0], [x,0.908,0.177*side],
      [x-0.047,1.018,0.269*side], [x-0.042,1.178,0.377*side]], number);
    conduit("fuel", 0.007, [[-1.228,1.464,-0.09], [-1.31,1.46,0.135*side],
      [x-0.04,1.413,0.239*side], [x-0.055,1.36,0.346*side], [x-0.042,1.271,0.377*side]], number);
    conduit("exhaust", 0.029, [[x+0.042,1.21,0.399*side], [x+0.04,1.012,0.356*side],
      [x+0.049,0.953,0.314*side], [-1.204,0.908,0.243*side]], number);
  }
  const wash = new T.Group();
  engine.add(wash);
  const trail = new T.MeshBasicMaterial({ alphaMap: maps.air, color: colors.air, transparent: true,
    depthWrite: false, toneMapped: false });
  for (const side of [-1, 1]) {
    conduit("exhaust", 0.04, [[-1.21,0.909,side*0.243], [-1.15,0.84,side*0.18],
      [-1.14,0.755,side*0.15], [-1.02,0.61,side*0.15]]);
    rod(engine, dark, [-1.021,0.611,side*0.15],[-1.017,0.606,side*0.15],0.032);
    // The exposed ends are still visible with the cowling closed.
    rod(cowling, steel, [-1.14,0.768,side*0.15],[-1.02,0.61,side*0.15],0.039);
    rod(cowling, dark, [-1.02,0.61,side*0.15],[-1.017,0.606,side*0.15],0.031);
    for (let i = 0; i < 4; i++) {
      const z = side * (0.2 + i * 0.066);
      const stream = path([[-2.5-i*0.064,1.26+i*0.028,z*1.28], [-2.03,1.31,z],
        [-1.78,1.377,z], [-1.44,1.368,z*1.1], [-1.24,1.31,z*1.43],
        [-1.121,1.11,z*1.52], [-1.078,0.927,z*1.62]]);
      mesh(wash, new T.TubeGeometry(stream, 60, 0.006, 6, false), trail);
    }
  }
  const smoke = exhaustMist(model);
  return (s: Flight, { exposed, flow, inspecting }: EngineDisplay) => {
    // Trace slow-motion crank travel in inspection; use the accumulated
    // display phase at full RPM so the pulses don't alias at low frame rates.
    const phase = inspecting ? s.propAngle / cycle : s.flowPhase;
    const running = s.ignition && s.rpm > 0;
    const air = Math.min(1, s.rpm / 700) * (0.57 + s.throttle / 235);
    const fuel = running ? Math.min(1, s.flow / 7 + 0.38) : 0;
    const exhaust = running ? Math.min(1, 0.52 + s.power / 300) : 0;
    smoke(phase, flow ? exhaust * (exposed ? 1 : 0.53) : 0, s.speed);
    if (!exposed) return;
    maps.air.offset.x = -phase * 4;
    maps.fuel.offset.x = -phase * 3;
    maps.exhaust.offset.x = -phase * 5;
    wash.visible = flow && air > 0;
    trail.opacity = air;
    for (const { material, kind, number } of pipes) {
      const pose = number ? cylinderPose(s.propAngle, number) : null;
      const lift = pose ? (kind === "exhaust" ? pose.exhaust : pose.intake) / 0.014 : 1;
      const strength = kind === "air" ? air : kind === "fuel" ? fuel : exhaust;
      material.emissiveIntensity = flow ? (inspecting ? 0.24 : 0) + strength * (0.45 + lift * 2) : 0;
    }
  };
}
