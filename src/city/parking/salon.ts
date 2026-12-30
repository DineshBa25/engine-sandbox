import * as T from "three";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
import {model} from "../harbor/model";
import {ring,turn,planter,flowers,soft,volumes} from "../highlands/interiors/decor";
import type {Garage} from "./sites";
import {charcoal,gold} from "./kit";
import {portico} from "./portico";
import {panorama} from "./arrival/panorama";
import {marquee} from "./arrival/marquee";
import {showcase} from "./arrival/showcase";
import {valetDesk} from "./arrival/podium";
import {landscape,luminaire,lobbyPrints,type LobbyPrints} from "./salonArt";
import {lanternPier,liftCab,concierge,type Palette} from "./arrival/reception";
import type {Hotel} from "./hotels";

export const lobbyStyles=[
  {name:"THE MERIDIAN",wall:"#dfc9ab",wood:"#724632",detail:"#a47750"},
  {name:"NORTHLINE",wall:"#90a39f",wood:"#20333b",detail:"#479585"},
  {name:"CASSIA",wall:"#dbc5bb",wood:"#6d3838",detail:"#c16b44"},
  {name:"ARIA",wall:"#bac9ce",wood:"#334050",detail:"#42768d"},
];

// A name belongs to the address. Keep the brass lettering, frame
// and room template shared while the entrance panel changes by lot.
export function entrancePlate(print:LobbyPrints,title:string,wood:string) {
  const map=print("address/"+wood+"/"+title,512,80,c=>{
    c.fillStyle=wood;c.fillRect(0,0,512,80);
    c.textAlign="center";c.font="bold 45px sans-serif";c.fillStyle="#ffe7b0";
    c.fillText(title.toUpperCase(),256,56,478);
  });
  map.name=title;
  return new T.MeshBasicMaterial({map});
}

// A template is shared only after its signs, furnishings and both merged
// meshes are ready. Stop between groups during the first build of a style.
export function* buildLobbyDecor(style:Palette,index:number,span:number,g:Garage|undefined,hotel?:Hotel,office?:string,print=lobbyPrints().print) {
  const group=new T.Group(),b=model(),lit=model();
  const {wall,wood,detail}=style;
  const letters=(title:string,x:number,y:number,z:number,width:number,height:number,rear=false)=>{
    const map=print("letters/"+wood+"/"+title,768,112,c=>{
      c.fillStyle=wood;c.fillRect(0,0,768,112);
      c.textAlign="center";c.font="bold 63px sans-serif";c.fillStyle="#ffe7b0";
      c.fillText(title,384,81,706);
    });
    const plate=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map}));
    plate.position.set(x,y,z);plate.rotation.y=rear ? 0:Math.PI;
    plate.name="Lettering";
    group.add(plate);
    return plate;
  };
  const name=(g?.name??hotel?.name??style.name).toUpperCase();
  if(office)liftCab(b,lit,style,letters,name,"S K Y   O F F I C E",office.toUpperCase());
  if(g)showcase(group,b,lit,g,print);
  else letters(name,0,4.738,-.194,5.68,.87).userData.entrance=true;
  if(hotel){
    marquee(group,b,lit,hotel,print);
    yield;
    valetDesk(group,b,lit,hotel,print);
    yield;
    group.add(panorama(index,print));
    yield;
    portico(b,lit,style,index);
  }
  yield;
  const seat=new RoundedBoxGeometry(.961,.126,.691,1,.049);
  const back=new RoundedBoxGeometry(.958,.68,.183,1,.087);
  // Twin pools of seating around a low table and a sculptural light.
  for(const s of [-1,1]){
    planter(b,s*3.14,1.257,.473,.141);
    planter(b,s*3.28,17.57,.447,.141);
    const tilt=new T.Quaternion().setFromEuler(new T.Euler(-s*.132,0,0));
    for(let i=-1;i<=1;i++){
      b.add(seat,detail,[-5.39+.978*i,.948,7.4+1.943*s]);
      b.add(back,wood,[-5.39+.98*i,1.278,7.4+2.121*s],tilt);
    }
    soft(b,index%2 ? wall:gold,[-5.39+s*1.139,1.256,7.4+s*1.935],.491,.503,.204,.082,-s*.157,0,s*.13);
    for(let i=0;i<11;i++) {
      const x=s*(2.42+.441*i);
      b.box(gold,[x,5.134,7.4],.026,.043,13.227);
    }
    yield;
  }
  b.box(wood,[-5.39,.159,7.4],3.74,.032,4.12);
  b.box(wall,[-5.39,.178,7.4],3.49,.021,3.89);
  turn(b,wood,[-5.39,.184,7.4],[[.692,0],[.712,.166],[.477,.435],[.89,.486],[.89,.539],[0,.539]],24);
  ring(b,gold,[-5.39,.701,7.4],.89,.016);
  flowers(b,-5.71,.73,7.53,.141,detail);
  volumes(b,-5.017,.726,7.25);
  yield;
  for(const x of [0,-5.39])luminaire(b,lit,index,x,7.4);
  yield;
  landscape(group,b,lit,index,-span/2+.34,wood,print);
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
  yield;
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.59,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>",
      "#include <color_fragment>\n totalEmissiveRadiance+=.23*diffuseColor.rgb*vec3(1.,.75,.53);");
  };
  group.add(new T.Mesh(b.finish(),mat),new T.Mesh(lit.finish(),new T.MeshBasicMaterial({vertexColors:true})));
  return group;
}
