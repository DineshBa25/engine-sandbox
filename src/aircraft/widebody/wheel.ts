import * as T from "three";
import {model} from "../../city/harbor/model";
import {canvasMap} from "../geometry";
import {axis,shadow,silver,steel,type V} from "../jet/shape";
import type {trucks} from "./dimensions";
import {fitRubber,footprint} from "./tireShape";

type Wheel=typeof trucks[number];
// Unwrap one revolution of the tread and the outboard sidewall. Paint
// recessed channels, a pair of mould lines and raised size lettering.
// White space at the bottom of the map leaves the hub colours unchanged.
function paintRubber(c:CanvasRenderingContext2D,nose:boolean){
  c.fillStyle="#fff";c.fillRect(0,0,1024,256);
  const stripe=(y:number,h:number,color:string)=>{
    c.fillStyle=color;c.fillRect(0,y,1024,h);
  };
  stripe(0,224,"#b5b2ac");
  for(const y of [14,26,92,97,118,204])stripe(y,2,"#deddd9");
  for(const y of [20,91,99,115,208])stripe(y,2,"#696660");
  stripe(120,78,"#d2cfc9");
  for(const y of [130,148,166,184]){
    stripe(y-1,1,"#f5f4ed");stripe(y,5,"#393736");stripe(y+5,1,"#96928e");
  }
  // Fine circumferential striations on the worn tread blocks.
  for(let i=0;i<24;i++)stripe(121+i*3.1,.6,"#25242328");
  c.font="bold 21px sans-serif";c.textAlign="center";
  for(const [x,text] of [[157,nose ? "1270 × 455 R22":"1400 × 530 R23"],[440,"RADIAL"],
    [672,"TUBELESS"],[903,nose ? "32 PR":"40 PR"]] as const){
    c.fillStyle="#646360";c.fillText(text,x+1,66);
    c.fillStyle="#eae9e6";c.fillText(text,x,64);
  }
  for(let x=0;x<1024;x+=16){
    c.fillStyle="#deddd9";c.fillRect(x,76,2,x%64 ? 5:10);
  }
  c.fillStyle="#f09c41";c.fillRect(300,4,8,36);
  c.fillStyle="#b23023";c.beginPath();c.arc(555,46,9,0,2*Math.PI);c.fill();
}

function finish(map:T.CanvasTexture){
  map.wrapS=T.RepeatWrapping;
  return new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,map,roughness:.69,metalness:.11});
}

// One smaller atlas for both tire sizes on the aircraft at B3.
export function parkedRubber(){
  return finish(canvasMap(512,256,c=>{
    c.scale(.5,.5);
    paintRubber(c,false);
    c.translate(0,256);
    paintRubber(c,true);
  }));
}

// Different mounting angles for each pair of tires. Keep both the rigid
// hubs and the paint in phase while the contact patches stay level.
export const mountingAngle=(axle:number,nose:boolean)=>((nose ? 11:axle)*2.4+.71)%(2*Math.PI);

export function setParkedWheel(g:T.BufferGeometry,index:number,nose:boolean){
  const angle=mountingAngle(index>>1,nose)*(index%2 ? -1:1);
  const {position,normal,uv}=g.attributes,c=Math.cos(angle),s=Math.sin(angle);
  for(let i=0;i<uv.count;i++){
    if(uv.getY(i)>.01){
      uv.setX(i,uv.getX(i)-angle/(2*Math.PI));
    }else{
      const x=position.getX(i),y=position.getY(i),nx=normal.getX(i),ny=normal.getY(i);
      position.setXY(i,x*c-y*s,y*c+x*s);
      normal.setXY(i,nx*c-ny*s,ny*c+nx*s);
    }
  }
}

