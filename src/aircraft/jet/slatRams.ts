import * as T from "three";
import type {model} from "../../city/harbor/model";
import type {Jet} from "./flight";
import {silver,steel,type V} from "./shape";

type Builder=ReturnType<typeof model>;

// One three-position cylinder between each slat and its spar. The two
// sleeves telescope inside the barrel when the moving edge is stowed.
export function slatRams(wing:T.Group,side:number){
  const cylinder=new T.CylinderGeometry(1,1,1,10).rotateZ(-Math.PI/2).translate(.5,0,0);
  const colours=["#677783","#31434e","#ada89a","#404f5d","#d3dfe8"];
  const mesh=new T.InstancedMesh(cylinder,new T.MeshStandardMaterial({roughness:.29,metalness:.52}),4*colours.length);
  mesh.name="Slat actuators";
  mesh.boundingSphere=new T.Sphere(new T.Vector3(.2,3,11.5*side),6.5);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.visible=false;
  wing.add(mesh);
  const mounts:{panel:T.Group;support?:T.Matrix4;base:V;pin:V;chord:number}[]=[];
  function mount(fixed:Builder,skin:Builder,panel:T.Group,base:V,pin:V,chord:number){
    const support=panel.parent===wing ? undefined:panel.parent!.matrix;
    const first=mounts.length*colours.length;
    mounts.push({panel,support,base,pin,chord});
    colours.forEach((paint,i)=>mesh.setColorAt(first+i,new T.Color(paint)));
    for(const [builder,p] of [[fixed,base],[skin,pin]] as const){
      for(const d of [-1,1]){
        const z=p[2]+.0065*d*chord;
        builder.box(steel,[p[0],p[1],z],.007*chord,.009*chord,.002*chord);
      }
      builder.addOwned(new T.CylinderGeometry(.0026*chord,.0026*chord,.017*chord,10)
        .rotateX(Math.PI/2),silver,p);
    }
  }
  let last=-1,flex=NaN;
  const matrix=new T.Matrix4(),p=new T.Vector3();
  function update(s:Jet){
    const bend=side>0 ? s.leftWing.bend:s.rightWing.bend;
    if(last===s.leading && flex===bend)return;
    last=s.leading;flex=bend;
    mesh.visible=s.leading>0;
    if(!mesh.visible)return;
    let index=0;
    for(const {base,pin,panel,support,chord} of mounts){
      p.fromArray(pin).applyMatrix4(panel.matrix);
      const dx=p.x-base[0],dy=p.y-base[1],length=Math.hypot(dx,dy);
      const x=dx/length,y=dy/length;
      function piece(start:number,end:number,r:number){
        const size=end-start;
        matrix.set(x*size,-y*r,0,base[0]+x*start,
          y*size,x*r,0,base[1]+y*start,
          0,0,r,base[2],0,0,0,1);
        if(support)matrix.premultiply(support);
        mesh.setMatrixAt(index++,matrix);
      }
      const barrel=.06*chord,joint=(length+barrel)/2;
      // Each piston starts inside its seal. End the surrounding sleeve
      // below the lip so the visible annulus has only one end face.
      piece(0,barrel-.0025*chord,.0051*chord);
      piece(barrel-.005*chord,barrel,.0059*chord);
      piece(barrel-.001*chord,joint-.002*chord,.0039*chord);
      piece(joint-.004*chord,joint,.0045*chord);
      piece(joint-.001*chord,length,.0027*chord);
    }
    mesh.instanceMatrix.needsUpdate=true;
  }
  return {mount,update};
}
