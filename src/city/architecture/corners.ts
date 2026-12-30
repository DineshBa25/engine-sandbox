import * as T from "three";
import type { City } from "../scenery";
import type { Point } from "../plan";
import type { Shop } from "../market";
import { identity } from "../retail/identity";
import { libraryFront,librarySigns } from "../retail/library";
import type { shopWindows } from "../retail/displays";
import { model } from "../harbor/model";
import { trail } from "./trail";
import { print } from "./paint";

const iron="#24343b",stone="#edcd9e",zinc="#778488",golden="#f6ac45";
const steps=3.65;

function landing() {
  const {box,span,finish}=model();
  box(iron,[0,0,.71],4.74,.095,1.52);
  for(const d of [-1,1]) {
    span(iron,[d*1.99,-.87,0],[d*1.99,0,1.31],.077);
    box(iron,[d*2.33,.99,.72],.071,.078,1.47);
    for(let i=0;i<6;i++) box(iron,[d*2.33,.48,.24*i],.036,1,.036);
  }
  for(let i=-10;i<=10;i++) box(iron,[.233*i,.48,1.44],.032,1,.032);
  box(iron,[0,.99,1.44],4.74,.075,.072);
  for(const y of [.12,.68]) box(iron,[1.42,y,1.56],.88,.048,.33);
  for(const x of [1.067,1.773]) box(iron,[x,steps/2,1.748],.071,steps,.069);
  for(let i=0;i<12;i++) box(zinc,[1.42,(i+.5)*steps/12,1.748],.731,.05,.066);
  return finish();
}

function wallFrame(city:City,shop:Shop,dir:number) {
  const {side,z,kind}=shop;
  const x=shop.x+dir*shop.length/2;
  // u increases toward the loading alley. d points out of the wall.
  const at=(u:number,d=0)=>[x+dir*d,z-side*u] as const;
  const panel=(color:string,u:number,y:number,d:number,w:number,h:number,b:number)=>{
    const [px,pz]=at(u,d);
    city.box(color,px,y,pz,b,h,w,true);
  };
  const glow=(u:number,y:number,d:number,w:number)=>{
    const [px,pz]=at(u,d);
    city.part("light","#ffe3ad",px,y,pz,.082,.054,w,true);
  };
  const {ink,stripe}=identity(shop);
  function shopfront(windows:ReturnType<typeof shopWindows>,start:number,n:number,span:number) {
    const run=n*span,mid=start+run/2;
    panel("#1d3849",mid,1.64,.04,run,3.13,.1);
    panel(ink,mid,.234,.312,run,.46,.644);
    panel(ink,mid,3.281,.35,run,.61,.74);
    panel(stone,mid,.431,.397,run,.068,.685);
    for(let i=0;i<=n;i++) {
      const u=start+i*span;
      panel(iron,u,1.684,.35,.135,2.71,.688);
      if(i===n) break;
      const [px,pz]=at(u+span/2,.557);
      // Keep the merchant's regular stock between the seasonal bays.
      const special=kind===2 && libraryFront(shop) && i%2===0;
      windows.place(px,pz,dir,span-.13,special ? dir===1 ? "flowers":"juice":kind,i,true);
      panel(iron,u+span/2,2.326,.684,span,.065,.069);
      panel(ink,u+span/2,1.739,.684,.051,2.51,.068);
      glow(u+span/2,2.938,.78,span-.14);
    }
    panel(ink,mid,3.25,.865,run+.15,.159,1.8);
    if(stripe) {
      for(let i=0;i<run/.62-1;i+=2) panel(stone,start+(i+.5)*.62,3.18,1.773,.62,.291,.078);
    }
    panel(ink,mid,3.18,1.713,run+.13,.306,.085);
    panel("#d9a85d",mid,3.022,1.751,run+.16,.047,.04);
    const [px,pz]=at(mid,.344);
    city.solids.add(px,pz,.663,run,3.55);
    city.shade.pool(px,pz,5,false,.64);
  }
  function shutter(u:number,w:number) {
    const steel=kind%2 ? "#758489":"#4f636a";
    panel(iron,u,1.61,.083,w+.36,3.21,.2);
    panel(steel,u,1.542,.176,w,2.871,.074);
    for(let i=0;i<11;i++) panel("#354752",u,.396+.243*i,.217,w,.033,.029);
    for(const s of [-1,1]) {
      panel(iron,u+s*w*.24,2.22,.24,w*.39,.368,.049);
      panel("#809eaf",u+s*w*.24,2.22,.271,w*.35,.284,.029);
      panel(golden,u+s*(w*.5+.109),.57,.202,.121,.806,.071);
    }
    panel(zinc,u,3.17,.215,w+.45,.32,.486);
    glow(u,2.999,.398,1.24);
  }
  function service(u:number) {
    panel(iron,u,1.372,.109,1.52,2.58,.242);
    panel(ink,u,1.34,.224,1.317,2.4,.08);
    panel("#d5c8a8",u,.4,.278,1.233,.296,.039);
    panel(zinc,u+.389,1.24,.308,.363,.067,.086);
    panel("#a4c4cf",u,1.934,.267,.522,.723,.043);
    panel(iron,u,2.775,.496,2.31,.129,1.044);
    glow(u,2.69,.895,.86);
    for(const v of [-1.69,-1.309]) {
      panel(zinc,u+v,1.803,.076,.05,3.429,.064);
      panel("#506063",u+v,1.444,.102,.296,.559,.19);
      panel("#acc1bb",u+v,1.504,.213,.167,.151,.034);
    }
  }
  return {shopfront,service,shutter,panel,at,glow};
}

