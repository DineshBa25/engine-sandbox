import * as T from "three";
import type {model} from "../../city/harbor/model";
import {clamp,rad} from "./engines";
import type {Jet} from "./flight";
import type {V} from "./shape";

type Builder=ReturnType<typeof model>;
type Surface=(span:number,chord:number)=>V;
const chrome="#bbc9cf",housing="#64757e",seal="#34414b";
export const wellDepth=.131;

// Each wing has ground panels at either end of four flight spoilers.
// Positive roll is right wing down (negative local Z). Flight spoilers
// rise on the up-aileron side after about ten degrees of wheel movement.
export function spoilerTravel(s:Jet,side:number,groundPanel:boolean){
  if(groundPanel)return .986*clamp((s.spoilers-.48)/.52);
  const wheel=-side*s.aileron*1.05;
  const roll=Math.sign(wheel)*clamp((Math.abs(wheel)-10*rad)/(1.05-10*rad));
  return 40*rad*clamp(s.spoilers+roll*.83);
}

// A single instanced draw per wing contains the barrels, glands and
// exposed rods. The mounting lugs stay batched with their own skins.
export function spoilerRams(parent:T.Group,side:number){
  const cylinder=new T.CylinderGeometry(1,1,1,10).rotateZ(-Math.PI/2).translate(.5,0,0);
  const mesh=new T.InstancedMesh(cylinder,new T.MeshStandardMaterial({roughness:.31,metalness:.53}),18);
  mesh.name="Spoiler actuators";
  mesh.boundingSphere=new T.Sphere(new T.Vector3(2,3,side*7),6.5);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.visible=false;
  parent.add(mesh);
  const matrix=new T.Matrix4(),end=new T.Vector3();
  const rams:{base:V;lug:V;panel:T.Group;support?:T.Matrix4;barrel:number}[]=[];
  function mount(fixed:Builder,blade:Builder,panel:T.Group,support:T.Matrix4|undefined,skin:Surface){
    function under(t:number,u:number,drop:number):V{
      const p=skin(t,u);
      p[1]-=drop;
      return p;
    }
    const base=under(.5,.685,.083),lug=under(.5,.581,.061);
    // A pair of clevises and the pins at both ends of the cylinder.
    for(const [p,b,sign] of [[base,fixed,-1],[lug,blade,1]] as const){
      for(const d of [-1,1]){
        b.box(housing,[p[0],p[1]+.018*sign,p[2]+.032*d],.048,.059,.011);
      }
      b.addOwned(new T.CylinderGeometry(.012,.012,.084,10).rotateX(Math.PI/2),chrome,p);
    }
    for(const t of [.105,.895]){
      // A rib below each side of the panel and a fixed hinge support.
      fixed.span("#89989d",under(t,.53,.117),under(t,.709,.117),.032);
      fixed.span(housing,under(t,.534,.113),under(t,.519,.03),.035);
      fixed.addOwned(new T.CylinderGeometry(.018,.018,.083,12).rotateX(Math.PI/2),chrome,under(t,.52,.031));
      blade.span("#6d7f8a",under(t,.522,.035),under(t,.701,.035),.022);
    }
    const i=rams.length*3;
    for(const [j,color] of [housing,seal,chrome].entries())mesh.setColorAt(i+j,new T.Color(color));
    rams.push({base,lug,panel,support,barrel:Math.hypot(lug[0]-base[0],lug[1]-base[1])*.69});
  }
  let previousFlight=-1,previousGround=-1,previousBend=NaN;
  function update(s:Jet){
    const flight=spoilerTravel(s,side,false),ground=spoilerTravel(s,side,true);
    const bend=side>0 ? s.leftWing.bend:s.rightWing.bend;
    if(flight===previousFlight && ground===previousGround && previousBend===bend)return;
    previousBend=bend;
    previousFlight=flight;previousGround=ground;
    mesh.visible=flight>.001 || ground>.001;
    if(!mesh.visible)return;
    for(let i=0;i<rams.length;i++){
      const {base,lug,panel,support,barrel}=rams[i];
      end.fromArray(lug).applyMatrix4(panel.matrix);
      const dx=end.x-base[0],dy=end.y-base[1],length=Math.hypot(dx,dy);
      const x=dx/length,y=dy/length;
      // Hinge shear holds span constant. The barrel keeps its length
      // and the polished part extends to the moving clevis pin.
      const piece=(j:number,start:number,size:number,r:number)=>{
        matrix.set(x*size,-y*r,0,base[0]+x*start,
          y*size,x*r,0,base[1]+y*start,
          0,0,r,base[2],0,0,0,1);
        if(support)matrix.premultiply(support);
        mesh.setMatrixAt(3*i+j,matrix);
      };
      piece(0,0,barrel,.023);
      piece(1,barrel-.035,.035,.028);
      piece(2,barrel,length-barrel,.012);
    }
    mesh.instanceMatrix.needsUpdate=true;
  }
  return {mount,update};
}
