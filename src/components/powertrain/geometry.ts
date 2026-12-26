import { cylinderPhase } from "../../inlineFour";
import * as THREE from "three";

export function cylinder(
  radius: number,
  length: number,
  material: THREE.Material,
  radialSegments = 28
) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, length, radialSegments),
    material
  );
  mesh.rotation.z = Math.PI / 2;
  return mesh;
}
export function cylinderAlongZ(
  radius: number,
  length: number,
  material: THREE.Material,
  radialSegments = 28
) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, length, radialSegments),
    material
  );
  mesh.rotation.x = Math.PI / 2;
  return mesh;
}

export function createSuspensionLink(
  start: THREE.Vector3,
  end: THREE.Vector3,
  radius: number,
  material: THREE.Material
) {
  const direction = end.clone().sub(start);
  const link = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, direction.length(), 12),
    material
  );
  link.position.copy(start.clone().add(end).multiplyScalar(0.5));
  link.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  return link;
}

export function createWishbone(
  inboardFront: THREE.Vector3,
  inboardRear: THREE.Vector3,
  outboard: THREE.Vector3,
  material: THREE.Material,
  jointMaterial: THREE.Material,
  radius: number
) {
  const arm = new THREE.Group();
  arm.add(
    createSuspensionLink(inboardFront, outboard, radius, material),
    createSuspensionLink(inboardRear, outboard, radius, material)
  );
  [inboardFront, inboardRear, outboard].forEach((position) => {
    const bushing = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.55, 12, 10), jointMaterial);
    bushing.position.copy(position);
    arm.add(bushing);
  });
  return arm;
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function createSpurGear(
  radius: number,
  width: number,
  teeth: number,
  material: THREE.Material,
  hubMaterial: THREE.Material
) {
  const gear = new THREE.Group();
  gear.add(cylinder(radius, width, material, Math.max(teeth * 2, 20)));
  gear.add(cylinder(radius * 0.35, width + 0.04, hubMaterial, 18));

  const toothDepth = Math.max(radius * 0.18, 0.055);
  const toothWidth = (Math.PI * 2 * radius / teeth) * 0.58;
  const toothGeometry = new THREE.BoxGeometry(width + 0.035, toothDepth, toothWidth);
  for (let index = 0; index < teeth; index += 1) {
    const angle = (index / teeth) * Math.PI * 2;
    const tooth = new THREE.Mesh(toothGeometry, material);
    tooth.position.set(
      0,
      Math.cos(angle) * (radius + toothDepth * 0.5),
      Math.sin(angle) * (radius + toothDepth * 0.5)
    );
    tooth.rotation.x = angle;
    gear.add(tooth);
  }
  return gear;
}

export function createRingGear(
  radius: number,
  width: number,
  teeth: number,
  material: THREE.Material
) {
  const ring = new THREE.Group();
  const outer = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.1, 0.1, 10, teeth * 2), material);
  outer.rotation.y = Math.PI / 2;
  ring.add(outer);

  const toothDepth = 0.08;
  const toothWidth = (Math.PI * 2 * radius / teeth) * 0.46;
  const toothGeometry = new THREE.BoxGeometry(width, toothDepth, toothWidth);
  for (let index = 0; index < teeth; index += 1) {
    const angle = (index / teeth) * Math.PI * 2;
    const tooth = new THREE.Mesh(toothGeometry, material);
    tooth.position.set(
      0,
      Math.cos(angle) * (radius - toothDepth * 0.55),
      Math.sin(angle) * (radius - toothDepth * 0.55)
    );
    tooth.rotation.x = angle;
    ring.add(tooth);
  }
  return ring;
}

export function createClutchPack(
  radius: number,
  width: number,
  discCount: number,
  drumMaterial: THREE.Material,
  plateMaterial: THREE.Material
) {
  const pack = new THREE.Group();
  const drum = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.075, 0.075, 10, 40), drumMaterial);
  drum.rotation.y = Math.PI / 2;
  pack.add(drum);

  for (let index = 0; index < discCount; index += 1) {
    const progress = discCount === 1 ? 0.5 : index / (discCount - 1);
    const plate = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.72, 0.026, 8, 32),
      plateMaterial
    );
    plate.rotation.y = Math.PI / 2;
    plate.position.x = -width * 0.5 + progress * width;
    pack.add(plate);
  }
  return pack;
}

export function createBeltSpan(
  x: number,
  start: THREE.Vector2,
  end: THREE.Vector2,
  material: THREE.Material
) {
  return new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.LineCurve3(
        new THREE.Vector3(x, start.x, start.y),
        new THREE.Vector3(x, end.x, end.y)
      ),
      12,
      0.05,
      8,
      false
    ),
    material
  );
}

export function getExternalTangent(
  first: { center: THREE.Vector2; radius: number },
  second: { center: THREE.Vector2; radius: number },
  side: 1 | -1
) {
  const delta = second.center.clone().sub(first.center);
  const distance = delta.length();
  const direction = delta.multiplyScalar(1 / Math.max(distance, 0.001));
  const normal = new THREE.Vector2(-direction.y, direction.x);
  const radiusDelta = (first.radius - second.radius) / Math.max(distance, 0.001);
  const normalScale = Math.sqrt(Math.max(0, 1 - radiusDelta * radiusDelta));
  const radial = direction
    .multiplyScalar(radiusDelta)
    .add(normal.multiplyScalar(side * normalScale));
  return {
    first: first.center.clone().addScaledVector(radial, first.radius),
    second: second.center.clone().addScaledVector(radial, second.radius),
  };
}

export function phaseToCamAngle(cylinderIndex: number, stroke: "intake" | "exhaust") {
  return cylinderPhase(cylinderIndex) * .5 + (stroke === "intake" ? Math.PI * 0.75 : Math.PI * 1.25);
}

export function createCamLobeGeometry() {
  const shape = new THREE.Shape();
  const segments = 28;
  for (let index = 0; index <= segments; index += 1) {
    const angle = (index / segments) * Math.PI * 2;
    // An asymmetric lobe profile: small base circle with a single raised nose.
    const lift = Math.pow(Math.max(0, Math.cos(angle)), 2.2) * 0.12;
    const radius = 0.135 + lift;
    const x = Math.sin(angle) * radius * 0.8;
    const y = Math.cos(angle) * radius;
    if (index === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    curveSegments: 10,
  });
  geometry.rotateY(Math.PI / 2);
  geometry.translate(-0.11, 0, 0);
  return geometry;
}