export function* buildSideStreets(city:City,windows:ReturnType<typeof shopWindows>) {
  const art:T.Mesh[]=[];
  const signs=librarySigns(city);
  if(signs)art.push(signs);
  const prints=new Map<number,T.MeshLambertMaterial>();
  const surface=new T.PlaneGeometry(7.92,2.97);
  const ladders:T.Matrix4[]=[];
  function paint(index:number,x:number,z:number,dir:number) {
    if(!prints.has(index)) {
      const material=new T.MeshLambertMaterial({map:print(index)});
      city.floodlight(material,.79);
      prints.set(index,material);
    }
    const panel=new T.Mesh(surface,prints.get(index));
    panel.position.set(x,1.856,z);
    panel.rotation.y=dir*Math.PI/2;
    panel.name=trail[index].name;
    panel.receiveShadow=true;
    art.push(panel);
    city.world.add(panel);
    city.shade.pool(x+dir*1.17,z,5.31,false,.97);
  }

  for(const shop of city.storefronts) for(const dir of [-1,1]) {
    const {shopfront,at,shutter,panel,service,glow}=wallFrame(city,shop,dir);
    const {width,height}=shop;
    const {ink,branch}=identity(shop);
    const alongStreet=dir===shop.end;
    const trim=branch%2 ? stone:zinc;
    panel(trim,width/2,3.627,.087,width,.26,.36);
    panel(iron,width/2,.212,.071,width,.24,.18);
    for(const u of [.53,width-.34]) panel(trim,u,1.87,.068,.44,3.52,.29);
    const [pipe,pz]=at(width-.94,.152);
    city.part("column",zinc,pipe,height/2,pz,.201,height,.201,true);
    for(let y=1.84;y<height;y+=steps*2) panel(iron,width-.94,y,.16,.26,.096,.29);

    if(alongStreet) {
      shopfront(windows,.82,2,4.06);
      const mural=shop.x===-451 ? trail.find(t=>t.front===shop.z):undefined;
      if(mural) {
        panel(iron,15.6,1.856,.044,8.17,3.124,.115);
        paint(mural.index,...at(15.6,.113),dir);
        for(const u of [13.48,17.72]) {
          panel(iron,u,3.503,.51,1.35,.107,.967);
          glow(u,3.431,.923,1.25);
        }
      } else if(branch%2) shopfront(windows,10.33,3,3.58);
      else shutter(15.53,6.12);
      service(24.73);
      for(const u of [9.52,21.67]) panel(trim,u,1.907,.103,.437,3.41,.32);
      panel(ink,4.83,3.812,.158,8.58,.112,.49);
    } else {
      service(4.253); shutter(11.88,4.61);
      for(let j=0;j<3;j++) {
        const u=18.13+j*3.13;
        panel(iron,u,2.386,.069,2.886,1.406,.148);
        for(let i=-1;i<=1;i++) panel("#526d77",u+i*.928,2.386,.141,.84,1.24,.039);
        panel(trim,u,1.67,.138,3.044,.154,.308);
      }
    }
    const [x,z]=at(24);
    if(height<32 && (!alongStreet || branch%2)) {
      for(let h=steps;h+steps<=height+.001;h+=steps)
        ladders.push(new T.Matrix4().makeRotationY(dir*Math.PI/2).setPosition(x,h,z));
    }
    yield;
  }
  const rails=new T.InstancedMesh(landing(),new T.MeshStandardMaterial({vertexColors:true}),ladders.length);
  rails.name="Escape ladders";
  rails.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const batch=city.view.batch(rails);
  city.world.add(rails);
  const last=new T.Vector3(Infinity,Infinity,Infinity);
  return ({x,z,height=0}:Point & {height?:number})=>{
    const refresh=Math.abs(x-last.x)+Math.abs(z-last.z)+Math.abs(height-last.y)>=10;
    if(refresh) {
      last.set(x,height,z);
      for(const m of art) m.visible=last.distanceToSquared(m.position)<192**2;
      batch.candidates.length=0;
      for(const m of ladders) {
        const a=m.elements;
        if((a[12]-x)**2+(a[14]-z)**2+(a[13]-height)**2<201**2) batch.candidates.push(m);
      }
    }
    batch.draw(refresh);
  };
}
