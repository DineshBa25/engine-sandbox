import * as T from "three";
import { badge } from "./badges";
import { box, line, sides, type Body } from "./parts";

// Shared mounting planes for the physical bezels and the live displays.
// X points toward the driver, Z toward the driver's door.
export const driverEye=[.48,3.89,1.97] as const;
export const dashScreens={
  cluster:[-1.862,2.686,1.97,1.315,.54,.13],
  nav:[-1.92,2.65,0,1.57,.76,.13],
} as const;

function helm({detail,m}:Body) {
  const mount=new T.Group(),wheel=new T.Group();
  mount.position.set(-1.136,2.51,1.97);
  mount.rotation.set(0,Math.PI/2,.25,"ZYX");
  wheel.name="SteeringWheel";
  mount.add(wheel);
  detail.add(mount);
  box(detail,m.black,[-1.617,2.312,1.97],[.907,.28,.46],.137).rotation.z=.41;
  for(const sign of sides) {
    const z=1.97+sign*.45;
    line(detail,m.black,[[-1.64,2.34,z],[-1.54,2.49,z+.33*sign]],.048);
    box(detail,m.lining,[-1.51,2.49,z+.36*sign],[.13,.13,.31],.05);
    box(detail,m.chrome,[-1.51,2.49,z+.48*sign],[.136,.136,.024]);
  }
  const rim=new T.Mesh(new T.TorusGeometry(.829,.083,12,64),m.lining);
  wheel.add(rim);
  wheel.add(new T.Mesh(new T.TorusGeometry(.748,.009,6,64),m.steel));
  box(wheel,m.lining,[0,0,.03],[.684,.54,.27],.126);
  box(wheel,m.rubber,[0,.02,.14],[.57,.37,.085],.042);
  badge(wheel,"GMC","left",[0,.043,.186],.37);
  for(const sign of sides) {
    const x=sign*.472;
    box(wheel,m.lining,[sign*.716,.18,0],[.156,.255,.191],.076).rotation.z=.28*sign;
    box(wheel,m.steel,[x,-.037,.03],[.52,.266,.117],.046).rotation.z=.14*sign;
    box(wheel,m.black,[x,-.007,.085],[.333,.228,.082],.039).rotation.z=.14*sign;
    for(let k=-1;k<=1;k++) {
      box(wheel,m.steel,[x+.092*k,.008,.129],[.071,.093,.023]);
      box(wheel,m.led,[x+.092*k,.008,.142],[.033,.009,.006]);
    }
    box(wheel,m.steel,[sign*.126,-.49,.015],[.102,.526,.094],.036).rotation.z=-.21*sign;
    box(wheel,m.rubber,[sign*.126,-.49,.065],[.052,.434,.025]).rotation.z=-.21*sign;
  }
  return wheel;
}

export function dashboard(body:Body) {
  const {detail,m}=body;
  box(detail,m.lining,[-2.86,2.17,0],[1.52,1.19,8.28],.19);
  box(detail,m.rubber,[-2.84,2.716,0],[1.33,.115,8.19],.056);
  box(detail,m.steel,[-2.094,2.52,-2.19],[.08,.082,2.62]);
  box(detail,m.black,[-2.096,2.21,-2.19],[.094,.48,2.62],.047);
  box(detail,m.chrome,[-2.031,2.33,-2.22],[.048,.058,.55]);
  box(detail,m.lining,[-2.535,2.821,1.97],[.927,.569,1.964],.19);
  for(const [x,y,z,w,h,tilt] of Object.values(dashScreens)) {
    for(const [depth,border,mat] of [[.34,.178,m.steel],[.32,.126,m.black],[.298,.02,m.rubber]] as const) {
      const d=depth/2+(border-.01)*.17;
      box(detail,mat,[x-d*Math.cos(tilt),y-d*Math.sin(tilt),z],[depth,h+border,w+border],.064).rotation.z=tilt;
    }
  }
  for(const z of [-3.765,-1.107,3.459]) {
    box(detail,m.steel,[-2.08,2.343,z],[.224,.826,.458],.096);
    box(detail,m.rubber,[-1.994,2.343,z],[.105,.741,.389],.044);
    for(let k=-3;k<=3;k++) box(detail,m.lining,[-1.944,2.343+.087*k,z],[.075,.031,.356]);
    box(detail,m.chrome,[-1.898,2.34,z],[.081,.05,.161],.023);
  }
  box(detail,m.black,[-2.004,1.92,0],[.24,.72,1.84],.086);
  for(const z of [-.71,0,.71]) {
    for(const [radius,x,mat] of [[.142,-1.846,m.steel],[.112,-1.788,m.black]] as const) {
      const dial=new T.Mesh(new T.CylinderGeometry(radius,radius,.097,24),mat);
      dial.rotation.z=Math.PI/2;
      dial.position.set(x,2.046,z);
      detail.add(dial);
    }
    box(detail,m.led,[-1.735,2.115,z],[.009,.046,.014]);
  }
  for(let i=-4;i<=4;i++) {
    box(detail,m.steel,[-1.849,1.765,i*.182],[.134,.154,.153],.02);
    box(detail,i===0 ? m.ruby:m.led,[-1.78,1.778,i*.182],[.008,.023,.061]);
  }
  return helm(body);
}
