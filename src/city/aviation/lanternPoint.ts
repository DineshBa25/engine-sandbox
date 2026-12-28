import type {Solids} from "./bayBuildings";
import * as T from "three";
import {coastalTerrain} from "../../aircraft/coastalTerrain";
import {bay} from "../../aircraft/gannet";
import {model} from "../harbor/model";
import {seeded} from "../plan";
import type {Lamp} from "./bayLights";
import {surface} from "./bayPavement";

const start=5500,step=40,cols=96,rows=38;
const {smoothstep}=T.MathUtils;
const centre=start+step*cols/2;
// Vary the contour along the coast but keep the road and its buildings
// on the same level terrace. Coordinates are relative to the 09L threshold.
function shoreline(i:number){
  const u=start+i*step;
  return -1910-145*Math.cos((u-centre)*.0036)+54*Math.sin(i*.29)+29*Math.cos(i*.91);
}

function level(i:number,j:number){
  if(i===0 || i===cols || j===0 || j===rows)return -2;
  const edge=Math.min(i,cols-i)-.027*(j-17)**2-2.4+1.86*Math.sin(j*.67+i*.22);
  const ridge=Math.pow(Math.sin((i+1.8*j)*.114)*.45+.55,2);
  const peak=342+75*Math.cos(i*.134)-92*ridge+45*Math.sin(i*.47+j*.35)+26*Math.sin(.89*j-.46*i);
  const crest=19+3*Math.sin(i*.13)+1.4*Math.cos(i*.42);
  const land=peak*smoothstep(j,4,crest)*smoothstep(rows-j,0,rows-crest);
  return -2.75+(7.75+land)*smoothstep(edge,0,9)*smoothstep(rows-j,0,4);
}

