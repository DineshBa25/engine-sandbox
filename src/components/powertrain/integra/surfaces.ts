import * as T from "three";
import { vehicles } from "../vehicles";
import { lampFinishes } from "../roadLights";
import { samples, surface as panel, type Point } from "../bodyGeometry";

export { samples, type Point };

export function line(parent:T.Group, material:T.Material, points:Point[], radius:number) {
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  parent.add(new T.Mesh(new T.TubeGeometry(path, Math.max(points.length,6),radius,6),material));
}

export function surface(parent:T.Group, material:T.Material, rows:Point[][]) {
  const mesh=panel(parent,material,rows);
  // Where two rails converge (e.g. the tip of a window), one corner of
  // the last quad may only touch a degenerate triangle. Continue its normal.
  const n=mesh.geometry.attributes.normal;
  for(let i=0;i<n.count;i++) {
    if (n.getX(i) || n.getY(i) || n.getZ(i)) continue;
    const j=i<rows[0].length ? i+rows[0].length:i-rows[0].length;
    n.setXYZ(i,n.getX(j),n.getY(j),n.getZ(j));
  }
  return mesh;
}
export const axle = vehicles.integra.wheelbase / 2;
export const radius = vehicles.integra.radius;
export const sides = [-1, 1];
export const mix = T.MathUtils.lerp;
export const ramp = T.MathUtils.smoothstep;

export function finishes() {
  const finish = (color: number, metalness = 0, roughness = .5) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide });
  const paint = new T.MeshPhysicalMaterial({
    color: 0x737477, roughness: .255, metalness: .58, clearcoat: .86,
    clearcoatRoughness: .17, side: T.DoubleSide,
  });
  const glass = new T.MeshPhysicalMaterial({
    color: 0x202932, metalness: .18, roughness: .19, clearcoat: .65,
    transparent: true, opacity: .54, depthWrite: false, side: T.DoubleSide,
  });
  const tail = finish(0x930519,.2,.2);
  tail.emissive.setHex(0xff0814);
  tail.emissiveIntensity = .42;
  return {
    paint, glass, tail, tint: finish(0x121c29,.51,.12), trim: finish(0x101218,.35,.22),
    seal: finish(0x080a0e,0,.65), chrome: finish(0xe1e4ec,.88,.22),
    alloy: finish(0x494a50,.68,.22), rubber: finish(0x131316,.03,.86),
    rotor: finish(0x84848a,.71,.46), black: finish(0x202127,.12,.42),
    red: finish(0x770216,.34,.18), ...lampFinishes(),
    led: new T.MeshBasicMaterial({color: 0xdaeeff, side: T.DoubleSide, toneMapped: false}),
    leather: finish(0x25252a,.06,.61), stitch: finish(0xb72a31,.22,.5),
    satin: finish(0x777982,.62,.33), reflector: finish(0xb4c0c9,.55,.21),
    mesh: finish(0x18181d,.28,.42), lining: finish(0x101013,.01,.92),
  };
}
export type Finishes = ReturnType<typeof finishes>;
export type Body = { skin: T.Group; detail: T.Group; m: Finishes };

// Shape-preserving Hermite profile: horizontal tangents at peaks, no overshoot
// where a short panel radius transitions into a long, nearly flat section.
export function profile(...knots: [number,number][]) {
  const slopes = knots.slice(1).map(([x,y],i) => (y-knots[i][1])/(x-knots[i][0]));
  const tangents = knots.map((_,i) => {
    const a = slopes[i-1], b = slopes[i];
    if (!i) return b;
    if (i === slopes.length) return a;
    return a*b <= 0 ? 0 : 2*a*b/(a+b);
  });
  return (x: number) => {
    let i=0;
    while (i < slopes.length-1 && x>knots[i+1][0]) i++;
    const dx = knots[i+1][0]-knots[i][0], t = T.MathUtils.clamp((x-knots[i][0])/dx,0,1);
    return mix(knots[i][1],knots[i+1][1],t*t*(3-2*t)) +
      dx*t*(1-t)*((1-t)*tangents[i]-t*tangents[i+1]);
  };
}

export const front = -1.982, rear = 2.012;
export const shoulder = profile([front,.798],[-1.75,.848],[-1.29,.889],[-.83,.918],
  [.28,.955],[1.09,.994],[1.48,1.013],[1.75,1.003],[rear,.961]);
const waist = profile([front,.862],[-1.68,.899],[-1.36,.913],[-.74,.889],[.44,.883],
  [1.12,.903],[1.443,.914],[1.73,.905],[rear,.869]);
const sideForm = profile([.13,-.073],[.22,-.039],[.305,-.036],[.55,-.012],[.73,-.005],[.94,-.018]);
export const sill = profile([front,.16],[-1.77,.143],[-.93,.151],[.97,.15],[1.76,.177],[rear,.219]);
export const archRadius = .363;
const character = profile([front,.535],[-1.52,.625],[-.89,.713],[.59,.841],[1.54,.889],[rear,.884]);
const groove = (d:number,w:number) => Math.exp(-(d*d)/(w*w));
export function sideWidth(x: number, y: number) {
  const hip = Math.hypot(Math.abs(x)-axle,Math.max(0,y-radius));
  const edge = shoulder(x);
  const flare = 1-ramp(hip,archRadius+.047,archRadius+.189);
  const ridge = y-character(x);
  const crease = .014*groove(ridge,ridge>0 ? .077 : .021);
  const scoop = .032*groove(y-(.303+.069*(x+.88)),.084)*(1-ramp(Math.abs(x),.5,1.12));
  const bevel = .039*(1-ramp(edge-y,0,.061));
  return waist(x) + mix(sideForm(y)+crease-scoop,.003,flare)-bevel;
}

// The end caps, bonnet, flanks and all lighting use the same edge functions.
const bumper = profile([.14,.069],[.18,.038],[.22,.02],[.313,.017],
  [.456,.005],[.595,.019],[.716,.009],[.755,.027],[.82,.08]);
const hatch = profile([.215,.085],[.287,.032],[.33,.014],[.53,.003],[.626,0],[.695,.022],
  [.736,.053],[.934,.098],[1.04,.116]);
export function endTop(back: boolean, u: number) {
  return back ? 1.013-.052*u**4 : .747+.051*u*u;
}
export function end(back: boolean, u: number, y: number, lift=0): Point {
  const edge = back ? rear : front;
  const depth = back ? .342-hatch(y) : .374-bumper(y);
  const v = Math.abs(u);
  const round = .27*u*u+.73*v**7;
  const aperture = .394 + (.59-y)*.89;
  const inset = back
    ? .061*(1-ramp(v,aperture-.058,aperture+.043))*ramp(y,.303,.425)*(1-ramp(y,.566,.628))
    : .026*(1-ramp(v,.458,.559))*ramp(y,.435+.202*v,.518+.21*v) +
      .035*(1-ramp(v,.485,.638))*ramp(y,.174,.24)*(1-ramp(y,.383,.449));
  const wrap = ramp(v,.74,1);
  return [edge+(back ? 1 : -1)*(depth*(1-round)-inset+lift*(1-wrap)),
    y,u*((1+.09*(1-u**8))*sideWidth(edge,y)+lift*wrap)];
}
