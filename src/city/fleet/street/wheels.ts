import * as T from "three";
import {circle,panels,type P} from "../panels";
import type {Shell} from "./coachwork";

export function runningGear(root:T.Group,s:Shell) {
  const {kind,spec,m,front,rear,width}=s;
  const {radius:r,tread}=spec;
  const truck=kind==="express",bus=kind==="camper",classic=kind==="classic",ev=kind==="electric";
  const rim=r*(classic ? .584:bus ? .56:truck ? .617:.745);
  for(const axle of [front,rear]) for(const sign of [-1,1]) {
    const hub=new T.Group();
    hub.name="wheel";
    const half=tread/2;
    hub.position.set(axle,r,sign*((truck && axle>0 ? 1.043:width(axle))-.04-half));
    const w=panels();
    w.single();
    const ring=(rad:number,z:number,n=28)=>circle(n,(c,u)=>[rad*c,rad*u,sign*z]);
    const dual=truck && axle>0;
    w.surface(m.rubber,[
      ring(rim,-half),ring(.88*r,-half-.006),ring(.979*r,-half+.018),ring(r,-half+.038),
      ring(r,half-.038),ring(.983*r,half-.016),ring(.915*r,half+.006),ring(.84*r,half+.008),ring(rim,half)
    ],true);
    w.surface(m.dark,[ring(.884*r,half+.009),ring(.857*r,half+.009)],true);
    w.surface(m.alloy,[ring(rim,half-.02),ring(rim,half+.008),ring(rim-.016,half+.01),ring(rim-.018,half-.063)],true);
    w.face(m.dark,ring(rim-.014,half-.06));
    w.face(m.dark,ring(rim,-half));
    w.face(m.steel,ring(rim*.746,half-.043));
    w.face(m.dark,ring(rim*.485,half-.04));
    if(bus || classic || truck) {
      const material=bus ? m.ivory:m.alloy;
      w.surface(material,[ring(rim*.96,half),ring(rim*.72,half-.026),ring(rim*.51,half-.006)],true);
      w.solid(m.chrome,[ring(rim*.535,half-.013,18),ring(rim*.45,half+.028,18),ring(rim*.23,half+.041,18)]);
      for(let j=0;j<(classic ? 5:10);j++) {
        const a=Math.PI*2*j/(classic ? 5:10);
        const p=(u:number,v:number):P=>[(rim*.742+v)*Math.cos(a)-u*Math.sin(a),
          (rim*.742+v)*Math.sin(a)+u*Math.cos(a),sign*(half-.014)];
        w.face(m.dark,circle(10,(c,b)=>p(c*(classic ? .044:.018),b*.016)));
      }
      if(dual) {
        w.solid(m.rubber,[ring(r,-3.08*half,20),ring(r,-1.12*half,20)]);
        w.face(m.steel,ring(rim,-3.09*half,20));
      }
    } else {
      const count=ev ? 10:5;
      if(sign>0) s.skin.face(ev ? m.pad:m.red,circle(14,(c,b)=>
        [axle+.149+.043*c,r+.091*b,hub.position.z+half-.031]));
      w.surface(m.alloy,[ring(.185,half-.04),ring(.124,half-.04)],true);
      for(let i=0;i<count;i++) {
        const a=2*Math.PI*i/count;
        const p=(d:number,t:number,h:number):P=>[d*Math.cos(a+t),d*Math.sin(a+t),sign*(half+h)];
        for(const k of [-1,1]) {
          const blade=(h:number)=>[p(.05,0,h-.019),p(.107,k*.23,h),p(rim-.012,k*.25,h+.002),
            p(rim-.012,k*(ev ? .04:.146),h+.002),p(.111,k*.096,h),p(.05,-k*.199,h-.019)];
          w.solid(ev && k<0 ? m.black:m.alloy,[blade(-.019),blade(.004)]);
        }
        w.face(m.chrome,circle(6,(u,v)=>p(.036+u*.006,v*.14,-.004)));
      }
      w.solid(m.steel,[ring(.066,half-.044,16),ring(.056,half-.008,16)]);
      w.face(m.black,ring(.027,half-.004,16));
    }
    w.build(hub);
    root.add(hub);
  }
}
