import {crossPlane} from "./pickup/v8";
import { cylinderPhase, sliderCrank, pinRise, shaftY, wristOffset } from "../../inlineFour";
import * as THREE from "three";
import type { DrivetrainTelemetry } from "../../engine";
import { type RoadLayout, vehicleLayout, unitsPerMetre } from "./layout";
import { createPickup } from "./pickup";
import { seatedDriver } from "../../city/fleet/driver";
import { pickupDriveline } from "./pickup/driveline";
import { createIntegra } from "./integra";
import { installBay } from "./integra/bay";
import { driverCamera } from "./driverCamera";
import { transaxle, exhaustRoute } from "./integra/transaxle";
import { rearLights, updateLights, type Indicators } from "./roadLights";
import { lensGlow } from "./lensGlow";
import {
  clamp,
  createBeltSpan,
  createCamLobeGeometry,
  cylinder,
  getExternalTangent,
  phaseToCamAngle,
} from "./geometry";
import type { RoadMotion } from "./roadMotion";
import { stickModel } from "./stickModel";

// The two Sierra engines share the accessories, output shaft and pickup driveline.
export function engineAssembly(
  integra:boolean, assembly:THREE.Group, layout:RoadLayout, motion:RoadMotion,
  camera:THREE.PerspectiveCamera, renderer:THREE.WebGLRenderer,
  addAnnotation:Parameters<typeof pickupDriveline>[5], v8=false,
) {
  type CutawayMaterial = THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
  const cutawayRegistry = {
    materials: [] as { material: CutawayMaterial; solidOpacity: number; cutawayOpacity: number }[],
    hideWhenOpen: [] as THREE.Object3D[],
    revealWhenOpen: [] as THREE.Object3D[],
  };
  const registerCutawayMaterial = (material: CutawayMaterial, cutawayOpacity: number) => {
    cutawayRegistry.materials.push({
      material,
      solidOpacity: material.opacity,
      cutawayOpacity,
    });
  };
  const metal = new THREE.MeshStandardMaterial({
    color: "#77808e",
    metalness: 0.58,
    roughness: 0.34,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: "#3a404c",
    metalness: 0.55,
    roughness: 0.38,
  });
  const pumpMetal = new THREE.MeshStandardMaterial({
    color: "#a92924",
    metalness: 0.84,
    roughness: 0.3,
    emissive: "#260606",
    emissiveIntensity: 0.45,
  });
  const turbineMetal = new THREE.MeshStandardMaterial({
    color: "#4277ba",
    metalness: 0.86,
    roughness: 0.27,
    emissive: "#06182f",
    emissiveIntensity: 0.42,
  });
  const statorMetal = new THREE.MeshStandardMaterial({
    color: "#c18a31",
    metalness: 0.82,
    roughness: 0.3,
  });
  const housingMaterial = new THREE.MeshPhysicalMaterial({
    color: "#7d8491",
    metalness: 0.5,
    roughness: 0.2,
    transparent: true,
    opacity: 0.17,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Keep every rotating driveline component coaxial with the engine crank,
  // rather than centering the converter and gearbox independently above it.
  const drivetrain = new THREE.Group();
  drivetrain.position.set(-1.52, -0.98, 0);
  assembly.add(drivetrain);

  const housing = new THREE.Mesh(
    new THREE.TorusGeometry(1.42, 0.43, 20, 96, Math.PI * 1.72),
    housingMaterial
  );
  housing.rotation.y = Math.PI / 2;
  housing.rotation.z = Math.PI * 0.13;
  drivetrain.add(housing);

  const housingRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.34, 0.065, 12, 72),
    darkMetal
  );
  housingRim.rotation.y = Math.PI / 2;
  drivetrain.add(housingRim);

  const impeller = new THREE.Group();
  impeller.position.x = -0.42;
  drivetrain.add(impeller);
  const pumpHub = cylinder(0.38, 0.3, pumpMetal);
  pumpHub.position.x = -0.08;
  impeller.add(pumpHub);

  const turbine = new THREE.Group();
  turbine.position.x = 0.42;
  drivetrain.add(turbine);
  const turbineHub = cylinder(0.38, 0.3, turbineMetal);
  turbineHub.position.x = 0.08;
  turbine.add(turbineHub);

  const bladeGeometry = new THREE.BoxGeometry(0.23, 0.78, 0.12);
  for (let index = 0; index < 14; index += 1) {
    const angle = (index / 14) * Math.PI * 2;
    const pumpBlade = new THREE.Mesh(bladeGeometry, pumpMetal);
    pumpBlade.position.set(-0.06, Math.cos(angle) * 0.83, Math.sin(angle) * 0.83);
    pumpBlade.rotation.x = angle + Math.PI / 2;
    pumpBlade.rotation.y = -0.32;
    impeller.add(pumpBlade);

    const turbineBlade = new THREE.Mesh(bladeGeometry, turbineMetal);
    turbineBlade.position.set(0.06, Math.cos(angle) * 0.83, Math.sin(angle) * 0.83);
    turbineBlade.rotation.x = angle + Math.PI / 2;
    turbineBlade.rotation.y = 0.32;
    turbine.add(turbineBlade);
  }

  const stator = new THREE.Group();
  drivetrain.add(stator);
  const statorHub = cylinder(0.28, 0.24, statorMetal);
  stator.add(statorHub);
  const statorBladeGeometry = new THREE.BoxGeometry(0.27, 0.45, 0.12);
  for (let index = 0; index < 10; index += 1) {
    const angle = (index / 10) * Math.PI * 2;
    const blade = new THREE.Mesh(statorBladeGeometry, statorMetal);
    blade.position.set(0, Math.cos(angle) * 0.52, Math.sin(angle) * 0.52);
    blade.rotation.x = angle + Math.PI / 2;
    blade.rotation.y = -0.38;
    stator.add(blade);
  }

  // Pump drive starts at the flexplate and physically enters the impeller hub.
  const pumpDriveShaft = cylinder(0.14, 0.62, darkMetal);
  pumpDriveShaft.position.x = -0.8;
  drivetrain.add(pumpDriveShaft);
  const pumpDriveFlange = cylinder(0.4, 0.12, pumpMetal, 24);
  pumpDriveFlange.position.x = -0.52;
  drivetrain.add(pumpDriveFlange);

  const bellhousing = new THREE.Mesh(
    new THREE.CylinderGeometry(1.16, 1.38, 0.96, 36, 1, true),
    housingMaterial
  );
  bellhousing.rotation.z = Math.PI / 2;
  bellhousing.position.x = -0.86;
  drivetrain.add(bellhousing);
  [-1.34, -0.38].forEach((x, index) => {
    const flange = new THREE.Mesh(
      new THREE.TorusGeometry(index === 0 ? 1.2 : 1.38, 0.08, 10, 48),
      darkMetal
    );
    flange.rotation.y = Math.PI / 2;
    flange.position.x = x;
    drivetrain.add(flange);
  });

  const engine = new THREE.Group();
  assembly.add(engine);
  const blockMaterial = new THREE.MeshStandardMaterial({
    color: "#48515e",
    metalness: 0.42,
    roughness: 0.45,
  });
  const headMaterial = new THREE.MeshStandardMaterial({
    color: "#626b78",
    metalness: 0.48,
    roughness: 0.38,
  });
  registerCutawayMaterial(blockMaterial,.16);
  registerCutawayMaterial(headMaterial,.22);
  // The flexplate is bolted to the crank flange. Its drive lugs carry that
  // rotation into the converter pump rather than leaving a visual dead zone.
  const flexplateAssembly = new THREE.Group();
  flexplateAssembly.position.y = -0.98;
  engine.add(flexplateAssembly);
  const engineFlywheel = cylinder(0.76, 0.18, darkMetal);
  engineFlywheel.position.x = -2.9;
  flexplateAssembly.add(engineFlywheel);
  const flexplate = cylinder(0.87, 0.075, metal, 36);
  flexplate.position.x = -2.98;
  flexplateAssembly.add(flexplate);
  const flexplateRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.84, 0.055, 8, 56),
    darkMetal
  );
  flexplateRim.rotation.y = Math.PI / 2;
  flexplateRim.position.x = -3.03;
  flexplateAssembly.add(flexplateRim);
  const engineOutputShaft = cylinder(0.16, 0.82, metal);
  engineOutputShaft.position.x = -2.48;
  flexplateAssembly.add(engineOutputShaft);

  for (let index = 0; index < 4; index += 1) {
    const angle = (index / 4) * Math.PI * 2 + Math.PI * 0.25;
    const y = Math.cos(angle) * 0.43;
    const z = Math.sin(angle) * 0.43;
    const driveLug = cylinder(0.065, 0.9, darkMetal, 12);
    driveLug.position.set(-2.5, y, z);
    flexplateAssembly.add(driveLug);
    const bolt = cylinder(0.09, 0.055, metal, 12);
    bolt.position.set(-2.94, y, z);
    flexplateAssembly.add(bolt);
  }

  // Front accessory drive: crank snout, pulleys, belt, alternator, and water pump.
  const accessoryDriveX = -7.42;
  const timingCover = cylinder(1.08, 0.24, blockMaterial, 28);
  timingCover.position.set(-7.04, -0.08, 0);
  engine.add(timingCover);
  // This hub overlaps the crankshaft end and the crank pulley: no visual or physical gap.
  const crankHub = cylinder(0.23, 1.02, metal, 22);
  crankHub.position.set(-6.98, -0.98, 0);
  engine.add(crankHub);
  const pulleyMaterial = new THREE.MeshStandardMaterial({
    color: "#252a34",
    metalness: 0.7,
    roughness: 0.3,
  });
  const beltMaterial = new THREE.MeshStandardMaterial({
    color: "#101217",
    metalness: 0.1,
    roughness: 0.7,
  });
  const accessoryPulleys: { group: THREE.Group; ratio: number }[] = [];
  const addAccessoryPulley = (y: number, z: number, radius: number, ratio: number) => {
    const group = new THREE.Group();
    group.position.set(accessoryDriveX, y, z);
    const outer = cylinder(radius, 0.16, pulleyMaterial, 28);
    const hub = cylinder(radius * 0.42, 0.19, metal, 20);
    hub.position.x = -0.02;
    const driveShaft = cylinder(Math.max(radius * 0.31, 0.08), 0.54, darkMetal, 18);
    driveShaft.position.x = 0.27;
    const beltSeat = new THREE.Mesh(
      new THREE.TorusGeometry(radius + 0.038, 0.045, 8, 32),
      beltMaterial
    );
    beltSeat.rotation.y = Math.PI / 2;
    beltSeat.position.x = -0.13;
    group.add(outer, hub, driveShaft, beltSeat);
    engine.add(group);
    accessoryPulleys.push({ group, ratio });
    return group;
  };
  const beltPulleys = [
    { center: new THREE.Vector2(-0.98, 0), radius: 0.42, ratio: 1 },
    { center: new THREE.Vector2(0.45, -0.58), radius: 0.27, ratio: 1.58 },
    { center: new THREE.Vector2(0.58, 0.44), radius: 0.3, ratio: 1.42 },
    { center: new THREE.Vector2(-0.16, 0.64), radius: 0.16, ratio: 2.65 },
  ];
  beltPulleys.forEach(({ center, radius, ratio }) => {
    addAccessoryPulley(center.x, center.y, radius, ratio);
  });

  const alternatorBody = cylinder(0.31, 0.52, metal, 24);
  alternatorBody.position.set(-7.06, 0.45, -0.58);
  engine.add(alternatorBody);
  const waterPumpBody = cylinder(0.32, 0.46, headMaterial, 24);
  waterPumpBody.position.set(-7.08, 0.58, 0.44);
  engine.add(waterPumpBody);
  const accessoryBrace = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-7.0, 0.35, -0.52),
        new THREE.Vector3(-6.72, -0.02, -0.34),
        new THREE.Vector3(-6.55, -0.36, -0.12),
      ]),
      16,
      0.055,
      8,
      false
    ),
    darkMetal
  );
  engine.add(accessoryBrace);
  const alternatorMount = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-6.92, 0.18, -0.44),
        new THREE.Vector3(-7.0, 0.36, -0.56),
        new THREE.Vector3(-7.05, 0.45, -0.58),
      ]),
      10,
      0.07,
      8,
      false
    ),
    darkMetal
  );
  engine.add(alternatorMount);
  const waterPumpMount = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-6.92, 0.22, 0.34),
        new THREE.Vector3(-7.0, 0.48, 0.4),
        new THREE.Vector3(-7.08, 0.58, 0.44),
      ]),
      10,
      0.07,
      8,
      false
    ),
    darkMetal
  );
  engine.add(waterPumpMount);
  const tensionerArm = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-6.95, -0.48, 0.34),
        new THREE.Vector3(-7.16, -0.26, 0.55),
        new THREE.Vector3(accessoryDriveX, -0.16, 0.64),
      ]),
      10,
      0.065,
      8,
      false
    ),
    headMaterial
  );
  engine.add(tensionerArm);

  // Four external tangents make the belt route physically legible. The torus
  // seats on each pulley supply the wrapped sections of the serpentine belt.
  const beltConnections: Array<[number, number, 1 | -1]> = [
    [0, 1, -1],
    [1, 2, 1],
    [2, 3, 1],
    [3, 0, 1],
  ];
  beltConnections.forEach(([from, to, side]) => {
    const tangent = getExternalTangent(beltPulleys[from], beltPulleys[to], side);
    engine.add(createBeltSpan(accessoryDriveX - 0.13, tangent.first, tangent.second, beltMaterial));
  });

  const animateMotor=v8
    ? crossPlane(engine,metal,darkMetal,blockMaterial,headMaterial,registerCutawayMaterial,addAnnotation)
    : buildInlineFour();

  function buildInlineFour() {
    const gasketMaterial = new THREE.MeshStandardMaterial({
      color: "#1a1c23",
      metalness: 0.35,
      roughness: 0.46,
    });

    registerCutawayMaterial(gasketMaterial,.2);

    // The front face remains open so the working pistons are visible; these rails form the cast block around them.
    const blockRearWall = new THREE.Mesh(new THREE.BoxGeometry(4.18, 2.36, 0.18), blockMaterial);
    blockRearWall.position.set(-4.9, 0.05, -0.96);
    engine.add(blockRearWall);
    const blockLowerRail = new THREE.Mesh(new THREE.BoxGeometry(4.22, 0.35, 1.98), blockMaterial);
    blockLowerRail.position.set(-4.9, -1.08, 0);
    engine.add(blockLowerRail);
    const blockFrontSill = new THREE.Mesh(new THREE.BoxGeometry(4.22, 0.22, 0.2), blockMaterial);
    blockFrontSill.position.set(-4.9, -0.78, 0.95);
    engine.add(blockFrontSill);
    [-2.08, 2.08].forEach((offset) => {
      const endWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.36, 1.96), blockMaterial);
      endWall.position.set(-4.9 + offset, 0.05, 0);
      engine.add(endWall);
    });
    [-1.245, -0.415, 0.415, 1.245].forEach((offset) => {
      const web = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.7, 0.16), blockMaterial);
      web.position.set(-4.9 + offset, -0.08, 0.94);
      engine.add(web);
    });

    const headDeck = new THREE.Mesh(new THREE.BoxGeometry(4.22, 0.24, 2.04), headMaterial);
    headDeck.position.set(-4.9, 1.36, 0);
    engine.add(headDeck);
    const headGasket = new THREE.Mesh(new THREE.BoxGeometry(4.28, 0.06, 2.1), gasketMaterial);
    headGasket.position.set(-4.9, 1.2, 0);
    engine.add(headGasket);
    [-0.82, 0.82].forEach((z) => {
      const headRail = cylinder(0.15, 4.22, headMaterial, 20);
      headRail.position.set(-4.9, 1.62, z);
      engine.add(headRail);
    });
    const camCarrierBase = new THREE.Mesh(new THREE.BoxGeometry(4.04, 0.16, 1.42), headMaterial);
    camCarrierBase.position.set(-4.9, 1.57, 0);
    engine.add(camCarrierBase);

    const crankshaft = cylinder(0.13, 3.25, metal);
    crankshaft.position.set(-4.9, -0.98, 0);
    engine.add(crankshaft);
    const crankFlange = cylinder(0.24, 0.38, metal, 24);
    crankFlange.position.set(-3.08, -0.98, 0);
    engine.add(crankFlange);
    const rearBlockFlange = new THREE.Mesh(
      new THREE.TorusGeometry(1.17, 0.1, 10, 48),
      blockMaterial
    );
    rearBlockFlange.rotation.y = Math.PI / 2;
    rearBlockFlange.position.set(-2.82, -0.98, 0);
    engine.add(rearBlockFlange);

    const camShafts = [-0.3, 0.3].map((z) => {
      const cam = new THREE.Group();
      cam.position.set(-4.9, 1.76, z);
      engine.add(cam);

      const shaft = cylinder(0.12, 4.05, metal, 24);
      cam.add(shaft);

      return cam;
    });

    // Continuous rails, saddles, and bolted caps make the twin cams a head-mounted assembly.
    [-0.3, 0.3].forEach((z) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(4.06, 0.14, 0.3), headMaterial);
      rail.position.set(-4.9, 1.55, z);
      engine.add(rail);
    });
    [-1.72, -0.86, 0, 0.86, 1.72].forEach((x) => {
      [-0.3, 0.3].forEach((z) => {
        const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.38), headMaterial);
        saddle.position.set(-4.9 + x, 1.66, z);
        engine.add(saddle);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.36), darkMetal);
        cap.position.set(-4.9 + x, 1.93, z);
        engine.add(cap);
        [-0.12, 0.12].forEach((boltOffset) => {
          const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.06, 10), metal);
          bolt.position.set(-4.9 + x, 1.98, z + boltOffset);
          engine.add(bolt);
        });
      });
    });

    const pistonData: {
      piston: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshStandardMaterial>;
      rod: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshStandardMaterial>;
      crankPin: THREE.Mesh;
      cheeks: THREE.Group;
      springs: THREE.Mesh[];
      valves: [THREE.Group, THREE.Group];
      exhaustMaterial: THREE.MeshStandardMaterial;
      exhaustProgress: number;
      x: number;
      phase: number;
    }[] = [];
    const crank=sliderCrank(integra ? "integra":"sierra");
    const coilPath=new THREE.CatmullRomCurve3(Array.from({length:73},(_,i)=>{
      const angle=i*Math.PI/6;
      return new THREE.Vector3(.098*Math.cos(angle),i/72*.32,.098*Math.sin(angle));
    }));
    const coilGeometry=new THREE.TubeGeometry(coilPath,72,.014,5,false);
    const cheekGeometry=new THREE.BoxGeometry(.084,crank.radius+.26,.24);
    const pistonPositions = [-6.15, -5.32, -4.49, -3.66];
    const boreMaterial = new THREE.MeshStandardMaterial({
      color: "#3b414e",
      metalness: 0.7,
      roughness: 0.34,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    registerCutawayMaterial(boreMaterial,.15);
    const camLobeGeometry = createCamLobeGeometry();
    const camLobeMaterial = new THREE.MeshStandardMaterial({
      color: "#8f9baa",
      metalness: 0.68,
      roughness: 0.26,
    });
    const intakeMaterial = new THREE.MeshStandardMaterial({
      color: "#365a78",
      metalness: 0.48,
      roughness: 0.33,
      emissive: "#06101b",
      emissiveIntensity: 0.22,
    });
    const exhaustHeaderCurves: THREE.CatmullRomCurve3[] = [];

    pistonPositions.forEach((x, index) => {
      const bore = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.39, 1.86, 28, 1, true),
        boreMaterial
      );
      bore.position.set(x, 0.42, 0);
      engine.add(bore);

      const sparkPlug = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.06, 0.34, 12),
        new THREE.MeshStandardMaterial({ color: "#d8dce2", metalness: 0.32, roughness: 0.42 })
      );
      sparkPlug.position.set(x, 1.62, 0);
      engine.add(sparkPlug);
      const coilBoot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, 0.12, 12),
        darkMetal
      );
      coilBoot.position.set(x, 1.84, 0);
      engine.add(coilBoot);

      const pistonMaterial = new THREE.MeshStandardMaterial({
        color: "#9aa2ad",
        metalness: 0.9,
        roughness: 0.23,
        emissive: "#120807",
        emissiveIntensity: 0,
      });
      const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.28, 24), pistonMaterial);
      const pin=cylinder(.052,.65,statorMetal,14);
      pin.position.y=-wristOffset;
      piston.add(pin);
      for(const y of [.047,.094]) {
        const ring=new THREE.Mesh(new THREE.TorusGeometry(.31,.011,5,24),darkMetal);
        ring.rotation.x=Math.PI/2;
        ring.position.y=y;
        piston.add(ring);
      }
      engine.add(piston);

      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.09, 1, 10),
        new THREE.MeshStandardMaterial({ color: "#777f8c", metalness: 0.92, roughness: 0.25 })
      );
      engine.add(rod);

      rod.scale.y=crank.length;
      const cheeks=new THREE.Group();
      cheeks.position.set(x,shaftY,0);
      for(const side of [-1,1]) {
        const cheek=new THREE.Mesh(cheekGeometry,metal);
        cheek.position.set(side*.145,crank.radius*.5,0);
        cheeks.add(cheek);
      }
      const crankPin = cylinder(.12,.22,statorMetal,18);
      crankPin.position.y=crank.radius;
      cheeks.add(crankPin);
      engine.add(cheeks);
      const springs:THREE.Mesh[]=[];

      const valves: [THREE.Group, THREE.Group] = [] as unknown as [THREE.Group, THREE.Group];
      [-0.24, 0.24].forEach((z, valveIndex) => {
        const valve = new THREE.Group();
        valve.position.set(x, 1.18, z);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.48, 10), metal);
        stem.position.y = -0.14;
        valve.add(stem);
        const head = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.055, 16), darkMetal);
        head.position.y = -0.39;
        valve.add(head);
        const spring=new THREE.Mesh(coilGeometry,metal);
        spring.position.set(x,1.01,z);
        springs.push(spring);
        engine.add(spring);
        const retainer=new THREE.Mesh(new THREE.CylinderGeometry(.123,.123,.029,14),darkMetal);
        retainer.position.y=.15;
        valve.add(retainer);
        // Bucket tappet: the visible contact path between a cam lobe and its valve stem.
        const follower = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 10), metal);
        follower.position.y = 0.19;
        valve.add(follower);
        const tappet = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.14, 16), darkMetal);
        tappet.position.y = 0.375;
        valve.add(tappet);

        const lobePivot = new THREE.Group();
        lobePivot.position.x = x + 4.9;
        // The lobe's high point faces down exactly during this valve's open stroke.
        lobePivot.rotation.x =
          phaseToCamAngle(index, valveIndex === 0 ? "intake" : "exhaust");
        const lobe = new THREE.Mesh(camLobeGeometry, camLobeMaterial);
        lobePivot.add(lobe);
        camShafts[valveIndex].add(lobePivot);
        engine.add(valve);
        valves.push(valve);
      });

      const intakePort = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 0.28, 14),
        intakeMaterial
      );
      intakePort.rotation.x = Math.PI / 2;
      intakePort.position.set(x, 0.81, -0.51);
      engine.add(intakePort);
      const intakeFlange = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.15, 0.07, 16),
        darkMetal
      );
      intakeFlange.rotation.x = Math.PI / 2;
      intakeFlange.position.set(x, 0.81, -0.69);
      engine.add(intakeFlange);
      const intakeRunner = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(x, 0.81, -0.73),
            new THREE.Vector3(x, 0.9, -0.94),
            new THREE.Vector3(x, 1.02, -1.12),
          ]),
          20,
          0.09,
          8,
          false
        ),
        intakeMaterial
      );
      engine.add(intakeRunner);

      const exhaustMaterial = new THREE.MeshStandardMaterial({
        color: "#5c4c49",
        metalness: 0.82,
        roughness: 0.31,
        emissive: "#1d0503",
        emissiveIntensity: 0.05,
      });
      registerCutawayMaterial(exhaustMaterial,.18);
      const exhaustPort = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 0.28, 14),
        exhaustMaterial
      );
      exhaustPort.rotation.x = Math.PI / 2;
      exhaustPort.position.set(x, 0.81, 0.51);
      engine.add(exhaustPort);
      const exhaustFlange = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.15, 0.07, 16),
        darkMetal
      );
      exhaustFlange.rotation.x = Math.PI / 2;
      exhaustFlange.position.set(x, 0.81, 0.69);
      engine.add(exhaustFlange);
      const headerCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x, 0.81, 0.73),
        new THREE.Vector3(x, 0.56, 1.08),
        new THREE.Vector3(x + 0.12, -0.16, 1.7),
        new THREE.Vector3(-2.92, -1.16, vehicleLayout.collectorZ),
      ]);
      const header = new THREE.Mesh(
        new THREE.TubeGeometry(headerCurve, 32, 0.085, 9, false),
        exhaustMaterial
      );
      engine.add(header);
      exhaustHeaderCurves.push(headerCurve);

      pistonData.push({
        piston,
        rod,
        crankPin,
        cheeks,
        springs,
        valves,
        exhaustMaterial,
        exhaustProgress: 0,
        x,
        phase: cylinderPhase(index),
      });
    });

    const intakePlenum = cylinder(0.32, 4.16, intakeMaterial, 28);
    intakePlenum.position.set(-4.9, 1.05, -1.16);
    engine.add(intakePlenum);
    const throttleBody = cylinder(0.2, 0.34, darkMetal, 20);
    throttleBody.position.set(-2.64, 1.05, -1.16);
    engine.add(throttleBody);

    // The turbo stays visible in both induction modes; in NA mode it is an
    // unpowered, dimmed reference assembly instead of disappearing entirely.
    const turboAssembly = new THREE.Group();
    engine.add(turboAssembly);
    const turboTurbineCenter = new THREE.Vector3(-2.13, -1.2, vehicleLayout.turboCenterZ);
    const turboCompressorCenter = new THREE.Vector3(-1.16, -1.2, vehicleLayout.turboCenterZ);
    const turboHotMaterial = new THREE.MeshStandardMaterial({
      color: "#5b3934",
      metalness: 0.62,
      roughness: 0.38,
      emissive: "#180403",
      emissiveIntensity: 0.18,
      transparent: true,
      opacity: 0.58,
    });
    const turboColdMaterial = new THREE.MeshStandardMaterial({
      color: "#58728b",
      metalness: 0.64,
      roughness: 0.29,
      emissive: "#071727",
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.58,
    });
    // A short, aligned reducer seals the charge pipe to the larger throttle body.
    const chargeCouplerMaterial = new THREE.MeshStandardMaterial({
      color: "#1c2631",
      metalness: 0.18,
      roughness: 0.52,
    });
    const throttleChargeCoupler = cylinder(0.145, 0.18, chargeCouplerMaterial, 20);
    throttleChargeCoupler.position.set(-2.33, 1.05, -1.16);
    turboAssembly.add(throttleChargeCoupler);
    [-2.42, -2.24].forEach((x) => {
      const clamp = new THREE.Mesh(
        new THREE.TorusGeometry(0.155, 0.012, 8, 24),
        darkMetal
      );
      clamp.rotation.y = Math.PI / 2;
      clamp.position.set(x, 1.05, -1.16);
      turboAssembly.add(clamp);
    });
    const turboTurbineHousing = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 16), turboHotMaterial);
    turboTurbineHousing.scale.set(1.16, 0.9, 0.9);
    turboTurbineHousing.position.copy(turboTurbineCenter);
    turboAssembly.add(turboTurbineHousing);
    const turboCompressorHousing = new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 16), turboColdMaterial);
    turboCompressorHousing.scale.set(1.12, 0.9, 0.9);
    turboCompressorHousing.position.copy(turboCompressorCenter);
    turboAssembly.add(turboCompressorHousing);
    const turboBearing = cylinder(0.16, 0.9, darkMetal, 20);
    turboBearing.position.set(-1.65, -1.2, vehicleLayout.turboCenterZ);
    turboAssembly.add(turboBearing);
    [turboTurbineCenter, turboCompressorCenter].forEach((center, index) => {
      const vBand = new THREE.Mesh(
        new THREE.TorusGeometry(index === 0 ? 0.41 : 0.37, 0.035, 8, 28),
        metal
      );
      vBand.rotation.y = Math.PI / 2;
      vBand.position.set(center.x + (index === 0 ? 0.12 : -0.12), center.y, center.z);
      turboAssembly.add(vBand);
    });
    const turboTurbineWheel = new THREE.Group();
    turboTurbineWheel.position.copy(turboTurbineCenter);
    turboTurbineWheel.add(cylinder(0.16, 0.16, statorMetal, 16));
    const turboCompressorWheel = new THREE.Group();
    turboCompressorWheel.position.copy(turboCompressorCenter);
    turboCompressorWheel.add(cylinder(0.15, 0.16, turbineMetal, 16));
    const turboBladeGeometry = new THREE.BoxGeometry(0.08, 0.26, 0.055);
    for (let index = 0; index < 10; index += 1) {
      const angle = (index / 10) * Math.PI * 2;
      const turbineBlade = new THREE.Mesh(turboBladeGeometry, statorMetal);
      turbineBlade.position.set(0, Math.cos(angle) * 0.24, Math.sin(angle) * 0.24);
      turbineBlade.rotation.x = angle + Math.PI / 2;
      turboTurbineWheel.add(turbineBlade);
      const compressorBlade = new THREE.Mesh(turboBladeGeometry, turbineMetal);
      compressorBlade.position.set(0, Math.cos(angle) * 0.21, Math.sin(angle) * 0.21);
      compressorBlade.rotation.x = angle + Math.PI / 2;
      turboCompressorWheel.add(compressorBlade);
    }
    turboAssembly.add(turboTurbineWheel, turboCompressorWheel);
    // The charge pipe stays outside the rear face of the engine. It sweeps
    // around the bellhousing perimeter and ends on the *outer* throttle-body
    // face, so it never appears to pass through the block or converter.
    const turboCompressorPipe = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          turboCompressorCenter.clone().add(new THREE.Vector3(-0.28, 0, 0.04)),
          new THREE.Vector3(-1.62, -0.86, 2.62),
          new THREE.Vector3(-2.06, -0.34, 2.72),
          new THREE.Vector3(-2.4, 0.22, 2.38),
          new THREE.Vector3(-2.5, 0.84, 1.36),
          new THREE.Vector3(-2.5, 1.24, 0.18),
          new THREE.Vector3(-2.48, 1.2, -0.8),
          new THREE.Vector3(-2.6, 1.05, -1.16),
          new THREE.Vector3(-2.24, 1.05, -1.16),
        ], false, "centripetal"),
        72,
        0.12,
        10,
        false
      ),
      turboColdMaterial
    );
    turboAssembly.add(turboCompressorPipe);

    const tailPipeMaterial = new THREE.MeshStandardMaterial({
      color: "#4c4343",
      metalness: 0.86,
      roughness: 0.29,
      emissive: "#160302",
      emissiveIntensity: 0.04,
    });
    const exhaustTailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.92, -1.16, vehicleLayout.collectorZ),
      new THREE.Vector3(-2.25, -1.35, vehicleLayout.turboCenterZ),
      turboTurbineCenter.clone().add(new THREE.Vector3(-0.3, 0, 0)),
      turboTurbineCenter.clone().add(new THREE.Vector3(0.34, -0.06, 0.05)),
      ...(integra ? exhaustRoute : [
        new THREE.Vector3(-0.45, -1.58, 2.58),
        new THREE.Vector3(1.6, -1.7, vehicleLayout.exhaustTunnelZ),
        new THREE.Vector3(4.25, -1.74, vehicleLayout.exhaustTunnelZ),
        new THREE.Vector3(9.98,-1.74,vehicleLayout.exhaustTunnelZ),
        new THREE.Vector3(11.55,-.48,vehicleLayout.exhaustTunnelZ),
        new THREE.Vector3(13.02,-1.68,vehicleLayout.exhaustTunnelZ),
        new THREE.Vector3(14.33,-1.93,1.82),
      ]),
    ]);
    const collector = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 20, 14),
      tailPipeMaterial
    );
    collector.position.set(-2.92, -1.16, vehicleLayout.collectorZ);
    engine.add(collector);
    const tailPipe = new THREE.Mesh(
      new THREE.TubeGeometry(exhaustTailCurve, 96, 0.11, 10, false),
      tailPipeMaterial
    );
    engine.add(tailPipe);
    const exhaustParticleGeometry = new THREE.SphereGeometry(0.055, 10, 10);
    const exhaustParticles: { mesh: THREE.Mesh; cylinderIndex: number; offset: number }[] = [];
    pistonData.forEach((_, cylinderIndex) => {
      for (let index = 0; index < 12; index += 1) {
        const material = new THREE.MeshBasicMaterial({
          color: index < 3 ? "#ff7a22" : "#9a3d20",
          transparent: true,
          opacity: 0.84,
        });
        const particle = new THREE.Mesh(exhaustParticleGeometry, material);
        particle.visible = false;
        engine.add(particle);
        exhaustParticles.push({ mesh: particle, cylinderIndex, offset: index * 0.065 });
      }
    });

    addAnnotation(
      headDeck,
      "CYLINDER HEAD",
      [blockRearWall, blockLowerRail, blockFrontSill, headDeck, headGasket],
      new THREE.Vector3(0, 0.38, 0)
    );
    addAnnotation(camShafts[0], "DOHC CAMSHAFTS", camShafts, new THREE.Vector3(0, 0.42, 0));
    addAnnotation(
      pistonData[1].piston,
      "PISTONS",
      pistonData.flatMap(({ piston, rod, crankPin }) => [piston, rod, crankPin]),
      new THREE.Vector3(0, 0.32, 0)
    );
    addAnnotation(
      intakePlenum,
      "INTAKE",
      [intakePlenum, throttleBody],
      new THREE.Vector3(0, 0.3, -0.15)
    );
    addAnnotation(turboAssembly, "TURBOCHARGER", [turboAssembly], new THREE.Vector3(0, 0.42, 0));
    addAnnotation(
      collector,
      "EXHAUST",
      [collector, tailPipe],
      new THREE.Vector3(0, 0.33, 0)
    );
    return (state:DrivetrainTelemetry,dt:number,impellerSpeed:number)=>{
        const camAngle = state.crankAngle * 0.5;
        camShafts.forEach((cam) => {
          cam.rotation.x = camAngle;
        });
        turboAssembly.visible = true;
        const turboMultiplier = state.running && state.turbo ? 5 + (state.boost ?? 0)*17 : 0;
        turboTurbineWheel.rotation.x += impellerSpeed * turboMultiplier * dt;
        turboCompressorWheel.rotation.x += impellerSpeed * turboMultiplier * dt;
        const turboHeat = state.running && state.turbo ? 0.12 + (state.boost ?? 0)*.9 : 0.03;
        turboHotMaterial.emissiveIntensity = turboHeat;
        turboColdMaterial.emissiveIntensity = state.running && state.turbo ? 0.22 + state.throttle / 100 * 0.35 : 0.08;
        intakeMaterial.emissiveIntensity = state.running ? 0.14 + state.throttle / 100 * 0.24 : 0.05;
        const burning=state.running && state.engineRpm>520 && state.firing!==false;
        const load=state.load ?? state.throttle/100;
        pistonData.forEach((cylinderState) => {
          const { piston, rod, cheeks, valves, springs, exhaustMaterial, x, phase } = cylinderState;
          const angle = state.crankAngle + phase;
          const pinY = shaftY + Math.cos(angle) * crank.radius;
          const pinZ = Math.sin(angle) * crank.radius;
          const rise = pinRise(crank.length,pinZ);
          cheeks.rotation.x=angle;
          piston.position.set(x,pinY+rise+wristOffset,0);
          rod.position.set(x,pinY+.5*rise,.5*pinZ);
          rod.rotation.x=Math.atan2(-pinZ,rise);

          const cycleAngle = ((angle % (Math.PI * 4)) + Math.PI * 4) % (Math.PI * 4);
          const strokeIndex = Math.floor(cycleAngle / Math.PI);
          const strokePhase = (cycleAngle % Math.PI) / Math.PI;
          const intakeLift = strokeIndex === 0 ? Math.sin(strokePhase * Math.PI) : 0;
          const exhaustLift = strokeIndex === 3 ? Math.sin(strokePhase * Math.PI) : 0;
          for(let i=0;i<2;i++) {
            const lift=.12*(i ? exhaustLift:intakeLift);
            valves[i].position.y=1.18-lift;
            springs[i].scale.y=1-lift/.32;
          }
          cylinderState.exhaustProgress = burning && strokeIndex === 3 ? strokePhase : -1;

          const exhaustHeat = burning ? exhaustLift * (0.3 + load * 0.7):0;
          exhaustMaterial.emissive.setRGB(0.48, 0.04, 0.01);
          exhaustMaterial.emissiveIntensity = 0.05 + exhaustHeat * 1.4;

          const firing = burning && strokeIndex === 2 && strokePhase < 0.13;
          piston.material.emissive.set(firing ? "#e64a19" : "#120807");
          piston.material.emissiveIntensity = firing ? .8+.8*load : 0;
        });

        const activeExhaust = pistonData.reduce(
          (total, cylinderState) => total + Math.max(cylinderState.exhaustProgress, 0),
          0
        );
        tailPipeMaterial.emissive.setRGB(0.36, 0.025, 0.008);
        tailPipeMaterial.emissiveIntensity = 0.04 + activeExhaust * 0.28;
        exhaustParticles.forEach(({ mesh, cylinderIndex, offset }) => {
          const cylinderState = pistonData[cylinderIndex];
          const progress = cylinderState.exhaustProgress - offset;
          if (!state.running || progress < 0 || progress > 1) {
            mesh.visible = false;
            return;
          }

          const position =
            progress < 0.42
              ? exhaustHeaderCurves[cylinderIndex].getPoint(progress / 0.42)
              : exhaustTailCurve.getPoint((progress - 0.42) / 0.58);
          mesh.position.copy(position);
          mesh.visible = true;
          mesh.scale.setScalar(0.55 + (1 - offset) * 0.65);
        });
    };
  }

  if (!integra) {
    const tailPipeMaterial=darkMetal;
    const muffler=new THREE.Mesh(new THREE.CylinderGeometry(.31,.31,4.06,24),metal);
    muffler.rotation.x=Math.PI/2;
    muffler.position.set(14.33,-1.93,0);
    engine.add(muffler);
    addAnnotation(muffler,"MUFFLER",[muffler],new THREE.Vector3(0,-.4,0));
    for(const sign of [-1,1]) {
      const outlet=new THREE.CatmullRomCurve3([
        new THREE.Vector3(14.33,-1.93,sign*1.82),new THREE.Vector3(14.94,-1.96,sign*2.87),
        new THREE.Vector3(16.22,-1.91,sign*3.14),new THREE.Vector3(16.91,-1.52,sign*3.14),
        new THREE.Vector3(17.31,-1.52,sign*3.14),
      ]);
      engine.add(new THREE.Mesh(new THREE.TubeGeometry(outlet,32,.118,12,false),tailPipeMaterial));
    }
  }

  const turbineShaft = cylinder(0.13, 2.15, metal);
  turbineShaft.position.x = 1.48;
  drivetrain.add(turbineShaft);

  const lockupPlate = cylinder(0.92, 0.075, metal);
  lockupPlate.position.x = 0.95;
  drivetrain.add(lockupPlate);
  const clutchDisc = cylinder(0.72, 0.045, darkMetal);
  clutchDisc.position.x = 1.03;
  drivetrain.add(clutchDisc);

  let cockpit:ReturnType<typeof driverCamera>|undefined;
  const manual=integra ? stickModel("integra"):undefined;
  let automatic:THREE.Group|undefined;
  let gearLever:THREE.Object3D|undefined;
  let pedal:THREE.Object3D|undefined;
  function installIntegra() {
    const car = createIntegra();
    gearLever=car.root.getObjectByName("Gear lever");
    pedal=car.root.getObjectByName("Clutch pedal");
    installBay(car,false);
    cutawayRegistry.hideWhenOpen.push(...car.hood.children.filter(part=>part.name!=="Hood_paint"));
    cutawayRegistry.hideWhenOpen.push(...car.cards,car.hatch.detail);
    cockpit=driverCamera({...car,detail:car.fixed},camera,renderer.domElement);
    car.root.scale.setScalar(unitsPerMetre);
    car.root.position.y = layout.wheelCenterY - layout.rollingRadius;
    assembly.add(car.root);
    const { pulleys, shaft, frame, update } = transaxle(car.root, engine, drivetrain, car.m);
    automatic=pulleys;
    const gearbox=manual!.root;
    gearbox.position.set(pulleys.position.x,pulleys.position.y,-.08);
    gearbox.rotation.y=Math.PI/2;
    car.root.add(gearbox);
    addAnnotation(gearbox,"6-SPEED MANUAL",[gearbox],new THREE.Vector3(0,-.5,0));
    addAnnotation(manual!.disc,"DRY CLUTCH",[manual!.disc],new THREE.Vector3(0,.4,0));
    addAnnotation(pulleys.children[0], "BELT CVT", [pulleys], new THREE.Vector3(0, .5, 0));
    addAnnotation(shaft, "FRONT HALF-SHAFTS", [shaft], new THREE.Vector3(0, .24, 0));
    addAnnotation(car.steering[1], "DRIVEN WHEELS", car.steering, new THREE.Vector3(0, .42, 0));
    addAnnotation(frame, "SUBFRAME", [frame], new THREE.Vector3(0, -.28, 0));
    return {
      body: car.body, wheels:car.wheels, detail: car.fixed, shell: [car.m.paint, car.m.glass, car.m.trim],
      tailLightMaterial: car.m.tail, lamps:car.m, steeringWheel:car.steeringWheel,
      update(turbine: number, output: number, angularSpeed: number, dt: number) {
        car.showLights();
        for (const wheel of car.wheels) {
          const hub=wheel.parent!;
          const side=hub.position.z>0 ? motion.left:motion.right;
          const front=hub.position.x<0;
          if(front) hub.rotation.y=side.steer;
          wheel.rotateZ(angularSpeed*dt*(front ? side.front:side.rear));
        }
        update(turbine, output, angularSpeed, dt);
      },
    };
  }
  function installPickup() {
    const { truck, ...parts } = createPickup();
    cutawayRegistry.hideWhenOpen.push(...parts.cards);
    cockpit=driverCamera({root:truck,body:truck,detail:parts.detail,m:parts.lamps,sierra:true},camera,renderer.domElement);
    assembly.add(truck);
    const drive = pickupDriveline(assembly, drivetrain, { metal, darkMetal, statorMetal, headMaterial },
      cutawayRegistry, registerCutawayMaterial, addAnnotation, motion);
    return { body: truck, ...parts, ...drive };
  }
  const vehicle = integra ? installIntegra() : installPickup();
  const { body, shell, detail, tailLightMaterial } = vehicle;
  const glow = lensGlow(detail,integra);
  const driver=seatedDriver(integra ? "integra":"sierra");
  detail.add(driver);
  shell.forEach(material => registerCutawayMaterial(material, 0.1));
  cutawayRegistry.hideWhenOpen.push(detail);
  const fluid = new THREE.Group();
  drivetrain.add(fluid);
  const fluidMaterial = new THREE.MeshBasicMaterial({
    color: "#f28c28",
    transparent: true,
    opacity: 0.8,
  });
  const particleGeometry = new THREE.SphereGeometry(0.045, 10, 10);
  const particles: THREE.Mesh[] = [];
  for (let index = 0; index < 48; index += 1) {
    const particle = new THREE.Mesh(particleGeometry, fluidMaterial);
    particles.push(particle);
    fluid.add(particle);
  }

  // These are the major assemblies a learner can identify in the cutaway.
  // Labels stay out of the way until explicitly enabled or hovered.
  addAnnotation(
    housing,
    "TORQUE CONVERTER",
    [housing, housingRim, impeller, turbine, stator, bellhousing],
    new THREE.Vector3(0, 0.5, 0)
  );
  addAnnotation(
    accessoryPulleys[0].group,
    "BELT DRIVE",
    accessoryPulleys.map(({ group }) => group),
    new THREE.Vector3(0, 0.36, 0)
  );
  addAnnotation(
    flexplateAssembly,
    "FLEXPLATE",
    [flexplateAssembly],
    new THREE.Vector3(0, 0.38, 0)
  );
  let fluidPhase = 0;
  let appliedCutaway = false;
  function cutaway(shouldOpen:boolean) {
    if (shouldOpen === appliedCutaway) return;
    appliedCutaway = shouldOpen;
    cutawayRegistry.materials.forEach(({ material, solidOpacity, cutawayOpacity }) => {
      material.transparent = shouldOpen || solidOpacity < 1;
      material.opacity = shouldOpen ? cutawayOpacity : solidOpacity;
      material.depthWrite = !shouldOpen && solidOpacity === 1;
      material.needsUpdate = true;
    });
    cutawayRegistry.hideWhenOpen.forEach((part) => {
      part.visible = !shouldOpen;
    });
    cutawayRegistry.revealWhenOpen.forEach((part) => {
      part.visible = shouldOpen;
    });
  }

  const bay=body.getObjectByName("EngineBay");
  function update(state:DrivetrainTelemetry, dt:number, wheelAngularSpeed:number, signals:Indicators, finalDrive:number, driving=false,
    beam?:import("../../city/fleet/lamps").BeamMode,ambient=0) {
    const outputSpeed = state.outputRpm * Math.PI / 30;
    // Brake lights follow the simulator brake state even after the driver
    // releases Drive Mode, rather than remaining stuck at their last value.
    rearLights(tailLightMaterial,vehicle.lamps.stopLamp,state.brake>2,beam,ambient);
    updateLights(vehicle.lamps,signals,state.transmission==="R",beam,ambient);
    glow(driving ? ambient:0,vehicle.lamps,tailLightMaterial);
    // Do not draw the cutaway (including its shadow pass) through a shut hood.
    const exposed=!driving || appliedCutaway || !body.visible || !!bay?.visible;
    engine.visible=exposed;
    drivetrain.visible=exposed && !state.manual;
    if(automatic) automatic.visible=drivetrain.visible;
    if(manual) manual.root.visible=exposed && !!state.manual;
    vehicle.steeringWheel.rotation.z=motion.steer*11.5;
    vehicle.update(state.turbineRpm*Math.PI/30,outputSpeed,wheelAngularSpeed,dt,finalDrive);
    if(gearLever && pedal) {
      const gear=state.transmission==="R" ? 8:state.transmission==="N" ? 0:state.gear;
      gearLever.rotation.z=state.manual && gear ? (gear%2 ? .255:-.255):0;
      gearLever.rotation.x=state.manual && gear ? (1-Math.floor((gear-1)/2))*.155:0;
      pedal.visible=!!state.manual;
      pedal.position.x=-.511-.041*(state.clutchPressure ?? Number(!!state.clutchDown));
    }
    if(!exposed) return;
    const impellerSpeed = (state.engineRpm / 60) * Math.PI * 2;
    const turbineSpeed = (state.turbineRpm / 60) * Math.PI * 2;

    // The flexplate and its four converter lugs share the crank angle.
    flexplateAssembly.rotation.x = state.crankAngle;
    accessoryPulleys.forEach(({ group, ratio }) => {
      group.rotation.x = state.crankAngle * ratio;
    });
    animateMotor(state,dt,impellerSpeed);

    manual?.update(state,wheelAngularSpeed,dt);
    impeller.rotation.x += impellerSpeed * dt;
    turbine.rotation.x += turbineSpeed * dt;
    stator.rotation.x += impellerSpeed * (1 - state.speedRatio) * 0.08 * dt;
    lockupPlate.position.x = 0.95 - state.lockup * 0.19;
    clutchDisc.position.x = 1.03 - state.lockup * 0.19;

    if(state.manual) return;
    const slipFactor = clamp(state.slipRpm / 2200, 0, 1);
    const fluidSpeed = 0.45 + slipFactor * 3.5 + state.engineRpm / 9000;
    fluidPhase += fluidSpeed * dt;
    const fluidColor = new THREE.Color().lerpColors(
      new THREE.Color("#f2b84b"),
      new THREE.Color("#ff3b1f"),
      slipFactor
    );
    fluidMaterial.color.copy(fluidColor);
    fluidMaterial.opacity = state.running ? 0.35 + slipFactor * 0.55 : 0.05;
    particles.forEach((particle, index) => {
      const progress = (index / particles.length + fluidPhase * 0.11) % 1;
      const angle = progress * Math.PI * 2;
      const radius = 0.68 + Math.sin(angle * 2) * 0.18;
      particle.position.set(
        Math.sin(angle) * 0.55,
        Math.cos(angle) * radius,
        Math.sin(angle) * radius * 0.92
      );
      const scale = 0.55 + slipFactor * 0.9;
      particle.scale.setScalar(scale);
    });
  }
  return {body,cockpit,update,cutaway,driver,wheels:vehicle.wheels,engine};
}
