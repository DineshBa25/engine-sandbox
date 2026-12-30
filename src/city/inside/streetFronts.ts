import * as T from "three";
import type {City} from "../scenery";
import {pierJunctions} from "../junctions";
import {halfRoad} from "../plan";
import {curbHeight,pathTop} from "../paving";
import type {Address} from "./addresses";
import {layout} from "./layout";
import {windowRoom} from "./render";
import {windowJamb as jamb} from "./showcase";
import type {Entrance} from "../architecture/homeAccess";
import {shopGlass} from "../weather/shopGlass";
import type {LobbyRoof} from "../weather/rain";
import {lettering} from "./streetLettering";
import {model} from "../harbor/model";
import {planter} from "../highlands/interiors/decor";

export const storey=3.65;
export function onPromenade(x:number,curb:number){
  const [union,library]=pierJunctions;
  return curb===union.z+halfRoad && x>union.x && x<library.x;
}

// Continue the city sidewalk up to a level landing. Use the same plane
// for rendering and foot contact, with a 6 mm sill into the room.
function approach(city:City,x:number,z:number,stone:string){
  const width=3.64,landing=1.56,run=2.35;
  const grade=(pathTop-curbHeight)/run;
  const mid=z-landing-run/2,top=(pathTop+curbHeight)/2;
  const angle=-Math.atan(grade);
  const rotation=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),angle);
  city.part("box",stone,x,top-.046*Math.cos(angle),mid-.046*Math.sin(angle),
    width,.092,Math.hypot(run,pathTop-curbHeight),true,rotation);
  city.pavingTops.add(x,mid,width,run,top,0,grade);
  city.box(stone,x,pathTop/2,z-landing/2,width,pathTop,landing,true);
  city.pavingTops.add(x,z-landing/2,width,landing,pathTop);
}

// The two glass leaves, brass rails and stiles all follow the very same
// safety-beam controller as the walkable doorway.
function sliders(city:City,e:Entrance,panes:T.Matrix4[],metal:string){
  const m=new T.Matrix4();
  for(const s of [-1,1]){
    const u=.49*s;
    function rail(color:string,dx:number,y:number,w:number,h:number){
      const x=e.x+u+s*dx,z=e.z-.091;
      city.part("box",color,x,y,z,w,h,.077,true,undefined,set=>e.draw.push(t=>{
        set(m.makeScale(w,h,.077).setPosition(x+s*t,y,z));
      }));
    }
    for(const side of [-1,1])rail("#273635",.461*side,1.405,.058,2.49);
    for(const y of [.237,2.573])rail(metal,0,y,.93,.13);
    rail(metal,0,1.171,.93,.051);
    const leaf=panes.length;
    const slide=(t:number)=>{
      // The view batch detects changes by matrix identity. Only a moving
      // door publishes new transforms, even if several steps precede a draw.
      panes[leaf]=new T.Matrix4().makeScale(.96,2.41,1).setPosition(e.x+u+s*t,1.403,e.z-.091);
    };
    slide(0);
    e.draw.push(slide);
  }
}

