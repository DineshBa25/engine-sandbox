import {orchardTractor} from "./orchardTractor";
import {vineyardTruck} from "./farmTruck";
import {barnBoards} from "./barnBoards";
import {berryField} from "./blueberries";
import {vineyard} from "./vineyard";
import {grapeHarvest} from "./grapeHarvest";
import {pastureFence} from "./pastureFence";
import {cattle} from "./cattle";
import {highTunnels} from "./highTunnels";
import {canalBridges} from "./canalBridge";
import {canalBanks} from "./canalBanks";
import {driveBorders} from "./growerLane";
import {pasturePoint} from "./pastureLayout";
import * as T from "three";
import {buildCanvasMap,mesh,paint} from "../../aircraft/geometry";
import {CityLayer} from "../cityLayer";
import type {Lighting} from "../lighting";
import {harbor,seeded,type obstacles,type Pose} from "../plan";
import {farmInterior} from "./farmInterior";
import {farmDetail} from "./farmDetail";
import type {Service} from "../coffee";
import {appleStand} from "./appleStand";
import {pickingRow} from "./pickingRow";
import {orchardTable,tableSeat} from "./orchardTable";
import {orchardDrips} from "./orchardDrips";
import {orchardBarn} from "./orchardBarn";
import {farmWorkshop} from "./farmWorkshop";
import {model} from "../harbor/model";
import {lenses} from "./bayLights";
import {surface} from "./bayPavement";
import {farmFinishes} from "./farmFinishes";
import {farmTrim} from "./farmTrim";
import {gardens} from "./farmGarden";
import {visitorBoard} from "./visitorBoard";
import {ruralLeaves,windbreaks,type Tree} from "./foliage";
import {shelterbelt} from "./shelterbelt";
import type {cityView} from "../visibility";
import {cameraPartition} from "../partition";
import {fieldMaterial} from "./farmSoil";
import {steadings} from "./steadings";
import {buildRails} from "./orchardRails";
import {trailTimber} from "./trailTimber";
import {observationHive} from "./observationHive";
import {trailMeadow} from "./trailMeadow";
import {harvestLane,binApples} from "./harvestLane";
import {orchardJunction} from "./orchardJunction";
import {entranceBoards} from "./orchardEntrance";
import type {City} from "../scenery";
import {hayBales} from "./hayBales";
import {meadowTracks} from "./meadowTracks";
import {rainGarden} from "./kitchenYard";
import {paintPlot} from "./sunflowerPlot";
import {sunflowerWalk} from "./sunflowers";
import {ridgeBench,ridgeSeat} from "./ridgeBench";
import {pastureOak,oakSeat} from "./pastureOak";
import {fieldGate} from "./fieldGate";
import {windpump} from "./windpump";
import {lavender} from "./lavender";
import {flowerSeat,flowerTrees,flowerWalk} from "./flowerWalk";
import {flowerStand} from "./flowerStand";
import type {RoadUser} from "../fleet/footprint";
import {bottomland,roads,channelX,valleyFloor,fieldRise,footway,canal,crossLanes,fieldLanes} from "./farmGround";
import {gardenMail} from "./farmMail";
export {bottomland,channelX} from "./farmGround";

type P=[number,number];
type Brush=CanvasRenderingContext2D;
type Solids=ReturnType<typeof obstacles>;
const [north,south,,west]=bottomland;
const width=south-north,depth=west-harbor;

// The mountain mesh also spans the valley below the opaque field. A
// sightline from above the field to a buried triangle wholly inside the
// same rectangle must cross the field first. Keep all edge cells and
// restore the underlying terrain if either camera leaves the rectangle.
export function coastalView(mountains:T.Mesh,view:ReturnType<typeof cityView>){
  const inside=(p:T.Vector3)=>p.x>north && p.x<south && p.z>harbor && p.z<west;
  function exposed(eye:T.Vector3){
    if(!inside(eye))return true;
    // On a flyover, a multisample pixel can straddle a join between
    // survey grids. Preserve the mountain backing from those heights.
    const height=eye.y-fieldRise(eye.x,eye.z);
    return height<.35 || height>9;
  }
  const frame=cameraPartition(mountains,v=>{
    if(inside(v))return 100000+Math.floor(v.x/144)+64*Math.floor(v.z/144);
    return Math.floor(v.x/432)+64*Math.floor(v.z/432);
  });
  const aboveField=(box:T.Box3)=>box.max.y< -4 && inside(box.min) && inside(box.max)
    ? 0:view.boxMask(box);
  return ()=>frame(view.fromCamera(exposed) ? view.boxMask:aboveField);
}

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

