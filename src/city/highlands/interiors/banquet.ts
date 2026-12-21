import * as T from "three";
import type {Point} from "../../plan";
import type {Encounter} from "../../sidewalks";
import {model} from "../../harbor/model";
import {groundAt,lodge} from "../route";
import type {House} from "../houseKit";
import {napkin,bisque,salmon,gateau} from "./cuisine";

export const chairs=[16.18,17.39,18.61,19.82].flatMap(x=>[-1,1].map(s=>({x,s})));
const height=groundAt(lodge.x,lodge.z);
const menu=[
  {paint:napkin,title:"Lake Alder / three courses",button:"Serve starter",reply:"The table is cleared."},
  {paint:bisque,title:"01 / Tomato bisque",button:"Serve main",reply:"Roasted tomato bisque with cream and garden basil."},
  {paint:salmon,title:"02 / Seared salmon",button:"Serve dessert",reply:"Seared salmon with asparagus and lemon."},
  {paint:gateau,title:"03 / Chocolate cake",button:"Clear table",reply:"Dark chocolate cake with berries and mint."},
];

export function banquet(h:House) {
  let course=0;
  // Share one service across all eight places, even when guests change seats.
  const dishes=menu.map(({paint,title},i)=>{
    const b=model();
    for(const {x,s} of chairs)paint(b,x,9+s*.51);
    const mesh=h.movable(h.room,b,"Dining / "+title);
    mesh.visible=i===course;
    return mesh;
  });
  const flames=new T.InstancedMesh(new T.SphereGeometry(.024,9,6),
    new T.MeshBasicMaterial({color:"#ffdd8a",toneMapped:false}),4);
  flames.name="Dining / tapers";
  const matrix=new T.Matrix4();
  h.room.add(flames);
  let frame=-1;
  function update(t:number) {
    const now=Math.floor(t*24);
    if(frame===now)return;
    frame=now;
    for(let i=0;i<4;i++){
      const j=i%2,s=i>1 ? 1:-1;
      const flicker=Math.sin(11.17*t+i)*.19+Math.sin(t*16.5+i*4.29)*.128;
      matrix.makeScale(.79,1.919+flicker,.846);
      matrix.setPosition(18+s*(.563+j*.427)+.021*flicker,1.656+j*.108+.023*flicker,9);
      flames.setMatrixAt(i,matrix);
    }
    flames.instanceMatrix.needsUpdate=true;
  }
  update(0);
  flames.computeBoundingSphere();
  flames.boundingSphere!.radius+=.04;
  function service(){
    return {line:menu[course].title,action:menu[course].button,use:()=>{
      dishes[course].visible=false;
      course=(course+1)%menu.length;
      dishes[course].visible=true;
      return menu[course].reply;
    }};
  }
  function seating(p:Point & {height?:number}):Encounter|undefined{
    if(Math.abs((p.height??height)-height)>.28 || Math.abs(p.x-lodge.x-18)>3.67 || Math.abs(p.z-lodge.z-9)>2.84)return;
    let best=1.55,seat:Encounter|undefined;
    for(const {x,s} of chairs){
      const stool={x:lodge.x+x,z:lodge.z+9+s*1.268};
      const d=Math.hypot(stool.x-p.x,stool.z-p.z);
      if(d>=best || s*(p.z-lodge.z-9)<.56)continue;
      best=d;
      const name="Glasshouse / Dining";
      seat={...stool,name,line:menu[course].title,action:"Sit for dinner",reply:"",
        place:{name,stool,heading:s*Math.PI/2,pitch:-.373,service,
          cup:{x:stool.x-.36*s,y:height+.96,z:stool.z-.697*s}}};
    }
    return seat;
  }
  return {update,seating};
}
