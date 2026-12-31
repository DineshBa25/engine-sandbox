import * as T from "three";
import type {Lighting} from "../lighting";
import type {Pose,obstacles} from "../plan";
import type {Encounter} from "../sidewalks";
import type {cityView} from "../visibility";
import {instances} from "../harbor/model";
import {tomato} from "../retail/tomato";
import {growers,tunnelCentres,tunnelRows} from "./farmGround";
import {covering,fittings,growerBoard,steelwork} from "./tunnelFrame";
import {station,trussHeight,trussReach,vines} from "./tomatoRows";
import {entrance} from "./growerLane";

export const houses=growers.flatMap(lot=>tunnelCentres.map((u,i)=>({
  x:lot.x+u,y:lot.level-.09,z:lot.z,number:i+1
})));

function pickingAisles(area:T.Group,light:Lighting,queue:(()=>void)[],view?:ReturnType<typeof cityView>){
  const finish=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.345});
  finish.onBeforeCompile=shader=>{
    shader.uniforms.dusk=light.lamps;
    shader.fragmentShader="uniform float dusk;\n"+shader.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.82,.62,.39)*dusk;
    `);
  };
  const hues=["#fff7f4","#ffcebf","#ffffa6","#ffc5cf","#ffefd9"];
  const colours=new Map<T.Matrix4,T.Color>();
  const rows=houses.map(house=>{
    const crop=[];
    for(const s of [-1,1])for(let i=1;i<72;i+=2){
      const x=house.x+s*(1.44-trussReach),y=house.y+trussHeight(i),z=house.z+station(i);
      const size=.87+.127*Math.cos(i*5+s);
      const tint=hues[(i+s+house.number)%hues.length];
      const m=new T.Matrix4().makeScale(size,size,size).setPosition(x,y,z);
      colours.set(m,new T.Color(tint));
      crop.push({x,y,z,m,tint,size,picked:false});
    }
    return {house,crop};
  });
  const mesh=instances(area,tomato(),colours.size,finish);
  mesh.name="Alder Valley / ripe tomatoes";
  if(view){
    const pass=view.batch(mesh,colours);
    const p=new T.Vector3(),atHouse=(eye:T.Vector3)=>p.distanceToSquared(eye)<44**2;
    const near=(eye:T.Vector3)=>p.distanceToSquared(eye)<16**2;
    queue.push(()=>{
      pass.candidates.length=0;
      for(const {house,crop} of rows){
        p.copy(house);
        if(!view.fromCamera(atHouse))continue;
        for(const f of crop){
          if(f.picked)continue;
          p.copy(f);
          if(view.fromCamera(near))pass.candidates.push(f.m);
        }
      }
      pass.draw(true);
    });
  }
  function refresh(){
    if(view)return;
    mesh.count=0;
    for(const {crop} of rows)for(const f of crop)if(!f.picked){
      mesh.setColorAt(mesh.count,colours.get(f.m)!);
      mesh.setMatrixAt(mesh.count++,f.m);
    }
    mesh.instanceMatrix.needsUpdate=true;
    mesh.instanceColor!.needsUpdate=true;
  }
  refresh();
  return (walker?:Pose):Encounter|undefined=>{
    if(!walker)return;
    const {x,z,height,heading}=walker;
    const row=rows.find(({house:h})=>Math.abs(h.x-x)<2.62 &&
      Math.abs(h.z-z)<28.15 && Math.abs(height-h.y)<.44);
    if(!row)return;
    const fx=-Math.cos(heading),fz=-Math.sin(heading);
    let best=Infinity,which=-1;
    row.crop.forEach(({x:u,z:v,picked},i)=>{
      if(picked)return;
      const dx=u-x,dz=v-z,d=dx*dx+dz*dz;
      if(d>1.68**2 || fx*dx+fz*dz<.47*Math.sqrt(d))return;
      const score=(dx*fz-dz*fx)**2+.13*d;
      if(score<best){best=score;which=i;}
    });
    if(which<0)return;
    const f=row.crop[which],name="Alder Valley";
    return {x:f.x,z:f.z,name,line:"House 0"+row.house.number+" · Vine ripe",
      action:"Pick tomato",reply:"Tomato in your basket.",
      fruit:{item:["Vine tomato","#ae3114","#ee381b","tomato",0],market:name,picked:{size:f.size,tint:f.tint}},
      pick(){
        if(f.picked)return false;
        f.picked=true;
        refresh();
        return true;
      }};
  };
}

export function* highTunnels(area:T.Group,solids:ReturnType<typeof obstacles>,
    light:Lighting,queue:(()=>void)[],view?:ReturnType<typeof cityView>){
  const poses=houses.map(({x,y,z})=>new T.Matrix4().makeTranslation(x,y,z));
  const signs=houses.flatMap(({x,y,z})=>[-1,1].map(s=>
    new T.Matrix4().makeRotationY(s>0 ? 0:Math.PI).setPosition(x,y+3.38,z+s*30.751)));
  for(const {x,y,z,s} of growers.map(entrance)){
    signs.push(new T.Matrix4().makeRotationY(s<0 ? 0:Math.PI).setPosition(x,y+1.72,z-s*.139));
  }
  function layer(name:string,geometry:T.BufferGeometry,material:T.Material,range:number,points=poses){
    const mesh=instances(area,geometry,points.length,material);
    mesh.name="Alder Valley / "+name;
    mesh.receiveShadow=true;
    if(!view){
      points.forEach((m,i)=>mesh.setMatrixAt(i,m));
      return;
    }
    const pass=view.batch(mesh);
    const p=new T.Vector3();
    const near=(eye:T.Vector3)=>p.distanceToSquared(eye)<range*range;
    queue.push(()=>{
      pass.candidates.length=0;
      for(const m of points){
        p.setFromMatrixPosition(m);
        if(view.fromCamera(near))pass.candidates.push(m);
      }
      pass.draw(true);
    });
  }
  for(const {x,y,z} of houses){
    for(const s of [-1,1]){
      solids.add(x+s*5.56,z,.14,61,y+1.58);
      for(const d of [-1,1])solids.add(x+s*3.44,z+d*30.59,4.31,.39,y+3.15);
    }
    solids.add(x,z,11.2,61,y+5.6,y+2.7);
    for(const row of tunnelRows)solids.add(x+row,z,.84,54,y+2.34);
  }
  const {geo,film}=covering(light);
  layer("Hoop houses",geo,film,2400);
  yield;
  layer("Ventilated frames",steelwork(),fittings(light),279);
  const sign=growerBoard();
  layer("Vine Tomatoes",sign.geo,sign.mat,112,signs);
  yield;
  const leaves=yield* vines(light);
  layer("Trellised plants",leaves.geometry,leaves.material,139);
  const pick=pickingAisles(area,light,queue,view);
  return (walker?:Pose)=>{
    sign.mat.emissiveIntensity=.14+light.lamps.value*.89;
    return pick(walker);
  };
}
