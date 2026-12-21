import * as T from "three";
import {canvasMap} from "../../../aircraft/geometry";
import {model} from "../../harbor/model";
import {menu,type Drink} from "../../coffee";
import type {Point} from "../../plan";
import type {Encounter} from "../../sidewalks";
import {flowers,ring,turn,soft,volumes,planter,type Builder} from "../../highlands/interiors/decor";
import {lanternPier,type Palette} from "./reception";
import {cup,espresso,pantry,patisserie} from "./pantry";
import {gold,ivory} from "../kit";

export const houses=[
  {title:"AURELIA",drink:"cortado",accent:"#824328",sweet:"Salted caramel"},
  {title:"COMPASS",drink:"bay",accent:"#286b68",sweet:"Lemon tart"},
  {title:"PETAL",drink:"sound",accent:"#8d404c",sweet:"Cherry almond"},
  {title:"ALTITUDE",drink:"park",accent:"#374f78",sweet:"Hazelnut cocoa"},
] as const;
export type Salon={x:number;z:number;side:number;drink:Drink;name:string};
export const coffeeX=-3.439;
export const serviceX=coffeeX+1.014;

export function tableSeat({x,z,side,name}:Salon,p:Point):Encounter|undefined {
  const u=x-serviceX+5.418;
  // The other couch can be occupied by a reader or a guest with a drink.
  if(Math.abs(p.x-u) > 2.51 || (p.z-z)*side > .56 || (p.z-z)*side < -2.59)return;
  const stool={x:u-.214,z:z-side*1.768};
  if(Math.hypot(p.x-stool.x,p.z-stool.z)>2.31)return;
  return {...stool,name,line:"A table beside the chandelier.",action:"Take a seat",reply:"",
    place:{name,stool,heading:-side*Math.PI/2,pitch:-.218,cup:{x:u-.336,y:.789,z:z-side*.392}}};
}

function sign(index:number) {
  const {title,drink,accent,sweet}=houses[index];
  const map=canvasMap(1024,352,c=>{
    c.fillStyle="#182624";c.fillRect(0,0,1024,352);
    c.fillStyle=accent;c.fillRect(8,8,1008,336);
    c.fillStyle="#152222";c.fillRect(23,23,978,306);
    c.strokeStyle="#d9af74";c.lineWidth=3;c.strokeRect(16,16,992,320);
    c.textAlign="center";c.fillStyle="#ffedcf";
    c.font="bold 103px Georgia,serif";c.fillText(title,512,148);
    c.fillStyle="#efbf77";c.font="bold 34px sans-serif";
    c.fillText("C O F F E E     &     P A S T R Y",512,208);
    c.fillStyle="#ffeed1";c.font="43px Georgia,serif";
    c.fillText(menu[drink].name+"      /      "+sweet,512,286,902);
  });
  const face=new T.Mesh(new T.PlaneGeometry(3.849,1.319),new T.MeshBasicMaterial({map}));
  face.name="Lettering";
  face.rotation.y=Math.PI/2;
  face.position.set(-4.671,2.877,0);
  return face;
}

function counter(b:Builder,lit:Builder,index:number,{wood,wall,detail}:Palette){
  const x=coffeeX,accent=houses[index].accent;
  b.box(wood,[-5.376,2.582,0],.562,4.951,4.959);
  pantry(b,lit,-5.361,0,wood);
  b.box(wood,[-4.941,2.878,0],.453,1.491,4.02);
  b.box(gold,[-4.703,2.881,0],.046,1.382,3.926);
  b.box(wood,[x,.663,0],.747,1.053,4.882);
  for(let i=-24;i<=24;i++)b.box(i%6 ? detail:gold,[x+.384,.729,i*.099],.057,.79,.052);
  soft(b,wall,[x,1.214,0],.877,.125,5.066,.052);
  for(const y of [.313,1.115]) {
    b.box(gold,[x+.376,y,0],.103,.052,4.869);
    lit.box(ivory,[x+.418,y-.046,0],.017,.027,4.763);
  }
  b.box(wood,[-4.38,4.638,0],2.98,.635,5.631);
  b.box(gold,[-4.38,4.336,0],3.05,.098,5.73);
  for(let i=-8;i<=8;i++)b.box(detail,[-4.38,4.291,i*.319],2.813,.099,.175);
  for(const d of [-1,1]){
    b.box(wood,[-5.311,2.208,d*2.504],.563,4.176,.133);
    b.box(gold,[-4.866,2.263,d*2.501],.059,4.194,.067);
    planter(b,-4.106,d*3.468,.42,.14);
  }
  for(let i=-2;i<=2;i++) {
    const d=i*1.123,y=3.53+.141*(i%2)**2;
    b.box(gold,[x,y+.359,d],.021,.887,.021);
    turn(b,accent,[x,y,d],[[.245,0],[.218,.188],[.046,.332],[0,.339]],16);
    ring(b,gold,[x,y+.012,d],.248,.021);
    lit.add(new T.SphereGeometry(.128,10,7),ivory,[x,y-.014,d]);
  }
  espresso(b,lit,x,-1.197,accent);
  patisserie(b,lit,x,1.252);
  for(let i=0;i<4;i++) {
    turn(b,ivory,[x,1.277+.041*i,-.459],[[.063,0],[.079,.131],[0,.134]],10);
    ring(b,accent,[x,1.402+.041*i,-.459],.082,.006);
  }
  flowers(b,x,1.277,2.185,.114,accent);
  b.box(gold,[x,1.293,.181],.433,.033,.48);
  cup(b,x+.047,1.312,.152);
}

