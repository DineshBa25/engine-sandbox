import {exitArc,gateStop,gateTurn,inbound} from "../../aircraft/widebody/taxiPath";
import {b3} from "../../aircraft/widebody/dimensions";
import * as T from "three";
import {bay,departurePath,e4,gatePath,gateStation,lineupStation,serviceBay} from "../../aircraft/gannet";
import {canvasMap} from "../../aircraft/geometry";
import {model} from "../harbor/model";
import {seeded} from "../plan";
import type {Lighting} from "../lighting";
import {airfieldSurface} from "../../aircraft/airfieldSurface";
import {runwayLights,type Lamp} from "./bayLights";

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
  const h=width*.5/Math.hypot(u-a,v-d);
  const dv=(u-a)*h,du=(d-v)*h;
  const p:V=[v-dv,0,-u+du],q:V=[v+dv,0,-u-du],r:V=[d+dv,0,-a-du],s:V=[d-dv,0,-a+du];
  b.faces(color,[p,q,r,p,r,s]);
}
// The taxiway location sits on black. The runway entry has a red
// mandatory sign, facing the pilot approaching each holding position.
function taxiSign(root:T.Group,b:Batch,u:number,v:number,entry:boolean,destination="← E4"){
  const width=entry ? 5.1:4.2,h=1.03;
  const map=canvasMap(512,112,c=>{
    c.fillStyle=entry ? "#b91420":"#ffd54b";c.fillRect(0,0,512,112);
    c.fillStyle="#181a20";c.fillRect(0,0,188,112);
    c.strokeStyle="#ffdc47";c.lineWidth=5;c.strokeRect(3,3,182,106);
    c.fillStyle="#ffdc47";c.font="bold 88px sans-serif";
    c.textAlign="center";c.textBaseline="middle";
    c.fillText(entry ? "E4":"E",94,61);
    c.fillStyle=entry ? "#ffffff":"#181a20";
    c.fillText(entry ? "27R":destination,350,61,305);
  });
  const sign=new T.Mesh(new T.PlaneGeometry(width,h),new T.MeshBasicMaterial({map,toneMapped:false}));
  if(entry)sign.rotation.y=Math.PI/2;
  sign.position.set(v+(entry ? .165:0),.97,-u+(entry ? 0:.165));
  root.add(sign);
  b.box("#1e2428",[v,.97,-u],entry ? .26:width,h+.08,entry ? width:.26);
  for(const side of [-1,1]){
    const d=side*width*.35;
    b.box("#7f8883",[v+(entry ? 0:d),.25,-u+(entry ? d:0)],.12,.51,.12);
  }
}

function e4Turn(root:T.Group,asphalt:Batch,paint:Batch,fixtures:Batch,lamp:Lamp){
  let [u,v]=departurePath(0);
  for(let i=1;i<=240;i++){
    const [a,b]=departurePath(lineupStation*i/240);
    line(asphalt,"#494e53",30,u,v,a,b);
    line(paint,"#ffd54d",.47,u,v,a,b);
    if(i%12===0 && b>1)lamp(a,b,.065,b<e4.hold && i%24 ? "#ffca45":"#41eca1",1);
    u=a;v=b;
  }
  // Enhanced centreline flanking the last stretch before the solid bars.
  for(let v=e4.hold+2;v<parallel-bay.radius-1;v+=3)
    for(const side of [-1,1])line(paint,"#ffd54d",.18,e4.u+side*.56,v,e4.u+side*.56,v+1.5);
  taxiSign(root,fixtures,e4.u-75,parallel-35,false);
  for(const side of [-1,1]){
    taxiSign(root,fixtures,e4.u+side*20,e4.hold-2,true);
    lamp(e4.u+side*16,e4.hold,.68,"#ffae16",1.75);
    fixtures.box("#292c2b",[e4.hold,.37,-e4.u-side*16],.34,.74,.6);
  }
  // Outline the parking box around the rear and front tractor axles.
  const x=bay.z-serviceBay.z,z=serviceBay.x-bay.x;
  for(const s of [-1,1]){
    line(paint,"#edead6",.14,x+2*s,z+3,x+2*s,z+11);
    line(paint,"#edead6",.14,x-2,z+7+4*s,x+2,z+7+4*s);
  }
}

