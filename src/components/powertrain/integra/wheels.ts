import * as T from "three";
import { box } from "../bodyGeometry";
import { cylinderAlongZ } from "../geometry";
import { assemble, upholstery } from "./assembly";
import { axle, line, radius, samples, sides, surface, type Finishes, type Point } from "./surfaces";

function wheel(m:Finishes,s:number) {
  const group=new T.Group();
  const disc=(r:number,width:number,z:number,mat:T.Material,segments=52)=>{
    const part=cylinderAlongZ(r,width,mat,segments);
    part.position.z=s*z;
    group.add(part);
    return part;
  };
  const lathe=(mat:T.Material,profile:number[][],n=72)=>{
    surface(group,mat,samples(0,Math.PI*2,n,a=>profile.map(([r,z])=>[r*Math.cos(a),r*Math.sin(a),z*s])));
  };
  // 235/40 R18 section with rolled shoulders and longitudinal water channels.
  lathe(m.rubber,[[.22,-.098],[.246,-.114],[.273,-.117],[.303,-.109],[.319,-.092],
    [.322,-.079],[.322,-.057],[.316,-.054],[.316,-.05],[.322,-.048],
    [.322,-.023],[.315,-.021],[.315,-.017],[.322,-.015],[.322,.015],[.315,.017],
    [.315,.021],[.322,.023],[.322,.048],[.316,.05],[.316,.054],[.322,.057],
    [.322,.079],[.319,.092],[.303,.109],[.287,.115],[.277,.116],[.274,.118],
    [.27,.116],[.254,.116],[.25,.118],[.247,.117],[.244,.114],[.224,.105],[.22,.099]],88);
  const tread:number[]=[];
  for (let j=0;j<72;j++) for (const side of sides) {
    const a=j*Math.PI/36;
    const at=(da:number,r:number,z:number)=>[r*Math.cos(a+da),r*Math.sin(a+da),z*side];
    for(const [da,r,z,db,h,w] of [[0,.304,.109,.024,.32,.092],[.024,.32,.092,.038,.322,.058]]) {
      const l=at(da,r,z),q=at(da+.009,r,z),p=at(db,h,w),v=at(db+.009,h,w);
      tread.push(...l,...q,...p,...p,...q,...v);
    }
  }
  const treadGeo=new T.BufferGeometry();
  treadGeo.setAttribute("position",new T.Float32BufferAttribute(tread,3));
  treadGeo.computeVertexNormals();
  group.add(new T.Mesh(treadGeo,m.seal));
  lathe(m.alloy,[[.216,-.103],[.224,-.106],[.235,-.098],[.235,.105],[.232,.112],
    [.223,.113],[.219,.109],[.215,.09],[.215,-.103]]);
  lathe(m.satin,[[.229,.112],[.229,.114],[.224,.114],[.223,.112]]);
  disc(.217,.006,-.086,m.lining);
  disc(.158,.021,.023,m.rotor);
  lathe(m.alloy,[[.111,.034],[.11,.036],[.078,.036],[.068,.05],[.05,.05]]);
  disc(.063,.065,.071,m.alloy);
  disc(.032,.012,.103,m.trim);
  lathe(m.satin,[[.032,.11],[.03,.111],[.029,.11]],32);
  // Machine the raised emblem with the cap ring. The two strokes keep
  // their full geometry and share the wheel's existing brightwork draw.
  for(const d of sides) line(group,m.satin,[[d*.014,-.02,.111*s],[d*.005,0,.111*s],[d*.002,.021,.111*s]],.0028);

  // Five paired Y spokes. Each blade has return faces, a raised machined
  // highlight and a concave valley at its root.
  for(let i=0;i<5;i++) {
    const a=i*Math.PI*2/5;
    const stud=disc(.008,.016,.105,m.satin,6);
    stud.position.x=.045*Math.cos(a);
    stud.position.y=.045*Math.sin(a);
    for(const d of sides) {
      const at=(r:number,angle:number,z:number):Point=>[r*Math.cos(a+angle*d),r*Math.sin(a+angle*d),z*s];
      const stations=[[.041,.197,.597,.104],[.06,.116,.549,.113],[.093,.058,.397,.121],
        [.139,.055,.274,.125],[.205,.049,.189,.114],[.225,.041,.18,.109]];
      surface(group,m.alloy,stations.map(([r,l,h,z])=>[
        at(r,l,z-.047),at(r,l,z-.006),at(r,l+.024,z),at(r,h-.017,z-.005),
        at(r,h,z-.012),at(r,h,z-.047),at(r,l,z-.047)
      ]));
      surface(group,m.satin,stations.map(([r,l,,z])=>[at(r,l+.019,z),at(r,l+.045,z+.001)]));
    }
  }
  return group;
}

export function runningGear(root:T.Group,m:Finishes) {
  const steering:T.Group[]=[], wheels:T.Group[]=[];
  for(const s of sides) {
    const front=wheel(m,s);
    front.name=s>0 ? "Left":"Right";
    assemble(front);
    for(const x of [-axle,axle]) {
      const pivot=new T.Group();
      const rolling=x<0 ? front:front.clone();
      const id=(x<0 ? "Front":"Rear")+(s>0 ? "Left":"Right");
      pivot.name=id+"Hub";
      rolling.name=id+"Wheel";
      pivot.position.set(x,radius,s*.779);
      pivot.add(rolling);
      root.add(pivot);
      wheels.push(rolling);
      if(x<0) steering.push(pivot);
      // Fixed to the knuckle, not the rotating rotor.
      box(pivot,m.alloy,[.136,.024,.042*s],[.057,.153,.073],.02).rotation.z=.173;
      box(pivot,m.satin,[.14,.024,.079*s],[.036,.088,.007],.003).rotation.z=.173;
      upholstery(pivot);
    }
  }
  return {steering,wheels};
}
