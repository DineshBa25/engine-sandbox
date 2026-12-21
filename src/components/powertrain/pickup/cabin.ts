import * as T from "three";
import { box, line, sides, type Body } from "./parts";
import { dashboard } from "./dashboard";

export function cabin(body:Body) {
  const {detail,m}=body;
  const leather=new T.MeshStandardMaterial({name:"Leather",color:0x323236,roughness:.65});
  const piping=new T.MeshStandardMaterial({name:"Piping",color:0xaf9681,roughness:.84});
  box(detail,m.rubber,[2,.65,0],[9.9,.2,8.45]);
  box(detail,m.lining,[2.78,5.13,0],[8.28,.13,7.01],.05);
  box(detail,m.lining,[-2.08,4.831,0],[.11,.466,.108],.035);
  box(detail,m.black,[-2.03,4.48,0],[.24,.39,1.28],.11);
  box(detail,m.steel,[-1.916,4.48,0],[.016,.3,1.18]);

  // Long console with twin cup holders and a stitched split armrest.
  box(detail,m.lining,[-.19,1.065,0],[3.81,.74,1.31],.15);
  box(detail,m.steel,[-.872,1.438,0],[1.91,.104,1.248],.047);
  box(detail,m.black,[-.867,1.493,0],[1.825,.066,1.162],.033);
  box(detail,leather,[.994,1.517,0],[1.812,.36,1.32],.133);
  for(const sign of sides) {
    const cup=new T.Mesh(new T.CylinderGeometry(.238,.238,.034,28),m.rubber);
    cup.position.set(-.496,1.532,.265*sign);
    const ring=new T.Mesh(new T.TorusGeometry(.226,.018,6,28),m.steel);
    ring.rotation.x=Math.PI/2;
    ring.position.copy(cup.position);
    ring.position.y+=.018;
    detail.add(cup,ring);
    line(detail,piping,[[.228,1.695,sign*.491],[1.751,1.695,sign*.491]],.009);
    box(detail,m.rubber,[2.04,3.86,sign*3.74],[.44,2.71,.17],.07).rotation.x=-sign*.26;
    line(detail,leather,[[-3.291,2.58,sign*4.13],[-1.303,5.045,sign*3.49]],.134);
    box(detail,leather,[-1.072,4.962,sign*1.954],[.704,.145,2.313],.062);
    for(const x of [1.32,5.93]) {
      const z=sign*1.97;
      box(detail,leather,[x-.972,1.021,z],[2.351,.54,2.563],.237);
      box(detail,leather,[x,2.39,z],[.653,2.516,2.532],.314).rotation.z=-.16;
      box(detail,m.lining,[x-.316,2.348,z],[.154,1.852,1.702],.077).rotation.z=-.16;
      for(let j=-2;j<=2;j++) {
        box(detail,m.rubber,[x-.392,2.349,z+j*.293],[.017,1.49,.016]).rotation.z=-.16;
      }
      for(const edge of sides) {
        const e=z+edge*1.04;
        box(detail,leather,[x-.912,1.242,e],[2.129,.418,.455],.202);
        box(detail,leather,[x-.279,2.388,e],[.518,2.174,.493],.215).rotation.z=-.16;
        line(detail,piping,[[x-.684,1.461,e],[x-.39,3.291,e]],.012);
        box(detail,m.chrome,[x+.166,3.71,z+edge*.415],[.065,.377,.065]);
      }
      box(detail,leather,[x+.183,4.191,z],[.78,.972,1.63],.311).rotation.z=.06;
    }
  }
  return dashboard(body);
}
