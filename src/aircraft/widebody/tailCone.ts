import * as T from "three";
import {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {finish,navy,shadow,silver,steel,type V} from "../jet/shape";
import {length} from "./dimensions";
import {tailEdges} from "./nose";

type Batch=ReturnType<typeof model>;
const zero:V=[0,0,0];
const band=(b:Batch,c:string,...r:V[][])=>b.addOwned(loft(r,undefined,true),c,zero);

// Work from the last painted station around to the inside of the
// muffler. No second cylinder under the tapered skin.
function exhaust(b:Batch,edge:V[]){
  const theta=edge.map(([,y,z])=>Math.atan2(-z/.54,(y-8.51)/.51));
  const ring=(dx:number,h:number,r=h,cy=8.54)=>theta.map((a):V=>
    [length+dx,cy+h*Math.cos(a),-r*Math.sin(a)]);
  const seam=ring(-.49,.505,.534,8.511),base=ring(-.448,.495,.521,8.514);
  const lip=ring(-.061,.391,.409,8.536),end=ring(-.018,.371,.389);
  const face=ring(-.012,.299),groove=ring(-.038,.283);
  const pipe=ring(0,.268),bore=ring(-.009,.251),inner=ring(-.115,.247),far=ring(-.665,.215);
  band(b,shadow,edge,seam);
  band(b,steel,seam,base);
  band(b,"#a4adb4",base,lip,end);
  band(b,steel,end,face);
  band(b,"#495364",face,groove);
  band(b,"#877d74",groove,pipe);
  band(b,silver,pipe,bore);
  band(b,"#473f3c",bore,inner);
  band(b,"#211f22",inner,far);
  const floor:V[]=[];
  for(let i=1;i<far.length;i++)floor.push([length-.665,8.54,0],far[i],far[i-1]);
  b.faces("#090c11",floor);
  // Fasteners around the access joint, clear of both navigation lenses.
  for(let i=0;i<24;i++){
    const a=(i+.5)*Math.PI/12;
    const at:V=[length-.404,8.517+.484*Math.cos(a),.509*Math.sin(a)];
    b.addOwned(new T.CylinderGeometry(.012,.014,.008,6).rotateX(a),shadow,at);
  }
}

// Upper starboard inlet. Both ends of the curved door use the same
// meridians as the duct. The hinge is a straight chord at the aft end.
function intake(b:Batch,door:Batch,[front,back]:V[][]){
  const last=front.length-1;
  const chord=new T.Vector3(...back[last]).sub(new T.Vector3(...back[0])).normalize();
  const normal=new T.Vector3(0,-chord.z,chord.y);
  function surface(t:number,j:number,depth:number):V{
    const a=front[j],d=back[j];
    return [a[0]+t*(d[0]-a[0]),a[1]+t*(d[1]-a[1])-depth*normal.y,
      a[2]+t*(d[2]-a[2])-depth*normal.z];
  }
  function shape(f:number,inset:number,depth:number){
    return [f,1-f].map(t=>front.map((_,j):V=>{
      const [x,y,z]=surface(t,j,depth);
      const amount=inset*(1-2*j/last);
      return [x,y+chord.y*amount,z+chord.z*amount];
    }));
  }
  const perimeter=([a,d]:V[][],mid?:V[])=>[
    ...a,...(mid ? [mid[last]]:[]),...d.slice().reverse(),...(mid ? [mid[0]]:[]),a[0]
  ];
  const frame=shape(.018,.023,.007),throat=shape(.028,.035,.132);
  const bottom=shape(.086,.082,.405);
  // Raised rain gutter on the crown side and a small fence around
  // the leading rim. Form these from the opening itself.
  const lip=shape(.01,.012,-.024);
  for(const row of lip)for(let j=0;j<=last;j++){
    const rise=(j===0 ? .051:0)-(row===lip[1] && j>0 ? .022:0);
    row[j][1]+=rise*normal.y;
    row[j][2]+=rise*normal.z;
  }
  band(b,"#687e90",perimeter([front,back]),perimeter(lip));
  band(b,silver,perimeter(lip),perimeter(frame));
  band(b,"#586973",perimeter(frame),perimeter(throat));
  band(b,"#1c252d",perimeter(throat),perimeter(bottom));
  band(b,"#0d1116",...bottom);
  for(const t of [.14,.28,.42,.56,.7,.84]){
    const rail=front.map((_,j)=>surface(t,j,.367)).slice(2,-2);
    for(let j=1;j<rail.length;j++)b.span(shadow,rail[j-1],rail[j],.018);
  }
  const skin=shape(.032,.038,0),seal=shape(.032,.038,.038);
  const leading=shape(.074,.038,0)[0];
  const lining=shape(.074,.038,.038)[0];
  band(door,steel,skin[0],leading);
  band(door,navy,leading,skin[1]);
  band(door,silver,perimeter(skin,leading),perimeter(seal,lining));
  band(door,steel,seal[1],lining,seal[0]);
  const hinge=new T.Vector3(...skin[1][0]).lerp(new T.Vector3(...skin[1][last]),.5);
  return {hinge,chord};
}

export function tailCone(b:Batch,root:T.Group,metal:T.Material,parked=false){
  const {inlet,outlet}=tailEdges();
  exhaust(b,outlet);
  const door=parked ? b:model();
  const {hinge,chord}=intake(b,door,inlet);
  const flap=parked ? undefined:finish(root,door.finish().translate(-hinge.x,-hinge.y,-hinge.z),metal,"APU air inlet");
  flap?.position.copy(hinge);
  let last=0;
  return (open:number)=>{
    if(!flap || open===last)return;
    last=open;
    flap.quaternion.setFromAxisAngle(chord,open*.61);
  };
}
