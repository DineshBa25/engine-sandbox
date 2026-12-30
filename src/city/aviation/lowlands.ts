import * as T from "three";
import {buildCanvasMap,mesh,paint} from "../../aircraft/geometry";
import {CityLayer} from "../cityLayer";
import type {Lighting} from "../lighting";
import {harbor,seeded,type obstacles} from "../plan";
import {model} from "../harbor/model";
import {lenses} from "./bayLights";
import {surface} from "./bayPavement";
import {groundGrain} from "./airfieldGrass";
import {steadings} from "./steadings";
import {bottomland,roads,channelX,valleyFloor,crossings,footway} from "./farmGround";
export {bottomland,channelX} from "./farmGround";

type P=[number,number];
type Brush=CanvasRenderingContext2D;
type Solids=ReturnType<typeof obstacles>;
const [north,south,,west]=bottomland;
const width=south-north,depth=west-harbor;
const crops=["#76864c","#8c9a61","#a29b68","#91a16d","#788853","#948453","#797d4e",
  "#a79464","#73825a","#938760","#8e8856","#597646","#84704c","#b3a977","#607948"];
const at=(a:P,b:P,t:number):P=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const scale=1536/width;
function line(c:Brush,path:P[],color:string,w:number){
  c.beginPath();c.moveTo(...path[0]);
  for(let i=1;i<path.length;i++)c.lineTo(...path[i]);
  c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function strip(c:Brush,path:P[],color:string){
  c.beginPath();c.moveTo(...path[0]);
  for(let i=1;i<path.length;i++)c.lineTo(...path[i]);
  c.closePath();c.fillStyle=color;c.fill();
}

// Aerial texture in the same metre grid as the farm buildings, roads and
// shelterbelts. The canal cuts across the property lines to the tide gate.
const orchard=(x:number,z:number)=>(x<1840 && z>200) || (x>2800 && z< -588);
function field(c:Brush,a:P,b:P,d:P,e:P,rng:()=>number){
  const [x,z]=at(a,d,.5);
  const fruit=orchard(x,z) && rng()<.55;
  strip(c,[a,b,d,e],fruit ? "#61763d":crops[Math.floor(rng()*crops.length)]);
  const rows=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(fruit ? 7:4+rng()*3));
  const grain=rng()<.5 ? "#253c24":"#fff1b2";
  // Wheel paths, lighter crop rows and uncut headlands.
  for(let i=1;i<rows;i++){
    const p=at(a,b,i/rows),q=at(e,d,i/rows);
    line(c,[at(p,q,.03),at(p,q,.97)],fruit ? "#223f29ba":grain+(rng()<.87 ? "19":"29"),fruit ? 3.7:1.8);
    if(!fruit && i%6===2){
      line(c,[at(p,q,.04),at(p,q,.96)],"#4938203d",1.6);
      const r=at(a,b,(i+.48)/rows),s=at(e,d,(i+.48)/rows);
      line(c,[at(r,s,.04),at(r,s,.96)],"#4938203d",1.6);
    }
  }
  line(c,[a,b,d,e,a],rng()<.65 ? "#586536bd":"#ad9a6aa9",3);
}