export function wheelSet(spec:Wheel,metal:T.Material,count:number,parked:boolean){
  const {width,rim,radius:r}=spec,nose=!spec.z,w=width/2;
  // Both the full and half-resolution tread must include the lowest
  // vertex at a quarter turn, even when the tire is barely loaded.
  const segments=32,b=model();
  // Both ranges share the same vertex buffer. Keep the tire sections
  // and the hub silhouette at a distance, stepping over small bevels.
  const far:number[]=[];
  function band(color:string,profile:[number,number][],steps=24,outline?:number[]){
    const base=b.vertices,n=profile.length;
    b.addOwned(axis(profile,steps).rotateY(-Math.PI/2),color,[0,0,0]);
    if(parked)return;
    const stations=outline??profile.map((_,i)=>i);
    for(let i=0;i<steps;i+=2)for(let j=1;j<stations.length;j++){
      const a=base+i*n+stations[j-1],end=base+i*n+stations[j],next=2*n;
      far.push(a,a+next,end,a+next,end+next,end);
    }
  }
  // The profile runs from the inner bead to the outer bead. The third
  // coordinate indexes the surface artwork in pixels.
  const tread=[
    [-w*.85,rim,221],[-w,r*.729,214],[-w*.91,r*.89,206],[-w*.70,r*.982,198],
    [-w*.49,r*.998,186],[0,r,159],[w*.49,r*.998,132],[w*.70,r*.982,120],
    [w*.91,r*.89,110],[w,r*.729,66],[w*.98,r*.61,33],[w*.85,rim,6],
  ];
  band("#707175",tread.map(([z,y])=>[z,y]),segments);
  // F-WWSK, Paris 2013. The white forged wheel is a deep bowl.
  // The carbon pack on a braked axle fits inside the inboard barrel.
  // Share boundary rings so no overlapping disks show through at a turn.
  const lip=w*.91,well=nose ? .051:.084,cap=lip-.01;
  const enamel="#edece6",dish="#c7c5be",shade="#a7a6a3";
  band(enamel,[[-lip,rim+.014],[lip,rim+.014],[lip+.009,rim],[lip,rim-.021]],24,[0,1,3]);
  band(shade,[[-lip,rim+.014],[-lip-.008,rim-.014],[-w*.62,rim-.047]]);
  band(nose ? dish:shadow,[[-w*.62,rim-.047],[-w*.62,nose ? .113:.105]]);
  band(shade,[[lip,rim-.021],[well+.024,rim-.037],[well,rim-.058]]);
  band(dish,[[well,rim-.058],[well,.114]]);
  band(enamel,[[well,.114],[well+.025,.105],[cap-.011,.097]]);
  band(steel,[[cap-.011,.097],[cap-.008,.096]]);
  band(enamel,[[cap-.008,.096],[cap,.09]]);
  const centre=b.vertices;
  b.addOwned(new T.CircleGeometry(.09,24),enamel,[0,0,cap]);
  if(!parked)for(let j=1;j<=24;j+=2)far.push(centre,centre+j,centre+j+2);

  // The bevel of each tie bolt widens at the web. Keep the face in
  // the distant range, where the sides are less than a pixel deep.
  const countBolts=nose ? 12:16,arm=rim-.093;
  for(let i=0;i<countBolts;i++){
    const a=(i+.5)*2*Math.PI/countBolts;
    const x=arm*Math.cos(a),y=arm*Math.sin(a);
    b.addOwned(axis([[0,.021],[.016,.014]],6).rotateY(-Math.PI/2),shadow,[x,y,well]);
    const base=b.vertices;
    const corner=(j:number):V=>[x+.014*Math.cos(j*Math.PI/3),y+.014*Math.sin(j*Math.PI/3),well+.016];
    for(let j=1;j<5;j++)b.faces("#80746a",[corner(0),corner(j),corner(j+1)]);
    if(!parked)for(let j=base;j<b.vertices;j++)far.push(j);
  }
  // Valve, dust cap and tether rotate with the wheel, clear of the
  // central cover. The small red identification plate sits opposite.
  const valve:V=[0,-.157,well];
  b.addOwned(axis([[0,.021],[.021,.01],[.067,.01]],6).rotateY(-Math.PI/2),"#93744e",valve);
  b.addOwned(axis([[.067,.01],[.082,.012]],6).rotateY(-Math.PI/2),shadow,valve);
  b.addOwned(new T.CircleGeometry(.012,6),shadow,[0,-.157,well+.082]);
  const wire=new T.CatmullRomCurve3([[0,-.15,.023],[.046,-.152,.033],[.053,-.164,.069],
    [.027,-.171,.09],[0,-.164,.077]].map(([x,y,z])=>new T.Vector3(x,y,z+well)));
  b.addOwned(new T.TubeGeometry(wire,7,.004,4),shadow,[0,0,0]);
  b.addOwned(new T.PlaneGeometry(.046,.024),"#9b4032",[0,.153,well+.002]);
  b.addOwned(new T.PlaneGeometry(.018,.017),silver,[.009,.153,well+.004]);
  const geometry=b.finish();
  footprint(geometry,(segments+1)*tread.length,spec,parked);
  const near=geometry.index!.count;
  const uv=new T.BufferAttribute(new Float32Array(geometry.attributes.position.count*2),2);
  for(let i=0;i<=segments;i++)for(let k=0;k<tread.length;k++){
    const row=tread[k][2]/256;
    uv.setXY(i*tread.length+k,i/segments,1-(parked ? (row+Number(nose))*.5:row));
  }
  geometry.setAttribute("uv",uv);
  let material=metal;
  if(!parked){
    geometry.setIndex([...geometry.index!.array,...far]);
    geometry.setDrawRange(0,near);
    material=finish(canvasMap(1024,256,c=>paintRubber(c,nose)));
  }
  const wheels=new T.InstancedMesh(geometry,material,count);
  wheels.name=nose ? "Nose wheels":"Main wheels";
  wheels.castShadow=wheels.receiveShadow=true;
  wheels.instanceMatrix.setUsage(T.DynamicDrawUsage);
  let close=true;
  const load=parked ? undefined:fitRubber(wheels,metal,spec);
  return Object.assign(wheels,{load,detail(pixelScale:number,distance:number){
    if(parked)return;
    const size=pixelScale*r/Math.max(1,distance);
    // Hysteresis prevents repeated changes during small camera movements.
    if(close ? size<27:size>32){
      close=!close;
      geometry.setDrawRange(close ? 0:near,close ? near:far.length);
    }
  }});
}
