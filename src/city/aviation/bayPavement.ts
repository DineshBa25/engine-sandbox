import {aligned,arrival,exitArc,gateStop,gateTurn,inbound,onParallel} from "../../aircraft/widebody/taxiPath";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {b3} from "../../aircraft/widebody/dimensions";
import * as T from "three";
import {airportIsland,apronGrid,bay,departurePath,e4,exitHalfWidth,gatePath,gateStation,lineupStation,serviceBay,taxiExits,taxiHalf} from "../../aircraft/gannet";
import {canvasMap} from "../../aircraft/geometry";
import {model} from "../harbor/model";
import {seeded} from "../plan";
import type {Lighting} from "../lighting";
import {airfieldSurface} from "../../aircraft/airfieldSurface";
import type {Lamp} from "./bayLights";
import {bayPapi,papiBars} from "./bayRunwayLights";

const {length,width,parallel,exit,gate,stop}=bay;
type V=[number,number,number];
export type Batch=ReturnType<typeof model>;
export function surface(root:T.Group,parts:Batch,layer=0){
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.89,side:T.DoubleSide,
    polygonOffset:!!layer,polygonOffsetFactor:-layer,polygonOffsetUnits:-layer});
  const mesh=new T.Mesh(parts.finish(),mat);
  mesh.receiveShadow=true;
  root.add(mesh);
  return mesh;
}

function strip(root:T.Group,axis:number,light:Lighting){
  // Two different sets of threshold designators, with paint baked into
  // the asphalt. The vectors are in metres, looking east from the threshold.
  const random=seeded(913+axis);
  const map=canvasMap(256,4096,c=>{
    c.scale(256/width,4096/length);
    c.translate(30,length);
    c.fillStyle="#525760";c.fillRect(-30,-length,60,length);
    for(let j=0;j<length;j+=7.5)for(let i=-30;i<30;i+=7.5){
      c.fillStyle="rgba(199,193,178,"+random()*.068+")";
      c.fillRect(i,-j,7.5,7.5);
      c.fillStyle="#13191d39";c.fillRect(i,-j,.13,7.5);
    }
    for(let i=0;i<16000;i++){
      c.fillStyle=i%2 ? "#c3b79b22":"#23232839";
      c.fillRect(random()*60-30,-random()*length,.38,.82);
    }
    const white="#f6f1dc";
    c.fillStyle=white;
    for(const s of [-1,1])c.fillRect(s*29-.45,-length,.9,length);
    for(let d=125;d<length-125;d+=60)c.fillRect(-.45,-d-30,.9,30);
    for(const start of [true,false]){
      c.save();
      if(!start){c.translate(0,-length);c.rotate(Math.PI);}
      c.fillStyle=white;
      c.fillRect(-30,-3,60,3);
      for(const side of [-1,1]){
        for(let i=0;i<8;i++)c.fillRect(side*(2.7+3.45*i)-.9,-38,1.8,30);
        c.fillRect(side*12-4,-355,8,46);
        for(const d of [150,450,600,750,900]){
          const count=d<=450 ? 3:d<750 ? 2:1;
          for(let j=0;j<count;j++)c.fillRect(side*(9+j*2.6)-.7,-d-22,1.4,22);
        }
        for(let i=0;i<135;i++){
          c.fillStyle="#16171920";
          c.fillRect(side*(1.5+random()*3.3),-285-random()*510,.22,18+random()*69);
        }
        c.fillStyle=white;
      }
      c.textAlign="center";c.textBaseline="middle";c.font="900 25px sans-serif";
      c.fillText(start ? "09":"27",0,-97,20);
      c.fillText(start===!axis ? "L":"R",0,-59,10);
      c.restore();
    }
  });
  map.anisotropy=4;
  const mat=new T.MeshStandardMaterial({map,roughness:.89});
  airfieldSurface(mat,light.front,"runway");
  const mesh=new T.Mesh(new T.PlaneGeometry(width,length,2,64),mat);
  mesh.name=axis ? "09R / 27L":"09L / 27R";
  mesh.rotation.x=-Math.PI/2;
  mesh.position.set(axis,0,-length/2);
  mesh.receiveShadow=true;
  root.add(mesh);
}