export function* buildLowlands(root:T.Group,light:Lighting,solids:Solids){
  const area=new CityLayer(),b=model(),rand=seeded(360538);
  area.name="South Inlet / tide farms";
  const {lamp,finish}=lenses(area,light,0);
  const xs=[north,905,1080,1355,1575,1810,2070,2240,2530,2680,2870,3115,3340,3530,south];
  const zs=[harbor,-1310,-1100,-956,-727,-540,-351,-184,86,275,450,603,west];
  const grid=zs.map((z,j)=>xs.map((x,i):P=>[
    i===0 || i===xs.length-1 ? x:x+74*(rand()-.5)+44*Math.sin(z/270+x/350),
    j===0 || j===zs.length-1 ? z:z+74*(rand()-.5)+32*Math.sin(x/309+z/185)
  ]));
  function* paintValley(c:Brush){
    c.scale(scale,1152/depth);c.translate(-north,-harbor);
    c.fillStyle="#75854c";c.fillRect(north,harbor,width,depth);
    for(let j=1;j<grid.length;j++){
      for(let i=1;i<xs.length;i++){
        const a=grid[j-1][i-1],b=grid[j-1][i],d=grid[j][i],e=grid[j][i-1];
        const [p,q,r,s]=rand()<.58 ? [a,b,d,e]:[b,d,e,a];
        const cut=rand()<.39 ? [.31+rand()*.35,1]:[1];
        let prev=0;
        for(const t of cut){
          field(c,at(p,q,prev),at(p,q,t),at(s,r,t),at(s,r,prev),rand);
          prev=t;
        }
      }
      yield;
    }
    // Windbreaks, levees and drainage. Lay down the grass and dirt under
    // the crowns before stamping the gravel tracks and crossing decks.
    const farm=steadings(b,c,solids,lamp);
    for(let j=1;j<grid.length;j++){
      for(let i=1;i<xs.length;i++){
        const a=grid[j-1][i],d=grid[j][i];
        if(i<xs.length-1 && rand()<.51){
          line(c,[a,d],"#475d34",8.4);
          const gap=rand()<.8 ? 10:19,n=Math.ceil(Math.hypot(a[0]-d[0],a[1]-d[1])/gap);
          for(let k=1;k<n;k++){
            const [x,z]=at(a,d,k/n);
            if(rand()<.17 || Math.abs(x-channelX(z))<19 || roads.some(road=>Math.abs(z-road(x))<16) ||
              Math.abs(x-995)<18 || Math.abs(x-3400)<18)continue;
            if(x<south-10 && farm.clear(x,z))farm.tree(x+6*rand()-3,z+5*rand()-2,5+rand()*9);
          }
        }
      }
      yield;
    }
    // Follow the parcel corners back to the canal. Short side
    // ditches meet each collector at the same corner as its last field.
    c.lineJoin="round";c.lineCap="round";
    for(const [row,col] of [[1,3],[3,12],[4,2],[5,10],[7,3],[8,12],[9,5],[11,11]]){
      const [x,z]=grid[row][col],dir=x<channelX(z) ? 1:-1;
      const path:P[]=[grid[row-1][col]];
      for(let i=col;i>=0 && i<xs.length;i+=dir){
        const p=grid[row][i];
        if((p[0]-channelX(p[1]))*dir<=0){
          // End exactly on the water even on a sloping property line.
          const last=path[path.length-1];
          let t=.5;
          for(let n=0;n<8;n++){
            const [u,v]=at(last,p,t);
            t+=((u-channelX(v))*dir>0 ? -1:1)*.25/2**n;
          }
          path.push(at(last,p,t));
          break;
        }
        path.push(p);
      }
      line(c,path,"#536735",11);
      line(c,path,"#3b5c50",5);
    }
    // A service track connects the tide gate to an inland settling pond.
    const canal=Array.from({length:161},(_,i):P=>{
      const z=harbor+(depth-70)*i/160;
      return [channelX(z),z];
    });
    const [head,top]=canal[canal.length-1];
    const basin:P[]=[[head,top],[head+32,top-7],[head+97,top+13],[head+120,top+8]];
    line(c,basin,"#667d46",86);
    line(c,basin,"#344933",60);
    line(c,basin,"#3b6768",52);
    line(c,canal,"#47643a",56);
    line(c,canal,"#7e8e55",38);
    line(c,canal,"#344933",27);
    line(c,canal,"#3b6768",20);
    line(c,canal.map(([x,z])=>[x-22,z]),"#baab87",5);
    for(const [x,z] of canal){
      for(const sign of [-1,1]){
        if(z<harbor+58 || z>top-46 || roads.some(road=>Math.abs(z-road(x))<36))continue;
        const bank=x+sign*(sign<0 ? 30:19);
        if(rand()<.75)farm.tree(bank+rand()*6,z,5+rand()*10);
        if(rand()<.57)farm.tree(bank+sign*9,z+4,6+rand()*7);
      }
    }
    yield;
    // Keep the same road width and centreline as the village approach
    // at x=3760. The two cross lanes close the agricultural loop.
    function lane(path:P[],main:boolean){
      line(c,path,"#78814b",main ? 18:13);
      line(c,path,"#b09b76",main ? 13:9);
      line(c,path,main ? "#716f69":"#948369",main ? 11:6);
      if(main)line(c,path,"#d2be88",.45);
    }
    lane(Array.from({length:45},(_,i):P=>[775+i*5,footway(775+i*5)]),false);
    for(const x of [995,3400])lane([[x,roads[0](x)],[x,roads[2](x)]],false);
    for(const [i,road] of roads.entries()){
      const end=i===1 ? south:3400;
      const route=Array.from({length:111},(_,j):P=>{
        const x=995+(end-995)*j/110;
        return [x,road(x)];
      });
      lane(route,i===1);
      // The two curves intersect at the bridge deck's centre.
      const {x,z,angle}=crossings[i];
      farm.bridge(x,z,angle);
    }
    farm.pump(channelX(harbor+18),harbor+18);
    yield;
    yield* farm.yards();
    farm.path(area);
    farm.windbreaks(area);
    // Break the large constant-colour regions up without a per-pixel
    // shader or an additional texture on ordinary city streets.
    for(let i=0;i<9600;i++){
      if(i%800===0)yield;
      c.fillStyle=rand()<.5 ? "#e7e2b510":"#152c1815";
      c.fillRect(north+rand()*width,harbor+rand()*depth,3+rand()*14,2+rand()*5);
    }
  }
  const grass=paint("#ffffff",0,1);
  grass.map=yield* buildCanvasMap(1536,1152,paintValley);
  grass.map.anisotropy=4;
  // The parcel map covers nearly three kilometres. A second, mipmapped
  // metre grid keeps the gravel and grass readable at walking height.
  grass.roughnessMap=groundGrain();
  grass.customProgramCacheKey=()=>"south-inlet";
  grass.onBeforeCompile=shader=>{
    shader.uniforms.moisture=light.front.wet;
    shader.fragmentShader="uniform float moisture;\n"+shader.fragmentShader.replace(
      "#include <roughnessmap_fragment>",`
        vec2 metres=vMapUv*vec2(${width.toFixed(1)},${depth.toFixed(1)});
        vec3 fine=texture2D(roughnessMap,metres*.136).rgb-.5;
        vec3 patchwork=texture2D(roughnessMap,mat2(.014,.006,-.006,.014)*metres).rgb-.5;
        float pasture=smoothstep(-.01,.04,diffuseColor.g-diffuseColor.r);
        float water=smoothstep(.04,.075,diffuseColor.b-diffuseColor.r);
        float grain=dot(fine,vec3(.29,.34,.18))+patchwork.g*.32;
        diffuseColor.rgb*=1.+mix(grain,.11*patchwork.b,water);
        diffuseColor.g*=1.+pasture*.24*patchwork.r;
        diffuseColor.rgb*=1.-.21*moisture;
        float roughnessFactor=mix(.93-.17*moisture+.12*fine.g,.39,water);
      `);
  };
  mesh(root,valleyFloor(),grass,
    [north+width/2,-.09,harbor+depth/2]).receiveShadow=true;
  surface(area,b).name="Farm roofs, bridges and tide gate";
  finish();
  root.add(area);
  // Keep the inset in the terrain at every distance. Only the small
  // 3D details and lamps fall out of view over the sea.
  return (x:number,z:number)=>{
    area.visible=(x-(north+width/2))**2+(z-(harbor+depth/2))**2<9700**2;
  };
}
