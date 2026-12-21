import { cockpit } from "./cockpit";
import { box } from "../bodyGeometry";
import { line, samples, sides, surface, type Body, type Point } from "./surfaces";

function seats({detail,m}:Body) {
  box(detail,m.lining,[0,.286,0],[1.936,.148,1.512],.054);
  box(detail,m.leather,[.781,.532,0],[.486,.148,1.381],.064);
  box(detail,m.leather,[1,.767,0],[.165,.509,1.392],.07).rotation.z=-.31;
  for(const s of sides) {
    const z=s*.407;
    box(detail,m.leather,[1.105,1.036,z],[.145,.16,.247],.053);
    box(detail,m.lining,[.014,.421,z],[.402,.118,.379],.022);
    box(detail,m.leather,[.019,.506,z],[.492,.119,.477],.049).rotation.z=-.118;
    box(detail,m.black,[.219,.78,z],[.128,.564,.398],.055).rotation.z=-.224;
    box(detail,m.leather,[.303,1.149,z],[.153,.199,.237],.069).rotation.z=-.16;
    for(const side of sides) {
      box(detail,m.alloy,[.294,1.041,z+.066*side],[.018,.113,.017],.007);
      const bolster=(t:number,a:number):Point=>{
        const h=.067+.023*Math.sin(t*Math.PI);
        return [.087+t*.126-h*Math.cos(a),.516+t*.515,z+side*(.197-.049*t*t+.059*Math.sin(a))];
      };
      surface(detail,m.leather,samples(0,1,18,t=>samples(0,2*Math.PI,18,a=>bolster(t,a))));
      line(detail,m.stitch,samples(0,1,19,t=>bolster(t,-.18)),.0021);
      box(detail,m.leather,[.007,.546,z+side*.201],[.463,.103,.102],.051).rotation.z=-.092;
    }
    for(let i=0;i<5;i++) line(detail,m.lining,samples(-.129,.129,9,v=>
      [.132+.019*i,.682+i*.077,z+v]),.002);
    box(detail,m.trim,[.337,.623,.73*s],[.079,.654,.077],.014);
    line(detail,m.trim,[[.337,.928,.729*s],[.371,1.311,.669*s]],.035);
    line(detail,m.seal,[[.318,1.171,.704*s],[.241,.51,.659*s]],.016);
  }
}

export function cabin(body:Body) {
  const {detail,m}=body;
  seats(body);
  // Stowed visors and a switch pack between the mirror and the moonroof.
  box(detail,m.black,[-.062,1.326,0],[.122,.043,.246],.02).rotation.z=.198;
  box(detail,m.trim,[-.06,1.304,0],[.083,.013,.102],.005).rotation.z=.198;
  for(const s of sides) {
    box(detail,m.satin,[-.06,1.301,.082*s],[.068,.012,.049],.006).rotation.z=.198;
    box(detail,m.alloy,[-.058,1.294,.02*s],[.042,.012,.03],.004).rotation.z=.198;
    box(detail,m.leather,[-.06,1.305,.386*s],[.114,.026,.425],.013).rotation.z=.213;
    box(detail,m.black,[-.057,1.292,.376*s],[.087,.009,.204],.004).rotation.z=.213;
    box(detail,m.trim,[-.112,1.296,.588*s],[.036,.03,.062],.009);
  }
  box(detail,m.trim,[-.181,1.238,0],[.049,.067,.232],.021);
  box(detail,m.alloy,[-.155,1.238,0],[.005,.053,.213],.002);
  box(detail,m.black,[-.189,1.282,0],[.036,.085,.027],.01);
  return cockpit(body);
}
