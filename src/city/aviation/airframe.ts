import * as T from "three";
import { model } from "../harbor/model";
import type { Livery } from "./pattern";

type V=[number,number,number];
const white="#faf6e9",glass="#214059",ink="#16202e",alloy="#aabcc6";
const aroundX=(angle:number)=>new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),angle);

export function dimensions(kind:Livery["kind"]) {
  const high=kind==="trainer";
  return {high,wing:high ? 2.43:1.03,span:high ? 5.52:5.09,hub:high ? 1.46:1.33};
}

// Built on the wheel contact plane, nose -X. Rings include the canopy and
// taper all the way to the rudder post; the windscreen is part of the loft.
export function airframe({kind,paint,trim}:Livery) {
  const {high,wing,span,hub}=dimensions(kind);
  const body=model();
  type Ring=[number,number,number,number];
  const rings:Ring[]=[
    [-3.08,hub-.07,hub+.07,.07],[-2.82,hub-.25,hub+.25,.248],
    [-2.78,hub-.38,hub+.36,.385],[-2.53,hub-.525,hub+.422,.515],
    [-1.61,.785,hub+.44,.577],[-1.49,.77,hub+.445,.596],
    [high ? -.93:-.71,.738,high ? 2.464:2.35,.643],
    [.03,.736,high ? 2.495:2.39,.65],[.82,.751,high ? 2.46:2.226,.625],
    [high ? 1.57:1.72,.825,high ? 2.16:1.86,.496],
    [2.12,.937,1.86,.396],[3.93,1.192,1.704,.157],[4.8,1.325,1.629,.084],[4.97,1.472,1.516,.026],
  ];
  const vertex=([x,b,t,w]:Ring,i:number):V=>{
    const a=i*Math.PI/16;
    const curve=(v:number)=>Math.sign(v)*Math.pow(Math.abs(v),high ? .707:.852);
    return [x,(t+b)*.5+curve(Math.cos(a))*(t-b)*.5,curve(Math.sin(a))*w];
  };
  function panel(p:string,a:V,b:V,c:V,d:V) {
    body.faces(p,[a,b,c,a,c,d]);
  }
  for(let j=0;j<rings.length-1;j++) {
    for(let i=0;i<32;i++) {
      const a=vertex(rings[j],i),b=vertex(rings[j+1],i);
      const c=vertex(rings[j+1],i+1),d=vertex(rings[j],i+1);
      const n=Math.min(i,31-i);
      const window=j>=5 && j<9 && n<8 && (j===5 || n>=(high ? 3:1));
      const color=window ? (n===3 ? "#51778a":glass):
        j<2 ? trim:j===4 ? paint:j<5 && n<4 ? ink:n===8 || n>12 ? trim:
          n===9 || (n===10 && j>5) || (n<=3 && j>=10) ? paint:white;
      panel(color,a,b,c,d);
      if(j===0) body.faces(trim,[a,d,[-3.105,hub,0]]);
      if(j===rings.length-2) body.faces(white,[b,c,[4.98,1.494,0]]);
    }
  }
  for(const i of [5,6,7,8,9]) {
    for(const s of [-1,1]) for(let j=0;j<8;j++)
      body.span(i===7 || i===8 ? ink:white,vertex(rings[i],j*s),vertex(rings[i],(j+1)*s),i===6 ? .061:.038);
  }
  for(const s of [-1,1]) {
    body.box(ink,[-2.765,hub+.082,s*.264],.056,.162,.225);
    body.span(alloy,[.33,1.358,s*.648],[.54,1.358,s*.636],.035);
    body.span(ink,[-2.11,.941,s*.372],[-1.88,.71,s*.42],.077);
  }
  // Tapered airfoil sections: rounded leading edge, thin trailing edge,
  // rising wing tips, aileron seams and chordwise livery bands.
  function foil(s:number,tail:boolean) {
    const width=tail ? 1.925:span;
    const y=tail ? 1.51:wing;
    const profile=[[0,0],[.035,.039],[.14,.073],[.36,.087],[.74,.044],[1,.009],
      [1,-.006],[.74,-.022],[.36,-.028],[.105,-.026],[.018,-.016],[0,0]];
    function section(t:number):V[] {
      const chord=tail ? 1.16-.57*t:high ? 1.61-.48*Math.max(0,2*t-1):1.89-.81*t;
      const offset=tail ? 3.61+.54*t:(high ? -1.055:-1.24)+t*(high ? .166:.437);
      const lift=tail ? .04:high ? .146:.52;
      return profile.map(([u,v])=>[offset+u*chord,y+t*lift+v*chord,s*width*t]);
    }
    const ribs=[0,.52,.775,.799,.829,.926,.953,1];
    for(let i=1;i<ribs.length;i++) {
      const a=section(ribs[i-1]),b=section(ribs[i]);
      for(let j=0;j<a.length-1;j++) {
        const color=i===6 ? trim:i===3 || i===7 ? paint:j===0 ? alloy:white;
        panel(color,a[j],a[j+1],b[j+1],b[j]);
        if(i===ribs.length-1) body.faces(paint,[b[0],b[j],b[j+1]]);
      }
      if(i>1) body.span("#63717a",a[4],b[4],.014);
    }
    if(!tail && high) body.span(white,[-.58,.87,.46*s],[-.44,2.47,3.49*s],.085);
  }
  for(const s of [-1,1]) {
    foil(s,false);
    foil(s,true);
    const fin=[[0,1.55,paint],[.52,2.41,white],[.666,2.66,trim],[1,3.03,trim]] as const;
    for(let j=0;j<fin.length-1;j++) {
      const [d,y,color]=fin[j],[i,top]=fin[j+1];
      const edge=(k:number,h:number,b:boolean):V=>[b ? 4.93-.018*k:3.25+1.078*k,h,s*(.122-.1*k)];
      panel(color,edge(d,y,false),edge(i,top,false),edge(i,top,true),edge(d,y,true));
      panel(paint,edge(d,y,false),edge(i,top,false),[3.25+1.078*i,top,0],[3.25+1.078*d,y,0]);
      panel(trim,edge(d,y,true),edge(i,top,true),[4.93-.018*i,top,0],[4.93-.018*d,y,0]);
    }
    body.span(ink,[4.564,1.64,.119*s],[4.71,3.022,.029*s],.016);
  }
  body.box(trim,[4.62,3.03,0],.592,.026,.052);
  for(const s of [-1,0,1]) {
    const r=s ? .203:.158,x=s ? .199:-2.15,z=s*1.17;
    body.span(alloy,[x,r,z],[s ? -.13:-2,.909,.39*s],.092);
    body.span(white,[x,r+.132,z*.94],[s ? .04:-2.09,.859,.46*s],.126);
    for(const [radius,w,color] of [[r,.158,"#16191f"],[r*.57,.169,alloy],[r*.23,.18,ink]] as const) {
      body.add(new T.CylinderGeometry(radius,radius,w,20),color,[x,r,z],aroundX(Math.PI/2));
    }
    if(!high) body.add(new T.SphereGeometry(1,16,10).scale(.342,.157,.16),white,[x+.024,r+.067,z]);
  }
  body.span(alloy,[2.583,1.732,0],[2.66,2.116,0],.026);
  return body.finish();
}

export function propeller() {
  const p=model();
  for(const side of [-1,1]) {
    p.span(ink,[0,0,0],[0,side*.91,0],.086);
    p.span("#ffb529",[0,.82*side,0],[0,.89*side,0],.09);
  }
  return p.finish();
}
