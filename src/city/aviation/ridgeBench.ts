import * as T from "three";
import {model} from "../harbor/model";
import type {Lighting} from "../lighting";
import {seeded,type obstacles,type Pose} from "../plan";
import type {Encounter} from "../sidewalks";
import type {Lamp} from "./bayLights";
import {surface} from "./bayPavement";
import {farmFinishes} from "./farmFinishes";
import {fieldRise,overlook} from "./farmGround";
import {sprays} from "./foliage";

const {x,z}=overlook;
// The field mesh sits 90 mm below the wheel and foot samples.
const grade=(u:number,v:number)=>fieldRise(u,v)-.09;
const y=grade(x,z);
const iron="#303a38",cedar="#945934",oak="#a87141",honey="#c18b54",brass="#c59c62";
const tray={x:x-.08,y:y+.69,z:z+1.024};

export function ridgeSeat(p:Pose):Encounter|undefined{
  if(p.x>x || x-p.x>1.94 || Math.abs(p.z-z)>1.26 || Math.abs(p.height-y-.09)>.19)return;
  const name="Orchard Farm";
  return {x,z,name,line:"Wheat ridge",action:"Sit on bench",reply:"",
    place:{name,stool:overlook,heading:0,pitch:-.045,picnic:true,cup:tray}};
}

// A level slatted seat on four independent feet. The split rails follow
// the slope. Leave the whole headland open between the bench and wheat.
export function ridgeBench(parent:T.Group,light:Lighting,solids:ReturnType<typeof obstacles>,
    leaves:T.Material,lamp:Lamp){
  const bench=model(),border=sprays(),random=seeded(6519);
  for(let i=0;i<6;i++){
    bench.box(i%3 ? oak:honey,[x+(i-2.5)*.092,y+.436,z],.085,.048,2.17);
    bench.box(i%3 ? honey:oak,[x+.226+i*.014,y+.535+i*.087,z],.052,.078,2.17);
  }
  solids.add(x+.038,z,.668,2.18,y+.994);
  for(const s of [-1,1]){
    const v=z+s*.856;
    for(const d of [-1,1]){
      const u=x+d*.203,base=grade(u,v)-.062;
      bench.box(iron,[u,(base+y+.38)/2,v],.088,y+.38-base,.094);
      bench.box("#95816b",[u,base+.07,v],.195,.14,.205);
    }
    bench.box(iron,[x,y+.375,v],.58,.075,.095);
    bench.span(iron,[x+.252,y+.326,v],[x+.376,y+.992,v],.085);
    bench.box(iron,[x-.188,y+.544,v],.047,.285,.05);
    bench.box(iron,[x+.043,y+.651,v],.556,.049,.06);
    for(let i=0;i<3;i++)
      bench.addOwned(new T.CylinderGeometry(.014,.014,.025,8).rotateZ(Math.PI/2),brass,
        [x+.2+i*.028,y+.535+i*.174,v]);
    const u=x+.29;
    for(let i=0;i<3;i++){
      const a=z+s*(1.39+2.48*i),base=grade(u,a),height=i===0 ? 1.16:.993;
      bench.box(cedar,[u,base+height/2-.082,a],.176,height+.164,.176);
      bench.box(iron,[u,base+height-.043,a],.191,.051,.191);
      if(i===0){
        // Frosted low lanterns share the farm's dusk switch and glow pass.
        bench.box(iron,[u,base+1.166,a],.273,.062,.273);
        bench.box("#ffd688",[u,base+1.301,a],.179,.212,.179);
        for(const dx of [-.092,.092])for(const dz of [-.092,.092])
          bench.box(iron,[u+dx,base+1.301,a+dz],.018,.215,.018);
        bench.box(iron,[u,base+1.423,a],.313,.042,.313);
        bench.addOwned(new T.ConeGeometry(.221,.115,4).rotateY(Math.PI/4),iron,[u,base+1.502,a]);
        lamp(-a,u-.095,base+1.301,"#ffda87",.53);
      }
      solids.add(u,a,.19,.19,base+(i===0 ? 1.56:height));
      if(i===0)continue;
      const prev=a-s*2.48;
      for(const h of [.367,.771]){
        bench.span(i===1 ? "#b39261":"#8d7048",[u,grade(u,prev)+h,prev],[u,base+h,a],.118);
        bench.box(brass,[u-.095,base+h,a],.021,.034,.034);
      }
      solids.add(u,(a+prev)/2,.137,2.48,Math.max(base,grade(u,prev))+.84);
    }
    for(let i=0;i<77;i++){
      const a=x+.44-random()*1.43,v=z+s*(1.46+random()*5.4);
      const bloom=i%3===0;
      border.tuft(bloom ? 5:4,a,grade(a,v)-.048,v,.68,.35+(bloom ? .3:0)+random()*.28,
        i*.64,bloom ? "#fff6db":"#eeeac0",2);
    }
  }
  bench.box(honey,[tray.x,tray.y-.021,tray.z],.482,.042,.402);
  const wood=surface(parent,bench);
  wood.name="Orchard Farm / ridge bench";
  farmFinishes(wood,light);
  const flowers=new T.Mesh(border.finish(),leaves);
  flowers.name="Orchard Farm / ridge wildflowers";
  parent.add(flowers);
  return (u:number,v:number)=>{
    const d=(x-u)**2+(z-v)**2;
    wood.visible=d<176**2;
    flowers.visible=d<86**2;
  };
}