// The westbound arrival turns off 27R in the opposite direction to a
// landing from Port Alder. The two paths share the straight on E2.
function taxiBack(root:T.Group,asphalt:Batch,paint:Batch,fixtures:Batch,lamp:Lamp){
  for(const [first,last] of [[0,exitArc],[gateTurn,gateStop]]){
    let p=inbound(first);
    for(let i=1;i<=96;i++){
      const q=inbound(first+(last-first)*i/96);
      if(first===0)line(asphalt,"#494e53",30,p.u,p.v,q.u,q.v);
      line(paint,"#ffd54d",.45,p.u,p.v,q.u,q.v);
      if(i%12===0 && q.v>2)lamp(q.u,q.v,.055,q.v<100 && i%24 ? "#ffca45":"#41eca1",.95);
      p=q;
    }
  }
  taxiSign(root,fixtures,b3.u-182,parallel-35,false,"B3 →");
  // The exit sign faces the westbound crew and stands beyond the runway shoulder.
  const map=canvasMap(384,128,c=>{
    c.fillStyle="#ffda4f";c.fillRect(0,0,384,128);
    c.fillStyle="#171f27";c.font="bold 101px sans-serif";c.textAlign="center";c.fillText("← E2",192,99);
  });
  const sign=new T.Mesh(new T.PlaneGeometry(4.5,1.45),new T.MeshBasicMaterial({map,toneMapped:false}));
  sign.rotation.y=Math.PI;
  sign.position.set(53,1.12,-exit-92);
  root.add(sign);
  fixtures.box("#24333e",[53,1.12,-exit-91.85],4.65,1.6,.25);
  for(const side of [-1,1])fixtures.box("#83847b",[53+side*1.32,.27,-exit-91.85],.15,.54,.15);
}

export function bayPavement(root:T.Group,light:Lighting,axis:number,lamp:Lamp){
  const asphalt=model(),paint=model(),fixtures=model();
  const side=axis ? -1:1;
  const lane=axis+side*parallel,coal="#494e53",yellow="#ffd54d";
  strip(root,axis,light);
  runwayLights(lamp,axis);
  // Reserve the centre for the runway texture. A full-width shoulder
  // underneath it fought the runway as the camera moved down the strip.
  const shoulder=(75-width)/2;
  for(const edge of [-1,1]){
    const v=axis+edge*(width+shoulder)/2;
    line(asphalt,"#686b69",shoulder,0,v,length,v);
  }
  line(asphalt,coal,30,45,lane,length-45,lane);
  line(paint,yellow,.39,60,lane,axis ? e4.u:e4.u-bay.radius,lane);
  const exits=[60,exit,2900,length-60];
  for(let u=60;u<=length-60;u+=20){
    for(const edge of [-1,1])if(edge===side || exits.every(x=>Math.abs(x-u)>16))
      lamp(u,lane+edge*15,.16,"#328aff",.99);
    if(axis || u<exit-35 || (u>gate+35 && u<e4.u-bay.radius))lamp(u,lane,.052,"#44eda7");
  }
  for(const u of exits){
    line(asphalt,coal,30,u,axis,u,lane);
    if(axis || (u!==exit && u!==e4.u))line(paint,yellow,.38,u,axis,u,lane);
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
    e4Turn(root,asphalt,paint,fixtures,lamp);
    taxiBack(root,asphalt,paint,fixtures,lamp);
    line(asphalt,"#888b8c",120,1690,267,2530,267);
    let [u,v]=gatePath(exit-95);
    for(let d=exit-94;d<=gateStation;d++){
      const [a,b]=gatePath(d);
      if(d<exit+parallel+30)line(asphalt,coal,30,u,v,a,b);
      line(paint,yellow,.48,u,v,a,b);
      if(!(d%12))lamp(u,v,.055,v<104 && d%24 ? "#ffca45":"#41eca1",1);
      u=a;v=b;
    }
    for(let i=-3;i<=3;i++){
      const center=gate+i*96;
      const wide=center===b3.u,bar=wide ? b3.stop:stop,half=wide ? b3.halfWidth:36;
      if(i)line(paint,yellow,.35,center,wide ? inbound(gateStop).v:236,center,bar);
      line(paint,yellow,.55,center-4,bar,center+4,bar);
      for(const edge of [-1,1]){
        line(paint,"#c85046",.39,center+half*edge,wide ? 244:253,center+half*edge,324);
        line(paint,"#fff4df",.25,center+(half-.5)*edge,wide ? 244:253,center+(half-.5)*edge,324);
        if(wide){
          for(let v=245;v<321;v+=3)line(paint,"#fff4df",.23,center+edge*46.3,v,center+edge*48,v+1.7);
          line(paint,"#c85046",.38,center+46*edge,244,center+9*edge,244);
          line(paint,"#fff4df",.21,center+45*edge,244.43,center+9*edge,244.43);
        }
      }
    }
  }
  const apron=surface(root,asphalt);
  // Crossing pavement, runway and paint have separate physical planes.
  // Polygon offset alone cannot order a fragment shader writing depth.
  apron.position.y=-.012;
  airfieldSurface(apron.material,light.front);
  const stripes=surface(root,paint);
  stripes.position.y=.009;
  airfieldSurface(stripes.material,light.front);
  surface(root,fixtures);
}
