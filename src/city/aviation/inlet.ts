import * as T from "three";
import {model} from "../harbor/model";
import {seeded} from "../plan";
import type {Lighting} from "../lighting";
import {surface} from "./bayPavement";
import {lenses} from "./bayLights";

type V=[number,number,number];

// Port Alder's southern approach. A low breakwater and the grain elevators
// identify the inlet before the turn. All structures stay below 38 m.
export function fishingHarbor(root:T.Group,light:Lighting){
  const b=model(),random=seeded(27036),{lamp,finish}=lenses(root,light,0);
  const lane="#827f76",slate="#44515a",brick="#9a5140",cream="#e4dbbf";
  const lightAt=(x:number,z:number,h=6)=>lamp(-z,x,h,"#ffcd86",1.35);
  const cone=new T.ConeGeometry(1,1,5);
  function tree(x:number,z:number){
    const h=9+random()*14;
    b.addOwned(cone.clone().scale(h*.32,h,h*.31),random()<.56 ? "#2c5642":"#476937",[x,h*.5,z]);
  }
  function shed(x:number,z:number,w:number,d:number,h:number,roof:string){
    b.box(random()<.6 ? cream:"#b4b6ad",[x,h*.5,z],w,h,d);
    const a:V=[x-w/2,h,z-d/2],c:V=[x+w/2,h,z-d/2],f:V=[x,h+w*.23,z-d/2];
    const g:V=[x-w/2,h,z+d/2],j:V=[x+w/2,h,z+d/2],m:V=[x,h+w*.23,z+d/2];
    b.faces(roof,[a,g,m,a,m,f,f,m,j,f,j,c]);
    b.faces(cream,[a,f,c,g,j,m]);
    b.box(slate,[x,h*.3,z-d/2],w*.4,h*.6,.32);
  }
  // Irregular shingle banks above the water, with a gap for the docks.
  for(const side of [-1,1]){
    const bank=(i:number):[V,V,V]=>{
      const x=5820+side*(290+i*19);
      const k=Math.sin(i*.094)*.5+.5;
      const z=-1460-114*k-35*Math.sin(i*.23)-random()*18;
      return [[x,-.02,-1453],[x,.8,z],[x,-2,z-20-26*k]];
    };
    let a=bank(0);
    for(let i=1;i<=48;i++){
      const c=bank(i);
      for(let j=0;j<2;j++)b.faces(j ? "#c3b898":"#72894a",[a[j],a[j+1],c[j+1],a[j],c[j+1],c[j]]);
      a=c;
    }
  }
  b.box("#8c8c83",[5820,-1.6,-1462],591,4.2,51);
  for(let i=0;i<6;i++){
    const x=5610+i*81;
    b.box("#937f69",[x,-.82,-1543],9,2.4,129);
    for(let j=0;j<6;j++){
      const z=-1509-j*16;
      b.box(cream,[x+8,-.9,z],5,2.8,12);
      b.box(j%2 ? slate:"#297985",[x+8,1,z],4,1.96,5);
      b.box(cream,[x+8,5,z],.48,10,.48);
    }
    lightAt(x,-1605);
  }
  for(const side of [-1,1]){
    b.box("#767874",[5820+side*300,-.84,-1572],14,3.3,248);
    b.box("#767874",[5820+side*195,-.84,-1690],210,3.3,14);
    const x=5820+side*95;
    b.addOwned(new T.CylinderGeometry(3,5,21,10),cream,[x,11,-1690]);
    b.addOwned(new T.CylinderGeometry(3,3,5,10),brick,[x,21,-1690]);
    lamp(1690,x,25,side===1 ? "#fc5038":"#49ff94",3.2);
  }
  // Quayside workshops, back streets and a row of waterside houses.
  for(let j=0;j<4;j++){
    const z=-1420+j*84;
    b.box(lane,[5790,.04,z],822,.16,8);
    for(let i=0;i<22;i++){
      const x=5415+i*36;
      if(i%5===0){
        b.box(lane,[x,.025,z+40],9,.15,85);
        lightAt(x,z);
      }else{
        shed(x,z+29,13+random()*9,22,6+random()*5,random()<.53 ? slate:brick);
        tree(x+9,z+56);
        if(i%3)lightAt(x,z+18);
      }
    }
  }
  // A farm road turns inland from the village. Keep the clusters of barns
  // and silos off the runway axis while the jet rolls out of the turn.
  b.box(lane,[5955,.03,-761],11,.17,810);
  b.box(lane,[4860,.04,-356],2200,.18,11);
  for(let i=0;i<8;i++){
    const x=3890+i*281,s=i%2 ? 1:-1,z=-356+s*(121+random()*186);
    b.box("#a9a38c",[x,.029,(z-356)/2],8,.13,Math.abs(z+356));
    b.box("#b1a385",[x,.05,z],113,.17,81);
    shed(x-26,z,29,61,10,brick);
    shed(x+22,z+13,21,28,8,slate);
    for(const a of [17,31]){
      b.addOwned(new T.CylinderGeometry(6.4,6.4,24,10),"#c3c8c5",[x+a,12,z-19]);
      b.addOwned(new T.ConeGeometry(6.6,5,10),slate,[x+a,26.5,z-19]);
    }
    lightAt(x,z,12);
    for(let j=0;j<29;j++)tree(x-81+random()*9,-705+j*24+random()*8);
  }
  for(let j=0;j<180;j++)if(random()>.22)tree(3760+j*12,-374-random()*10);
  cone.dispose();
  surface(root,b);
  finish();
}
