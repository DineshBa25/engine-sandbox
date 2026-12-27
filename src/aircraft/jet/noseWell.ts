import * as T from "three";
import {model} from "../../city/harbor/model";
import {finish,navy,silver,steel} from "./shape";
import {noseStation} from "./taxi";

type Builder=ReturnType<typeof model>;
export const wellFront=-16.19,wellAft=-12.935,wellWidth=.39;
export const noseTrunnion=noseStation,noseHeight=2.13;
const center=(wellFront+wellAft)/2,length=wellAft-wellFront;
const liner="#566774",seam="#111a26",panel="#364a5c";
const hinge=.362,slope=.037,rake=-Math.atan(slope);
export const wellSill=(x:number)=>1.442+(wellAft-x)*slope;

// Only the exterior detail is simplified on distant traffic. Both
// versions have an enclosed well between the keel and flight deck.
export function noseWell(b:Builder,lite:boolean){
  const roof=2.69;
  const sill=wellSill(center);
  const sideWall=new T.BoxGeometry(length,roof-sill,.018);
  // Keep the ceiling level and rake only the keel edge.
  const p=sideWall.getAttribute("position");
  for(let i=0;i<p.count;i++)if(p.getY(i)<0)p.setY(i,p.getY(i)-p.getX(i)*slope);
  sideWall.computeVertexNormals();
  const rail=new T.BoxGeometry(length/Math.cos(rake),.02,.026).rotateZ(rake);
  b.box(panel,[center,roof,0],length,.035,wellWidth*2);
  for(const d of [-1,1]){
    const x=center+d*(length/2-.009),y=wellSill(x);
    b.add(sideWall,liner,[center,(roof+sill)/2,d*(wellWidth-.009)]);
    b.box(panel,[x,(roof+y)/2,0],.018,roof-y,wellWidth*2);
    b.add(rail,seam,[center,sill+.01,d*.377]);
    b.box(seam,[center+d*(length/2-.017),y+.01,0],.034,.02,.744);
    b.box(steel,[noseTrunnion,noseHeight,d*.304],.198,.192,.146);
    b.box(steel,[noseTrunnion+.793,noseHeight-.332,d*.156],.171,.18,.085);
    b.box(liner,[wellAft-.095,noseHeight-.265,d*.156],.163,.319,.116);
    if(lite)continue;
    for(const dx of [-1.41,-.93,-.25,.31,.99,1.436]){
      const low=wellSill(center+dx)+.103;
      b.box("#87959b",[center+dx,(roof+low)/2,d*.357],.036,roof-low,.03);
    }
    for(const y of [1.702,2.365,2.535]){
      b.span(silver,[wellFront+.096,y,d*.334],[wellAft-.079,y,d*.334],.013);
    }
    for(const x of [-15.86,-14.749,-13.365]){
      b.addOwned(new T.CylinderGeometry(.023,.023,.166,10).rotateZ(Math.PI/2+rake),steel,[x,wellSill(x),d*hinge]);
    }
  }
  sideWall.dispose();rail.dispose();
  b.addOwned(new T.CylinderGeometry(.104,.104,.618,14).rotateX(Math.PI/2),steel,[noseTrunnion,noseHeight,0]);
  if(!lite){
    for(const side of [-1,1]){
      // Rubber snubbers at the crown of the stowed tires.
      b.box(liner,[-15.705,2.594,.147*side],.249,.158,.139);
      b.box(seam,[-15.705,2.496,.147*side],.224,.043,.118);
    }
  }
}

// The doors lead the wheels out of the bay and close last on the way
// back in. Use actual travel so reversing the gear retraces the stroke.
export function noseDoorAngle(gear:number){
  const fraction=Math.max(0,Math.min(1,gear/.19));
  return (1-(1-fraction)**3)*Math.PI/2;
}

export function noseDoors(parent:T.Group,mat:T.Material,lite:boolean){
  const panels=[-1,1].map(side=>{
    const b=model(),z=-side*hinge/2;
    b.box(navy,[0,0,z],length-.078,.027,hinge-.009);
    b.box(liner,[0,.015,z],length-.11,.008,hinge-.038);
    b.box(seam,[0,.003,-side*(hinge-.005)],length-.082,.013,.008);
    if(!lite){
      for(let i=0;i<7;i++){
        const x=(i-3)*.443;
        b.box(panel,[x,.02,z],.381,.005,.238);
        b.box(silver,[x,.024,z+.1*side],.263,.004,.008);
      }
      // Edge fasteners and a contrasting service panel on the outer skin.
      b.box("#32475a",[-1.108,-.015,z],.435,.005,.218);
      // Fleet number from N738PA. Reverse the local X direction on the
      // right door so the stencil reads left to right from either ramp.
      for(const [i,segments] of ["abc","abcdg","abcdefg"].entries()){
        for(const code of segments){
          const across="adg".includes(code);
          const u=across ? 0:"bc".includes(code) ? .037:-.037;
          const v=code==="a" ? .073:code==="d" ? -.073:code==="g" ? 0:"bf".includes(code) ? .036:-.036;
          b.box("#dae5e9",[-1.108+side*((i-1)*.116+u),-.019,z+side*v],
            across ? .09:.016,.002,across ? .016:.056);
        }
      }
      for(const dx of [-.193,.193])for(const dz of [-.088,.088]){
        b.box(steel,[-1.108+dx,-.019,z+dz],.013,.004,.013);
      }
      for(const x of [-15.86,-14.749,-13.365]){
        b.box(steel,[x-center,.019,-.058*side],.111,.012,.118);
      }
    }
    const mount=new T.Group();
    mount.position.set(center,wellSill(center),side*hinge);
    mount.rotation.z=rake;
    parent.add(mount);
    const door=finish(mount,b.finish(),mat,side>0 ? "Left nose door":"Right nose door");
    return {door,side};
  });
  return (gear:number)=>{
    const angle=noseDoorAngle(gear);
    for(const {door,side} of panels)door.rotation.x=-side*angle;
  };
}