// A continuous ribbon along the same curve used by the main axles.
function line(b:Batch,color:string,width:number,u:number,v:number,a:number,d:number){
  const length=Math.hypot(u-a,v-d);
  if(!length)return;
  const h=width*.5/length;
  const dv=(u-a)*h,du=(d-v)*h;
  // A 3.71 km triangle clipped close to the eye lost depth precision
  // against the turf in the portrait A380 view. Keep adjacent edges
  // identical, with the same physical grade and one pavement batch.
  const count=Math.ceil(length/64);
  let p:V=[v-dv,0,-u+du],q:V=[v+dv,0,-u-du];
  for(let i=1;i<=count;i++){
    const x=i===count ? d:v+(d-v)*i/count,z=i===count ? -a:-u+(u-a)*i/count;
    const r:V=[x+dv,0,z-du],s:V=[x-dv,0,z+du];
    b.faces(color,[p,q,r,p,r,s]);
    p=s;q=r;
  }
}

// Use a shared cross-section at each bend. Adjacent little rectangles
// leave a sawtooth on the outside and overlap on the inside.
function stripe(b:Batch,width:number,path:number[][]){
  const edges=path.map(([u,v],i)=>{
    const [a,c]=path[Math.max(0,i-1)],[d,e]=path[Math.min(i+1,path.length-1)];
    const h=width*.5/Math.hypot(d-a,e-c);
    const p:V=[v+(d-a)*h,0,-u+(e-c)*h],q:V=[v-(d-a)*h,0,-u-(e-c)*h];
    return [p,q];
  });
  for(let i=1;i<edges.length;i++){
    const [p,q]=edges[i-1],[s,r]=edges[i];
    b.faces("#ffd54d",[p,q,r,p,r,s]);
  }
}

// FAA AIM 2-3-8. Pair each runway entrance with its black location
// panel. A single atlas covers both ends, including the opposite-facing
// turn signs seen while taxiing away from B3.
function entrySigns(root:T.Group,b:Batch,paint:Batch,lamp:Lamp){
  const signs=[{u:b3.u-182,v:parallel-35,location:"E",label:"B3 →",direction:1}];
  for(const [u,location,label,dir] of [[taxiExits[0],"E1","09L",-1],[e4.u,"E4","27R",1]] as const){
    signs.push({u:u-dir*75,v:parallel-35,location:"E",label:dir>0 ? "← E4":"E1 →",direction:dir});
    for(const side of [-1,1]){
      signs.push({u:u+side*20,v:e4.hold-2,location,label,direction:0});
      lamp(u+side*16,e4.hold,.68,"#ffae16",1.75);
      b.box("#292c2b",[e4.hold,.37,-u-side*16],.34,.74,.6);
      for(let v=e4.hold+2;v<parallel-bay.radius-1;v+=3)
        line(paint,"#ffd54d",.18,u+side*.56,v,u+side*.56,v+1.5);
    }
  }
  const map=canvasMap(512,112*signs.length,c=>{
    c.font="bold 88px sans-serif";c.textAlign="center";c.textBaseline="middle";
    signs.forEach(({location,label,direction},i)=>{
      const y=i*112;
      c.fillStyle=direction ? "#ffd54b":"#b91420";c.fillRect(0,y,512,112);
      c.fillStyle="#181a20";c.fillRect(0,y,188,112);
      c.strokeStyle="#ffdc47";c.lineWidth=5;c.strokeRect(3,y+3,182,106);
      c.fillStyle="#ffdc47";c.fillText(location,94,y+61);
      c.fillStyle=direction ? "#181a20":"#ffffff";c.fillText(label,350,y+61,305);
    });
  });
  const faces=signs.map(({u,v,direction},i)=>{
    const entry=!direction,width=entry ? 5.1:4.2,h=1.03;
    const face=new T.PlaneGeometry(width,h);
    const uv=face.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setY(j,1-(i+.98-.96*uv.getY(j))/signs.length);
    face.rotateY((1-direction)*Math.PI/2);
    b.box("#1e2428",[v,.97,-u],entry ? .26:width,h+.08,entry ? width:.26);
    for(const side of [-1,1]){
      const d=side*width*.35;
      b.box("#7f8883",[v+(entry ? 0:d),.25,-u+(entry ? d:0)],.12,.51,.12);
    }
    return face.translate(v+(entry ? .165:0),.97,-u+direction*.165);
  });
  root.add(new T.Mesh(mergeGeometries(faces),new T.MeshBasicMaterial({map,toneMapped:false})));
}

