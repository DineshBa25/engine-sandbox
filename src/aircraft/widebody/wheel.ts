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
function rubber(nose:boolean){
  return canvasMap(1024,256,c=>{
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
  });
}

export function wheelSet(spec:Wheel,metal:T.Material,count:number,parked:boolean){
  const {width,rim,radius:r}=spec,nose=!spec.z,w=width/2;
  // Both the full and half-resolution tread must include the lowest
  // vertex at a quarter turn, even when the tire is barely loaded.
  const segments=32,b=model();
  // Reuse every second radial slice for distant views. Both index ranges
  // reference the same vertices, paint and UVs. Retain the bolt heads.
  const far:number[]=[];
  function band(color:string,profile:[number,number][],steps=20){
    const base=b.vertices,n=profile.length;
    b.addOwned(axis(profile,steps).rotateY(-Math.PI/2),color,[0,0,0]);
    if(!parked)for(let i=0;i<steps;i+=2)for(let j=0;j<n-1;j++){
      const a=base+i*n+j,next=a+2*n;
      far.push(a,next,a+1,next,next+1,a+1);
    }
  }
  // The profile runs from the inner bead to the outer bead. The third
  // coordinate indexes the surface artwork in pixels.
  const tread=[
    [-w*.85,rim,221],[-w,r*.729,214],[-w*.91,r*.89,206],[-w*.70,r*.982,198],
    [-w*.49,r*.998,186],[0,r,159],[w*.49,r*.998,132],[w*.70,r*.982,120],
    [w*.91,r*.89,110],[w,r*.729,66],[w*.98,r*.61,33],[w*.85,rim,6],
  ];
  band(parked ? "#494c50":"#707175",tread.map(([z,y])=>[z,y]),segments);
  const lip=w*.895;
  band(steel,[[-w*.91,rim+.014],[-w*.91,rim-.027],[-w*.72,rim-.051],[w*.62,rim-.051]]);
  band(silver,[[-w*.91,rim+.014],[lip,rim+.014],[lip+.009,rim],[lip,rim-.025],[lip-.035,rim-.042]],28);
  band("#53606c",[[lip-.035,rim-.042],[lip-.073,rim-.052],[lip-.073,.11]]);
  band(steel,[[lip-.081,.124],[lip-.021,.108],[lip-.016,.081]],16);
  band(nose ? silver:"#667889",[[lip-.016,.081],[lip-.005,.072],[lip-.005,.001]],16);
  // Separate flanged tie bolts around a recessed well. Main brake packs
  // stay with the fixed axles on the bogie, clear of the spinning rim.
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,arm=rim-.103;
    const hex=(j:number):V=>[arm*Math.cos(a)+.024*Math.cos(j*Math.PI/3),
      arm*Math.sin(a)+.024*Math.sin(j*Math.PI/3),lip-.073];
    const base=b.vertices;
    for(let j=0;j<6;j++)b.faces(j<3 ? "#e0e5e5":steel,[hex(j),hex(j+1),
      [arm*Math.cos(a),arm*Math.sin(a),lip-.037]]);
    if(!parked)for(let j=base;j<b.vertices;j++)far.push(j);
  }
  band(shadow,[[-w*.62,rim-.055],[-w*.62,nose ? .081:.11]],16);
  if(nose)band(steel,[[-.48,.114],[-w*.55,.114]],12);
  const geometry=b.finish();
  footprint(geometry,(segments+1)*tread.length,spec,parked);
  const near=geometry.index!.count;
  let material=metal;
  if(!parked){
    geometry.setIndex([...geometry.index!.array,...far]);
    geometry.setDrawRange(0,near);
    const uv=new T.BufferAttribute(new Float32Array(geometry.attributes.position.count*2),2);
    for(let i=0;i<=segments;i++)for(let k=0;k<tread.length;k++){
      uv.setXY(i*tread.length+k,i/segments,1-tread[k][2]/256);
    }
    geometry.setAttribute("uv",uv);
    const map=rubber(nose);
    map.wrapS=T.RepeatWrapping;
    material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,map,roughness:.69,metalness:.11});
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
