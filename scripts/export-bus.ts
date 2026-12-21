import * as T from "three";
import { axles, coach, leafPosition, radius } from "../src/city/bus/coach";
import { doors, slide } from "../src/city/bus/line";
import { model } from "../src/city/harbor/model";

// The runtime uses live CanvasTexture signs. For interchange keep the
// boards self-contained, with the same route in a physical dot matrix.
const alphabet:Record<string,number[]>={
  "7":[31,1,2,4,8,8,8],M:[17,27,21,21,17,17,17],A:[14,17,17,31,17,17,17],
  R:[30,17,17,30,20,18,17],K:[17,18,20,24,20,18,17],E:[31,16,16,30,16,16,31],
  T:[31,4,4,4,4,4,4],L:[16,16,16,16,16,16,31],O:[14,17,17,17,17,17,14],
  P:[30,17,17,30,16,16,16],
};
function routeBoards() {
  const m=model();
  for(const [x,y] of [[3.972,2.499],[-3.979,2.317],[2.578,2.372]]) {
    const dir=x>3 ? 1:-1;
    for(const [i,ch] of [..."7 MARKET LOOP"].entries()) {
      if(ch===" ") continue;
      alphabet[ch].forEach((bits,j)=>{
        for(let k=0;k<5;k++) if(bits&(16>>k)) {
          m.box("#ffbd44",[x,y+(3-j)*.025,dir*(38-6*i-k)*.022],.004,.022,.019);
        }
      });
    }
  }
  return m.finish();
}

export function exportBus() {
  const root=new T.Group(),shape=coach();
  const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.52});
  const light=new T.MeshBasicMaterial({vertexColors:true});
  const glass=new T.MeshStandardMaterial({color:"#99c4d8",opacity:.205,transparent:true,roughness:.17});
  function mesh(name:string,g:T.BufferGeometry,material:T.Material=paint,parent:T.Mesh|T.Group=root) {
    const part=new T.Mesh(g,material);
    part.name=name;
    parent.add(part);
    return part;
  }
  mesh("Shell",shape.shell);
  mesh("SeatsAndCab",shape.cabin);
  mesh("Windows",shape.windows,glass);
  mesh("RouteDisplays",routeBoards(),light);
  mesh("RunningLights",shape.running,light);
  mesh("TailLights",shape.brakes,light);
  const tracks:T.KeyframeTrack[]=[];
  for(const side of [-1,1]) {
    const label=side===1 ? "Right":"Left";
    mesh(label+"Turn",shape.signal).scale.z=side;
    for(const x of axles) {
      const wheel=mesh((x>0 ? "Front":"Rear")+label+"Wheel",shape.wheel);
      wheel.position.set(x,radius,side*1.012);
      wheel.scale.z=side;
    }
    const leaf=mesh(side===1 ? "FrontLeaf":"RearLeaf",shape.leaf);
    mesh(leaf.name+"Glass",shape.pane,glass,leaf);
    leaf.position.set(...leafPosition(side,0));
    const times=Array.from({length:31},(_,i)=>slide*i/30);
    tracks.push(new T.VectorKeyframeTrack(leaf.name+".position",times,times.flatMap(t=>leafPosition(side,doors(t)))));
  }
  return {root,clips:[new T.AnimationClip("OpenBusDoors",slide,tracks)]};
}