export function streetFronts(city:City,roofs:LobbyRoof[]){
  const plane=new T.PlaneGeometry();
  const glass=shopGlass(new T.MeshPhysicalMaterial({
    transparent:true,opacity:.17,depthWrite:false,side:T.DoubleSide,
    roughness:.16,color:"#bce1e4",metalness:.16,
  }),city.front);
  glass.forceSinglePass=true;
  const garden=model();
  planter(garden,0,0,.302,0);
  const pot=garden.finish();
  const leaves=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:"#151e11"});
  // Harbor Drive has eight panes, Crown Avenue has four. Their 185 m
  // viewing radii are disjoint, so one batch holds either street.
  const glassDoors=new T.InstancedMesh(plane,glass,8);
  glassDoors.name="Street entrance glazing";
  const glazing=city.view.batch(glassDoors);
  city.world.add(glassDoors);
  const pots=new T.InstancedMesh(pot,leaves,4);
  pots.name="Harbor Drive entrance planters";
  pots.count=0;
  city.world.add(pots);
  const windows:((x:number,z:number,y:number)=>void)[]=[];

  function add(a:Address,wall:string){
    const floor=a.levels[0],{width,depth}=floor;
    const hotel=floor.use==="hotel",market=floor.use==="produce";
    const {x}=a,face=a.z-depth/2;
    floor.frontage={liftX:-3.45,occupied:false};
    a.entrance=city.homes.opening(x,face,-1,false);
    const l=layout(a,0),half=width/2,margin=half-l.w;
    const ink=market ? a.accent:hotel ? "#122c41":"#10514a",stone=hotel ? "#e3c799":"#ab6042";
    const bone=hotel ? "#ffe5bc":"#f0d9af",metal=hotel ? "#d4a056":"#c3854d";
    const reach=market ? 1.88:hotel ? 2.67:2.27,span=market ? 9.32:hotel ? 7.68:6.54;
    const signs=lettering(a,ink,reach,span);
    signs.position.set(x,0,face);
    const preview=windowRoom(a,l);
    const panes:T.Matrix4[]=[];
    city.world.add(preview.room,signs);
    windows.push((u,v,y)=>{
      const d2=(x-u)**2+(face-v)**2+y*y;
      const inFront=v<=face+1.5;
      signs.visible=d2<185**2 && (!market || inFront);
      if(d2<185**2)glazing.candidates.push(...panes);
      if(!market)pots.visible ||= d2<86**2;
      preview.update(d2<86**2 && (!market || inFront));
    });
    roofs.push({
      roof:new T.Vector4(x,a.z,half,depth/2),
      canopy:new T.Vector4(x,face-reach/2,span/2,reach/2),
    });
    const box=(color:string,u:number,y:number,z:number,w:number,h:number,d:number,detail=true)=>
      city.box(color,x+u,y,face+z,w,h,d,detail);
    const lamp=(u:number,y:number,z:number,w:number,h:number,d:number)=>
      city.part("light","#ffdfaa",x+u,y,face+z,w,h,d,true);
    // Return the upper facade around the two corners and the rear. Do
    // not fill the room or the lift pocket with a full-width wall.
    for(const s of [-1,1]){
      city.part("wallReturn",wall,x+s*(half-margin/2),storey/2,a.z,margin,storey,depth);
    }
    city.part("wallReturn",wall,x,storey/2,face+depth-margin/2,l.w*2,storey,margin);
    box(ink,0,3.613,depth/2,width,.074,depth,false);
    box("#5c4331",0,.042,depth/2,l.w*2,.084,depth,false);
    box(bone,0,.12,margin/2,2.04,.08,margin);
    box(ink,0,3.312,margin/2,market ? 2*jamb:width+.04,.59,margin+.18,false);
    box(metal,0,3.591,-.171,width+.23,.113,.52);
    box(bone,0,3.017,-.075,width+.08,.081,.312);
    box(ink,0,2.817,margin/2,2.03,.389,margin+.18);
    box(metal,0,2.64,-.141,2.21,.078,.136);
    const end=l.w-.24,bay=(end-jamb)/3;
    for(const s of [-1,1]){
      // Deep central piers conceal the sliding tracks from the street.
      const u=s*(1+jamb)/2;
      // Leave the cabin reveal clear behind the lift doors. The shelf
      // of stone facing the sidewalk is continuous across the pocket.
      const lift=-floor.frontage.liftX,pocket=.38;
      if(s>0){
        box(stone,u,1.504,(margin-pocket)/2,jamb-1,3.008,margin-pocket,false);
        for(const [a,b] of [[1,lift-1],[lift+1,jamb]]){
          box(stone,(a+b)/2,1.504,margin-pocket/2,b-a,3.008,pocket,false);
        }
      }else box(stone,u,1.504,margin/2,jamb-1,3.008,margin,false);
      box(ink,u,.317,0,jamb-1,.476,.164);
      box(metal,u,.566,-.103,jamb-1,.051,.066);
      box(metal,s*3.41,1.81,-.05,s>0 ? 1.72:1.16,s>0 ? .69:.89,.141);
      if(!market){
        const px=x+s*3.41,pz=face-.81;
        pots.setMatrixAt(pots.count++,new T.Matrix4().makeRotationY(s).setPosition(px,curbHeight,pz));
        city.solids.add(px,pz,.59,.59,.611);
      }
      // Reserve the inner jambs for the two leaves when fully open.
      for(const i of [2.263,4.537]){
        box(ink,i*s,1.683,-.065,.136,2.65,.169);
        lamp(i*s,1.874,-.172,.071,1.541,.081);
        for(const y of [1.07,2.674])box(metal,i*s,y,-.146,.196,.118,.188);
      }
      if(market){
        // Seal the jamb against the first display. The upper half of
        // the windows stays open to the produce hall behind the stock.
        box(ink,s*jamb,1.685,-.151,.139,2.713,.42);
        continue;
      }
      const centre=s*(jamb+end)/2;
      box(stone,centre,.26,margin/2,end-jamb,.52,margin+.031,false);
      box(bone,centre,.517,margin/2,end-jamb,.123,margin+.28);
      box(ink,centre,.205,-.05,end-jamb,.168,.112);
      panes.push(new T.Matrix4().makeScale(end-jamb,2.435,1)
        .setPosition(x+centre,1.786,face+.152));
      for(const y of [.612,2.524,2.951])box(ink,centre,y,.132,end-jamb,.083,.161);
      for(let i=0;i<=3;i++){
        const edge=s*(jamb+i*bay);
        box(stone,edge,1.765,margin/2,.433,2.54,margin+.198,false);
        box(metal,edge,1.746,-.104,.156,2.49,.045);
        if(i===3)break;
        const mid=edge+s*bay/2;
        box(ink,mid,1.771,.131,.083,2.364,.134);
        for(const t of [-1,1])box(ink,mid+t*bay*.25,2.735,.131,.062,.414,.112);
        lamp(mid,2.909,.238,bay-.51,.046,.093);
        box(ink,mid,.697,.222,bay-.424,.219,.09);
      }
      city.shade.pool(x+centre,face-.56,6.13,true,.36);
    }
    // Projecting marquee. The fascia also reads along both travel lanes.
    box(ink,0,3.17,-reach/2,span,.583,reach,false);
    for(const y of [2.891,3.449])box(metal,0,y,-reach/2,span+.076,.055,reach+.076);
    box(bone,0,2.853,-reach/2,span-.33,.048,reach-.33);
    for(const s of [-1,1]){
      box(ink,s*(span/2-.38),2.799,-reach/2,.257,.087,reach-.32);
      lamp(s*(span/2-.38),2.744,-reach/2,.127,.038,reach-.467);
    }
    if(hotel){
      for(const t of [.29,.55])box(ink,0,2.814,-reach+t,span-.86,.055,.152);
      for(let j=-11;j<=11;j++)lamp(j*.284,2.763,-reach+.29,.086,.058,.086);
    }else{
      for(let j=-9;j<=9;j++)box("#905335",j*.283,2.79,-reach/2,.114,.114,reach-.336);
      lamp(0,2.707,-reach+.349,4.93,.063,.103);
    }
    approach(city,x,face,hotel ? "#c2ad93":"#b6ada1");
    sliders(city,a.entrance,panes,metal);
  }
  return {add,update(x:number,z:number,y:number){
    glazing.candidates.length=0;
    pots.visible=false;
    for(const draw of windows)draw(x,z,y);
    glazing.draw(true);
  }};
}
