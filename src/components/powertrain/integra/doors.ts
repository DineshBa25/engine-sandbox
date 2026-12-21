import { box } from "../bodyGeometry";
import { line, samples, shoulder, sides, sideWidth, surface, type Body, type Point } from "./surfaces";
import type { DoorSet } from "./hinges";
import { positions } from "./latches";

// Small raised A-Spec fender and hatch insignia, not a flat decal.
export function specBadge({detail,m}:Body, at:(x:number,y:number,d:number)=>Point) {
  surface(detail,m.satin,[
    [at(-.038,-.009,.002),at(-.038,.009,.002)],
    [at(.061,-.009,.002),at(.061,.009,.002)],
  ]);
  surface(detail,m.red,[
    [at(-.065,-.014,.004),at(-.03,.011,.004)],
    [at(-.049,-.014,.004),at(-.014,.011,.004)],
    [at(-.028,-.004,.004),at(-.014,.011,.004)],
    [at(-.013,-.011,.004),at(-.013,.011,.004)],
  ]);
  for (let i=0;i<4;i++) {
    const x=-.004+.014*i;
    line(detail,m.trim,[at(x,-.004,.004),at(x+.004,.004,.004),at(x+.01,.004,.004)],.0016);
  }
}

export function doors(body:Body,doors:DoorSet) {
  const {m}=body;
  for (const s of sides) {
    const at=(x:number,y:number,d=0):Point=>[x,y,s*(sideWidth(x,y)+d)];
    const [front,rear]=doors.get(s)!;
    for (const {detail} of [front,rear]) {
      const x=positions[detail===front.detail ? 0:1].handle;
      const y=shoulder(x)-.112;
      surface(detail,m.mesh,samples(-1,1,34,t=>{
        const a=x+t*.106,h=.043*Math.sqrt(1-t*t);
        return samples(y-h,y+h,8,b=>at(a,b,.0015));
      }));
      surface(detail,m.paint,samples(-1,1,33,t=>{
        const a=x+.129*t, h=.022*Math.min(1,Math.sqrt(1-t*t)*2.4);
        return samples(0,2*Math.PI,14,v=>at(a,y+.006+h*Math.cos(v),.009+.024*(1-t**4)+h*.67*Math.sin(v)));
      }));
      line(detail,m.seal,samples(-.011,.022,6,h=>at(x+.086,y+h,.044)),.0014);
      box(detail,m.trim,at(x-.059,y+.01,.048),[.02,.004,.002],.001);
    }
    if(s===1) line(body.detail,m.seal,samples(0,Math.PI*2,48,t=>{
      const round=(v:number)=>Math.sign(v)*Math.sqrt(Math.abs(v));
      const dy=.077*round(Math.sin(t));
      return at(1.416+.111*round(Math.cos(t))-.285*dy,.857+dy,.001);
    }),.0026);
    specBadge(body,(x,y,d)=>at(-1.012+s*x,.767+y,d));

    // Taper the mirror housing around the same perimeter as the recessed glass.
    const {detail}=front;
    const ring=(a:number,t:number):Point=>{
      const rounded=(q:number)=>Math.sign(q)*Math.abs(q)**.74;
      const u=rounded(Math.cos(a)), v=rounded(Math.sin(a)), w=.103+.009*v;
      const z=.969+t*w*u;
      return [-.526-.055*(z-.969),1.017+t*(.059*v-.008*u),z*s];
    };
    const perimeter=samples(0,Math.PI*2,44,a=>a);
    surface(detail,m.trim,perimeter.map(a=>[ring(a,.883),ring(a,1.076)]));
    const mirror=surface(detail,m.reflector,perimeter.map(a=>[ring(a,0),ring(a,.89)]));
    mirror.name=s>0 ? "LeftMirror":"RightMirror";
    const cover=(a:number,t:number):Point=>{
      const [x,y,z]=ring(a,1.076*Math.cos(t));
      return [x-.162*Math.sin(t),y-.006*Math.sin(t),z];
    };
    for (const [a,mat] of [[0,m.paint],[Math.PI,m.trim]] as const) {
      surface(detail,mat,samples(a,a+Math.PI,26,v=>samples(0,Math.PI/2,15,t=>cover(v,t))));
    }
    line(detail,m.trim,perimeter.map(a=>ring(a,.92)),.005);
    surface(detail,m.trim,samples(0,2*Math.PI,23,a=>[
      [-.644+.069*Math.cos(a),.925+.018*Math.sin(a),s*.791],
      [-.633+.058*Math.cos(a),.933+.023*Math.sin(a),s*.869],
      [-.614+.047*Math.cos(a),.968+.018*Math.sin(a),s*.928],
      [-.613+.047*Math.cos(a),.987+.018*Math.sin(a),s*.952]
    ]));
  }
}
