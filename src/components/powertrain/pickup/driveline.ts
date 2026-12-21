import { planetSpeeds } from "../tractiveForce";
import * as THREE from "three";
import { vehicleLayout } from "../layout";
import type { RoadMotion } from "../roadMotion";
import { createRoadWheel } from "../roadWheel";
import {
  createClutchPack,
  createRingGear,
  createSpurGear,
  createSuspensionLink,
  createWishbone,
  cylinder,
  cylinderAlongZ,
} from "../geometry";

export function pickupDriveline(
  assembly: THREE.Group, drivetrain: THREE.Group,
  finishes: Record<"metal" | "darkMetal" | "statorMetal" | "headMaterial", THREE.MeshStandardMaterial>,
  cutawayRegistry: { hideWhenOpen: THREE.Object3D[]; revealWhenOpen: THREE.Object3D[] },
  registerCutawayMaterial: (material: THREE.MeshStandardMaterial, opacity: number) => void,
  addAnnotation: (anchor: THREE.Object3D, label: string, objects: THREE.Object3D[], offset: THREE.Vector3) => void,
  motion:RoadMotion,
) {
  const { metal, darkMetal, statorMetal, headMaterial } = finishes;
  const gearbox = new THREE.Group();
  gearbox.position.x = 3.15;
  drivetrain.add(gearbox);
  // A translucent cast-aluminum cutaway keeps the geartrain visible while
  // giving the automatic a continuous, believable housing.
  const gearboxShell = new THREE.Mesh(
    new THREE.CylinderGeometry(1.08, 1.08, 2.9, 36, 1, true),
    new THREE.MeshPhysicalMaterial({
      color: "#6d7786",
      metalness: 0.62,
      roughness: 0.28,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  gearboxShell.rotation.z = Math.PI / 2;
  gearbox.add(gearboxShell);
  [-1.52, 1.52].forEach((x) => {
    const flange = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.105, 10, 48), headMaterial);
    flange.rotation.y = Math.PI / 2;
    flange.position.x = x;
    gearbox.add(flange);
  });
  [-1.24, -0.82, -0.4, 0.04, 0.46, 0.88, 1.3].forEach((x) => {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.045, 8, 40), metal);
    rib.rotation.y = Math.PI / 2;
    rib.position.x = x;
    gearbox.add(rib);
  });
  const transmissionPan = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.3, 1.54), headMaterial);
  transmissionPan.position.set(0, -1.02, 0);
  gearbox.add(transmissionPan);
  const transmissionPanRail = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.07, 1.68), darkMetal);
  transmissionPanRail.position.set(0, -1.18, 0);
  gearbox.add(transmissionPanRail);

  const gearStages: {
    ring: THREE.Group;
    sun: THREE.Group;
    carrier: THREE.Group;
    planets: THREE.Group[];
  }[] = [];
  const planetaryStages = [
    { x: -0.92, ring: 0.76, sun: 0.17, planet: 0.235, orbit: 0.44, sunTeeth: 13, planetTeeth: 11, width: 0.22 },
    { x: 0, ring: 0.64, sun: 0.14, planet: 0.19, orbit: 0.36, sunTeeth: 12, planetTeeth: 10, width: 0.18 },
    { x: 0.92, ring: 0.8, sun: 0.19, planet: 0.25, orbit: 0.47, sunTeeth: 15, planetTeeth: 12, width: 0.25 },
  ];
  planetaryStages.forEach((stageSpec) => {
    const stage = new THREE.Group();
    stage.position.x = stageSpec.x;
    gearbox.add(stage);

    const ring = createRingGear(stageSpec.ring, stageSpec.width, stageSpec.sunTeeth+2*stageSpec.planetTeeth, headMaterial);
    stage.add(ring);
    const sun = createSpurGear(stageSpec.sun, stageSpec.width + 0.025, stageSpec.sunTeeth, statorMetal, darkMetal);
    stage.add(sun);
    const carrier = new THREE.Group();
    stage.add(carrier);
    const planets: THREE.Group[] = [];
    for (let planetIndex = 0; planetIndex < 3; planetIndex += 1) {
      const angle = (planetIndex / 3) * Math.PI * 2;
      const planet = createSpurGear(
        stageSpec.planet,
        stageSpec.width + 0.04,
        stageSpec.planetTeeth,
        metal,
        darkMetal
      );
      planet.position.set(0, Math.cos(angle) * stageSpec.orbit, Math.sin(angle) * stageSpec.orbit);
      carrier.add(planet);
      planets.push(planet);

      const carrierArm = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.LineCurve3(
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(
              0,
              Math.cos(angle) * stageSpec.orbit,
              Math.sin(angle) * stageSpec.orbit
            )
          ),
          8,
          0.045,
          8,
          false
        ),
        headMaterial
      );
      carrier.add(carrierArm);
    }
    gearStages.push({ ring, sun, carrier, planets });
  });

  // Interleaved clutch drums make the planetary sets read as a coupled
  // automatic, rather than three independent gears on a shaft.
  [
    { x: -1.3, radius: 0.84, discs: 4 },
    { x: -0.46, radius: 0.7, discs: 5 },
    { x: 0.46, radius: 0.74, discs: 4 },
    { x: 1.31, radius: 0.86, discs: 5 },
  ].forEach(({ x, radius, discs }) => {
    const clutch = createClutchPack(radius, 0.13, discs, darkMetal, statorMetal);
    clutch.position.x = x;
    gearbox.add(clutch);
  });

  const outputShaft = cylinder(0.15, 1.3, darkMetal);
  outputShaft.position.x = 4.95;
  drivetrain.add(outputShaft);

  // Rear final drive: the transmission output continues into a propshaft,
  // then turns through the differential into the two lateral half-shafts.
  const rearDriveline = new THREE.Group();
  rearDriveline.userData.solidAxle="rear";
  assembly.add(rearDriveline);
  const propshaftStart = new THREE.Vector3(4.1, -0.98, 0);
  const propshaftEnd = new THREE.Vector3(vehicleLayout.rearAxleX - 0.38, vehicleLayout.wheelCenterY, 0);
  const propshaft = createSuspensionLink(propshaftStart, propshaftEnd, 0.11, darkMetal);
  assembly.add(propshaft);
  const shaftLength=propshaftStart.distanceTo(propshaftEnd);
  const axis=new THREE.Vector3(0,1,0),line=new THREE.Vector3();
  let shaftPhase=0;
  [propshaftStart, propshaftEnd].forEach((position,i) => {
    const universal = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), metal);
    universal.position.copy(position);
    (i ? rearDriveline:assembly).add(universal);
  });

  const differential = new THREE.Group();
  differential.position.set(vehicleLayout.rearAxleX, vehicleLayout.wheelCenterY, 0);
  rearDriveline.add(differential);
  const differentialHousingMaterial = new THREE.MeshStandardMaterial({
    color: "#4b5564",
    metalness: 0.58,
    roughness: 0.34,
  });
  registerCutawayMaterial(differentialHousingMaterial, 0.2);
  const differentialHousing = new THREE.Mesh(
    new THREE.SphereGeometry(0.82, 28, 20),
    differentialHousingMaterial
  );
  differentialHousing.scale.set(1.16, 0.88, 0.9);
  differential.add(differentialHousing);
  [-1, 1].forEach((side) => {
    const axleTube = cylinderAlongZ(0.24, vehicleLayout.frontUprightZ, differentialHousingMaterial, 24);
    axleTube.position.z = side * vehicleLayout.frontUprightZ / 2;
    differential.add(axleTube);
  });
  const differentialCoverMaterial = new THREE.MeshStandardMaterial({
    color: "#626b78",
    metalness: 0.48,
    roughness: 0.38,
  });
  const differentialCover = cylinderAlongZ(0.63, 0.12, differentialCoverMaterial, 32);
  differentialCover.position.z = 0.76;
  differential.add(differentialCover);
  const differentialCoverFlangeMaterial = new THREE.MeshStandardMaterial({
    color: "#3a404c",
    metalness: 0.55,
    roughness: 0.38,
  });
  const differentialCoverFlange = new THREE.Mesh(
    new THREE.TorusGeometry(0.64, 0.05, 8, 40),
    differentialCoverFlangeMaterial
  );
  differentialCoverFlange.position.z = 0.84;
  differential.add(differentialCoverFlange);
  const differentialCoverBolts: THREE.Object3D[] = [];
  for (let index = 0; index < 8; index += 1) {
    const angle = (index / 8) * Math.PI * 2;
    const coverBolt = cylinderAlongZ(0.032, 0.07, metal, 10);
    coverBolt.position.set(Math.cos(angle) * 0.55, Math.sin(angle) * 0.55, 0.86);
    differential.add(coverBolt);
    differentialCoverBolts.push(coverBolt);
  }

  const pinionShaft = cylinder(0.13, 0.82, metal, 20);
  pinionShaft.position.x = -0.45;
  differential.add(pinionShaft);
  const pinionGear = createSpurGear(0.19, 0.24, 12, statorMetal, darkMetal);
  pinionGear.position.x = -0.08;
  differential.add(pinionGear);

  const finalDriveRingRotator = new THREE.Group();
  finalDriveRingRotator.rotation.y = Math.PI / 2;
  differential.add(finalDriveRingRotator);
  // Internal ring gear remains animated, but the cast carrier contains it
  // instead of exposing a floating giant spur gear as the differential.
  const finalDriveRing = createSpurGear(0.48, 0.16, 30, headMaterial, darkMetal);
  finalDriveRing.visible = false;
  finalDriveRingRotator.add(finalDriveRing);
  cutawayRegistry.hideWhenOpen.push(
    differentialCover,
    differentialCoverFlange,
    ...differentialCoverBolts
  );
  cutawayRegistry.revealWhenOpen.push(finalDriveRing);
  const sideGearLeft = cylinderAlongZ(0.2, 0.14, statorMetal, 18);
  sideGearLeft.position.z = -0.19;
  differential.add(sideGearLeft);
  const sideGearRight = cylinderAlongZ(0.2, 0.14, statorMetal, 18);
  sideGearRight.position.z = 0.19;
  differential.add(sideGearRight);
  const spiderGearCross = cylinderAlongZ(0.055, 0.68, metal, 12);
  differential.add(spiderGearCross);

  const tireMaterial = new THREE.MeshStandardMaterial({
    color: "#11141a",
    metalness: 0.12,
    roughness: 0.72,
  });
  registerCutawayMaterial(tireMaterial, 0.22);
  const brakeRotorMaterial = new THREE.MeshStandardMaterial({
    color: "#aab2bf",
    metalness: 0.9,
    roughness: 0.24,
  });
  const caliperMaterial = new THREE.MeshStandardMaterial({
    color: "#b32925",
    metalness: 0.54,
    roughness: 0.3,
    emissive: "#280303",
    emissiveIntensity: 0.16,
  });
  const alloy = new THREE.MeshStandardMaterial({
    color: "#20242b", metalness: 0.76, roughness: 0.27, side: THREE.DoubleSide,
  });
  const drivenWheels: THREE.Group[] = [];
  const wheelAssemblies: THREE.Group[] = [];
  const cvAxles: THREE.Object3D[] = [];
  [-1, 1].forEach((side) => {
    // The half shaft reaches the full-size wheel hub; each end gets a joint
    // and boot so it reads as a real CV axle rather than a floating line.
    const shaft = cylinderAlongZ(0.115, vehicleLayout.rearCvJointZ, darkMetal, 16);
    shaft.position.set(vehicleLayout.rearAxleX, vehicleLayout.wheelCenterY, side * vehicleLayout.rearCvJointZ / 2);
    rearDriveline.add(shaft);
    cvAxles.push(shaft);
    [0.18, vehicleLayout.rearCvJointZ].forEach((distance) => {
      const cvJoint = new THREE.Mesh(new THREE.SphereGeometry(distance > 1 ? 0.21 : 0.17, 16, 12), metal);
      cvJoint.position.set(vehicleLayout.rearAxleX, vehicleLayout.wheelCenterY, side * distance);
      rearDriveline.add(cvJoint);
      cvAxles.push(cvJoint);
      const boot = new THREE.Mesh(new THREE.TorusGeometry(distance > 1 ? 0.18 : 0.14, 0.045, 8, 18), darkMetal);
      boot.position.set(vehicleLayout.rearAxleX, vehicleLayout.wheelCenterY, side * (distance - 0.12));
      rearDriveline.add(boot);
      cvAxles.push(boot);
    });

    const wheelAssembly = new THREE.Group();
    wheelAssembly.position.set(vehicleLayout.rearAxleX, vehicleLayout.wheelCenterY, side * vehicleLayout.wheelCenterZ);
    const { wheel, caliper } = createRoadWheel(
      side,
      tireMaterial,
      alloy,
      brakeRotorMaterial,
      darkMetal,
      caliperMaterial
    );
    wheelAssembly.add(wheel, caliper);
    rearDriveline.add(wheelAssembly);
    wheelAssemblies.push(wheelAssembly);
    drivenWheels.push(wheel);
  });

  // A simple ladder-style frame establishes the vehicle's longitudinal
  // structure and makes the engine, rear drive and steering axle one system.
  const chassis = new THREE.Group();
  assembly.add(chassis);
  const chassisMaterial = new THREE.MeshStandardMaterial({
    color: "#323a46",
    metalness: 0.66,
    roughness: 0.36,
  });
  [-2.15, 2.15].forEach((z) => {
    const frameRail = new THREE.Mesh(new THREE.BoxGeometry(vehicleLayout.chassisFrameLength, 0.2, 0.24), chassisMaterial);
    frameRail.position.set(vehicleLayout.chassisFrameCenterX, -1.95, z);
    chassis.add(frameRail);
  });
  [-6.2, -3.25, 0.1, 3.15, 6.15, 7.95, vehicleLayout.rearAxleX - 1.45].forEach((x) => {
    const crossmember = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 4.55), chassisMaterial);
    crossmember.position.set(x, -1.95, 0);
    chassis.add(crossmember);
  });
  // Open rear cradle: the former solid subframe cut through the differential.
  // These members support the axle while keeping the pumpkin and cover unobstructed.
  const rearSubframe = new THREE.Group();
  chassis.add(rearSubframe);
  [-2.62, 2.62].forEach((z) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.16, 0.22), chassisMaterial);
    rail.position.set(vehicleLayout.rearAxleX, -1.82, z);
    rearSubframe.add(rail);
  });
  [-1.08, 1.08].forEach((offset) => {
    const crossmember = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 5.46), chassisMaterial);
    crossmember.position.set(vehicleLayout.rearAxleX + offset, -2.16, 0);
    rearSubframe.add(crossmember);
  });

  // The front axle is only a steering/braking assembly. It is deliberately
  // not linked to the propshaft or differential, but its wheels free-roll.
  const frontAxle = new THREE.Group();
  frontAxle.userData.solidAxle="front";
  chassis.add(frontAxle);
  const frontAxleX = vehicleLayout.frontAxleX;
  const frontSteeringRack = cylinderAlongZ(0.1, 4.95, darkMetal, 18);
  frontSteeringRack.position.set(frontAxleX, -1.42, 0);
  frontAxle.add(frontSteeringRack);
  const frontCrossmember = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.18, 4.9), headMaterial);
  frontCrossmember.position.set(frontAxleX, -1.88, 0);
  frontAxle.add(frontCrossmember);
  const freeRollingWheels: THREE.Group[] = [];
  const frontWheelAssemblies: THREE.Group[] = [];
  [-1, 1].forEach((side) => {
    const uprightZ = side * vehicleLayout.frontUprightZ;
    const upright = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.94, 14), headMaterial);
    upright.position.set(frontAxleX, -1.38, uprightZ);
    frontAxle.add(upright);
    const spindle = cylinderAlongZ(0.13, 0.72, metal, 18);
    spindle.position.set(frontAxleX, vehicleLayout.wheelCenterY, side * (vehicleLayout.frontUprightZ + 0.36));
    frontAxle.add(spindle);

    const upperJoint = new THREE.Vector3(frontAxleX, -0.96, uprightZ);
    const lowerJoint = new THREE.Vector3(frontAxleX, -1.8, uprightZ);
    const upperWishbone = createWishbone(
      new THREE.Vector3(frontAxleX - 0.62, -1.46, side * 2.02),
      new THREE.Vector3(frontAxleX + 0.46, -1.46, side * 2.02),
      upperJoint,
      chassisMaterial,
      darkMetal,
      0.052
    );
    frontAxle.add(upperWishbone);
    const lowerWishbone = createWishbone(
      new THREE.Vector3(frontAxleX - 0.66, -2.08, side * 2.04),
      new THREE.Vector3(frontAxleX + 0.52, -2.08, side * 2.04),
      lowerJoint,
      chassisMaterial,
      darkMetal,
      0.068
    );
    frontAxle.add(lowerWishbone);

    const tieRod = createSuspensionLink(
      new THREE.Vector3(frontAxleX, -1.42, side * 2.42),
      new THREE.Vector3(frontAxleX - 0.15, -1.42, side * (vehicleLayout.frontUprightZ - 0.1)),
      0.042,
      metal
    );
    frontAxle.add(tieRod);
    [upperJoint, lowerJoint].forEach((joint) => {
      const ballJoint = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), metal);
      ballJoint.position.copy(joint);
      frontAxle.add(ballJoint);
    });

    const wheelAssembly = new THREE.Group();
    wheelAssembly.position.set(frontAxleX, vehicleLayout.wheelCenterY, side * vehicleLayout.wheelCenterZ);
    const { wheel, caliper } = createRoadWheel(
      side,
      tireMaterial,
      alloy,
      brakeRotorMaterial,
      darkMetal,
      caliperMaterial
    );
    wheelAssembly.add(wheel, caliper);
    frontAxle.add(wheelAssembly);
    frontWheelAssemblies.push(wheelAssembly);
    freeRollingWheels.push(wheel);
  });

  addAnnotation(gearbox, "6-SPEED AUTOMATIC", [gearbox], new THREE.Vector3(0, 0.5, 0));
  addAnnotation(propshaft, "PROPSHAFT", [propshaft], new THREE.Vector3(0, 0.26, 0));
  addAnnotation(differential, "DIFFERENTIAL", [differential], new THREE.Vector3(0, 0.5, 0));
  addAnnotation(cvAxles[0], "CV AXLES", cvAxles, new THREE.Vector3(0, 0.24, 0));
  addAnnotation(wheelAssemblies[0], "DRIVEN WHEELS", wheelAssemblies, new THREE.Vector3(0, 0.42, 0));
  addAnnotation(rearSubframe, "CHASSIS", [chassis], new THREE.Vector3(0, 0.32, 0));
  addAnnotation(
    frontSteeringRack,
    "STEERING RACK",
    [frontAxle],
    new THREE.Vector3(0, 0.52, 0)
  );

  function update(turbineSpeed: number, _outputSpeed: number, wheelAngularSpeed: number, dt: number, finalDriveRatio: number) {
    const drivelineSpeed = wheelAngularSpeed * finalDriveRatio;
    // Solve the ring and planet rates from the sun and carrier. The three
    // sets share the overall reduction rather than independent animations.
    gearStages.forEach(({ring,sun,carrier,planets},index)=>{
      const {sunTeeth,planetTeeth}=planetaryStages[index];
      const delta=(drivelineSpeed-turbineSpeed)/gearStages.length;
      const input=turbineSpeed+index*delta;
      const output=input+delta;
      const speeds=planetSpeeds(input,output,sunTeeth,planetTeeth);
      sun.rotation.x+=input*dt;
      carrier.rotation.x+=output*dt;
      ring.rotation.x+=speeds.ring*dt;
      planets.forEach(planet=>planet.rotation.x+=speeds.planet*dt);
    });
    // The gearbox moves on the springs, but the differential follows the axle.
    line.copy(propshaftEnd);
    if(rearDriveline.parent!==assembly) line.applyMatrix4(rearDriveline.parent!.matrix);
    propshaft.position.lerpVectors(propshaftStart,line,.5);
    propshaft.scale.y=line.sub(propshaftStart).length()/shaftLength;
    shaftPhase=(shaftPhase+drivelineSpeed*dt)%(Math.PI*2);
    propshaft.quaternion.setFromUnitVectors(axis,line.normalize());
    propshaft.rotateY(shaftPhase);
    pinionGear.rotateX(drivelineSpeed * dt);
    finalDriveRingRotator.rotateX(-wheelAngularSpeed * dt);
    sideGearLeft.rotateY(wheelAngularSpeed * dt * motion.right.rear);
    sideGearRight.rotateY(wheelAngularSpeed * dt * motion.left.rear);
    frontWheelAssemblies.forEach((hub,i)=>{
      const side=hub.position.z>0 ? motion.left:motion.right;
      hub.rotation.y=side.steer;
      drivenWheels[i].rotateZ(wheelAngularSpeed * dt * side.rear);
      freeRollingWheels[i].rotateZ(wheelAngularSpeed * dt * side.front);
    });
  }
  return { update, wheels:[...freeRollingWheels,...drivenWheels] };
}
