import * as T from "three";
import {model} from "../harbor/model";
import {canvasMap} from "../../aircraft/geometry";
import {ring,turn,planter,flowers,soft,volumes} from "../highlands/interiors/decor";
import type {Garage} from "./sites";
import {charcoal,gold} from "./kit";
import {portico} from "./portico";
import {panorama} from "./arrival/panorama";
import {marquee} from "./arrival/marquee";
import {showcase} from "./arrival/showcase";
import {valetDesk} from "./arrival/podium";
import {landscape,luminaire} from "./salonArt";
import {lanternPier,liftCab,concierge,type Palette} from "./arrival/reception";
import type {Hotel} from "./hotels";

export function lobbyDecor(style:Palette,index:number,span:number,g:Garage|undefined,hotel?:Hotel,office?:string) {
  const group=new T.Group(),b=model(),lit=model();
  const {wall,wood,detail}=style;
  const letters=(title:string,x:number,y:number,z:number,width:number,height:number,rear=false)=>{
    const map=canvasMap(768,112,c=>{
      c.fillStyle=wood;c.fillRect(0,0,768,112);
      c.textAlign="center";c.font="bold 63px sans-serif";c.fillStyle="#ffe7b0";
      c.fillText(title,384,81,706);
    });
    const plate=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map}));
    plate.position.set(x,y,z);plate.rotation.y=rear ? 0:Math.PI;
    plate.name="Lettering";
    group.add(plate);
  };
  const name=(g?.name??hotel?.name??style.name).toUpperCase();
  if(office)liftCab(b,lit,style,letters,name,"S K Y   O F F I C E",office.toUpperCase());
  if(g)showcase(group,b,lit,g);
  else letters(name,0,4.738,-.194,5.68,.87);
  if(hotel){
    marquee(group,b,lit,hotel);
    valetDesk(group,b,lit,hotel);
    group.add(panorama(index));
    portico(b,lit,style,index);
  }
  // Twin pools of seating around a low table and a sculptural light.
  for(const s of [-1,1]){
    planter(b,s*3.14,1.257,.473,.141);
    planter(b,s*3.28,17.57,.447,.141);
    for(let i=-1;i<=1;i++){
      soft(b,detail,[-5.39+.978*i,.948,7.4+1.943*s],.961,.126,.691,.049);
      soft(b,wood,[-5.39+.98*i,1.278,7.4+2.121*s],.958,.68,.183,.087,-s*.132);
    }
    soft(b,index%2 ? wall:gold,[-5.39+s*1.139,1.256,7.4+s*1.935],.491,.503,.204,.082,-s*.157,0,s*.13);
    for(let i=0;i<11;i++) {
      const x=s*(2.42+.441*i);
      b.box(gold,[x,5.134,7.4],.026,.043,13.227);
    }
  }
  b.box(wood,[-5.39,.159,7.4],3.74,.032,4.12);
  b.box(wall,[-5.39,.178,7.4],3.49,.021,3.89);
  turn(b,wood,[-5.39,.184,7.4],[[.692,0],[.712,.166],[.477,.435],[.89,.486],[.89,.539],[0,.539]],24);
  ring(b,gold,[-5.39,.701,7.4],.89,.016);
  flowers(b,-5.71,.73,7.53,.141,detail);
  volumes(b,-5.017,.726,7.25);
  for(const x of [0,-5.39])luminaire(b,lit,index,x,7.4);
  landscape(group,b,lit,index,-span/2+.34,wood);
  lanternPier(b,lit,5.63,7.4,style);
  for(const s of [-1,1]) {
    b.box(charcoal,[5.17+s*.834,1.656,13.586],.06,.531,.081);
    b.box(charcoal,[5.17+s*.834,1.816,13.47],.689,.461,.08);
    b.box(gold,[5.17+s*.834,1.816,13.414],.175,.058,.031);
  }
  letters("C O N C I E R G E",5.11,.963,12.815,3.67,.49);
  flowers(b,6.845,1.407,13.361,.161,detail);
  concierge(b,lit,style);
  if(g || hotel)liftCab(b,lit,style,letters,name,hotel ? "P E N T H O U S E":"P A R K I N G",
    hotel ? hotel.suite.toUpperCase():"B1   /   B"+g!.levels);
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.59,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>",
      "#include <color_fragment>\n totalEmissiveRadiance+=.23*diffuseColor.rgb*vec3(1.,.75,.53);");
  };
  group.add(new T.Mesh(b.finish(),mat),new T.Mesh(lit.finish(),new T.MeshBasicMaterial({vertexColors:true})));
  return group;
}
