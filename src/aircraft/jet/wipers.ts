import * as T from "three";
import {deckPoint} from "./body";
import {finish} from "./shape";

// Coordinates on the No. 1 pane. The shell flares towards the outer
// post. Follow that curve so the blade never takes a chord through it.
const samples=24;
function point(a:number,r:number,w:number,h:number){
  const u=r*Math.cos(a)-w*Math.sin(a),v=r*Math.sin(a)+w*Math.cos(a);
  return deckPoint(-16.69+.41*u+.48*Math.max(0,u-.53)+.81*v,.13+1.21*u,1,-h);
}

function blade(){
  const keys=Array.from({length:samples+1},()=>[] as number[]);
  const colours:number[]=[],indices:number[]=[];
  const axis=point(0,0,0,0);
  function beam(r0:number,r1:number,h0:number,h1:number,w:number,steps:number,shade:string){
    const c=new T.Color(shade);
    for(let i=0;i<=steps;i++){
      const radius=r0+(r1-r0)*i/steps;
      const k=colours.length/3;
      for(let j=0;j<4;j++){
        colours.push(c.r,c.g,c.b);
        if(i){
          const p=k+j,q=k+(j+1)%4;
          indices.push(p-4,p,q,q,q-4,p-4);
        }
      }
      if(!i || i===steps)indices.push(k,k+1,k+2,k,k+2,k+3);
      for(let key=0;key<=samples;key++){
        const a=1.465*key/samples;
        // Correct for changing curvature. The pivot-to-clip distance
        // stays fixed even where the fuselage changes slope.
        let r=radius;
        for(let j=0;j<4;j++){
          const [x,y,z]=point(a,r,0,0);
          r*=radius/Math.hypot(x-axis[0],y-axis[1],z-axis[2]);
        }
        for(const [u,h] of [[-w,h0],[w,h0],[w,h1],[-w,h1]]){
          keys[key].push(...point(a,r,u,h));
        }
      }
    }
  }
  beam(.221,.945,.007,.019,.006,17,"#10161c"); // rubber
  beam(.23,.937,.019,.029,.009,17,"#303841");  // backing
  beam(.574,.612,.029,.067,.015,1,"#57606c");
  beam(.009,.6,.041,.059,.011,10,"#1c252e");
  beam(.008,.165,.059,.066,.014,3,"#464e56");

  const g=new T.BufferGeometry();
  const size=colours.length,offset=size/3;
  const frames=keys.map(k=>new Float32Array(k));
  const position=new T.BufferAttribute(new Float32Array(size*2),3);
  position.setUsage(T.DynamicDrawUsage);
  g.setAttribute("position",position);
  g.setAttribute("color",new T.Float32BufferAttribute([...colours,...colours],3));
  g.setIndex([...indices,...indices.map(i=>i+offset)]);
  g.boundingSphere=new T.Sphere(new T.Vector3(-16.2,4.4,0),1.6);
  let last=-1;
  function set(t:number){
    if(t===last)return;
    last=t;
    const u=t*samples,i=Math.min(samples-1,Math.floor(u));
    const a=frames[i],b=frames[i+1],f=u-i;
    const p=position.array;
    for(let j=0;j<size;j++){
      p[j]=a[j]+(b[j]-a[j])*f;
      p[j+size]=j%3===2 ? -p[j]:p[j];
    }
    position.needsUpdate=true;
  }
  set(0);
  return {g,set};
}

// The simulator selects intermittent, low or high automatically.
// Let a stroke finish when the rain stops. Pausing the flight freezes it.
export function wipers(plane:T.Group){
  const pair=blade();
  const mesh=finish(plane,pair.g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),"Windshield wipers");
  mesh.castShadow=mesh.receiveShadow=false;
  let last=0,phase=0;
  return (elapsed:number,rain:number)=>{
    if(elapsed<last)phase=0;
    const dt=Math.max(0,elapsed-last);
    last=elapsed;
    if(rain<.04){
      phase=phase>0 && phase<1 && phase+dt<1 ? phase+dt:0;
    }else if(rain<.32)phase=(phase+dt)%7;
    else phase=((phase>=1 ? 0:phase)+dt*(rain<.72 ? 1:1.54))%1;
    pair.set(phase>=1 ? 0:.5-.5*Math.cos(2*Math.PI*phase));
  };
}