// Partition the ground into strips across the runway. Every asphalt edge
// at a mouth is also an edge of the shoulder. Never lay another road on
// top when the arrival and departure paths share a taxiway.
function pavement(b:Batch,axis:number,side:number){
  const coal="#494e53",stone="#686b69",edge=width/2,shoulder=airportIsland.shoulder;
  const lane=axis+side*parallel;
  line(b,stone,shoulder,0,axis-side*(edge+shoulder/2),length,axis-side*(edge+shoulder/2));
  line(b,coal,2*taxiHalf,45,lane,length-45,lane);
  if(!axis){
    const {west,east,near,far}=apronGrid;
    line(b,"#888b8c",far-near,west,(near+far)/2,east,(near+far)/2);
  }
  function row(v:number){
    const w=exitHalfWidth(v);
    const at=(u:number):V=>[axis+side*v,0,-u];
    return [at(0),...taxiExits.flatMap(u=>[at(Math.max(45,u-w)),at(Math.min(length-45,u+w))]),at(length)];
  }
  let prev=row(edge);
  function band(v:number){
    const next=row(v);
    for(let i=0;i<prev.length-1;i++){
      const link=i%2===1;
      if(!link && v>edge+shoulder)continue;
      const a=prev[i],b1=next[i],c=next[i+1],d=prev[i+1];
      b.faces(link ? coal:stone,side>0 ? [a,b1,c,a,c,d]:[a,c,b1,a,d,c]);
    }
    prev=next;
  }
  // Include an exact station at the 7.5 m shoulder boundary.
  for(let i=1;i<=12;i++)band(i===8 ? edge+shoulder:edge+taxiHalf*(1-Math.cos(i*Math.PI/24)));
  for(let i=0;i<=12;i++)band(parallel-bay.radius+(bay.radius-taxiHalf)*Math.sin(i*Math.PI/24));
}

