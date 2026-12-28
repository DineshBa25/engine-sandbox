import * as T from "three";
import {bay,gatePath,gateStation} from "../../aircraft/gannet";
import {canvasMap} from "../../aircraft/geometry";
import {model} from "../harbor/model";
import {seeded} from "../plan";
import type {Lighting} from "../lighting";
import {wetPavement} from "../weather/pavement";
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
  const mat=new T.MeshStandardMaterial({map,roughness:.89,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  wetPavement(mat,light.front,"runway");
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
export function bayPavement(root:T.Group,light:Lighting,axis:number,lamp:Lamp){
  const asphalt=model(),paint=model(),fixtures=model();
  const side=axis ? -1:1;
  const lane=axis+side*parallel,coal="#494e53",yellow="#ffd54d";
  strip(root,axis,light);
  runwayLights(lamp,axis);
  line(asphalt,"#686b69",75,0,axis,length,axis);
  line(asphalt,coal,30,45,lane,length-45,lane);
  line(paint,yellow,.39,60,lane,length-60,lane);
  const exits=[60,exit,2900,length-60];
  for(let u=60;u<=length-60;u+=20){
    for(const edge of [-1,1])if(edge===side || exits.every(x=>Math.abs(x-u)>16))
      lamp(u,lane+edge*15,.16,"#328aff",.99);
    if(axis || u<exit-35 || u>gate+35)lamp(u,lane,.052,"#44eda7");
  }
  for(const u of exits){
    line(asphalt,coal,30,u,axis,u,lane);
    if(axis || u!==exit)line(paint,yellow,.38,u,axis,u,lane);
    // Two solid and two dashed bars on the taxiway side of the hold.
    for(let i=0;i<4;i++){
      const v=axis+side*(104-i*.67);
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
      if(i)line(paint,yellow,.35,center,236,center,stop);
      line(paint,yellow,.55,center-4,stop,center+4,stop);
      for(const edge of [-1,1]){
        line(paint,"#c85046",.39,center+36*edge,253,center+36*edge,324);
        line(paint,"#fff4df",.25,center+35.5*edge,253,center+35.5*edge,324);
      }
    }
  }
  const apron=surface(root,asphalt);
  wetPavement(apron.material,light.front);
  surface(root,paint,2);
  surface(root,fixtures);
}