function salon(b:Builder,lit:Builder,index:number,{wall,wood,detail}:Palette){
  const x=5.418,accent=houses[index].accent;
  for(const s of [-1,1]){
    for(let i=-1;i<=1;i++){
      soft(b,accent,[x+i*1.005,.934,s*1.944],1.012,.157,.872,.057);
      soft(b,detail,[x+i*1.005,1.268,s*2.163],1.004,.666,.203,.065,-s*.117);
    }
    for(const a of [-1,1]){
      soft(b,wood,[x+a*1.491,.891,s*1.93],.251,.531,.957,.061);
      soft(b,s===a ? ivory:accent,[x+a*.971,1.199,s*1.898],.488,.473,.247,.091,-s*.25,.19*a,.174*a);
    }
  }
  b.box(wood,[x,.161,0],3.602,.034,4.44);
  b.box(detail,[x,.182,0],3.47,.019,4.37);
  for(let i=-9;i<=9;i++)b.box(i%3 ? wall:gold,[x+i*.177,.195,0],.032,.014,3.944);
  for(const s of [-1,1]){
    turn(b,wood,[x+s*.584,.187,0],[[.271,0],[.261,.064],[.159,.097],[.158,.443],[.224,.517]],14);
    ring(b,gold,[x+s*.584,.529,0],.163,.012);
  }
  soft(b,gold,[x,.717,0],1.964,.071,1.123,.032);
  soft(b,wall,[x,.761,0],1.993,.054,1.139,.024);
  volumes(b,x-.456,.79,.141);
  flowers(b,x+.076,.79,-.161,.109,accent);
  for(const d of [-.313,.293]){
    turn(b,ivory,[x+.617,.788,d],[[0,0],[.161,.021],[.151,.034],[0,.03]],18);
    cup(b,x+.617,.821,d);
  }
  for(let i=0;i<3;i++){
    const y=2.69+i*.282,r=.427+.244*i;
    ring(b,gold,[x,y,0],r,.066);
    ring(lit,ivory,[x,y-.039,0],r,.048);
    for(let j=0;j<3;j++){
      const a=i*.67+j*Math.PI*2/3;
      b.box(gold,[x+r*Math.cos(a),(5.16+y)/2,r*Math.sin(a)],.013,5.16-y,.013);
    }
  }
  planter(b,6.491,3.84,.447,.14);
}

// A shared service bay fits even the shallowest towers. Deeper buildings
// move the entire group with the rear entrance rather than stretching it.
export function teaRoom(style:Palette,index:number){
  const group=new T.Group(),b=model(),lit=model();
  group.name="Lounge / "+houses[index].title;
  lanternPier(b,lit,-5.63,0,style);
  counter(b,lit,index,style);
  salon(b,lit,index,style);
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.54,side:T.DoubleSide});
  mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace("#include <color_fragment>",
      "#include <color_fragment>\n totalEmissiveRadiance+=.32*diffuseColor.rgb*vec3(1.,.8,.62);");
  };
  group.add(new T.Mesh(b.finish(),mat),new T.Mesh(lit.finish(),new T.MeshBasicMaterial({vertexColors:true})),sign(index));
  return group;
}