// Keep slab joints in a mipmapped texture. No additional pavement or
// hairline meshes compete with the markings in the distance.
function apronJoints(mesh:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>){
  const random=seeded(8476),period=apronGrid.slab*4;
  const map=canvasMap(512,512,c=>{
    for(let x=0;x<512;x+=128)for(let y=0;y<512;y+=128){
      const tone=241+Math.floor(random()*14);
      c.fillStyle="rgb("+tone+","+tone+","+tone+")";
      c.fillRect(x,y,128,128);
      c.fillStyle="#666";
      c.fillRect(x,y,128,1);c.fillRect(x,y,1,128);
      c.fillStyle="#fff";
      c.fillRect(x+1,y+1,126,1);c.fillRect(x+1,y+1,1,126);
    }
    for(let i=0;i<4500;i++){
      c.fillStyle=i%2 ? "#383c4122":"#7069591f";
      c.fillRect(random()*512,random()*512,1+random()*2,1);
    }
    c.fillStyle="#fff";c.fillRect(62,446,4,4);
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;
  const {position,color}=mesh.geometry.attributes;
  const uv=new T.BufferAttribute(new Float32Array(position.count*2),2);
  for(let i=0;i<position.count;i++){
    // Concrete only. The asphalt and the shoulders sample a white swatch.
    if(color.getX(i)>.2)uv.setXY(i,(position.getX(i)-apronGrid.near)/period,position.getZ(i)/period);
    else uv.setXY(i,.125,.125);
  }
  mesh.geometry.setAttribute("uv",uv);
  mesh.material.map=map;
}

function e4Turn(root:T.Group,paint:Batch,fixtures:Batch,lamp:Lamp){
  const path=[departurePath(0)];
  for(let i=1;i<=240;i++){
    const [a,b]=departurePath(lineupStation*i/240);
    path.push([a,b]);
    if(i%12===0 && b>1)lamp(a,b,.065,b<e4.hold && i%24 ? "#ffca45":"#41eca1",1);
  }
  stripe(paint,.47,path);
  entrySigns(root,fixtures,paint,lamp);
  // Outline the parking box around the rear and front tractor axles.
  const x=bay.z-serviceBay.z,z=serviceBay.x-bay.x;
  for(const s of [-1,1]){
    line(paint,"#edead6",.14,x+2*s,z+3,x+2*s,z+11);
    line(paint,"#edead6",.14,x-2,z+7+4*s,x+2,z+7+4*s);
  }
}

// Paint only the missing branches. E2 already has an eastbound arrival
// from Port Alder and E4 shares both bends with the 27R departure.
function taxiBack(root:T.Group,paint:Batch,fixtures:Batch,lamp:Lamp){
  function guide(route:ReturnType<typeof arrival>,first:number,last:number){
    const path=[];
    const count=Math.ceil(last-first);
    for(let i=0;i<=count;i++){
      const q=inbound(first+(last-first)*i/count,route);
      path.push([q.u,q.v]);
      if(i && i%12===0 && q.v>2)lamp(q.u,q.v,.055,q.v<100 && i%24 ? "#ffca45":"#41eca1",.95);
    }
    stripe(paint,.45,path);
  }
  guide(arrival(exit),0,exitArc);
  guide(arrival(exit),gateTurn,gateStop);
  const [e1,,e3]=taxiExits;
  guide(arrival(e1),0,onParallel);
  const east=arrival(e3);
  guide(east,0,onParallel);
  guide(arrival(e3,false),0,exitArc);
  guide(east,gateTurn+east.extra,aligned+east.extra);
  // One atlas and draw for both directions, beyond the runway shoulder.
  const signs=taxiExits.flatMap(u=>[1,-1].filter(dir=>u+92*dir>0 && u+92*dir<length)
    .map(dir=>({u:u+92*dir,dir,label:dir===1 ? "← "+arrival(u).name:arrival(u).name+" →"})));
  signs.push({u:b3.u+182,dir:1,label:"← B3"});
  const map=canvasMap(384,128*signs.length,c=>{
    c.fillStyle="#ffda4f";c.fillRect(0,0,384,128*signs.length);
    c.fillStyle="#171f27";c.font="bold 101px sans-serif";c.textAlign="center";
    signs.forEach(({label},i)=>c.fillText(label,192,128*i+99));
  });
  const faces=signs.map(({u,dir,label},i)=>{
    const v=label.includes("B3") ? parallel-35:53;
    const face=new T.PlaneGeometry(4.5,1.45);
    if(dir===1)face.rotateY(Math.PI);
    const uv=face.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setY(j,1-(i+.98-.96*uv.getY(j))/signs.length);
    fixtures.box("#24333e",[v,1.12,-u],4.65,1.6,.25);
    for(const side of [-1,1])fixtures.box("#83847b",[v+side*1.32,.27,-u],.15,.54,.15);
    return face.translate(v,1.12,-u-.16*dir);
  });
  root.add(new T.Mesh(mergeGeometries(faces),new T.MeshBasicMaterial({map,toneMapped:false})));
}

export function bayPavement(root:T.Group,light:Lighting,axis:number,lamp:Lamp){
  const asphalt=model(),paint=model(),fixtures=model();
  const side=axis ? -1:1;
  const lane=axis+side*parallel,yellow="#ffd54d";
  strip(root,axis,light);
  // Keep the real cases fixed even when distant lights need extra
  // screen space. The lenses sit just ahead of each painted housing.
  for(const bar of papiBars)if(bar.axis===axis){
    for(const v of bar.stations){
      fixtures.box("#c2c6c6",[v,.63,-bar.u],1.28,.43,.68);
      fixtures.box("#242632",[v,bayPapi.height,-bar.u+bar.side*.35],1.22,.28,.04);
      for(const foot of [-.4,.4])fixtures.box("#d7ae52",[v+foot,.16,-bar.u],.09,.51,.09);
    }
  }
  pavement(asphalt,axis,side);
  line(paint,yellow,.39,axis ? 60:taxiExits[0]+bay.radius,lane,axis ? e4.u:exit+bay.radius,lane);
  if(!axis)line(paint,yellow,.39,gate-bay.radius,lane,e4.u-bay.radius,lane);
  const exits=taxiExits;
  for(let u=60;u<=length-60;u+=20){
    for(const edge of [-1,1]){
      const opening=edge===side ? !axis && u>=1690 && u<=2530:exits.some(x=>Math.abs(x-u)<=16);
      if(!opening)lamp(u,lane+edge*taxiHalf,.16,"#328aff",.99);
    }
    if(axis || u<exit-35 || (u>gate+35 && u<e4.u-bay.radius))lamp(u,lane,.052,"#44eda7");
  }
  for(const u of exits){
    if(axis)line(paint,yellow,.38,u,axis,u,lane);
    // Two solid and two dashed bars on the taxiway side of the hold.
    for(let i=0;i<4;i++){
      const v=axis+side*(e4.hold-i*.67);
      if(i<2)line(paint,yellow,.29,u-15,v,u+15,v);
      else for(let p=-15;p<15;p+=2.1)line(paint,yellow,.29,u+p,v,u+p+1,v);
    }
    for(const s of [-1,1])for(let j=45;j<parallel-20;j+=22)
      lamp(u+15*s,axis+side*j,.14,"#339fff",1.15);
  }
  for(const start of [0,length]){
    const s=start===0 ? -1:1;
    for(let i=30;i<=900;i+=30){
      const u=start+s*i;
      fixtures.box("#666361",[axis,-.61,-u],.3,2.95,.32);
      fixtures.box("#908a79",[axis,.77,-u],i===300 ? 30:i===150 ? 18:4.4,.15,.14);
      if(i<=270)for(const edge of [-1,1])fixtures.box("#61594d",[axis+edge*10,-.6,-u],.25,2.9,.21);
    }
  }
  if(!axis){
    e4Turn(root,paint,fixtures,lamp);
    taxiBack(root,paint,fixtures,lamp);
    // Broken double yellow at the usable apron edge. Keep the seven
    // stand lead-ins clear where they cross the edge of the taxiway.
    for(let u=1690;u<2526;u+=12){
      for(const v of [parallel+14.55,parallel+14.85])line(paint,yellow,.15,u,v,u+4.5,v);
    }
    const path=[gatePath(exit-95)];
    for(let d=exit-94;d<gateStation;d++){
      const [a,b]=gatePath(d);
      path.push([a,b]);
      if(!(d%12))lamp(a,b,.055,b<104 && d%24 ? "#ffca45":"#41eca1",1);
    }
    path.push(gatePath(gateStation));
    stripe(paint,.48,path);
    for(let i=-3;i<=3;i++){
      const center=gate+i*96;
      const wide=center===b3.u,bar=wide ? b3.stop:stop,half=wide ? b3.halfWidth:36;
      if(i)line(paint,yellow,.35,center,wide ? inbound(gateStop).v:236,center,bar);
      line(paint,yellow,.55,center-4,bar,center+4,bar);
      for(const edge of [-1,1]){
        line(paint,"#c85046",.39,center+half*edge,wide ? 244:253,center+half*edge,324);
        line(paint,"#fff4df",.25,center+(half-.5)*edge,wide ? 244.43:253,center+(half-.5)*edge,324);
        if(wide){
          for(let v=245;v<321;v+=3)line(paint,"#fff4df",.23,center+edge*46.3,v,center+edge*48,v+1.7);
          line(paint,"#c85046",.38,center+46*edge,244,center+9*edge,244);
          line(paint,"#fff4df",.21,center+45.5*edge,244.43,center+9*edge,244.43);
        }
      }
    }
  }
  const apron=surface(root,asphalt);
  // Crossing pavement, runway and paint have separate physical planes.
  // Polygon offset alone cannot order a fragment shader writing depth.
  apron.position.y=-.012;
  if(!axis)apronJoints(apron);
  airfieldSurface(apron.material,light.front);
  const stripes=surface(root,paint);
  stripes.position.y=.009;
  airfieldSurface(stripes.material,light.front);
  surface(root,fixtures);
}
