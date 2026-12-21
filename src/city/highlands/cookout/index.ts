import type {Point} from "../../plan";
import type {Encounter} from "../../sidewalks";
import type {House} from "../houseKit";
import type {Builder} from "../interiors/decor";
import {lodge} from "../route";
import {counter} from "./counter";
import {rotisserie} from "./rotisserie";
import {cookout,cookTime,grill,stools,table} from "./plan";

export function summerKitchen(h:House,b:Builder){
  const cook=cookout(),rotate=rotisserie(h,b),serve=counter(h);
  const height=h.root.position.y;
  const barbecue=h.action(grill.x,12.228,1.227,"Summer kitchen / barbecue","Open grill","Close grill",on=>{
    if(!on && cook.ready){
      cook.plate();
      serve(cook.course);
      return "Skewers and sweetcorn served at the three seats facing the lake.";
    }
    cook.heatGrill(on);
    serve(cook.course);
    return on ? "Skewers roasting. Wait for the green light or sit at the counter.":"Grill closed and off.";
  });
  function service(){
    if(cook.course!=="empty"){
      const main=cook.course==="skewers";
      return {line:main ? "Fire-roasted skewers / Sweetcorn":"Lemon tart / Blueberries",action:main ? "Serve tart":"Clear plates",
        use:()=>{
          cook.clear();
          serve(cook.course);
          return main ? "Lemon tart with berries and cream.":"Plates cleared.";
        }};
    }
    const line=cook.ready ? "Ready to plate":cook.heat ? "Roasting / "+Math.ceil(cookTime-cook.elapsed)+" s":"Sweetcorn and garden skewers";
    return {line,action:cook.heat ? barbecue.on:"Start grill",use:()=>barbecue.switch(!cook.heat)};
  }
  function seating(p:Point & {height?:number}):Encounter|undefined{
    if(p.height===undefined || Math.abs(p.height-height)>.26)return;
    const x=p.x-lodge.x,z=p.z-lodge.z;
    if(x<31.29 || x>32.384 || Math.abs(z-table.z)>1.979)return;
    const seat=stools.reduce((closest,a)=>Math.abs(a.z-z)<Math.abs(closest.z-z) ? a:closest);
    const stool={x:lodge.x+seat.x,z:lodge.z+seat.z},name="Supper terrace";
    const cup={x:lodge.x+table.x+.147,y:height+table.top+.02,z:stool.z-.345};
    return {...stool,name,line:service().line,action:"Sit for supper",reply:"",
      place:{name,stool,heading:Math.PI,pitch:-.311,minHorizontalFov:64,cup,service}};
  }
  let previous=0;
  function update(time:number){
    const dt=Math.max(0,Math.min(.15,time-previous));
    previous=time;
    cook.tick(dt);
    barbecue.on=cook.ready ? "Serve skewers":"Close grill";
    rotate(time,dt,cook.heat,cook.elapsed);
  }
  return {update,seating,get hot(){return cook.heat && !cook.ready;}};
}
