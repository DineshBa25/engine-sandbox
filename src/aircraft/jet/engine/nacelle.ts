import {lightReceiver} from "../exteriorLights";
import * as T from "three";
import {model} from "../../../city/harbor/model";
import {alloy,axis,fanX,fanY,fanZ,finish,navy,paint,place,ringX,silver,steel,shadow,teal} from "../shape";
import {cascade,fan} from "./rotor";
import type {Turbofan} from "../engines";

export type Profile=[number,number][];
const lip:Profile=[[.343,1.039],[.176,1.012],[.071,.976],[.007,.913],[0,.859],[.038,.809],[.14,.789],[.35,.78]];
const cowl:Profile=[[.342,1.039],[.56,1.058],[1.16,1.043],[1.489,1.006],[1.867,.964],[2.01,.94],[2.01,.914]];
const barrel:Profile=[[.342,.784],[.729,.782],[1.082,.808],[1.33,.851],[2.01,.914]];
const core:Profile=[[.598,.377],[.79,.402],[.991,.469],[1.347,.56],[1.563,.589],[2.082,.588],[2.39,.549],[2.757,.493],[3.159,.471]];
const plug:Profile=[[3.064,.233],[3.2,.222],[3.476,.166],[3.751,.074],[3.807,0]];
const liner:Profile=[[3.159,.471],[3.166,.456],[2.981,.421],[2.87,.212]];
const flattenY=(y:number)=>y<-.773 ? -.773+(y+.773)*.586:y;

export function housing(cut=false,lite=false){
  const b=model();
  function band(profile:Profile,colour:string,flatten=false){
    const shape=axis(profile,lite ? 30:64,cut ? Math.PI/2:0,cut ? Math.PI:2*Math.PI);
    if(flatten){
      const p=shape.attributes.position;
      for(let i=0;i<p.count;i++){
        const y=p.getY(i);
        p.setY(i,flattenY(y));
      }
      shape.computeVertexNormals();
    }
    b.add(shape,colour,[0,0,0]);
  }
  // The intake profile runs from the outside aft edge into the fan.
  band([...lip].reverse(),silver,true);
  band(cowl,navy,true);
  band(barrel,"#42505b",true);
  band(core,"#777e87");
  band(plug,"#483e3b");
  band(liner,shadow);
  band([[.696,1.06],[.725,1.06]],teal,true);
  band([[.735,1.06],[.775,1.06]],paint,true);
  band([[1.422,1.022],[1.436,1.02]],shadow,true);
  band([[1.952,.957],[2.019,.945]],steel,true);
  band([[2.821,.5],[3.17,.48]],"#544945");
  if(cut){
    // Close the exposed nacelle edges on the section plane. The lower
    // outer skin has the same flattened profile as the full engine.
    for(const side of [-1,1]){
      const edge=[...lip,...barrel,...cowl.slice(0,-1).reverse()].map(([x,r])=>new T.Vector2(x,flattenY(side*r)));
      b.add(new T.ShapeGeometry(new T.Shape(edge)),"#7992a6",[0,0,0]);
    }
  }
  if(!lite && !cut){
    cascade(b,1.114,.449,.808,38,.134,silver,-1);
    for(const side of [-1,1]){
      for(let i=0;i<4;i++){
        b.box(i%2 ? steel:"#49515c",[.613+i*.216,.141,side*(1.056-i*.009)],.123,.042,.023);
      }
      b.box(steel,[1.659,.26,side*.941],.384,.031,.052);
    }
    for(const [x,r] of [[.278,1.03],[1.415,1.012],[1.907,.96]]){
      for(let i=0;i<31;i++){
        const a=i*.183-2.753;
        const y=r*Math.cos(a);
        b.add(new T.IcosahedronGeometry(.013),steel,[x,flattenY(y),r*Math.sin(a)]);
      }
    }
  }
  return b.finish();
}

export function nacelle(parent:T.Group,side:number,lite=false){
  const root=place(parent,[fanX,fanY,fanZ*side],side===1 ? "Port turbofan":"Starboard turbofan");
  lightReceiver(finish(root,housing(false,lite),alloy(.32,.55)),"cowl",[fanX,fanY,fanZ*side]);
  const blades=finish(root,fan(lite),alloy(.343,.559),"Fan");
  const reverser=model();
  reverser.add(axis([[1.436,1.018],[1.447,1.026],[1.733,.995],[1.773,.976]]),shadow,[0,0,0]);
  for(let j=0;j<7;j++)reverser.add(ringX(1.024-.006*j,.009),silver,[1.459+j*.046,0,0]);
  const door=finish(root,reverser.finish(),alloy());
  return {root,update:(e:Turbofan)=>{
    blades.rotation.x=e.fanAngle;
    door.visible=e.reverse>.05;
    door.scale.x=e.reverse;
    door.position.x=(1-e.reverse)*1.431;
  }};
}
