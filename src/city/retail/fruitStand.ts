import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import {model} from "../harbor/model";
import {orchard} from "../inside/marketSigns";
import {price} from "../inside/shopping";
import type {Shop} from "../market";
import {seeded,type Point,type Pose} from "../plan";
import type {City} from "../scenery";
import {identity} from "./identity";
import {orchardFruit} from "./orchardFruit";

const bins=orchard.slice(0,3);
const center=(i:number)=>(1-i)*1.38;
const green="#164939",pine="#d59a60",cedar="#a46337",gold="#ffd885";

// One street-facing atlas for all three price cards.
function boards(city:City){
  const positions:number[]=[],uv:number[]=[];
  const map=canvasMap(512*bins.length,224,c=>{
    c.textAlign="center";
    bins.forEach((item,i)=>{
      const x=i*512;
      c.fillStyle=green;c.fillRect(x,0,512,224);
      c.strokeStyle=gold;c.lineWidth=4;c.strokeRect(x+10,10,492,204);
      c.fillStyle=gold;c.font="bold 35px sans-serif";
      c.fillText("ORCHARD FARM",x+256,67);
      c.fillRect(x+37,49,52,4);c.fillRect(x+423,49,52,4);
      c.fillStyle="#fff8dc";c.font="bold 69px Georgia, serif";
      c.fillText(item[0],x+148,165,224);
      c.fillStyle=gold;c.font="bold 69px sans-serif";c.fillText(price(item),x+383,165,197);
      for(const [u,v] of [[0,0],[1,0],[0,1],[1,0],[1,1],[0,1]]) {
        positions.push(center(i)+(.5-u)*1.08,.337+.472*v,-.49);
        uv.push((i+u)/bins.length,v);
      }
    });
  });
  const mesh=new T.BufferGeometry();
  mesh.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  mesh.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  mesh.computeVertexNormals();
  const material=new T.MeshLambertMaterial({map});
  city.floodlight(material,.77);
  return new T.Mesh(mesh,material);
}

export function fruitStand(city:City,shop:Shop){
  const group=new T.Group(),b=model(),rng=seeded(1936);
  const market=identity(shop).name;
  const x=shop.x-4.38,z=shop.z-1.59,front=z-.49;
  group.position.set(x,0,z);
  group.name=market+" / Orchard Farm";
  city.world.add(group);
  city.solids.add(x,z,4.1,.93,1.22);
  const offers=bins.map((item,i)=>{
    const u=center(i),fruit=orchardFruit(item[3]);
    b.box(green,[u,.527,0],1.19,.73,.862);
    b.box("#623c26",[u,.119,0],1.14,.123,.824);
    b.box("#543620",[u,.573,-.454],1.134,.522,.056);
    for(const s of [-1,1]){
      b.box(pine,[u+s*.591,.536,0],.058,.91,.902);
      b.box(cedar,[u,.855,s*.436],1.252,.074,.055);
      b.box(gold,[u,.239,s*.438],1.174,.021,.016);
    }
    // Three stepped racks let the back rows show above the front fruit.
    for(let j=0;j<3;j++){
      const y=.912+j*.105,v=(j-1)*.302;
      b.box(cedar,[u,y-.081,v],1.243,.164,.296);
      b.box(pine,[u,y+.025,v-.142],1.25,.069,.021);
      for(const s of [-1,1]){
        b.box(pine,[u+s*.609,y+.028,v],.03,.091,.259);
        b.box("#6b5133",[u+s*.585,y+.028,v-.155],.015,.015,.008);
      }
      for(let k=0;k<9;k++)for(const side of [-1,1]){
        const tone=new T.Color(item[1]).lerp(new T.Color(item[2]),rng()).multiplyScalar(.89+rng()*.27);
        fruit(b,u+(k-4)*.131+(rng()-.5)*.009,y+.056,v+side*.065+(rng()-.5)*.008,
          "#"+tone.getHexString(),rng()*2-1);
      }
    }
    return {x:x+u,z:front,name:market,line:"Orchard Farm · "+item[0],action:"Buy "+item[3]+" "+price(item),
      reply:"Paid "+price(item)+" · "+item[0],fruit:{market,item}};
  });
  const material=new T.MeshLambertMaterial({vertexColors:true});
  // The pavement gets its light from the shop shader. Let the same
  // evening switch illuminate the racks under the awning, in local space.
  material.onBeforeCompile=s=>{
    s.uniforms.shopLamps=city.lamps;
    s.vertexShader="varying float rackLight;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      vec3 lamp=vec3(clamp(floor(position.x/1.38+.5),-1.,1.)*1.38,2.97,-.28);
      vec3 ray=lamp-position;
      float facing=max(dot(normal,normalize(ray)),0.);
      rackLight=(.22+.75*facing)*4./(1.+dot(ray,ray));
    `);
    s.fragmentShader="varying float rackLight;uniform float shopLamps;\n"+s.fragmentShader.replace(
      "#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.79,.55)*shopLamps*rackLight;
      `);
  };
  group.add(new T.Mesh(b.finish(),material),boards(city));
  return {
    update(eye:Point){
      group.visible=(eye.x-x)**2+(eye.z-z)**2<110**2;
    },
    offer(eye:Pose){
      // Intersect the walker's sightline with the front of the stand.
      const d=front-eye.z,forward=-Math.sin(eye.heading);
      if(d<.2 || d>1.72 || forward<.55)return;
      const hit=eye.x-d*Math.cos(eye.heading)/forward;
      return offers.find(o=>Math.abs(hit-o.x)<.625 && Math.abs(eye.x-o.x)<1.35);
    }
  };
}