export function lanternPoint(root:T.Group,lamp:Lamp,solids:Solids){
  const ridge=new T.BufferGeometry(),points:number[]=[],colors:number[]=[],index:number[]=[];
  const sand=new T.Color("#c5b48b"),fir=new T.Color("#305940"),grass=new T.Color("#819354"),rock=new T.Color("#838377");
  const shade=new T.Color();
  for(let i=0;i<=cols;i++)for(let j=0;j<=rows;j++){
    const v=shoreline(i)-step*j,u=start+step*i,y=level(i,j);
    const k=points.length/3;
    points.push(v,y,-u);
    shade.copy(grass).lerp(fir,.45+.33*Math.cos(.31*i+.52*j)+.17*Math.sin(.34*j-.27*i))
      .lerp(rock,smoothstep(y,241,382)).lerp(sand,1-smoothstep(y,1,6));
    colors.push(shade.r,shade.g,shade.b);
    if(i && j)index.push(k-rows-2,k,k-rows-1,k-rows-2,k-1,k);
  }
  ridge.setAttribute("position",new T.Float32BufferAttribute(points,3));
  ridge.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  ridge.setIndex(index);
  ridge.computeVertexNormals();
  const mesh=new T.Mesh(ridge,coastalTerrain(true));
  mesh.name="Lantern Point · east approach";
  root.add(mesh);

  const random=seeded(38027),b=model(),white="#f4ece0",iron="#405263",red="#ba4334";
  const spruce=new T.ConeGeometry(1,1,5);
  const sheds=["#bb644c","#cad6c6","#b29a6b","#669b9d","#c69e75"];
  function shore(i:number){
    const k=Math.floor(i);
    return T.MathUtils.lerp(shoreline(k),shoreline(k+1),i-k);
  }
  for(let i=21;i<=74;i++){
    const u=start+i*step,v=shore(i);
    const dv=shore(i+1)-v,angle=-Math.atan2(dv,step);
    // Each section follows the actual shore chords, with bevelled joins.
    const strip=(color:string,d:number,y:number,w:number)=>{
      b.addOwned(new T.BoxGeometry(w,.32,Math.hypot(step,dv)+1.7).rotateY(angle),color,[v+dv/2-d,y,-u-step/2]);
    };
    strip("#9e998a",70,5.14,12);
    strip("#4c5858",70,5.33,8);
    strip("#e4ce9f",70,5.514,.27);
    if(i%2===0)lamp(u,v-64,9,"#ffd398",1.17);
    for(let j=0;j<3;j++){
      const size=11+random()*19;
      const t=i+random();
      b.addOwned(spruce.clone().scale(size*.296,size,size*.284),j ? "#315442":"#426844",
        [shore(t)-123-23*random(),5+size*.5,-start-t*step]);
    }
    if((i%7===0 || random()<.22) && Math.abs(i-48)>11)continue;
    const t=i+.5,wall=shore(t)-98,z=-start-t*step;
    const h=random()<.4 ? 11:7.2;
    const color=sheds[Math.floor(random()*sheds.length)];
    const top=h+5,roof=i%3 ? iron:red;
    b.box(color,[wall,5+h/2,z],15,h,21);
    solids.add(bay.x+wall,bay.z+z,15,21,top+3.6);
    for(const side of [-1,1]){
      b.addOwned(new T.BoxGeometry(9.4,.64,23).rotateZ(-side*.416),roof,[wall+side*4.07,top+1.68,z]);
      b.box("#2e505f",[wall+7.52,8.51,z+side*5.7],.11,2.92,5.15);
    }
    b.box(white,[wall+7.59,6.9,z],.24,3.8,2.5);
    if(i%3===1)lamp(-z-5.7,wall+7.82,8.5,"#ffdf99",1.16);
  }
  // Fishing harbour, two stone arms, six slips and a lantern at the head.
  const pier=shore(48)+121;
  b.box("#8c8c81",[pier-103,-.33,-centre],220,8.68,408);
  for(const side of [-1,1]){
    b.box("#788182",[pier+95,.1,-centre+side*208],214,6,21);
    b.box("#979786",[pier+202,.1,-centre+side*141],21,6,151);
    lamp(centre-side*68,pier+202,6,side>0 ? "#ff4a34":"#53fbac",2);
    for(let j=0;j<3;j++){
      const z=side*(39+j*60)-centre;
      b.box("#af9364",[pier+63,.12,z],118,1.4,7);
      for(let k=0;k<5;k++){
        const x=pier+21+k*21;
        b.box(k%3 ? white:iron,[x,-.53,z+side*16],6.1,3.4,20);
        b.box("#9faeb2",[x,1.65,z+side*13],4.7,1.8,8);
        b.box(white,[x,9.4,z+side*16],.48,18,.48);
      }
    }
  }
  const x=pier+202,z=-centre-144;
  solids.add(bay.x+x,bay.z+z,18,18,71);
  for(let i=0;i<5;i++)b.addOwned(new T.CylinderGeometry(10-i,11-i,10.1,16),i%2 ? red:white,[x,8+i*10,z]);
  for(const [r,h,y,col] of [[9,2,54,iron],[6,8,59,"#ffd783"],[8,1.4,63.7,iron]] as const)
    b.addOwned(new T.CylinderGeometry(r,r,h,16),col,[x,y,z]);
  b.addOwned(new T.ConeGeometry(8,7,16),red,[x,67.6,z]);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    b.box(iron,[x+Math.cos(a)*6,59,z+Math.sin(a)*6],.53,8,.53);
    if(i%2===0)lamp(-z-Math.sin(a)*6.4,x+Math.cos(a)*6.4,59,"#ffe596",3);
  }
  // Several sailing boats tack between the entrance and the airport.
  for(let j=0;j<11;j++){
    const v=pier+350+random()*373,u=centre-780+random()*1650;
    const h=26+random()*20;
    b.box(iron,[v,-.48,-u],7.4,3.9,35);
    b.box(white,[v,1.88,-u],6.2,1.5,32);
    b.box(white,[v,h/2,-u],.64,h,.64);
    b.faces(j%3 ? white:"#e97440",[[v,4,-u],[v,h,-u],[v+7,4,18-u]]);
    b.faces(white,[[v,4,-u-2],[v,h-6,-u-2],[v-4,5,-u-15]]);
  }
  surface(root,b);
  return (x:number,z:number)=>{
    const i=(bay.z-z-start)/step;
    if(i<0 || i>=cols)return -Infinity;
    const j=(shore(i)-x+bay.x)/step;
    if(j<0 || j>=rows)return -Infinity;
    const a=Math.floor(i),d=Math.floor(j),t=i-a,r=j-d;
    return r>t ? (1-r)*level(a,d)+(r-t)*level(a,d+1)+t*level(a+1,d+1):
      (1-t)*level(a,d)+(t-r)*level(a+1,d)+r*level(a+1,d+1);
  };
}