export function* buildLowlands(root:T.Group,light:Lighting,solids:Solids,meadow?:T.Texture,
  view?:ReturnType<typeof cityView>,marks=meadowTracks(),city?:City){
  const area=new CityLayer(),b=model(),rand=seeded(360538);
  area.name="South Inlet / tide farms";
  const {lamp,finish}=lenses(area,light,0);
  const xs=[north,905,1080,1355,1575,1810,2070,2240,2530,2680,2870,3115,3340,3530,south];
  const zs=[harbor,-1310,-1100,-956,-727,-540,-351,-184,86,275,450,603,west];
  const grid=zs.map((z,j)=>xs.map((x,i):P=>[
    i===0 || i===xs.length-1 ? x:x+74*(rand()-.5)+44*Math.sin(z/270+x/350),
    j===0 || j===zs.length-1 ? z:z+74*(rand()-.5)+32*Math.sin(x/309+z/185)
  ]));
  const wind={value:new T.Vector2()};
  const leaves=yield* ruralLeaves(light.front.clock,wind);
  const trees:Tree[]=[];
  const bales:T.Vector3[][]=[];
  // The camera on the ground rarely sees all three roads on both banks.
  // Keep each bank of a road together for frustum culling.
  const boards=barnBoards();
  const farms=new Map<number,ReturnType<typeof model>>();
  function group(x:number,z:number){
    const key=(x<channelX(z) ? -1:1)*(z< -800 ? 1:z<0 ? 2:3);
    let parts=farms.get(key);
    if(!parts)farms.set(key,parts=model());
    return parts;
  }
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
    const farm=steadings(b,c,solids,lamp,trees,bales,boards);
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
    for(const path of crossLanes)lane(path,false);
    for(const [i,route] of fieldLanes.entries())lane(route,i===1);
    farm.pump(channelX(harbor+18),harbor+18);
    yield;
    yield* farm.yards(group);
    paintPlot(c);
    farm.path(area);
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
  const ridgeHay=yield* hayBales(area,bales,light,view);
  for(const [x,d,h] of [[1240,34,10.3],[1243,41,8.2],[1257,50,12],[1272,26,10.6],
    [1281,49,9.7],[1296,37,11.8],[1303,38,8.6],[1319,19,12.1],[1318,44,13.1]]){
    const p=pasturePoint(x,d);
    trees.push({...p,r:h*.48,h,turn:x*2.18,tint:"#bdd694",alder:true});
    solids.add(x,p.z,.43,.43,p.y+h*.48,p.y-.14);
  }
  const crop:(()=>void)[]=[];
  const truck=vineyardTruck(area,light,view);
  if(truck)crop.push(truck);
  const canopy=yield* vineyard(area,trees,leaves,light,solids,lamp,crop,view);
  const grapes=grapeHarvest(area,crop,view,canopy);
  flowerTrees(trees,solids);
  const forest=windbreaks(area,leaves,trees,view,light);
  const shrubs=yield* berryField(area,solids,light,view);
  if(shrubs)crop.push(shrubs);
  yield;
  const edge=shelterbelt(area,leaves,trees,view);
  if(edge)crop.push(edge);
  yield;
  const detail=view && farmDetail(view,crop);
  const beds=new T.Group();
  area.add(beds);
  yield* trailMeadow(beds,leaves,detail);
  // Test the whole meadow before visiting individual clumps. Include
  // the mirror, and retain the flowers in a zoomed view from farther out.
  const patch=new T.Box3().setFromObject(beds).expandByScalar(.12);
  const flowers=yield* lavender(area,light,wind,view);
  if(flowers)crop.push(flowers);
  const harvest=yield* highTunnels(area,solids,light,crop,view);
  driveBorders(area,leaves,crop,view);
  const trough=pastureFence(area,solids,light,crop,view);
  const grazing=cattle(area,light,crop,view);
  yield;
  const walk=yield* sunflowerWalk(area,leaves,view,detail);
  const bench=ridgeBench(area,light,solids,leaves,lamp);
  const land=valleyFloor(),slide={value:0};
  const tractor=orchardTractor(area,light,solids);
  yield* fieldMaterial(grass,land,light,trees,slide,marks,tractor.lights,meadow);
  canalBridges(area,light,grass.roughnessMap!,lamp,solids,crop,view);
  yield* canalBanks(area,leaves,crop,view);
  yield;
  const floor=mesh(root,land,grass,[north+width/2,-.09,harbor+depth/2]);
  floor.receiveShadow=true;
  // The soil is an inset in the world, visible even from a distant
  // aircraft. Keep the whole inset eligible, then clip parcels against
  // each lens in city metres with one draw per camera.
  // The orchard uses the densest grid. A large parcel there can cover
  // both sides of a turn even when only one shoulder is in the lens.
  floor.name="South Inlet / valley floor";
  const frameSoil=view && cameraPartition(floor,v=>{
    const x=v.x+floor.position.x;
    if((x<1310 || x>2310 && x<2670) && v.z+floor.position.z< -860)
      return 100000+Math.floor(v.x/32)+128*Math.floor(v.z/32);
    return Math.floor(v.x/144)+64*Math.floor(v.z/144);
  },floor.position);
  yield;
  for(const batch of [b,...farms.values()]){
    const structures=surface(area,batch);
    structures.name=batch===b ? "South Inlet / tide gate":"South Inlet / farmyards";
    farmFinishes(structures,light);
    boards.finish(batch,structures.geometry);
    if(view && batch!==b){
      // A driveway can put the truck in the mirror and its barn in
      // front. Keep long timbers intact when they cross the tile edge.
      const draw=cameraPartition(structures,p=>Math.floor(p.x/20)+256*Math.floor(p.z/20));
      const visible=(box:T.Box3)=>view.boxMask(box,light.hazeDepth);
      crop.push(()=>draw(visible));
    }
    if(batch===b)detail?.(structures,area,0,48);
    yield;
  }
  const verge=model();
  buildRails(verge,solids);
  trailTimber(verge,solids,lamp);
  const windowHive=yield* observationHive(area,light);
  harvestLane(verge,solids,lamp);
  const oak=pastureOak(area,leaves,verge,solids,detail);
  area.add(orchardJunction(verge,solids,city));
  area.add(entranceBoards(verge,solids,lamp,light));
  const guide=visitorBoard(verge,solids,lamp,light);
  area.add(guide.mesh);
  const rails=surface(area,verge);
  rails.name="Orchard Walk / post and rail";
  farmFinishes(rails,light);
  // Group bin slats, ladder rungs and fence rails by location.
  detail?.(rails,area,0,5);
  binApples(area,rails.material,detail);
  const garden=gardens(area,leaves,light,marks,detail),trim=farmTrim(area,light,solids,detail);
  const mailbox=gardenMail(area,light,solids);
  const water=rainGarden(area,light,solids);
  yield;
  const rooms=farmInterior(area,light,solids,detail);
  const barn=orchardBarn(area,light,solids,lamp,view);
  yield;
  const shop=farmWorkshop(area,light,solids,lamp,view);
  yield;
  const stand=appleStand(area,light,solids,lamp,detail);
  const picking=pickingRow(area,leaves,light,view,detail);
  const table=orchardTable(area,solids,light,lamp,detail);
  const trail=flowerWalk(area,light,solids,leaves,lamp,detail);
  const rack=flowerStand(area,light,solids,detail);
  const drips=orchardDrips(area,light);
  const gate=fieldGate(area,solids,lamp,light,slide);
  const pump=windpump(area,light,solids,lamp,detail);
  finish();
  root.add(area);
  const frameFarms=()=>{
    if(view){
      frameSoil?.(view.boxMask);
      const mask=view.boxMask(patch);
      beds.visible=!!mask && view.detailDistance(patch,mask)<240;
    }
    if(area.visible)for(const setRange of crop)setRange();
  };
  // Keep the inset in the terrain at every distance. Only the small
  // 3D details and lamps fall out of view over the sea.
  return (x:number,z:number,seconds=0,walker?:Pose,order?:Service,driver?:RoadUser)=>{
    wind.value.set(light.front.wind.x,light.front.wind.z);
    const chair=trim(x,z,walker);
    garden(x,z);walk(x,z,seconds);bench(x,z);oak(x,z);table(x,z);drips(x,z);
    const packing=barn(x,z,seconds,walker,driver);
    const service=shop(x,z,seconds,walker,driver);
    const picked=picking(x,z,seconds,walker);
    trail(x,z);
    const lavenderStop=rack(x,z,seconds,walker);
    const hive=windowHive(x,z,seconds,walker);
    const tomato=harvest(walker);
    const offer=stand(x,z,walker,order,seconds);
    const field=gate(x,z,seconds,walker,driver);
    const mill=pump(x,z,seconds,walker);
    const tap=water(x,z,seconds,walker);
    const drinking=trough(x,z,seconds,walker);
    grazing.value=seconds;
    area.visible=(x-(north+width/2))**2+(z-(harbor+depth/2))**2<9700**2;
    // Move the shared furnishings into the active shell before checking
    // either lens. Driving and flight can supply a camera immediately.
    const cab=tractor.visit(x,z,walker);
    const room=rooms(x,z,seconds,walker);
    const post=mailbox(x,z,seconds,walker);
    const map=guide.visit(walker);
    if(area.visible){forest();ridgeHay?.draw(false);}
    if(view && !view.waitForCamera(frameFarms))frameFarms();
    return room??chair??cab??post??map??offer??field??mill??tap??drinking??packing??service??picked??tomato??grapes(walker)??
      hive??lavenderStop??(walker && (flowerSeat(walker)??tableSeat(walker)??ridgeSeat(walker)??oakSeat(walker)));
  };
}
