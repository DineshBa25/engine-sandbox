import * as T from "three";
import {instances,model} from "../../harbor/model";
import {gold,charcoal,type Kit} from "../kit";

// Distance measured along the track, starting at the threshold. Hinges
// follow a quarter circle from the jamb onto the horizontal ceiling rail.
export const jamb=-1.644;
const bend=.587,straight=2.961,arc=Math.PI*bend*.5,travel=straight+arc+.044;
const leaves=18,step=.198;
export function hinge(distance:number) {
  const d=distance-straight;
  if(d<0)return {x:jamb,y:distance};
  if(d>arc)return {x:jamb+bend+d-arc,y:straight+bend};
  return {x:jamb+bend*(1-Math.cos(d/bend)),y:straight+bend*Math.sin(d/bend)};
}

export function sectional({root,b,lit}:Kit) {
  const p=model();
  p.box("#251b17",[0,0,0],.085,step,7.387);
  for(const s of [-1,1]){
    for(let i=-3;i<=3;i++){
      const v=i*1.049;
      p.box(i%2 ? "#9d5f34":"#8d502b",[s*.057,0,v],.046,.181,1.036);
      p.box("#bf8551",[s*.077,.082,v],.015,.009,1.027);
      if(s===1)p.box(charcoal,[.088,0,v],.019,.164,.063);
    }
    p.box(gold,[0,0,3.688*s],.146,step,.058);
    p.add(new T.CylinderGeometry(.054,.054,.259,10).rotateX(Math.PI/2),charcoal,[0,0,3.777*s]);
    const v=s*3.808;
    b.box(charcoal,[jamb,1.506,v],.217,3.011,.181);
    b.box("#3e4b48",[.873,3.521,v],4.17,.153,.179);
    for(let i=0;i<10;i++){
      const a=hinge(straight+arc*i/10),c=hinge(straight+arc*(i+1)/10);
      b.span(charcoal,[a.x,a.y,v],[c.x,c.y,v],.18);
    }
    for(const u of [.375,2.511])b.box(charcoal,[u,3.782,v],.097,.393,.091);
    b.box(charcoal,[jamb-.144,.407,v],.136,.279,.241);
    lit.box("#ff9162",[jamb-.217,.446,v],.031,.041,.144);
  }
  b.box(charcoal,[jamb-.254,3.511,0],.263,.712,7.674);
  b.box(gold,[jamb-.254,3.182,0],.293,.029,7.64);
  const door=instances(root,p.finish(),leaves,new T.MeshStandardMaterial({vertexColors:true,roughness:.48}));
  door.name="Glasshouse / sectional cedar door";
  const m=new T.Matrix4();
  let last=-1;
  function update(open:number) {
    if(open===last)return;
    last=open;
    const start=.018+open*travel;
    for(let i=0;i<leaves;i++){
      const a=hinge(start+i*step),d=hinge(start+(i+1)*step);
      const tilt=Math.atan2(a.x-d.x,d.y-a.y);
      m.makeRotationZ(tilt).setPosition((a.x+d.x)*.5,(a.y+d.y)*.5,0);
      door.setMatrixAt(i,m);
    }
    door.instanceMatrix.needsUpdate=true;
    door.computeBoundingSphere();
  }
  update(0);
  return update;
}
