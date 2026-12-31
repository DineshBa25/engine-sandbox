import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {createAirfield} from "../src/aircraft/airfield";
import {groundAt} from "../src/city/highlands/route";
import {terrain} from "../src/city/highlands/terrain";
import {garages,garageStops,floorY,worldPoint,parkingY,rampY,run,turn,rise} from "../src/city/parking/sites";
import {parking} from "../src/city/parking";
import {atSeaport,casting,gardenSeat} from "../src/city/park/seaport";
import {curbHeight} from "../src/city/paving";
import {matchday} from "../src/city/ballpark/matchday";
import {terraceLens} from "../src/city/highlands/telescope";
import {pitch} from "../src/city/ballpark/shootout";
import {unitsPerMetre} from "../src/components/powertrain/layout";
import {founders,overlooks,scopeStop} from "../src/city/parking/sites";
import {dispenser,liftAt,liftPrompt,parkingGuide,floorShortcut,shortcutFloor} from "../src/city/parking/access";
import {annex,attraction,aurora,rialto,tidewater,ember} from "../src/city/parking/sites";
import {spot as domeSpot,height as domeY,recliners,plinth as sun} from "../src/city/parking/aurora/plan";
import {programs} from "../src/city/parking/aurora/sky";
import {zone} from "../src/city/parking/murals";
import {kiosk,structures,terraceStops,terraces,floorName,enclosed} from "../src/city/parking/sites";
import {stalls} from "../src/city/parking/layout";
import {availability,freeSpaces,locate} from "../src/city/parking/locator";
import {directoryFloors,rampHeading} from "../src/city/parking/wayfinding";
import {bearing,deckTrail,liftDoor} from "../src/city/parking/trail";
import {overlapsBody} from "../src/city/parked";
import {parkingBlocked} from "../src/city/parking/layout";
import {cab,doorTrack,lobbyFace,parkadeFace,suiteFace,spaFace} from "../src/city/parking/cabPlan";
import {point as studioPoint,landing as officeLanding,upFace,studios,subjects} from "../src/city/offices/plan";
import {leafName} from "../src/city/parking/slidingDoors";
import {archiveBays,exhibits,plinth} from "../src/city/parking/exhibits";
import {rack,control,platformName} from "../src/city/parking/service";
import {deck} from "../src/city/parking/deck";
import {lobbyPrints} from "../src/city/parking/salonArt";
import {buildLobbyDecor,lobbyStyles} from "../src/city/parking/salon";
import {hotels,arrivals,hotelLift,hotelFloor,hotelGuide} from "../src/city/parking/hotels";
import {regatta} from "../src/city/hotels/race";
import {game} from "../src/city/parking/rialto/game";
import {spot as bowlSpot,lanes} from "../src/city/parking/rialto/plan";
import {spot as grillSpot,seats as stools,plate} from "../src/city/parking/ember/plan";
import {menu as courses} from "../src/city/parking/ember/service";
import {spot as diveSpot,seats as diveSeats,chair as diveChair} from "../src/city/parking/tidewater/plan";
import {channels,underwaterAudio} from "../src/city/parking/tidewater/sound";
import {crossing} from "../src/city/parking/arrival/paving";
import {stand,valet} from "../src/city/parking/valet";
import {vehicleBay} from "../src/city/parking/locator";
import {bodyOffset} from "../src/city/parked";
import {display} from "../src/city/parking/arrival/collection";
import {curbside,walkingCamera,streetSession} from "../src/city/walk";
import type {createCity} from "../src/city/world";
import {spaPoint} from "../src/city/parking/spa/plan";
import {spaCentre,spaY} from "../src/city/parking/sites";
import {scenery} from "../src/city/scenery";
import {streetNetwork} from "../src/city/streets";
import {rainCover} from "../src/city/weather/rain";
import {districts} from "../src/city/districts";
import {directions} from "../src/city/navigation";
import {groups,distance} from "../src/city/directory";
import {home} from "../src/city/plan";
import {cellar,villa,siteAt,liftLevels} from "../src/city/parking/sites";
import {reception} from "../src/city/parking/staff";
import {serviceX} from "../src/city/parking/arrival/lounge";
import type {Encounter} from "../src/city/sidewalks";
import {collectionName} from "../src/city/parking/cellar/plan";
import {point as circuitPoint,height as circuitY,seat as racingSeat,table as diorama} from "../src/city/parking/circuit/plan";
import {timeTrial} from "../src/city/parking/circuit/race";
import {raceLens,raceCamera} from "../src/city/parking/circuit/lens";
import {vault,exchange} from "../src/city/parking/sites";
import {reef,quay} from "../src/city/parking/sites";
import {regent,beacon,orchard} from "../src/city/parking/sites";
import {spot as teaSpot,sweets,tables as teaTables,teaStop,height as teaY} from "../src/city/parking/verger/plan";
import {spot as paintSpot,stage as plinthB4,models as studioModels,swatches,pickup} from "../src/city/parking/atelier/plan";
import {spot,songbook,height as jazzY} from "../src/city/parking/jazz/plan";
import {trio} from "../src/city/parking/jazz/score";
import {sit} from "../src/city/cafe/plan";
import {studio} from "../src/city/parking/sites";
import {edge,ends,mid,phases} from "../src/city/parking/wash/plan";
import {feederName,feeding,galleryName} from "../src/city/parking/reef/plan";
import {stones,lockName,hallName,iris,threshold} from "../src/city/parking/reserve/plan";
import {chassisFor} from "../src/components/powertrain/dynamics";
import {vehicleLayout} from "../src/components/powertrain/layout";
import {terrainRide} from "../src/components/powertrain/terrainRide";
import {autoDetail} from "../src/components/powertrain/autoDetail";

const brush=new Proxy({},{get:()=>()=>brush});
Object.assign(globalThis,{Path2D:class{},document:{createElement:()=>({getContext:()=>brush})}});
const {world}=createAirfield();
const city=scenery(world);
streetNetwork(city);
const labels=districts(city);
const adjust=terrain(city);
const fc=matchday(world);
const parkingLot=parking(city,world,fc.scoreboard);
city.finish();

test("the Seaport bench and both sides of Salmon Run are reachable from the public walk",()=>{
  function clear(x:number,z:number){
    assert.equal(city.pavingTops.height(x,z),curbHeight);
    assert(!city.solids.blocked(x,z,curbHeight,.39));
  }
  for(let i=0;i<=40;i++){
    clear(gardenSeat.x,-1430+i*.166);
    clear(-990+i*.20,-1424.24);
  }
  for(const s of [-1,1]){
    const p={x:casting.x,z:casting.z+s*1.85};
    assert(!city.solids.blocked(p.x,p.z,curbHeight,.39));
    assert.equal(atSeaport(p)?.action,"Read plaque");
    for(const dz of [-.74,.46])clear(gardenSeat.x+s*1.69,gardenSeat.z+dz);
  }
  const seat=atSeaport({x:gardenSeat.x,z:gardenSeat.z-1.12})!;
  assert.equal(seat.action,"Sit on bench");
  assert.deepEqual(seat.place?.stool,gardenSeat);
  assert(!atSeaport({x:gardenSeat.x,z:gardenSeat.z+1}));
  for(const p of [casting,gardenSeat])assert(city.solids.blocked(p.x,p.z,curbHeight,.26));
});
function blocked(x:number,z:number,y:number,r:number) {
  return parkingLot.blocked(x,z,y,r)??city.solids.blocked(x,z,y,r);
}

test("underground entrance boards paint on approach or first draw and retain their textures",()=>{
  const boards=garages.map(g=>{
    const root=world.getObjectByName(g.name+" / entrance")!;
    const sign=root.getObjectByName("Deck signs") as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>;
    const map=sign.material.map!;
    assert.deepEqual([map.image.width,map.image.height,map.version],[1,1,0],g.name);
    return {root,sign,map};
  });
  const door=boards[garages.indexOf(exchange)];
  const p={...home.truck,x:exchange.x+481,z:exchange.z};
  parkingLot.update(p,p,0,false);
  assert.equal(door.root.visible,false);
  assert.equal(boards.filter(({map})=>map.image.width>1).length,1);
  assert.equal(door.map.image.width,1152);
  assert.equal(door.map.version,0);
  for(let i=1;i<8;i++)parkingLot.update(p,p,i/60,false);
  assert.equal(door.map.version,1);
  // From outside the preload distance jump straight to a different entrance.
  const site=studio;
  const second=boards[garages.indexOf(site)];
  assert.equal(second.map.image.width,1);
  const here={...p,x:site.x,z:site.z-10};
  parkingLot.update(here,here,1,false);
  assert.equal(second.root.visible,true);
  Reflect.apply(second.sign.onBeforeRender,second.sign,[]);
  assert.deepEqual([second.map.image.width,second.map.version],[1152,1]);
  parkingLot.update(home.truck,home.truck,2,false);
  Reflect.apply(second.sign.onBeforeRender,second.sign,[]);
  assert.equal(second.sign.material.map,second.map);
  assert.equal(second.map.version,1);
});

test("only visible rooftops and entrances paint immediately and the approach prepares one deck at a time",()=>{
  const g=terraces[0];
  const signs=(site:typeof g,n:number)=>{
    const root=world.getObjectByName(site.name+" / "+(n ? floorName(site,n):"entrance"))!;
    return (root.getObjectByName("Deck signs") as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>).material.map!;
  };
  for(const site of terraces)for(let n=0;n<=site.levels;n++){
    assert.equal(signs(site,n).image.width,n===0 || n===site.levels ? 1152:1);
  }
  const p={...home.truck,x:g.x-240,z:g.z,height:0};
  const first=signs(g,1),second=signs(g,2);
  const version=first.version;
  assert.equal(version,0,"hold the texture out of the initial city upload");
  parkingLot.update({...p,height:400},p,0,false);
  assert.equal(first.image.width,1);
  parkingLot.update(p,p,0,false);
  assert.equal(first.image.width,1152);
  assert.equal(first.version,version);
  assert.equal(second.image.width,1);
  for(let i=1;i<=50;i++)parkingLot.update(p,p,i*.05,false);
  for(let n=1;n<g.levels;n++)assert.ok(signs(g,n).version>version);
  assert.equal(signs(terraces[1],1).image.width,1);
  parkingLot.update(home.truck,home.truck,3,false);
});

test("lobbies prepare one image at a time and share it with clones and suites",()=>{
  const bank=lobbyPrints(),a=bank.forRoom(),b=bank.forRoom();
  let pages=0;
  const draw=()=>{pages++;};
  const gallery=a.print("art",100,41,draw);
  const sign=a.print("title",102,47,draw);
  assert.equal(gallery,b.print("art",100,41,draw));
  assert.equal(sign,a.print("title",102,47,draw));
  assert.equal(pages,0);
  assert.equal(a.prepare(false),true);
  assert.equal(pages,1);
  assert.equal(bank.print("art",100,41,draw),gallery);
  assert.equal(pages,2);
  assert.equal(b.prepare(false),false);
  a.prepare(true);
  assert.equal(pages,2);
  assert.deepEqual([gallery.image.width,gallery.image.height,gallery.version],[100,41,1]);
  assert.deepEqual([sign.image.width,sign.image.height,sign.version],[102,47,1]);
  const other=lobbyPrints().forRoom();
  assert.notEqual(other.print("art",100,41,draw),gallery);
  assert.equal(pages,2);
});

test("hidden hotel panoramas and garage directories are ready on the first direct visit",()=>{
  const prints=world.children.flatMap(room=>room.name.startsWith("Lobby / ") ? room.children
    .filter(mesh=>mesh.name==="Arrival frieze" || mesh.name.startsWith("Directory / "))
    .map(mesh=>({room,map:(mesh as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>).material.map!})) : []);
  assert.ok(prints.length>=12);
  for(const {room,map} of prints) {
    assert.equal(room.visible,false);
    assert.deepEqual([map.image.width,map.image.height,map.version],[1,1,0]);
  }
  for(const {room,map} of prints) {
    const {x,z}=room.position;
    labels(x,z,0);
    assert.equal(room.visible,true);
    assert.ok(map.image.width>=1024 && map.image.height>=448);
    assert.equal(map.version,1);
    labels(9999,9999,0);
    assert.equal(room.visible,false);
    labels(x,z,0);
    assert.equal(map.version,1);
  }
});

test("hotel lobby templates can be abandoned and rebuilt before reuse",()=>{
  const h=hotels.find(hotel=>hotel.name==="Cassia Grand")!;
  const start=()=>buildLobbyDecor(lobbyStyles[h.style],h.style,16,undefined,h);
  const partial=start();
  for(let i=0;i<3;i++)assert.deepEqual(partial.next(),{value:undefined,done:false});
  partial.return(undefined as never);
  assert.ok(partial.next().done);

  const complete=start();
  let steps=0;
  for(;;) {
    const part=complete.next();
    if(!part.done){steps++;continue;}
    assert.ok(steps>=6);
    assert.ok(part.value.getObjectByName("Arrival frieze"));
    assert.ok(part.value.getObjectByName("Lettering"));
    const sign=part.value.getObjectByName("Valet sign") as T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>;
    const existing=world.getObjectByName("Valet sign") as typeof sign;
    assert.ok(sign.material.map && existing.material.map);
    assert.notEqual(sign.material.map,existing.material.map,"separate builds own separate prints");
    assert.ok(part.value.children.some(o=>o instanceof T.Mesh && o.geometry.attributes.position.count>50000));
    break;
  }
});

test("villa drive ends at the kerb and its cedar door rolls overhead without shrinking",()=>{
  const entry=world.getObjectByName(villa.name+" / entrance")!;
  for(const surface of entry.children)if(surface instanceof T.Mesh && !(surface instanceof T.InstancedMesh)){
    surface.geometry.computeBoundingBox();
    assert.ok(surface.geometry.boundingBox.min.x+surface.position.x>=-9.001,"apron overlaps Ridge Highway");
  }
  const door=entry.getObjectByName("Glasshouse / sectional cedar door") as T.InstancedMesh;
  const at=(u:number)=>({...home.truck,...worldPoint(villa,u,0),height:villa.base});
  const road=at(-13.3),drive=at(-7),jamb=at(-1.644);
  const matrix=new T.Matrix4(),prev=new T.Vector3(),p=new T.Vector3();
  const panel=(j:number)=>{
    door.getMatrixAt(j,matrix);
    assert.ok(Math.abs(matrix.determinant()-1)<1e-5);
    return p.setFromMatrixPosition(matrix);
  };
  const closed=(r:number)=>parkingLot.blocked(jamb.x,jamb.z,jamb.height,r);
  // Follow the footpath around the wing of the sign at the apron.
  for(let j=0;j<=20;j++)for(const [u,v] of [[-7.39+j*.162,5.52],[-4.15,5.52-j*.276]]){
    const p=worldPoint(villa,u,v);
    assert.ok(!blocked(p.x,p.z,villa.base,.39));
  }
  parkingLot.update(road,road,0,false);
  assert.ok(panel(0).y<.15 && closed(1.2) && closed(.29));
  for(let i=1;i<=10;i++){
    parkingLot.update(drive,drive,i*.1,false);
    prev.copy(panel(0));
    for(let j=1;j<door.count;j++){
      const gap=panel(j).distanceTo(prev);
      assert.ok(gap>.188 && gap<.2);
      prev.copy(p);
    }
  }
  assert.ok(panel(0).y>3.4 && panel(door.count-1).x>2 && !closed(1.2));
  for(let i=11;i<=20;i++)parkingLot.update(road,road,i*.1,false);
  assert.ok(closed(.29));
  for(let i=21;i<=30;i++)parkingLot.update(at(-4),road,i*.1,true);
  assert.ok(!closed(.29));
  for(let i=31;i<=40;i++)parkingLot.update(road,road,i*.1,false);
});

test("map filters point at the same gates, suites and heights used by fast travel",()=>{
  const all=groups.All.flatMap(g=>g.rows);
  assert.equal(new Set(all.map(d=>d.name)).size,all.length);
  const parking=groups.Parking.flatMap(g=>g.rows);
  const estate=groups.Estate.flatMap(g=>g.rows);
  assert.deepEqual(parking.map(d=>d.name).sort(),structures.map(g=>g.name).sort());
  assert.ok(estate.includes(parking.find(d=>d.name===garages[0].name)!));
  assert.equal(estate[0].name,"Glasshouse");
  for(const [i,d] of groups.Hotels.flatMap(g=>g.rows).entries()){
    assert.equal(d.name,hotels[i].name);
    assert.ok(d.description.startsWith(hotels[i].suite));
    assert.equal(d.note,hotels[i].tip);
    assert.equal(distance(d,arrivals[i]),"0 m");
  }
  for(const d of all){
    const route=directions(d.name);
    route.update(d);
    assert.equal(route.state.instruction,"Arrived",d.name);
  }
});

test("map parking entries have a clear approach, working gate, lift to lobby and directions",()=>{
  const stops=garageStops.concat(terraceStops);
  for(const [i,g] of structures.entries()){
    const start={...home.truck,...stops[i],height:g.base};
    const gate=dispenser(g);
    const directionsTo=directions(start.name);
    directionsTo.update(home.truck);
    assert.ok(directionsTo.state.metres>0);
    directionsTo.update(start);
    assert.equal(directionsTo.state.instruction,"Arrived",start.name);
    const p=worldPoint(g,-1.64,0);
    const first=gate.update(start,4,false);
    assert.equal(gate.blocked(p.x,p.z,g.base,1),true);
    assert.equal(!!first?.take,!g.private);
    first?.take?.();
    for(let j=0;j<10;j++)gate.update(start,4.1+j*.1,false);
    assert.equal(gate.blocked(p.x,p.z,g.base,1),false);
    assert.equal(blocked(start.x,start.z,g.base,1.24),false);
    const driver={...start,...worldPoint(g,31,7),height:floorY(g,g.levels)};
    const visitor={...driver,...liftAt(g,g.levels)};
    assert.ok(!blocked(visitor.x,visitor.z,visitor.height,.29));
    liftPrompt(g,visitor,driver)?.use?.();
    assert.equal(visitor.height,g.base,g.name);
    assert.ok(!blocked(visitor.x,visitor.z,visitor.height,.29));
    liftPrompt(g,visitor,driver)?.use?.();
    assert.equal(visitor.height,driver.height);
    assert.equal(driver.height,g.base+(g.above ? 1:-1)*g.levels*rise);
  }
});

test("downtown additions have independent ramps, staffed lobbies and pay stations on the lowest levels",()=>{
  for(const g of [aurora,rialto,tidewater,ember]){
    assert.ok(world.getObjectByName("Lobby / "+g.name));
    const gate=dispenser(g);
    const car={...home.truck,...worldPoint(g,-6,0),height:0};
    const ticket=gate.update(car,1,false)!;
    assert.ok(ticket.take);
    ticket.take();
    const n=g.levels,height=floorY(g,n);
    const bay=stalls(g,n).find(b=>!b.model)!;
    Object.assign(car,worldPoint(g,bay.u,bay.v),{height});
    assert.equal(siteAt(car.x,car.z),g);
    const pay={...car,...worldPoint(g,kiosk.u,kiosk.v-1)};
    const receipt=gate.update(car,1802,true,pay)!.receipt!;
    assert.equal(receipt.paid,false);
    gate.station(pay)!.use!();
    assert.ok(gate.update(car,1803,true,pay)!.receipt!.paid);
    const walker={...pay,...liftAt(g,n)};
    const lift=liftPrompt(g,walker,car)!.lift!;
    assert.equal(lift.parked,n);
    assert.equal(Number(lift.bay),bay.id);
    lift.select(0);
    assert.equal(walker.height,0);
    assert.equal(siteAt(walker.x,walker.z),g);
  }
});

test("Aurora Center goes 55.2 m below the street, with a unique mural and shortcut per floor",()=>{
  assert.ok(Math.abs(floorY(aurora,aurora.levels)+55.2)<.01);
  const names=new Set<string>();
  for(let n=0;n<=aurora.levels;n++){
    const key=n%10;
    assert.equal(shortcutFloor(n>9 ? ")!@"[key]:String(key),"Digit"+key,n>9),n);
    assert.equal(floorShortcut(n),n>9 ? "Shift+"+key:String(key));
    if(n) names.add(zone(n)[0]);
  }
  assert.equal(names.size,aurora.levels);
});

test("open car parks have clear ramp headroom, occupied decks and a roof with a street lift",()=>{
  world.updateMatrixWorld(true);
  for(const g of terraces){
    const decks=world.children.filter(o=>o.name.startsWith(g.name+" / "));
    assert.equal(decks.length,g.levels+1);
    for(let n=1;n<=g.levels;n++){
      const y=floorY(g,n);
      assert.ok(parkingLot.terraceCars.filter(c=>Math.abs(c.x-g.x)<40 && c.floor===y).length>=14);
      assert.ok(decks.some(o=>o.name.endsWith("/ "+floorName(g,n))));
      for(let i=1;i<run;i+=2) {
        const {x,z}=worldPoint(g,i,n%2 ? 1.65:turn-1.65);
        const h=rampY(g,n,i),eye=new T.Vector3(x,h+.25,z);
        const up=new T.Raycaster(eye,new T.Vector3(0,1,0),0,2.68);
        assert.equal(up.intersectObjects(decks).length,0,g.name+" ramp ceiling "+n+" / "+i);
        const down=new T.Raycaster(eye,new T.Vector3(0,-1,0),0,.266);
        assert.ok(down.intersectObjects(decks).length,g.name+" ramp surface");
      }
    }
    const driver={...home.truck,...worldPoint(g,-6,10),height:floorY(g,g.levels)};
    const user={...driver,...liftAt(g,0),height:0};
    assert.match(liftPrompt(g,user,driver)!.action,/Lift to Garage L/);
    liftPrompt(g,user,driver)?.use?.();
    assert.match(parkingGuide(user)!.text,/Street lift/);
  }
});

test("stadium parking relays the match on the facade and the roof, with a clear street lift",()=>{
  for(const name of ["marquee","roof scores"]){
    const board=world.getObjectByName("Founders / "+name) as T.Mesh;
    assert.equal(board.material,fc.scoreboard);
  }
  const p={...home.truck,...worldPoint(founders,-18.21,14),height:0};
  assert.equal(blocked(p.x,p.z,0,.29),false);
  for(const v of [-12.12,28.12]){
    const panel=worldPoint(founders,-18.22,v);
    assert.equal(blocked(panel.x,panel.z,0,.29),true);
  }
  fc.update(p,2);
  const version=fc.scoreboard.map!.version;
  fc.update(p,6.24);
  assert.ok(fc.scoreboard.map!.version>version);
  assert.equal(parkingLot.terraceCars.filter(c=>Math.abs(c.x-founders.x)<40).length,182);
});

test("hidden deck signs keep their occupancy through first paint and never repaint on a bay change",()=>{
  const get=(root:T.Object3D)=>root.getObjectByName("Deck signs") as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>;
  const g=terraces[1],n=2;
  const floor=deck(g,n),mesh=get(floor.root),map=mesh.material.map!;
  const uv=mesh.geometry.getAttribute("uv");
  const empty=uv.array.slice();
  const bay=stalls(g,n).find(b=>!b.model)!;
  floor.occupy({g,n,bay});
  const busy=uv.array.slice();
  assert.notDeepEqual(busy,empty);
  assert.equal(map.image.width,1);
  const version=map.version;
  assert.equal(version,0);
  Reflect.apply(mesh.onBeforeRender,mesh,[]);
  assert.equal(map.image.width,1152);
  assert.ok(map.image.height>=96 && map.version>version);
  assert.deepEqual(uv.array,busy);
  const painted=map.version;
  floor.occupy();
  Reflect.apply(mesh.onBeforeRender,mesh,[]);
  assert.deepEqual(uv.array,empty);
  assert.equal(mesh.material.map,map);
  assert.equal(map.version,painted);
});

test("distant garages switch rendered decks and cars together but keep the roof, gates and collisions",()=>{
  for(const g of terraces){
    const facade=world.getObjectByName("Skyline / "+g.name)!;
    assert.equal(facade.children.length,2);
    const levels=Array.from({length:g.levels},(_,i)=>world.getObjectByName(g.name+" / L"+(i+1))!);
    const centre=worldPoint(g,run/2,turn/2);
    const point={...home.truck,...centre,height:0};
    const spaces=parkingLot.terraceCars.filter(c=>Math.abs(c.x-g.x)<40);
    const stall=spaces.find(c=>c.floor===rise)!;
    function check(d:number,h:number,distant:boolean){
      const pose={...point,x:point.x+d,height:h};
      parkingLot.update(pose,pose,0,false);
      assert.equal(facade.visible,distant);
      assert.ok(world.getObjectByName(g.name+" / entrance")!.visible);
      levels.forEach((root,i)=>assert.equal(root.visible,!distant || i===g.levels-1));
      for(const c of spaces)assert.equal(c.outdoorDeck?.visible,!distant || c.floor===floorY(g,g.levels));
      assert.ok(blocked(stall.x,stall.z,rise,.29));
    }
    check(180,0,true);
    check(130,0,true);
    check(80,0,false);
    check(130,0,false);
    check(0,280,true);
    check(0,rise,false);
  }
});

test("roof routes between the lifts and city viewers stay on real walkable deck",()=>{
  for(const [i,g] of terraces.entries()){
    const h=floorY(g,g.levels);
    for(const stop of ["View","Lift"] as const){
      const start=stop==="View" ? liftDoor(g):scopeStop;
      const route=deckTrail(g,g.levels,stop,"bronco")(start);
      assert.ok(route);
      const {path}=route;
      const end=path[path.length-1];
      const goal=stop==="View" ? overlooks[i]:liftAt(g,g.levels);
      const dest=worldPoint(g,end.u,end.v);
      assert.ok(Math.hypot(goal.x-dest.x,goal.z-dest.z)<1.82);
      for(let j=1;j<path.length;j++){
        const a=path[j-1],b=path[j],samples=Math.ceil(Math.hypot(b.u-a.u,b.v-a.v)*10);
        for(let k=0;k<=samples;k++){
          const {x,z}=worldPoint(g,a.u+(b.u-a.u)*k/samples,a.v+(b.v-a.v)*k/samples);
          assert.equal(parkingY(x,z,h),h);
          assert.equal(blocked(x,z,h,.29),false,g.name+" route "+stop);
        }
      }
    }
  }
});

test("Founders telescope frames both ends of the penalty shot on a phone and follows the score",()=>{
  const session=streetSession();
  const camera=new T.PerspectiveCamera(72,.48,.1,5000);
  const scope=terraceLens(session,camera);
  const p={...home.truck,...worldPoint(founders,scopeStop.u,scopeStop.v),height:floorY(founders,founders.levels)};
  assert.ok(!scope.update(p));
  session.action=true;
  for(const t of [2,6.24,9.13]){
    const score=fc.update(p,t)!;
    assert.ok(scope.update(p,score));
    assert.equal(session.encounter?.throughScope,true);
    assert.ok(session.encounter?.line.includes(score.status));
  }
  camera.updateMatrixWorld();
  for(const x of [pitch.spot,pitch.half])for(const z of [-3.66,3.66]){
    const ndc=new T.Vector3(pitch.x+x,pitch.y+1,pitch.z+z).multiplyScalar(unitsPerMetre).project(camera);
    assert.ok(Math.abs(ndc.x)<.95 && Math.abs(ndc.y)<.4);
  }
  session.action=true;
  assert.ok(!scope.update(p));
  assert.equal(camera.fov,72);
  assert.ok(!scope.pan);
});

test("basement culling keeps outside visible on the entrance ramps, approach and open decks",()=>{
  for(const g of structures){
    const at=(u:number,v:number,height:number)=>enclosed(g,{...worldPoint(g,u,v),height});
    assert.equal(at(-6,0,g.base),false);
    for(let i=0;i<=run;i++)assert.equal(at(i,1,rampY(g,1,i)),false);
    assert.equal(at(38,1,floorY(g,1)),false);
    for(let n=1;n<=g.levels;n++){
      assert.equal(at(13,31,floorY(g,n)),!g.above);
      if(n>1)assert.equal(at(37,0,floorY(g,n)),!g.above);
    }
  }
});

test("a walk-in visitor can reach every parking floor; lift highlights the driver's level only",()=>{
  for(const g of structures) {
    const visitor={...home.truck,...liftAt(g,0),height:g.base};
    const driver={...home.truck,...worldPoint(g,31,4),height:floorY(g,g.levels)};
    const prompt=()=>liftPrompt(g,visitor,driver)!.lift!;
    assert.equal(liftPrompt(g,visitor,visitor)!.lift!.parked,undefined);
    prompt().select(liftLevels(g)+1);
    assert.equal(prompt().level,0);
    for(let n=liftLevels(g);n>0;n--){
      prompt().select(n);
      assert.equal(prompt().level,n);
      assert.equal(prompt().parked,g.levels);
      assert.ok(!blocked(visitor.x,visitor.z,visitor.height,.29),g.name+" visitor route at "+n);
      assert.equal(parkingY(visitor.x,visitor.z,visitor.height),floorY(g,n));
    }
    prompt().select(0);
    assert.equal(visitor.height,g.base);
  }
});

test("ticket survives a lobby visit; pay on foot at the machine or from the exit lane",()=>{
  const g=garages[1];
  const gate=dispenser(g);
  const at=(u:number,v:number,n=0)=>({...home.truck,...worldPoint(g,u,v),height:floorY(g,n)});
  const start=at(-6,0),car=at(25,25,9),exit=at(1.3,0);
  gate.update(start,1,false)?.take?.();
  assert.match(gate.update(car,12,false)!.detail,/B9 of 9 .*Ticket 001/);
  gate.update(car,55,true,{...home.truck,...liftAt(g,0)});
  const visitor=at(kiosk.u,kiosk.v-1.3,9);
  const stub=gate.update(car,57,true,visitor)!;
  assert.deepEqual(stub.receipt,{serial:"001",amount:"$2.00",elapsed:0,paid:false});
  assert.equal(stub.plan?.n,9);
  assert.equal(stub.plan?.walking,true);
  assert.match(parkingGuide(visitor)!.text,/B9.*Lobby lift/);
  assert.ok(!blocked(visitor.x,visitor.z,visitor.height,.29));
  const machine=at(kiosk.u,kiosk.v,9);
  assert.ok(blocked(machine.x,machine.z,machine.height,.29));
  const prompt=gate.station(visitor)!;
  assert.equal(prompt.action,"Pay $2.00");
  assert.match(prompt.use!(),/001 paid/);
  assert.match(gate.update(car,77,false)!.detail,/Paid/);
  assert.equal(gate.update(car,79,true,visitor)!.receipt!.paid,true);
  for(let i=0;i<8;i++)gate.update(exit,80+i*.12,false);
  assert.equal(gate.openness,1);
  gate.update(at(-11,0),94,false);
  gate.update(start,95,false)?.take?.();
  const active=gate.update(car,96,false)!;
  assert.match(active.detail,/Ticket 002/);
  for(let i=0;i<8;i++)gate.update(exit,1920+i*.12,false);
  assert.equal(gate.openness,0);
  const bill=gate.update(exit,1922,false)!;
  assert.equal(bill.detail,"Pay $4.00 to exit");
  bill.take?.();
  assert.match(gate.update(exit,1923,false)!.detail,/Paid/);
});

test("pay machines print one final fare across storeys and clear it on exit",()=>{
  const g=exchange;
  const at=(u:number,v:number,n=0)=>({...home.truck,...worldPoint(g,u,v),height:floorY(g,n)});
  const start=at(-6,0),car=at(31,0,1);
  const pay=(n:number)=>at(kiosk.u,kiosk.v-1.62,n);
  const terminal=(n:number)=>world.getObjectByName(g.name+" / B"+n)!.getObjectByName("Payment terminal")!;
  parkingLot.update(start,start,1,false);
  parkingLot.pass!.take!();
  parkingLot.update(pay(1),car,1921,true);
  const first=terminal(1);
  const paper=first.getObjectByName("Printed receipt") as T.Mesh;
  assert.equal(paper.visible,false);
  const version=paper.material.map.version;
  assert.equal(parkingLot.encounter(pay(1),car)!.action,"Pay $4.00");
  parkingLot.update(pay(1),car,1922,true);
  assert.equal(paper.material.map.version,version);
  parkingLot.encounter(pay(1),car)!.use!();
  parkingLot.update(pay(1),car,1922.1,true);
  assert.equal(paper.visible,true);
  assert.ok(paper.scale.y>0 && paper.scale.y<1);
  assert.equal(paper.material.map.version,version+1);
  const stub=parkingLot.pass!.receipt!;
  assert.equal(stub.paid,true);
  assert.equal(stub.elapsed,32);
  parkingLot.update(pay(2),car,4000,true);
  assert.equal(first.visible,false);
  assert.equal(terminal(2).getObjectByName("Printed receipt")!.visible,true);
  assert.deepEqual(parkingLot.pass!.receipt,stub);
  const gone=at(-12,0);
  parkingLot.update(gone,gone,4010,false);
  parkingLot.update(pay(1),car,4011,true);
  assert.equal(parkingLot.pass!.receipt,undefined);
  assert.equal(paper.visible,false);
});

test("each public dispenser issues one numbered admission per visit and retracts the ticket",()=>{
  for(const g of structures.filter(g=>!g.private)){
    const at=(u:number)=>({...home.truck,...worldPoint(g,u,1.79),height:g.base});
    const car=at(-6),away=at(-14);
    const tick=(time:number)=>parkingLot.update(car,car,time,false);
    const entrance=world.getObjectByName(g.name+" / entrance")!;
    parkingLot.update(away,away,12,false);
    tick(13);
    assert.equal(parkingLot.pass?.entry,undefined);
    parkingLot.pass!.take!();
    tick(13.12);
    const receipt=parkingLot.pass!.receipt!;
    assert.equal(parkingLot.pass!.entry,g);
    const name="Entry ticket "+receipt.serial;
    const paper=entrance.getObjectByName(name)!;
    assert.ok(paper.scale.y>0 && paper.scale.y<1);
    for(let j=0;j<5;j++)tick(13.21+j*.14);
    assert.equal(paper.scale.y,1);
    assert.equal(entrance.getObjectByName(name),paper);
    for(let j=0;j<19;j++)tick(14+j*.14);
    assert.equal(entrance.getObjectByName(name),undefined);
    assert.equal(parkingLot.pass!.receipt!.serial,receipt.serial);
    parkingLot.update(away,away,17,false);
  }
});

test("ramp directories point around each switchback and preview the last destination from every level",()=>{
  for(const g of structures.filter(g=>!g.private))for(let n=1;n<=g.levels;n++){
    const rows=directoryFloors(g,n);
    assert.equal(rows.length,Math.min(g.levels,3));
    assert.ok(rows.includes(n) && rows.includes(g.levels));
    const d=n%2 ? 1:-1,v=d>0 ? 0:turn;
    const next=rampHeading(g,n,d,v);
    if(n<g.levels){
      assert.ok(rows.includes(n+1));
      assert.equal(next.arrow,1);
      assert.ok(next.main.endsWith(floorName(g,n+1)));
    } else assert.match(next.main,/LIFT/);
    const escape=rampHeading(g,n,d,turn-v);
    assert.equal(escape.arrow,-1);
    assert.ok(escape.main.endsWith(n===1 ? "EXIT":floorName(g,n-1)));
    const at=(u:number,v:number,i:number)=>({...home.truck,...worldPoint(g,u,v),height:floorY(g,i)});
    const ev=stalls(g,n).find(b=>b.charging)!;
    const walker=at(31,8,n===1 ? g.levels:1);
    const pass=locate(g,at(ev.u,ev.v,n),walker,true);
    const actual=availability(g,n,pass.occupant);
    assert.equal(actual.parked?.id,ev.id);
    assert.equal(actual.open,freeSpaces(g,n)-1);
    assert.equal(actual.ev,1);
    assert.equal(availability(g,pass.n,pass.occupant).ev,2);
    assert.equal(availability(aurora===g ? rialto:aurora,1,pass.occupant).parked,undefined);
  }
});

test("parking guides count real open bays and track the driver's car only on the right storey",()=>{
  for(const g of structures)for(let n=1;n<=g.levels;n++) {
    const at=(u:number,v:number)=>({...home.truck,...worldPoint(g,u,v),height:floorY(g,n)});
    const row=stalls(g,n);
    const vacant=row.filter(b=>!b.model);
    const count=vacant.length;
    const driver=at(31,9);
    const guide=locate(g,driver,driver,false);
    assert.equal(guide.count,count);
    assert.equal(guide.count,freeSpaces(g,n));
    assert.ok(guide.closest && !guide.closest.model);
    if(vacant.some(s=>!s.charging))assert.ok(!guide.closest.charging);
    for(const bay of vacant){
      const car=at(bay.u,bay.v);
      const next=locate(g,car,driver,true);
      assert.equal(next.count,count-1);
      assert.equal(next.parked?.id,bay.id);
      assert.notEqual(next.closest?.id,bay.id);
      if(n<g.levels){
        const other=locate(g,car,{...driver,height:floorY(g,n+1)},true);
        assert.ok(!other.parked && !other.car);
        assert.equal(other.count,freeSpaces(g,n+1));
      }
    }
  }
});

test("pedestrian trails reach the parked car from every lift without crossing ramp walls or another car",()=>{
  for(const g of structures)for(let n=1;n<=g.levels;n++) {
    const height=floorY(g,n);
    const walker={...home.truck,...liftAt(g,n),height};
    for(const bay of stalls(g,n)){
      if(bay.model)continue;
      const heading=g.private ? -bay.side*Math.PI/2:bay.side>0 ? 0:Math.PI;
      const driver={...walker,...worldPoint(g,bay.u,bay.v),heading};
      const {car,player}=locate(g,driver,walker,true);
      const route=deckTrail(g,n,"Car","sierra",car)(player);
      const label=g.name+" "+n+" / "+bay.id;
      assert.ok(route,label);
      const path=route.path;
      const final=path[path.length-1];
      assert.ok(Math.hypot(final.u-bay.u,final.v-bay.v)<2.14,label);
      for(let i=1;i<path.length;i++){
        const a=path[i-1],b=path[i];
        const steps=Math.ceil(Math.hypot(a.u-b.u,a.v-b.v)*10);
        for(let j=0;j<=steps;j++){
          const {x,z}=worldPoint(g,a.u+(b.u-a.u)*j/steps,a.v+(b.v-a.v)*j/steps);
          assert.equal(parkingBlocked(x,z,height,.29),false,label);
          assert.equal(parkingY(x,z,height),height,label);
          assert.ok(!overlapsBody("sierra",driver,x,z),label);
        }
      }
    }
  }
  const g=garages[1];
  const walk=deckTrail(g,2,"Lift","bronco");
  assert.ok(walk({u:13,v:-10})!.metres>50);
  assert.ok(!walk({u:13,v:0}));
  assert.ok(walk(liftDoor(g))!.metres<1);
  const bill=deckTrail(g,1,"Pay","bronco")(liftDoor(g))!;
  assert.ok(bill.metres>=3);
  assert.equal(bearing({u:0,v:0,angle:90},{u:-1,v:0}),"Right");
  assert.equal(bearing({u:0,v:0,angle:270},{u:-1,v:0}),"Left");
});

test("each switchback and return ramp carries a crew cab with four stable contact patches",()=>{
  for(const g of structures) {
    const ride=terrainRide(vehicleLayout,chassisFor("sierra"));
    let previous=g.base;
    const path=[];
    for(let i=1;i<=g.levels;i++) {
      const sign=i%2 ? 1:-1,v=i%2 ? 0:turn;
      for(let k=-30;k<=run*10+30;k++) {
        const u=sign===1 ? k/10:run-k/10;
        path.push({u,v,y:rampY(g,i,u),c:sign,s:0});
      }
      if(i===g.levels)break;
      for(let k=1;k<250;k++) {
        const a=Math.PI*k/250;
        path.push({u:(sign===1 ? run+3:-3)+sign*(turn/2)*Math.sin(a),
          v:turn/2-sign*turn/2*Math.cos(a),y:floorY(g,i),c:sign*Math.cos(a),s:sign*Math.sin(a)});
      }
    }
    for(const dir of [1,-1]) {
      if(dir===-1)path.reverse();
      for(const {u,v,y,c,s} of path) {
        const {x,z}=worldPoint(g,u,v);
        const yaw=Math.atan2(dir*(g.private ? s:c),dir*(g.private ? -c:s));
        const car=ride(x,z,yaw,1/42,false,previous);
        assert.ok(Math.abs(car.height-y)<.43,g.name+" at "+u+"/"+v+" expected "+y+" got "+car.height);
        for(const d of [-1,1,2.65]) {
          const q=worldPoint(g,u-dir*d*c,v-dir*d*s);
          const floor=parkingY(q.x,q.z,previous)??groundAt(q.x,q.z);
          assert.ok(Math.abs(floor-previous)<.99,g.name+" discontinuity "+u+" "+v+" "+y);
          // Gate travel is tested separately; the moving fixture is not part of the lane.
          assert.ok(!(parkingBlocked(q.x,q.z,floor,1.2)??city.solids.blocked(q.x,q.z,floor,1.2)),
            g.name+" blocked "+u+" "+v+" "+floor);
        }
        previous=car.height;
      }
    }
    assert.ok(Math.abs(previous-g.base)<.19);
  }
});

test("parking changes only the occupied space, deck and entrance, then restores them without a rebuild",()=>{
  for(const g of [villa,garages[1],terraces[0]])for(const n of new Set([1,g.levels])){
    const row=stalls(g,n);
    const at=(u:number,v:number)=>({...home.truck,...worldPoint(g,u,v),height:floorY(g,n)});
    const idle=at(run+5,0);
    parkingLot.update(idle,idle,30,false);
    const root=world.getObjectByName(g.name+" / "+floorName(g,n))!;
    const entry=world.getObjectByName(g.name+" / entrance")!;
    function attribute(obj:T.Object3D,uv:boolean):T.BufferAttribute {
      const mesh=obj.children.find(c=>c instanceof T.Mesh && c.material.isMeshBasicMaterial &&
        (uv ? c.material.map:c.material.vertexColors)) as T.Mesh;
      return mesh.geometry.getAttribute(uv ? "uv":"color") as T.BufferAttribute;
    }
    const signs=attribute(root,true),leds=attribute(root,false),entrySigns=attribute(entry,true);
    const before=signs.array.slice(),beforeLamp=leds.array.slice(),beforeGate=entrySigns.array.slice();
    for(const bay of row.filter(b=>!b.model).slice(0,3)) {
      const car=at(bay.u,bay.v);
      const p={...idle,...liftAt(g,n)};
      parkingLot.update(p,car,31,true);
      const id=String(bay.id).padStart(2,"0");
      assert.equal(liftPrompt(g,p,car)?.lift?.bay,id);
      assert.equal(parkingLot.pass?.plan?.parked?.id,bay.id);
      assert.notDeepEqual(signs.array,before);
      assert.notDeepEqual(leds.array,beforeLamp);
      if(!g.private)assert.notDeepEqual(entrySigns.array,beforeGate);
      const version=leds.version;
      parkingLot.update(p,car,32,true);
      assert.equal(leds.version,version);
      parkingLot.update(idle,idle,33,false);
      assert.deepEqual(leds.array,beforeLamp);
      assert.deepEqual(signs.array,before);
      assert.deepEqual(entrySigns.array,beforeGate);
    }
  }
});

test("the spray wets the windshield and wax brightens only finished paint before wearing away",()=>{
  const body=new T.Group();
  const paint=new T.MeshStandardMaterial({name:"paint",roughness:.37,envMapIntensity:1.2});
  const trim=paint.clone();
  trim.name="trim";
  body.add(new T.Mesh(new T.BoxGeometry(),paint),new T.Mesh(new T.BoxGeometry(),trim));
  const detail=autoDetail(body);
  const wash={active:true,label:"",fraction:.4};
  assert.equal(detail(wash,.1),1);
  assert.ok(paint.roughness<.37);
  assert.equal(trim.roughness,.37);
  assert.equal(detail(undefined,.1),0);
  assert.equal(paint.roughness,.37);
  assert.equal(detail({...wash,fraction:.875},.1),.5);
  assert.equal(detail({...wash,fraction:1,active:false},.1),0);
  detail(undefined,120);
  assert.ok(paint.envMapIntensity>1.2);
  detail(undefined,61);
  assert.equal(paint.envMapIntensity,1.2);
  assert.equal(paint.roughness,.37);
});

test("Studio East wash clears both directions, holds for alignment and cancels on departure",()=>{
  let t=180;
  const at=(u:number,v=0,heading=-Math.PI/2)=>({...home.truck,...worldPoint(studio,u,v),heading,height:floorY(studio,2)});
  const visit=(p=at(mid),speed=0,onFoot=false)=>{
    parkingLot.update(p,p,t+=.1,onFoot,speed);
    return parkingLot.pass!;
  };
  const bridge=()=>world.getObjectByName("Studio East / Moving bridge")!;
  const wet=()=>world.getObjectByName("Studio East / Spray")!.visible;
  const gate={...at(-5),height:0};
  visit(gate).take!();
  for(const u of ends) {
    const post=at(u,edge);
    assert.equal(!!blocked(post.x,post.z,post.height,.3),true);
    const stop=at(u);
    assert.equal(!!blocked(stop.x,stop.z,stop.height,1.23),false);
    assert.equal(visit(stop,3).take,undefined);
  }
  assert.equal(visit(at(mid,1.13)).take,undefined);
  assert.equal(visit(at(mid,0,0)).take,undefined);
  assert.equal(visit(at(mid),-.76).take,undefined);
  assert.equal(visit(at(mid-4)).wash?.label,"Forward 4 m");
  assert.equal(visit(at(mid+4,0,Math.PI/2)).wash?.label,"Forward 4 m");
  for(const heading of [-Math.PI/2,Math.PI/2]) {
    const car=at(mid,0,heading),before=visit(car);
    assert.equal(before.detail,"Start wash");
    before.take!();
    const seen=new Set<string>();
    const initial=bridge().position.x;
    for(let i=0;i<169;i++) {
      const state=visit(car).wash!;
      assert.ok(wet() && state.active);
      if(i===41)assert.ok(bridge().position.x-initial>9);
      seen.add(state.label.split(" / ")[0]);
    }
    assert.deepEqual(Array.from(seen),phases);
    visit(car);
    const done=visit(car);
    assert.equal(done.wash?.label,"Waxed / Drive out");
    assert.equal(done.receipt?.amount,before.receipt?.amount);
    assert.equal(wet(),false);
    assert.equal(visit(at(26)).wash,undefined);
  }
  visit().take!();
  visit().take!();
  assert.equal(visit().detail,"Start wash");
  visit().take!();
  assert.equal(visit(at(mid),.92).wash?.active,false);
  visit().take!();
  assert.equal(visit(at(mid),0,true).wash,undefined);
  assert.equal(wet(),false);
  assert.equal(visit({...at(mid),height:floorY(studio,1)}).wash,undefined);
});

test("parked cars match the same level as their collisions, without blocking other floors",()=>{
  for(const g of structures)for(let level=1;level<=g.levels;level++) {
    const row=stalls(g,level),height=floorY(g,level);
    if(level===g.levels && !g.private) {
      const v=level%2 ? turn:0;
      for(let j=-5;j<=5;j++){
        const p=worldPoint(g,run/2,v+j);
        assert.ok(!blocked(p.x,p.z,height,1.17),g.name+" lowest level should have a flat crossover");
      }
    }
    assert.ok(row.filter(p=>p.model).length>=14);
    assert.equal(row.filter(stall=>stall.charging).length,g.private ? 0:2);
    for(const {u,v,model,charging} of row) {
      const p=worldPoint(g,u,v);
      assert.equal(blocked(p.x,p.z,height,.31),!!model);
      assert.equal(parkingY(p.x,p.z,g.base),undefined);
      if(charging){
        const post=worldPoint(g,u,-18.107);
        assert.equal(blocked(post.x,post.z,height,.31),true);
        assert.equal(blocked(p.x,p.z,height,1.11),false);
      }
    }
  }
});

test("Glasshouse B1: the instrument wall clears the drive lane and each print can show its own torque curve",()=>{
  const height=floorY(villa,1);
  const at=(u:number,v:number)=>({...home.truck,...worldPoint(villa,u,v),height});
  const driver=at(32,1);
  parkingLot.update(driver,driver,2,false);
  const wall=world.getObjectByName("Glasshouse / wall chronometer")!;
  const prints=world.getObjectByName("Glasshouse / motor archive")!;
  const map=(prints.children[0] as T.Mesh).material.map;
  assert.ok(wall.children.every(hand=>Number.isFinite(hand.rotation.z)));
  wall.parent!.updateMatrixWorld();
  for(let z=-6;z<30;z+=.8){
    const p=at(34.5,z);
    assert.ok(!blocked(p.x,p.z,height,1.18));
    const ray=new T.Raycaster(new T.Vector3(p.x,height+.13,p.z),new T.Vector3(0,1,0),0,3.07);
    assert.equal(ray.intersectObject(wall.parent!).length,0);
  }
  const prompt=(i:number)=>parkingLot.encounter(at(archiveBays[i],8.116),driver)!;
  for(const [i,e] of exhibits.entries()){
    const version=map.version;
    const a=prompt(i);
    assert.equal(a.action,"Torque curve");
    assert.equal(a.line,e.spec);
    a.use!();
    assert.equal(map.version,version+1);
    assert.equal(prompt(i).action,"Show print");
  }
  for(const [i,e] of exhibits.entries()){
    assert.equal(prompt(i).action,"Show print");
    assert.ok(prompt(i).use!().endsWith(e.stamp));
    assert.equal(prompt(i).action,"Torque curve");
  }
  parkingLot.update(home.truck,home.truck,18,false);
  assert.equal(world.getObjectByName(prints.name),undefined);
  assert.equal(world.getObjectByName(wall.name),undefined);
});

test("Glasshouse B2: walk both circuits, use the sauna and gym, swim, then take the lift back to B1",()=>{
  const handlers={addEventListener(){},removeEventListener(){}};
  Object.assign(globalThis,{window:handlers});
  const session=streetSession();
  const walk=walkingCamera(session,new T.PerspectiveCamera(),handlers as HTMLCanvasElement);
  const driver={...home.truck,...worldPoint(villa,31,0),height:floorY(villa,1)};
  const sim={blocked,cafes:[{...home.truck,side:1}],ding(){}} as unknown as ReturnType<typeof createCity>;
  assert.ok(walk.enter(sim,driver));
  const p=session.pose!;
  Object.assign(p,liftAt(villa,1));
  let time=0;
  function tick(){
    time+=.05;
    parkingLot.update(p,driver,time,true);
    session.encounter=parkingLot.encounter(p,driver);
    walk.update(sim,driver,.05);
  }
  session.liftFloor=2;
  session.action=true;
  tick();tick();
  assert.equal(p.height,spaY);
  assert.equal(session.encounter?.lift?.parked,1);
  assert.ok(enclosed(villa,p));
  assert.equal(parkingLot.pass,undefined);
  const steam=world.getObjectByName("Cedar sauna / rising steam")!;
  const belts=world.getObjectByName("Fitness / belt markings")!;
  const pool=world.getObjectByName("Mineral bath / water") as T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
  function to(x:number,z:number,action?:string){
    const dest=spaPoint(x,z);
    session.keys.add("w");
    for(let i=0;i<225 && Math.hypot(p.x-dest.x,p.z-dest.z)>.092;i++){
      p.heading=Math.atan2(p.z-dest.z,p.x-dest.x);
      tick();
    }
    session.keys.clear();tick();
    assert.ok(Math.hypot(p.x-dest.x,p.z-dest.z)<.1,"Blocked at "+(p.x-spaCentre.x)+"/"+(p.z-spaCentre.z)+" en route to "+x+"/"+z);
    assert.equal(p.height,spaY);
    if(action){
      assert.equal(session.encounter?.action,action);
      session.action=true;
      for(let i=0;i<28;i++)tick();
    }
  }
  to(0,7.615,"Enter pool");
  assert.ok(session.swimming);
  session.keys.add("w");
  for(let i=0;i<160;i++)tick();
  assert.ok(p.z<spaCentre.z-5.2);
  session.action=true;
  for(let i=0;i<207 && session.swimming;i++)tick();
  assert.equal(session.swimming,undefined);
  to(0,8.7);to(2.86,8.7,"Lights off");
  assert.ok(pool.material.uniforms.lamps.value<.01);
  to(4.33,8.7);to(4.33,5.524);to(8.501,5.524);to(8.501,1.82,"Start belts");
  assert.notEqual(belts.position.x,0);
  to(8.501,-5.44);to(4.33,-5.44);to(4.33,-9.236);
  to(-4.33,-9.236);to(-4.33,-5.44);to(-9.83,-5.44);to(-9.83,-4.58,"Start steam");
  assert.ok(steam.visible);
  to(-9.83,5.58);to(-4.33,5.58);to(-4.33,8.7);to(0,8.7);to(0,11.12);
  session.liftFloor=1;session.action=true;tick();tick();
  assert.equal(p.height,driver.height);
  assert.ok(!world.getObjectByName("Glasshouse / thermal suite")!.visible);
  parkingLot.update(home.truck,home.truck,time,false);
  assert.equal(world.getObjectByName("Glasshouse / thermal suite"),undefined);
  walk.dispose();
});

test("the mansion's displays rotate individually, stay solid and leave a clear path into the lift",()=>{
  const g=garages[0],height=floorY(g,1);
  for(const e of exhibits){
    const c=worldPoint(g,e.u,plinth.v);
    const p={...home.truck,...c,z:c.z+plinth.r+1,height};
    assert.equal(blocked(c.x,c.z,height,.3),true);
    assert.equal(blocked(p.x,p.z,height,.3),false);
    const row=parkingLot.update(p,p,3,true)!;
    const car=row.find(r=>r.x===c.x && r.z===c.z)!;
    assert.equal(car.display,e.display);
    const start=car.heading;
    parkingLot.encounter(p,p)?.use?.();
    parkingLot.update(p,p,3.1,true);
    assert.notEqual(start,car.heading);
    const stopped=car.heading;
    parkingLot.encounter(p,p)?.use?.();
    parkingLot.update(p,p,3.2,true);
    assert.equal(car.heading,stopped);
  }
  const p=liftAt(g,1);
  for(let d=0;d<12;d+=.2)assert.ok(!blocked(p.x,p.z-d,height,.31));
});

test("the workshop lift carries the MX-5 without lifting its ground shadow or losing state on reload",()=>{
  const g=garages[0],height=floorY(g,1);
  const button={...home.truck,...worldPoint(g,control.u,control.v+.87),height};
  const center=worldPoint(g,rack.u,rack.v);
  assert.ok(!blocked(button.x,button.z,height,.29));
  assert.ok(blocked(center.x,center.z,height,.29));
  const car=parkingLot.update(button,button,5,true)!.find(c=>c.x===center.x && c.z===center.z)!;
  assert.equal(car.display,"miata");
  const click=()=>parkingLot.encounter(button,button)?.use?.();
  assert.match(click()!,/Lifting/);
  const stage=()=>world.getObjectByName(platformName);
  let t=5;
  for(let i=0;i<33;i++){
    t+=.1;
    const h=car.lift!;
    parkingLot.update(button,button,t,true);
    assert.equal(car.floor,height);
    assert.ok(car.lift!>=h && car.lift!-h<.1);
    assert.equal(stage()!.position.y+rack.h,car.lift);
  }
  assert.equal(car.lift,rack.h+rack.travel);
  parkingLot.update(home.truck,home.truck,t+1,false);
  assert.equal(stage(),undefined);
  parkingLot.update(button,button,t+2,true);
  assert.equal(stage()!.position.y,rack.travel);
  assert.match(click()!,/Lowering/);
  for(let i=0;i<35;i++)parkingLot.update(button,button,t+3+i*.1,true);
  assert.equal(car.lift,rack.h);
});

test("the private cellar has a safe sliding threshold, a walkable circuit and a working reserve display",()=>{
  const y=floorY(villa,1);
  const at=(x:number,z=0)=>({...home.truck,...worldPoint(villa,cellar.entry+x,cellar.centre+z),height:y});
  const solid=(x:number,z=0,r=.29)=>blocked(at(x,z).x,at(x,z).z,y,r);
  const door=at(-1.38);
  let time=117;
  function advance(p:typeof door){
    for(let j=0;j<12;j++)parkingLot.update(p,home.truck,time+=.13,true);
  }
  advance(door);
  assert.ok(solid(0));
  const act=(p:typeof door)=>parkingLot.encounter(p,home.truck)!.use!();
  assert.match(act(door),/open/);
  advance(door);
  assert.ok(!solid(0) && solid(0,0,1.08));
  assert.ok(world.getObjectByName(collectionName)!.visible);
  act(at(0));
  advance(at(0));
  assert.ok(!solid(0));
  advance(at(1.41));
  assert.ok(solid(0));
  assert.ok(world.getObjectByName(collectionName)!.visible);
  for(const s of [-1,1]){
    for(let j=0;j<=14;j++){
      const p=at(1.5+j*.5,s*2.42);
      assert.equal(siteAt(p.x,p.z),villa);
      assert.equal(parkingY(p.x,p.z,y),y);
      assert.ok(!blocked(p.x,p.z,y,.29));
    }
    assert.ok(solid(0,s*2) && solid(5,s*4.42) && solid(10,s*2.45));
  }
  assert.ok(!solid(8.413));
  assert.match(act(at(8.413)),/1998/);
  assert.match(act(at(8.413)),/2012/);
  assert.ok(solid(5.2));
  act(at(1.39));
  advance(door);
  assert.ok(!solid(0));
  act(door);
  advance(door);
  assert.ok(!world.getObjectByName(collectionName)!.visible);
  advance(home.truck);
  assert.equal(world.getObjectByName(collectionName),undefined);
});

test("Hillclimb Club: both lanes finish at the stripe and four well-timed brakes beat the clock",()=>{
  const g=timeTrial();
  for(const rate of [15,60,120]){
    g.service().use();
    for(let j=0;j<rate*24 && g.race.running;j++){
      if(g.service().action==="Brake now")g.service().use();
      g.advance(1/rate);
    }
    assert.ok(g.race.won);
    assert.equal(g.race.clean,4);
    assert.equal(g.race.red,2);
    assert.ok(g.race.blue<2);
    assert.equal(g.service().action,"Race again");
    const best=g.race.best;
    g.service().use();
    g.advance(23);
    assert.equal(g.race.best,best);
    assert.ok(!g.race.won);
    assert.equal(g.race.blue,2);
    assert.ok(g.race.red<2);
  }
});

test("Glasshouse B1: a separate race wing is reachable from the lift without opening the cellar",()=>{
  const p={...home.truck,...liftAt(villa,1),height:circuitY};
  let t=320;
  const tick=()=>parkingLot.update(p,home.truck,t+=.1,true);
  tick();
  const route=(stop:"Race"|"Lift")=>{
    const trail=deckTrail(villa,1,stop,"bronco")(parkingLot.pass!.plan!.player)!;
    for(const q of trail.path.slice(1)){
      const {x,z}=p,end=worldPoint(villa,q.u,q.v);
      const n=Math.ceil(Math.hypot(end.x-x,end.z-z)*10);
      for(let i=1;i<=n;i++){
        p.x=x+(end.x-x)*i/n;p.z=z+(end.z-z)*i/n;
        assert.equal(parkingY(p.x,p.z,circuitY),circuitY);
        assert.ok(!blocked(p.x,p.z,circuitY,.29),"blocked at "+p.x+","+p.z);
      }
      tick();
    }
  };
  route("Race");
  assert.ok(!world.getObjectByName(collectionName)?.visible);
  assert.ok(blocked(p.x,p.z,circuitY,1.05));
  const place=parkingLot.encounter(p,home.truck)!.place!;
  assert.ok(place.race);
  assert.deepEqual(place.stool,circuitPoint(racingSeat,0));
  assert.ok(blocked(place.stool.x,place.stool.z,circuitY,.29));
  const car=world.getObjectByName("Club / Red")!;
  const start=car.position.clone();
  place.service!().use();
  tick();
  assert.ok(car.position.equals(start),"clock paused while away from controls");
  const position={...p};
  Object.assign(p,place.stool);
  for(let i=0;i<11;i++)tick();
  assert.ok(!car.position.equals(start));
  assert.equal(place.service!().action,"Brake now");
  for(const aspect of [.46,.74,1,1.7,2.27]){
    const camera=new T.PerspectiveCamera(raceLens(aspect),aspect,.001,1e5);
    raceCamera(camera,circuitY);
    camera.updateMatrixWorld();
    for(const dx of [-diorama.halfDepth,diorama.halfDepth])for(const dz of [-diorama.halfWidth,diorama.halfWidth]){
      const {x,z}=circuitPoint(diorama.x+dx,dz);
      const v=new T.Vector3(x*unitsPerMetre,(circuitY+diorama.y)*unitsPerMetre+
        vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius,z*unitsPerMetre).project(camera);
      assert.ok(Math.abs(v.x)<.94 && Math.abs(v.y)<.93,"whole track visible at "+aspect);
    }
  }
  Object.assign(p,position);
  tick();route("Lift");
  parkingLot.update(home.truck,home.truck,t+1,false);
  assert.ok(!world.getObjectByName(car.name));
});

test("Exchange B9: follow the bay map into the gem gallery, turn each stone and return to the lift",()=>{
  const handlers={addEventListener(){},removeEventListener(){}};
  Object.assign(globalThis,{window:handlers});
  const session=streetSession();
  const walk=walkingCamera(session,new T.PerspectiveCamera(),handlers as HTMLCanvasElement);
  const driver={...home.truck,...worldPoint(exchange,31,0),height:floorY(exchange,1)};
  const sim={blocked,cafes:[{...home.truck,side:1}],ding(){}} as unknown as ReturnType<typeof createCity>;
  assert.ok(walk.enter(sim,driver));
  const p=session.pose!;
  Object.assign(p,liftAt(exchange,1));
  let time=180;
  function tick(n=1){
    for(let j=0;j<n;j++){
      time+=.05;
      parkingLot.update(p,driver,time,true);
      session.encounter=parkingLot.encounter(p,driver);
      walk.update(sim,driver,.05);
    }
  }
  function act(name:string){
    assert.equal(session.encounter?.action,name);
    session.action=true;tick(2);
  }
  session.liftFloor=9;
  session.action=true;tick(2);
  assert.equal(p.height,floorY(exchange,9));
  assert.equal(session.encounter?.lift?.parked,1);
  const to=(u:number,v:number)=>{
    const {x,z}=worldPoint(exchange,u,v);
    session.keys.add("w");
    for(let j=0;j<465 && Math.hypot(p.x-x,p.z-z)>.082;j++){
      p.heading=Math.atan2(p.z-z,p.x-x);
      tick();
    }
    session.keys.clear();tick();
    assert.ok(Math.hypot(p.x-x,p.z-z)<.12,"approaching "+u+","+v+" from "+JSON.stringify(parkingLot.pass?.plan?.player));
    assert.equal(p.height,floorY(exchange,9));
    assert.ok(parkingLot.pass?.plan?.walking);
  };
  const route=(where:"Lift"|"Vault")=>{
    const path=deckTrail(exchange,9,where,"sierra")(parkingLot.pass!.plan!.player)?.path;
    assert.ok(path?.length);
    for(const q of path.slice(1))to(q.u,q.v);
  };
  const local=(x:number,z:number)=>to(vault.entry+x,vault.centre+z);
  route("Vault");
  assert.ok(Math.abs(parkingLot.pass!.plan!.player.u-threshold.u)<.35);
  const {x,z}=worldPoint(exchange,vault.entry+.41,vault.centre);
  assert.equal(parkingY(x,z,floorY(exchange,8)),undefined);
  assert.ok(blocked(x,z,p.height,.29));
  const disc=world.getObjectByName(lockName)!;
  assert.equal(disc.position.z,vault.centre);
  act("Open vault");tick(12);
  assert.ok(blocked(x,z,p.height,.29));
  assert.ok(disc.children[1].rotation.x>4);
  tick(46);
  assert.ok(!blocked(x,z,p.height,.29));
  assert.ok(blocked(x,z,p.height,1.15),"no vehicles inside the vault");
  local(.39,0);
  act("Close vault");tick(57);
  assert.ok(!blocked(x,z,p.height,.29),"safety beam across sill");
  local(3.14,0);tick(53);
  assert.ok(blocked(x,z,p.height,.29));
  const hall=world.getObjectByName(hallName)!;
  assert.ok(hall.visible && enclosed(exchange,p));
  for(const i of [0,2,3,1]){
    const g=stones[i],object=hall.getObjectByName(g.name)!;
    const initial=object.rotation.y;
    if(i===3)local(12.961,0);
    local(g.x+(i<2 ? -1.55:1.55),g.z);
    assert.equal(session.encounter?.name,g.name);
    act("Turn gem");tick(28);
    assert.ok(object.rotation.y>initial+1.5);
    if(i===0 || i===3){
      const aisle=g.z+1.378*Math.sign(g.z);
      local(i===0 ? 2.76:12.961,aisle);
      local(i===0 ? 5.63:9.89,aisle);
      local(iris.x,g.z);
      local(i===0 ? 9.89:5.63,aisle);
      local(i===0 ? 12.961:2.76,aisle);
    }
  }
  local(2.81,0);local(iris.x-2.14,0);
  const star=hall.getObjectByName("Alder Reserve / North Star")!;
  act("Stop orbits");
  const theta=star.rotation.y;
  tick(12);assert.equal(star.rotation.y,theta);
  act("Start orbits");tick(12);assert.ok(star.rotation.y>theta);
  local(2.11,0);act("Open vault");tick(52);
  route("Lift");act("Lift to Street lobby");
  assert.equal(p.height,0);
  assert.equal(world.getObjectByName(hallName),undefined);
  walk.dispose();
});

test("Beacon Square B4: walk around the turntable, configure a car and collect at the ramp",()=>{
  const p={...home.truck,...liftAt(beacon,0),height:0};
  const driver={...home.truck,...worldPoint(beacon,32,0),height:floorY(beacon,1)};
  const edge=city.studio.front!;
  const sidewalk={...p,x:edge.x+1.7,z:edge.z+14.5};
  const street=world.getObjectByName("Beacon Studio / Street window")!;
  const samples=street.getObjectByName("Beacon Studio / Paint samples") as T.InstancedMesh;
  assert.equal(samples.count,swatches.length);
  assert.equal(world.getObjectByName("Beacon Square / Chroma"),undefined);
  const matrix=new T.Matrix4();
  const color=new T.Color();
  for(let i=0;i<samples.count;i++){
    samples.getMatrixAt(i,matrix);
    samples.getColorAt(i,color);
    assert.equal("#"+color.getHexString(),swatches[i][1]);
    sidewalk.z=edge.z+matrix.elements[12];
    assert.ok(!blocked(sidewalk.x,sidewalk.z,0,.29));
    assert.ok(blocked(edge.x,sidewalk.z,0,.29));
    assert.ok(!blocked(beacon.x,sidewalk.z,parkingY(beacon.x,sidewalk.z,0)??0,1.26));
    const pick=parkingLot.encounter(sidewalk,driver)!;
    assert.equal(pick.name,"Beacon Studio");
    assert.match(pick.use!(),new RegExp(swatches[i][0]));
    assert.equal(parkingLot.encounter(sidewalk,driver)!.action,"");
  }
  assert.equal(parkingLot.encounter({...sidewalk,x:edge.x+4},driver)?.name,undefined);
  assert.notEqual(parkingLot.encounter({...sidewalk,height:floorY(beacon,1)},driver)?.name,"Beacon Studio");
  assert.equal(world.getObjectByName("Beacon Square / Chroma"),undefined);
  const enter=liftPrompt(beacon,p,driver)!.lift!;
  assert.match(enter.select(4),/Paint/);
  let time=790;
  const tick=()=>parkingLot.update(p,driver,time+=.091,true)!;
  tick();
  const walk=(dest:"Paint"|"Lift")=>{
    const plan=parkingLot.pass!.plan!;
    const path=deckTrail(beacon,4,dest,"bronco")(plan.player)!.path;
    for(const pos of path.slice(1)){
      const {x,z}=p,to=worldPoint(beacon,pos.u,pos.v);
      const steps=Math.ceil(Math.hypot(to.x-x,to.z-z)*8);
      for(let j=1;j<=steps;j++){
        p.x=x+(to.x-x)*j/steps;
        p.z=z+(to.z-z)*j/steps;
        assert.equal(parkingY(p.x,p.z,p.height),pickup.height);
        assert.ok(!blocked(p.x,p.z,p.height,.29));
      }
      tick();
    }
  };
  walk("Paint");
  const encounter=()=>parkingLot.encounter(p,driver)!;
  const remote=encounter().atelier!,fob=encounter().fob!;
  const centre=paintSpot(plinthB4.x,0);
  assert.equal(fob.pickup,pickup);
  assert.ok(blocked(centre.x,centre.z,pickup.height,.29));
  assert.equal(parkingY(centre.x,centre.z,floorY(beacon,3)),undefined);
  assert.ok(blocked(p.x,p.z,p.height,1.1));
  const display=()=>tick().find(c=>c.x===centre.x && c.z===centre.z)!;
  assert.equal(display().paint,swatches[swatches.length-1][1]);
  const initial=display().heading;
  assert.notEqual(display().heading,initial);
  remote.spinning=false;
  assert.equal(display().heading,display().heading);
  remote.change(1);
  remote.select(swatches[3][1]);
  assert.equal(display().display,studioModels[1]);
  assert.equal(display().paint,swatches[3][1]);
  assert.equal(encounter().use!(),swatches[4][0]);
  assert.equal(encounter().fob,fob);
  assert.equal(display().paint,swatches[4][1]);
  for(let j=0;j<120;j++){
    const a=j*Math.PI/60;
    const c=paintSpot(plinthB4.x+Math.cos(a)*4.36,Math.sin(a)*4.36);
    assert.equal(siteAt(c.x,c.z),beacon);
    assert.ok(!blocked(c.x,c.z,pickup.height,.34));
  }
  walk("Lift");
  assert.equal(liftPrompt(beacon,p,driver)!.lift!.select(0).length>0,true);
  tick();
  assert.equal(world.getObjectByName("Beacon Square / Chroma"),undefined);
  for(let u=-7;u<=26;u+=.25){
    const y=rampY(beacon,4,u);
    assert.ok(!blocked(pickup.x,beacon.z+u,y,1.26));
  }
});

test("duckpin scoring distinguishes a miss, strike, spare and a third roll on all refresh rates",()=>{
  for(const hz of [15,60,120]){
    const match=game(0);
    const aim=(v:number)=>{
      for(let i=0;i<7*hz && Math.abs(match.target()-v)>.053;i++)match.advance(1/hz);
      assert.ok(Math.abs(match.target()-v)<.053);
      assert.equal(match.phase,"aim");
      match.service().use();
      match.service().use();
      assert.equal(match.service().action,"");
      for(let i=0;i<4*hz;i++)match.advance(1/hz);
    };
    aim(0);
    assert.equal(match.score,15);
    assert.equal(match.round,2);
    aim(.99);
    assert.equal(match.score,15);
    assert.equal(match.roll,2);
    aim(0);
    assert.equal(match.score,27);
    aim(-.95);aim(.97);aim(0);
    assert.equal(match.score,37);
    assert.equal(match.phase,"finished");
    match.service().use();
    assert.equal(match.score,0);
    assert.equal(match.round,1);
    assert.ok(match.rack.every(p=>!p.cleared && !p.down));
  }
});

test("Ember B4: follow the walking route to three seats, flip each course and serve it to the right guest",()=>{
  const p={...home.truck,...liftAt(ember,0),height:0};
  const car={...home.truck,...worldPoint(ember,31,2),height:floorY(ember,1)};
  let t=100;
  const tick=()=>parkingLot.update(p,car,t+=.1,true);
  const lift=()=>liftPrompt(ember,p,car)!.lift!;
  assert.match(lift().select(4),/Chef's counter/);
  tick();
  function to(q:{x:number;z:number}){
    const {x,z}=p;
    const n=Math.ceil(Math.hypot(q.x-x,q.z-z)*10);
    for(let i=1;i<=n;i++){
      p.x=x+(q.x-x)*i/n;p.z=z+(q.z-z)*i/n;
      assert.equal(parkingY(p.x,p.z,p.height),floorY(ember,4));
      assert.ok(!blocked(p.x,p.z,p.height,.29),"blocked at "+p.x+","+p.z);
    }
    tick();
  }
  function route(stop:"Lift"|"Grill"){
    const path=deckTrail(ember,4,stop,"bronco")(parkingLot.pass!.plan!.player)!.path;
    for(const q of path.slice(1))to(worldPoint(ember,q.u,q.v));
  }
  route("Grill");
  assert.ok(blocked(p.x,p.z,p.height,1.29));
  assert.equal(parkingY(p.x,p.z,floorY(ember,3)),undefined);
  const counter=world.getObjectByName("Ember / Teppanyaki")!;
  const order=parkingLot.encounter(p,car)!.place!.service!;
  for(const meal of courses){
    assert.equal(order().action,"Order "+meal.name);
    order().use();
    const food=counter.getObjectByName("Ember / "+meal.name+" / 1")!;
    for(let j=0;j<32;j++)tick();
    assert.ok(food.visible && food.position.y>1.3);
    assert.ok(parkingLot.sizzle>0);
    assert.equal(order().action,"");
    order().use();
    for(let j=0;j<45;j++)tick();
    assert.equal(order().action,"Taste");
    assert.equal(parkingLot.sizzle,0);
    assert.ok(Math.abs(food.position.x-plate)<.001);
    assert.equal(order().use(),meal.note);
    tick();
    assert.ok(!food.visible);
  }
  for(const z of stools){
    to(grillSpot(7,z));
    const seat=parkingLot.encounter(p,car)!.place!;
    assert.ok(blocked(seat.stool.x,seat.stool.z,p.height,.29));
    assert.equal(seat.service!().action,"Order Miso salmon");
    seat.service!().use();
  }
  to(grillSpot(7,0));
  route("Lift");
  lift().select(0);tick();
  assert.ok(!world.getObjectByName(counter.name));
});

test("Tidewater B6: walk the Dive route, tune the listening seats and walk up to the glass",()=>{
  const p={...home.truck,...liftAt(tidewater,0),height:0};
  const car={...home.truck,...worldPoint(tidewater,31,2),height:floorY(tidewater,1)};
  let t=162;
  const tick=()=>parkingLot.update(p,car,t+=.1,true);
  const lift=()=>liftPrompt(tidewater,p,car)!.lift!;
  assert.match(lift().select(6),/Orca lounge/);
  tick();
  const to=(q:{x:number;z:number})=>{
    const {x,z}=p;
    const n=Math.ceil(Math.hypot(q.x-x,q.z-z)*10);
    for(let i=1;i<=n;i++){
      p.x=x+(q.x-x)*i/n;p.z=z+(q.z-z)*i/n;
      assert.equal(parkingY(p.x,p.z,p.height),floorY(tidewater,6));
      assert.ok(!blocked(p.x,p.z,p.height,.29),"blocked at "+p.x+","+p.z);
    }
    tick();
  };
  function route(stop:"Dive"|"Lift"){
    const path=deckTrail(tidewater,6,stop,"bronco")(parkingLot.pass!.plan!.player)!.path;
    for(const q of path.slice(1))to(worldPoint(tidewater,q.u,q.v));
  }
  route("Dive");
  assert.ok(parkingLot.encounter(p,car)?.place);
  assert.ok(blocked(p.x,p.z,p.height,1.29));
  assert.equal(parkingY(p.x,p.z,floorY(tidewater,5)),undefined);
  const whales=world.getObjectByName("Tidewater / Pod") as T.InstancedMesh;
  const start=whales.instanceMatrix.array.slice();
  assert.equal(whales.count,3);
  let notes=0;
  const play=underwaterAudio(()=>notes++);
  for(const z of diveSeats){
    to(diveSpot(diveChair-1.23,z));
    const seat=parkingLot.encounter(p,car)!.place!;
    assert.deepEqual(seat.stool,diveSpot(diveChair,z));
    assert.ok(blocked(seat.stool.x,seat.stool.z,p.height,.29));
    for(const [i,channel] of channels.entries()){
      const tune=seat.service!();
      assert.equal(tune.action,channel.name);
      tune.use();tick();
      const before=notes;
      play(parkingLot.hydrophone);
      if(channel.name==="Mute")assert.equal(parkingLot.hydrophone,undefined);
      else{
        assert.equal(parkingLot.hydrophone!.channel,i);
        assert.ok(notes>before);
        const count=notes;
        tick();play(parkingLot.hydrophone);
        assert.equal(notes,count,"do not retrigger a phrase every frame");
      }
    }
  }
  assert.notDeepEqual(whales.instanceMatrix.array,start);
  to(diveSpot(9.4,1.57));
  to(diveSpot(13.46,1.57));
  to(diveSpot(13.46,0));
  const rail=diveSpot(13.93,0);
  assert.ok(blocked(rail.x,rail.z,p.height,.29));
  route("Lift");
  lift().select(0);tick();
  assert.ok(!world.getObjectByName(whales.name));
  assert.equal(parkingLot.hydrophone,undefined);
});

test("Rialto B8: walk the deck route, play each lane independently, release the club on exit",()=>{
  const p={...home.truck,...liftAt(rialto,0),height:0};
  const car={...home.truck,...worldPoint(rialto,31,2),height:floorY(rialto,1)};
  let t=110;
  const tick=()=>parkingLot.update(p,car,t+=.05,true);
  const lift=()=>liftPrompt(rialto,p,car)!.lift!;
  assert.match(lift().select(8),/Duckpin/);
  tick();
  const walkTo=(q:{x:number;z:number})=>{
    const {x,z}=p;
    const n=Math.ceil(Math.hypot(q.x-x,q.z-z)*10);
    for(let i=1;i<=n;i++){
      p.x=x+(q.x-x)*i/n;p.z=z+(q.z-z)*i/n;
      assert.equal(parkingY(p.x,p.z,p.height),floorY(rialto,8));
      assert.ok(!blocked(p.x,p.z,p.height,.29),"blocked at "+p.x+","+p.z);
    }
    tick();
  };
  function route(stop:"Lift"|"Bowl"){
    const path=deckTrail(rialto,8,stop,"bronco")(parkingLot.pass!.plan!.player)!.path;
    for(const step of path.slice(1))walkTo(worldPoint(rialto,step.u,step.v));
  }
  route("Bowl");
  assert.ok(blocked(p.x,p.z,p.height,1.19));
  assert.equal(parkingY(p.x,p.z,floorY(rialto,7)),undefined);
  const pins=world.getObjectByName("Rialto / Pins") as T.InstancedMesh;
  assert.equal(pins.count,30);
  let disposed=false;
  pins.addEventListener("dispose",()=>{disposed=true;});
  for(const [j,z] of lanes.entries()){
    walkTo(bowlSpot(2,z));
    const seat=parkingLot.encounter(p,car)!.place!;
    assert.ok(seat.name.startsWith("Lane 0"+(j+1)));
    assert.ok(blocked(seat.stool.x,seat.stool.z,p.height,.29));
    const act=seat.service!;
    assert.match(act().line,/Rack 1 .*Roll 1 .*0 pts/);
    act().use();
    for(let i=0;i<10;i++)tick();
    const ball=world.getObjectByName("Rialto / Ball "+(j+1))!;
    assert.ok(ball.position.x>6 && ball.visible);
    assert.equal(parkingLot.bowling?.launch,j+1);
    for(let i=0;i<67;i++)tick();
    assert.equal(parkingLot.bowling?.sweep,j+1);
    assert.equal(act().action,"Roll ball");
    assert.doesNotMatch(act().line,/Rack 1 .*Roll 1/);
  }
  walkTo(bowlSpot(2,0));
  route("Lift");
  lift().select(0);tick();
  assert.equal(world.getObjectByName("Rialto / Pins"),undefined);
  assert.equal(parkingLot.bowling,undefined);
  assert.ok(disposed);
});

test("Aurora B12: follow Stars, watch from every seat, pause the orrery, walk back and release the projection",()=>{
  const p={...home.truck,...liftAt(aurora,0),height:0};
  const driver={...home.truck,...worldPoint(aurora,31,0),height:floorY(aurora,1)};
  const elevator=()=>liftPrompt(aurora,p,driver)!.lift!;
  let time=731;
  const tick=()=>parkingLot.update(p,driver,time+=.04,true);
  const ask=()=>parkingLot.encounter(p,driver)!;
  assert.match(elevator().select(12),/Planetarium/);
  tick();
  function walkTo(point:{x:number;z:number}){
    const {x,z}=p;
    const steps=Math.ceil(Math.hypot(point.x-x,point.z-z)*9);
    for(let i=1;i<=steps;i++){
      p.x=x+(point.x-x)*i/steps;
      p.z=z+(point.z-z)*i/steps;
      assert.equal(parkingY(p.x,p.z,p.height),domeY);
      assert.ok(!blocked(p.x,p.z,p.height,.29),"blocked at "+p.x+","+p.z);
    }
    tick();
  }
  function route(stop:"Stars"|"Lift"){
    const plan=parkingLot.pass!.plan!;
    const path=deckTrail(aurora,12,stop,"bronco")(plan.player)!.path;
    for(const step of path.slice(1))walkTo(worldPoint(aurora,step.u,step.v));
  }
  route("Stars");
  const sky=world.getObjectByName("Aurora / Sky") as T.Mesh<T.SphereGeometry,T.ShaderMaterial>;
  const {mode,atlas}=sky.material.uniforms;
  let disposed=false;
  atlas.value.addEventListener("dispose",()=>{disposed=true;});
  assert.equal(mode.value,0);
  assert.ok(blocked(p.x,p.z,domeY,1.19));
  assert.equal(parkingY(p.x,p.z,floorY(aurora,11)),undefined);
  for(const [i,{x,z}] of recliners.entries()){
    const aisle=x<6 ? 6.014:6.226;
    walkTo(domeSpot(aisle,0));
    walkTo(domeSpot(aisle,z));
    const centre=domeSpot(x,z);
    assert.ok(blocked(centre.x,centre.z,domeY,.29));
    assert.equal(ask().action,"Recline");
    const seat=sit(p,ask().place)!;
    assert.equal(seat.name,"Aurora / Seat 0"+(i+1));
    assert.ok(p.pitch>.53 && p.heading<0);
    const next=(i+1)%programs.length;
    assert.ok(seat.service!().use().includes(programs[next]));
    tick();
    assert.equal(mode.value,next);
    Object.assign(p,seat.returnTo);
    walkTo(domeSpot(aisle,0));
  }
  walkTo(domeSpot(sun-1.77,0));
  const orbit=world.getObjectByName("Aurora / Orbit 3")!;
  const before=orbit.rotation.y;
  assert.match(ask().use!(),/paused/);tick();
  assert.equal(orbit.rotation.y,before);
  assert.match(ask().use!(),/motion/);tick();
  assert.notEqual(orbit.rotation.y,before);
  route("Lift");elevator().select(0);tick();
  Object.assign(p,home.truck);tick();
  assert.ok(disposed);
  assert.equal(world.getObjectByName("Aurora / Sky"),undefined);
});

test("Orchard House: walk from the lift, order three desserts and sit at all four tables",()=>{
  const p={...home.truck,...liftAt(orchard,0),height:0};
  const driver={...home.truck,...worldPoint(orchard,31,0),height:floorY(orchard,1)};
  const elevator=()=>liftPrompt(orchard,p,driver)!.lift!;
  let time=761;
  const tick=()=>parkingLot.update(p,driver,time+=.04,true);
  assert.match(elevator().select(3),/tea room/);
  tick();
  function walkTo(point:{x:number;z:number}){
    const {x,z}=p;
    const steps=Math.ceil(Math.hypot(point.x-x,point.z-z)*8);
    for(let i=1;i<=steps;i++){
      p.x=x+(point.x-x)*i/steps;
      p.z=z+(point.z-z)*i/steps;
      assert.equal(parkingY(p.x,p.z,p.height),teaY);
      assert.ok(!blocked(p.x,p.z,p.height,.29),"walking to "+point.x+","+point.z);
    }
    tick();
  }
  const route=(dest:"Tea"|"Lift")=>{
    const plan=parkingLot.pass!.plan!;
    const path=deckTrail(orchard,3,dest,"bronco")(plan.player)!.path;
    for(const step of path.slice(1))walkTo(worldPoint(orchard,step.u,step.v));
  };
  route("Tea");
  assert.equal(parkingLot.pass!.plan!.player.u,teaStop.u);
  const ask=()=>parkingLot.encounter(p,driver)!;
  const counter=teaSpot(11.3,0);
  assert.ok(blocked(counter.x,counter.z,teaY,.29));
  assert.ok(blocked(p.x,p.z,teaY,1.21));
  assert.equal(parkingY(p.x,p.z,floorY(orchard,2)),undefined);
  for(const [i,table] of teaTables.entries()){
    const sweet=sweets[i%sweets.length];
    walkTo(teaSpot(10.16,sweet.v));
    assert.match(ask().use!(),new RegExp(sweet.name));
    walkTo(teaSpot(10,0));
    walkTo(teaSpot(table.x,0));
    walkTo(teaSpot(table.x,Math.sign(table.z)*1.97));
    const centre=teaSpot(table.x,table.z);
    assert.ok(blocked(centre.x,centre.z,teaY,.29));
    const seat=sit(p,ask().place)!;
    assert.match(seat.service!().use(),new RegExp(sweet.name));
    tick();
    assert.ok(world.getObjectByName("Le Verger / "+sweet.name)?.visible);
    const next=sweets[(i+1)%sweets.length];
    assert.match(seat.service!().use(),new RegExp(next.name));
    tick();
    assert.ok(!world.getObjectByName("Le Verger / "+sweet.name)?.visible);
    assert.ok(world.getObjectByName("Le Verger / "+next.name)?.visible);
    Object.assign(p,seat.returnTo);
    walkTo(teaSpot(table.x,0));
    walkTo(teaSpot(10,0));
  }
  route("Lift");
  elevator().select(0);tick();
  assert.equal(world.getObjectByName("Orchard House / Le Verger")?.visible,false);
  Object.assign(p,home.truck);tick();
  assert.equal(world.getObjectByName("Orchard House / Le Verger"),undefined);
});

test("Regent Grand: follow the map, cue the trio, sit at a booth and leave via B5 lift",()=>{
  const p={...home.truck,...liftAt(regent,0),height:0};
  const driver={...home.truck,...worldPoint(regent,31,0),height:floorY(regent,1)};
  const elevator=()=>liftPrompt(regent,p,driver)!.lift!;
  let time=820;
  const tick=()=>parkingLot.update(p,driver,time+=.04,true);
  assert.match(elevator().select(5),/Jazz/);
  tick();
  function walkTo(point:{x:number;z:number}){
    const {x,z}=p;
    const steps=Math.ceil(Math.hypot(point.x-x,point.z-z)*8);
    for(let i=1;i<=steps;i++){
      p.x=x+(point.x-x)*i/steps;
      p.z=z+(point.z-z)*i/steps;
      assert.equal(parkingY(p.x,p.z,p.height),jazzY);
      assert.ok(!blocked(p.x,p.z,p.height,.29),"walking to "+point.x+","+point.z);
    }
    tick();
  }
  const route=(dest:"Jazz"|"Lift")=>{
    const plan=parkingLot.pass!.plan!;
    assert.ok(plan.walking);
    const path=deckTrail(regent,5,dest,"bronco")(plan.player)!.path;
    for(const step of path.slice(1))walkTo(worldPoint(regent,step.u,step.v));
  };
  route("Jazz");
  assert.equal(parkingLot.pass!.plan!.player.u,songbook.u);
  const ask=()=>parkingLot.encounter(p,driver)!;
  const keyboard=world.getObjectByName("Regent / Player piano") as T.InstancedMesh;
  const rest=keyboard.instanceMatrix.array.slice();
  assert.match(ask().use!(),/Night Ferry/);tick();
  assert.notDeepEqual(keyboard.instanceMatrix.array,rest);
  let notes=0;
  const play=trio(()=>{notes++;});
  const pulse=()=>play(parkingLot.jazz);
  pulse();const first=notes;assert.ok(first>0);
  tick();pulse();assert.equal(notes,first);
  walkTo(spot(3.83,-1.527));
  const seat=sit(p,ask().place)!;
  assert.equal(p.height,jazzY);
  assert.ok(seat.cup.y<jazzY+1 && seat.cup.y>jazzY+.91);
  assert.match(seat.service!().use(),/Lake Waltz/);tick();
  assert.match(seat.service!().use(),/break/);tick();
  assert.match(seat.service!().use(),/Night Ferry/);tick();
  Object.assign(p,seat.returnTo);
  walkTo(spot(10.432,.319));
  assert.match(ask().use!(),/Lake Waltz/);tick();pulse();assert.ok(notes>first);
  const stage=spot(11.57,0),bar=spot(5.636,4.323);
  assert.ok(blocked(stage.x,stage.z,jazzY,.29) && blocked(bar.x,bar.z,jazzY,.29));
  assert.ok(blocked(p.x,p.z,jazzY,1.21));
  assert.equal(parkingY(p.x,p.z,floorY(regent,4)),undefined);
  route("Jazz");
  assert.match(ask().use!(),/break/);tick();
  assert.equal(parkingLot.jazz,undefined);
  assert.deepEqual(keyboard.instanceMatrix.array,rest);
  ask().use!();tick();
  route("Lift");elevator().select(0);tick();
  assert.equal(parkingLot.jazz,undefined);
  assert.equal(world.getObjectByName("Regent / Player piano"),undefined);
});

test("Alder Quay: lift to B6, walk through the tank and feed the school, return to the street",()=>{
  const p={...home.truck,...liftAt(quay,0),height:0};
  const driver={...home.truck,...worldPoint(quay,31,0),height:floorY(quay,1)};
  const elevator=()=>liftPrompt(quay,p,driver)!.lift!;
  let time=400;
  const tick=(n=1)=>{for(let j=0;j<n;j++)parkingLot.update(p,driver,time+=.1,true);};
  assert.match(elevator().select(6),/Alder Reef/);
  tick();
  function walkTo(u:number,v:number){
    const point=worldPoint(quay,u,v),{x,z}=p;
    const steps=Math.ceil(Math.hypot(point.x-x,point.z-z)*8);
    for(let i=1;i<=steps;i++){
      p.x=x+(point.x-x)*i/steps;
      p.z=z+(point.z-z)*i/steps;
      assert.equal(siteAt(p.x,p.z),quay);
      assert.equal(parkingY(p.x,p.z,p.height),floorY(quay,6));
      assert.ok(!blocked(p.x,p.z,p.height,.29),"walking to "+u+","+v);
    }
    tick();
    assert.ok(parkingLot.pass?.plan?.walking);
  }
  const route=(destination:"Lift"|"Reef")=>{
    const path=deckTrail(quay,6,destination,"bronco")(parkingLot.pass!.plan!.player)!.path;
    for(const step of path.slice(1))walkTo(step.u,step.v);
  };
  route("Reef");
  assert.ok(Math.abs(parkingLot.pass!.plan!.player.u-feeding.u)<.3);
  assert.match(parkingGuide(p)!.text,/Alder Reef/);
  const ask=()=>parkingLot.encounter(p,driver)!;
  const shoal=world.getObjectByName(feederName) as T.InstancedMesh;
  function width(){
    const z=Array.from({length:shoal.count},(_,i)=>shoal.instanceMatrix.array[i*16+14]);
    return Math.max(...z)-Math.min(...z);
  }
  assert.equal(ask().action,"Feed fish");
  assert.ok(width()>7);
  ask().use!();tick(45);
  assert.equal(ask().action,"Watch shoal");
  assert.ok(width()<2.9);
  tick(105);
  assert.ok(width()>7);
  const q=worldPoint(quay,reef.entry+5,reef.centre);
  assert.equal(parkingY(q.x,q.z,floorY(quay,5)),undefined);
  assert.ok(blocked(q.x,q.z,p.height,1));
  assert.ok(blocked(q.x+1.55,q.z,p.height,.29));
  walkTo(reef.entry+2,reef.centre);
  assert.equal(ask().action,"Night dive");
  ask().use!();tick(20);
  assert.equal(ask().action,"Day dive");
  const sea=shoal.material as T.ShaderMaterial;
  assert.ok(sea.uniforms.dusk.value>.9);
  route("Lift");
  elevator().select(0);tick();
  assert.equal(p.height,0);
  assert.equal(world.getObjectByName(galleryName),undefined);
});

test("lift doors open for walkers, protect the jambs and retain floor controls from inside",()=>{
  for(const g of [villa,exchange,...terraces]){
    const n=g.levels,{u,v}=cab(g),height=floorY(g,n);
    const at=(x:number,d:number)=>({...home.truck,...worldPoint(g,u+x,v+d),height});
    const driver=at(8,-7),walker=at(0,-1.3);
    let t=0;
    const tick=(p=walker,walking=true)=>parkingLot.update(p,driver,t+=.1,walking);
    const solid=(x:number,d:number,r=.29)=>{
      const p=at(x,d);
      return blocked(p.x,p.z,height,r);
    };
    for(let i=0;i<15;i++)tick(walker,false);
    const deck=world.getObjectByName(g.name+" / "+floorName(g,n))!;
    const doors=deck.getObjectByName(leafName) as T.InstancedMesh;
    const spacing=()=>{
      const m=new T.Matrix4();doors.getMatrixAt(0,m);
      const x=m.elements[12];doors.getMatrixAt(1,m);
      return m.elements[12]-x;
    };
    const shut=spacing();
    assert.ok(solid(0,doorTrack));
    tick();tick();
    assert.ok(spacing()>shut && solid(0,doorTrack));
    for(let i=0;i<7;i++)tick();
    assert.ok(spacing()>shut+1.54);
    assert.ok(solid(0,doorTrack,.91) && solid(.62,doorTrack) && solid(0,1.246));
    for(let j=0;j<=24;j++){
      const d=-1.3+j*.095;
      assert.ok(!solid(0,d),g.name+" "+d);
      Object.assign(walker,at(0,d));
      tick();
      assert.equal(parkingLot.encounter(walker,driver)?.lift?.level,n);
    }
    assert.ok(deckTrail(g,n,"Lift","bronco")({u,v:v+.98}));
    parkingLot.encounter(walker,driver)!.lift!.select(0);
    assert.equal(walker.height,g.base);
    for(let i=0;i<16;i++)tick(driver);
    assert.equal(spacing(),shut);
    assert.ok(solid(0,doorTrack));
  }
});

test("B2 and the penthouse lifts open, admit guests and serve the correct return landing",()=>{
  let t=4;
  const check=(x:number,z:number,height:number,ride:(p:typeof home.truck)=>void)=>{
    const p={...home.truck,x,z:z-4,height};
    function tick(){
      t+=.1;
      labels(p.x,p.z,p.height,t);
      parkingLot.update(p,home.truck,t,true);
    }
    for(let i=0;i<15;i++)tick();
    assert.ok(blocked(x,z+doorTrack,height,.29));
    p.z=z-1;
    for(let i=0;i<15;i++)tick();
    for(let i=0;i<=17;i++){
      p.z=z-1+i*.1;
      tick();
      assert.ok(!blocked(x,p.z,height,.29));
    }
    assert.ok(blocked(x+.72,z+doorTrack,height,.29) && blocked(x,z+.98,height,.29));
    ride(p);
  };
  check(spaCentre.x,spaCentre.z+spaFace,spaY,p=>{
    parkingLot.encounter(p,home.truck)!.lift!.select(0);
    assert.equal(p.height,villa.base);
    assert.equal(p.x,liftAt(villa,0).x);
  });
  for(const h of hotels)for(const s of [-1,1]){
    const entry={...home.truck,...hotelLift(h,s)};
    labels.hotel(entry)!.use!();
    check(entry.x,h.z-32+suiteFace,h.floor,p=>{
      labels.hotel(p)!.use!();
      assert.equal(p.z,hotelLift(h,s).z);
      assert.equal(p.height,0);
    });
  }
});

test("street lift openings face the right way in both hotel wings, towers and parkades",()=>{
  let t=0;
  function enter(x:number,z:number,side:number,action:(p:typeof home.truck)=>string|undefined) {
    const p={...home.truck,x,z,height:0};
    const near=(d:number)=>Object.assign(p,{z:z+d*side});
    const wait=(d:number)=>{
      near(d);
      for(let j=0;j<15;j++){
        labels(x,p.z,0,t+=.1);
        parkingLot.update(p,home.truck,t,true);
      }
    };
    wait(-4.75);
    assert.ok(blocked(x,z+doorTrack*side,0,.3),"closed at "+x+","+z);
    wait(-1.39);
    for(let i=0;i<=20;i++){
      const d=-1.29+i*.102;
      near(d);
      assert.ok(!blocked(x,p.z,0,.3),"blocked at "+x+","+p.z);
    }
    assert.ok(blocked(x+.75,z+side*doorTrack,0,.3));
    assert.ok(blocked(x,z+side*.914,0,.3));
    assert.ok(action(p));
    assert.ok(Math.abs(p.height)>4);
    return p;
  }
  for(const g of structures){
    if(g.private)continue;
    const p=enter(g.x-(g.above ? 14:15),g.z+(g.above ? parkadeFace:lobbyFace-2),1,
      p=>parkingLot.encounter(p,home.truck)?.lift?.select(1));
    assert.equal(p.height,floorY(g,1));
  }
  for(const h of hotels)for(const side of [-1,1]){
    const p=enter(h.x-15,h.z+side*(32-lobbyFace),-side,p=>labels.hotel(p)?.use?.());
    assert.equal(p.height,h.floor);
    labels.hotel(p)!.use!();
    assert.equal(p.z,hotelLift(h,side).z);
  }
});

test("numbered bays share a sign atlas and old decks are released after leaving",()=>{
  const g=garages[1];
  for(let n=1;n<=g.levels;n++) {
    const p={...home.truck,...worldPoint(g,34,4),height:floorY(g,n)};
    parkingLot.update(p,p,n,true);
    const decks=world.children.filter(o=>o.name.startsWith(g.name+" / B"));
    assert.ok(decks.length<=4);
    const deck=decks.find(d=>d.name.endsWith("B"+n))!;
    assert.equal(deck.children.filter(o=>o instanceof T.Mesh && o.material.map).length,1);
  }
  parkingLot.update(home.truck,home.truck,21,false);
  assert.ok(!world.children.some(o=>o.name.startsWith(g.name+" / B")));
});

test("garage entrances are real holes through sidewalk, grass and mountain terrain",()=>{
  const down=new T.Raycaster();
  for(const g of garages) {
    const p={...home.truck,...worldPoint(g,8,0),height:rampY(g,1,8)};
    adjust(p.z);labels(p.x,p.z,p.height);
    parkingLot.update(p,p,1,false);
    world.updateMatrixWorld(true);
    const surfaces=world.children.filter(m=>m.visible &&
      (m instanceof T.Mesh || m.name===g.name+" / B1" || m.name===g.name+" / entrance"));
    for(const u of g.private ? [4.5,10,16,23,25.5]:[-8,-4,4.5,10,16,23,25.5]) {
      const {x,z}=worldPoint(g,u,1.48);
      down.set(new T.Vector3(x,g.base+.168,z),new T.Vector3(0,-1,0));
      const hit=down.intersectObjects(surfaces,true)[0];
      assert.ok(hit && Math.abs(hit.point.y-rampY(g,1,u))<.024,g.name+" "+u+" hit "+hit?.point.y+" / "+hit?.object.name);
    }
  }
});

test("street displays and concierge directions match the venue and lift without blocking the sidewalk",()=>{
  for(const g of garages.filter(g=>!g.private)){
    const title=attraction(g,g.levels)??"Parking";
    const level=floorName(g,g.levels);
    const room=world.getObjectByName("Lobby / "+g.name)!;
    assert.ok(room.getObjectByName("Directory / "+level+"    /    "+title.toUpperCase()),g.name);
    const {x,z}=room.position;
    for(const sign of [-1,1]){
      assert.ok(blocked(x+sign*5.062,z-1,0,.29),g.name);
      for(let s=0;s<=6;s+=.25)assert.ok(!blocked(x+sign*s,z-2.47,0,.29),g.name);
    }
    for(let s=-3;s<9;s+=.25)assert.ok(!blocked(x,z+s,0,.29),g.name);
    const visitor={x:x+5.13,z:z+12.313};
    assert.ok(!blocked(visitor.x,visitor.z,0,.29));
    let answer="";
    reception(visitor,0,()=>{},item=>{if(item.name===g.name+" / Concierge")answer=item.reply;},city.salons);
    assert.ok(answer.includes(level),g.name);
    const destination=annex(g,g.levels);
    if(destination)assert.ok(answer.includes(destination.label) && answer.includes(destination.stop),g.name);
  }
});

test("rain stops at both downtown awnings and only the street side of the waterfront and produce halls",()=>{
  const {cover,coverCount,move}=rainCover(labels.lobbyRoofs);
  const covered=(x:number,z:number)=>{
    move(x,z);
    return cover.value.slice(0,coverCount.value).some(v=>Math.abs(v.x-x)<v.z && Math.abs(v.y-z)<v.w);
  };
  const fronts=city.addresses.all.filter(a=>a.levels[0].frontage);
  assert.equal(fronts.length,4);
  for(const {roof,canopy} of labels.lobbyRoofs) {
    const single=fronts.some(a=>a.x===roof.x && a.z===roof.y);
    assert.ok(covered(roof.x,roof.y));
    for(const s of [-1,1]) {
      const outside=roof.y+s*(roof.w+1.8);
      assert.equal(covered(canopy.x,outside),!single || s===-1);
      if(single && s===-1){
        assert.ok(!covered(canopy.x,roof.y-roof.w-2.8));
        assert.ok(covered(canopy.x,roof.y+roof.w-.1));
      }
      assert.ok(!covered(roof.x+s*(roof.z-.5),outside));
    }
  }
  // Check the uniform budget in every 16 m cell across downtown and the pier.
  for(let x=-1824;x<=224;x+=16)for(let z=-1488;z<=-192;z+=16) {
    move(x,z);
    assert.ok(coverCount.value<=cover.value.length);
  }
  move(-1031.5,-824);
  assert.ok(coverCount.value>0);
  move(0,1300);
  assert.equal(coverCount.value,0);
});

test("Library Street and Union Square windows wrap corners but keep the lobby entrances clear",()=>{
  const glass=new Set<T.Material>();
  let corners=0,union=0;
  for(const room of world.children) {
    if(!room.name.startsWith("Lobby / "))continue;
    const street=room.getObjectByName("Union Square glazing") ? "Union Square":"Library Street";
    const panes=room.getObjectByName(street+" glazing");
    if(!panes)continue;
    assert.ok(panes instanceof T.InstancedMesh);
    assert.equal(panes.count,3);
    assert.ok(panes.material.transparent && !panes.material.depthWrite);
    glass.add(panes.material);
    const {x,z}=room.position;
    const matrix=new T.Matrix4();
    panes.getMatrixAt(2,matrix);
    const entry=city.addresses.all.find(a=>a.entry.x===x && Math.abs(a.entry.z-z)<2)!;
    const sign=room.children.find(m=>m.userData.entrance) as T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>;
    assert.equal(sign.material.map!.name,entry.name);
    const halfHeight=sign.geometry.parameters.height*sign.scale.y/2;
    assert.ok(sign.position.y+halfHeight<3.875 && sign.position.y-halfHeight>2.8);
    assert.ok(sign.geometry.parameters.width*Math.abs(sign.scale.x)<4.08);
    assert.ok(sign.scale.x*room.scale.z>0);
    assert.equal(room.name,"Lobby / "+entry.name);
    const side=Math.sign((street==="Union Square" ? -1110:-1000)-x);
    const facade=x+matrix.elements[12],mid=z+14*room.scale.z;
    assert.equal(Math.sign(facade-x),side);
    assert.ok(!blocked(facade+side,mid,.1,.39) && !blocked(x+11*side,mid,.14,.39));
    assert.ok(blocked(facade,mid,.14,.39) && blocked(facade,mid,1.6,.39));
    for(const sign of [-1,1])assert.ok(blocked(x+sign*5,z,.14,.39));
    assert.ok(!blocked(x,z,.14,.39));
    const print=room.getObjectByName(street+" print");
    assert.equal(!!print,side<0);
    if(print) {
      const original=room.getObjectByName("Lobby landscape") as T.Mesh;
      assert.ok(print instanceof T.Mesh);
      assert.equal(print.material,original.material);
      assert.ok(print.position.x<original.position.x);
      assert.equal(print.rotation.y,-original.rotation.y);
    }
    if(street==="Union Square"){
      const boxes=room.getObjectByName(street+" planters") as T.InstancedMesh;
      const run=Math.abs(matrix.elements[2]);
      assert.ok(run>=27.37);
      for(let i=0;i<boxes.count;i++){
        boxes.getMatrixAt(i,matrix);
        assert.ok(matrix.elements[14]>.81 && matrix.elements[14]<run+.81);
        assert.equal(Math.sign(matrix.elements[12]),side);
      }
      union++;
    }else corners++;
  }
  assert.equal(corners,10);
  assert.equal(union,15);
  assert.equal(glass.size,1);
});

test("lobby prints share a texture only when the artwork and lettering match",()=>{
  const rooms=world.children.filter(o=>o.name.startsWith("Lobby / "));
  const maps=new Set<T.Texture>(),gallery=new Set<T.Texture>(),desks=new Set<T.Texture>();
  for(const room of rooms) {
    labels(room.position.x,room.position.z,0);
    let pictures=0;
    for(const mesh of room.children) {
      if(!(mesh instanceof T.Mesh))continue;
      const map=mesh.material.map as T.Texture|undefined;
      if(!map)continue;
      if(map.image.width===1024 && map.image.height===384) {
        gallery.add(map);
        if(mesh.name!=="Library Street print" && mesh.name!=="Union Square print")pictures++;
      }
      if(mesh.name==="Valet sign")desks.add(map);
      if(mesh.name==="Lettering" && mesh.position.x===5.11)maps.add(map);
    }
    assert.equal(pictures,1,room.name);
  }
  assert.equal(gallery.size,lobbyStyles.length);
  assert.equal(maps.size,lobbyStyles.length,"concierge lettering uses each wood background");
  assert.equal(desks.size,1);
  for(const hotel of hotels) {
    const room=world.getObjectByName("Lobby / "+hotel.name)!;
    const signs=room.children.filter(m=>m.name==="Lettering") as T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[];
    const name=signs.find(m=>m.position.y===4.738)!;
    const lift=signs.find(m=>m.position.y===2.787)!;
    assert.ok(name.material.map);
    assert.notEqual(name.material,lift.material);
    assert.equal(name.material.map,lift.material.map);
    assert.notEqual(name.material.map,signs.find(m=>m.position.y===2.064)!.material.map);
  }
});

test("downtown interior walkways stay accessible and covered drive-throughs reach both streets",()=>{
  const rooms=world.children.filter(m=>m.name.startsWith("Lobby / "));
  assert.ok(rooms.length>200);
  for(const room of rooms) {
    const {x,z}=room.position;
    for(const u of [1,4,7,9])
      assert.ok(!blocked(x,z+room.scale.z*u,0,.29),room.name+" "+x+" "+z);
  }
  for(const [i,{name,x,z}] of hotels.entries()) {
    assert.equal(rooms.filter(r=>r.name==="Lobby / "+name).length,2);
    const guide=directions(name);
    guide.update(arrivals[i]);
    assert.equal(guide.state.instruction,"Arrived");
    for(let j=-47;j<=47;j++)assert.ok(!blocked(x,z+j,0,1.23));
    for(const s of [-1,1]){
      const lane={...home.truck,...arrivals[i],z:z+s*(32-crossing)};
      const exit=curbside(lane,blocked);
      assert.ok(exit && Math.hypot(exit.x-lane.x,exit.z-lane.z)<=3);
      for(let d=0;d<=15;d+=.2)assert.ok(!blocked(x-d,lane.z,0,.31),name+" lobby crossing at "+d);
    }
  }
});

test("hotel valet moves the actual truck to a complimentary numbered bay and returns it at either door",()=>{
  const service=valet(),kind="sierra";
  let time=480;
  for(const h of hotels)for(const side of [-1,1]){
    const driver={...home.truck,x:h.x,z:h.z+side*(32-crossing),height:0,heading:side*Math.PI/2};
    const car={...driver},walker={...car,x:car.x-2};
    const update=(full=false)=>{
      for(let i=0;i<38;i++){
        service.tick(.05,kind,parkingLot.hotelTicket,full ? ()=>true:blocked,walker,p=>Object.assign(car,p));
        parkingLot.update(walker,car,time+=.05,true);
      }
      assert.ok(!service.transfer);
    };
    assert.ok(!service.offer(driver,3)?.take);
    service.offer(driver,0)!.take!();
    assert.ok(!service.begin({...driver,z:h.z},0));
    service.offer(driver,0)!.take!();
    assert.ok(service.begin(driver,0));
    update();
    const slip=service.slip!,park=vehicleBay(car)!;
    assert.equal(park.g,h.garage);
    assert.equal(park.n,slip.n);
    assert.equal(park.bay.id,Number(slip.bay));
    assert.ok(!park.bay.model && !park.bay.charging && !blocked(walker.x,walker.z,0,.29));
    for(const x of [-1,1,2.65])assert.ok(!blocked(car.x-x,car.z,car.height,1.2));
    const lift={...walker,...liftAt(park.g,park.n),height:car.height};
    parkingLot.update(lift,car,time+=1,true);
    assert.equal(parkingLot.pass?.receipt?.amount,"$0.00");
    assert.equal(parkingLot.pass?.receipt?.paid,true);
    assert.equal(parkingLot.pass?.plan?.parked,park.bay);
    assert.equal(liftPrompt(park.g,lift,car)?.lift?.bay,slip.bay);
    assert.ok(!service.prompt(lift) && service.prompt(walker));
    const other=stand(hotels.find(t=>t!==h)!,side);
    assert.ok(!service.prompt({...walker,...other}));
    const desk=stand(h,-side);
    Object.assign(walker,{x:desk.x+1.76,z:desk.z});
    assert.match(service.prompt(walker)!.line,new RegExp(slip.serial));
    service.prompt(walker)!.use!();
    update(true);
    assert.equal(service.slip,slip);
    service.prompt(walker)!.use!();
    update();
    assert.ok(!service.slip);
    assert.equal(car.x,h.x);
    assert.equal(car.height,0);
    assert.equal(car.heading,side*Math.PI/2);
    assert.ok(Math.abs(car.z+side*bodyOffset(kind)-(h.z-side*(32-crossing)))<.01);
    assert.ok(!blocked(walker.x,walker.z,0,.29) && !overlapsBody(kind,car,walker.x,walker.z));
    assert.equal(service.prompt(walker)!.action,"Drive away");
    service.prompt(walker)!.use!();
    assert.ok(service.drive);
    service.clear();
    assert.ok(!service.drive);
    parkingLot.update(lift,car,time+=1,true);
    assert.ok(!parkingLot.pass?.receipt);
  }
});

test("each drive-through has its own mural and both halves clear a tall SUV",()=>{
  const panoramas=new Set<T.BufferGeometry>();
  for(const {name} of hotels){
    const entries=world.children.filter(r=>r.name==="Lobby / "+name);
    for(const room of entries) {
      const wall=room.getObjectByName("Arrival frieze") as T.Mesh;
      panoramas.add(wall.geometry);
      assert.equal(wall.geometry.attributes.position.count,20);
      assert.equal(room.getObjectByName("Basalt drive")?.parent,room);
      for(const o of room.children){
        if(!(o instanceof T.Mesh))continue;
        const p=o.geometry.attributes.position;
        for(let i=0;i<p.count;i++){
          if(Math.abs(p.getX(i)-15)<2.91 && p.getY(i)>.21)assert.ok(p.getY(i)>3.47,name+" overhang at "+p.getZ(i));
        }
      }
    }
  }
  assert.equal(panoramas.size,hotels.length);
});

test("each gallery has a reachable, locally interactive artwork on the street floor",()=>{
  const works=new Set<string>(),models=new Set<T.BufferGeometry>();
  for(const room of world.children.filter(m=>m.name.startsWith("Lobby / "))){
    const {x,z}=room.position;
    const at=(u:number,d:number)=>({...home.truck,x:x+u,z:z+room.scale.z*d,height:0});
    const plinth=at(display.u,display.d),p=at(display.u+2.57,display.d);
    const rotor=room.getObjectByName("Kinetic") as T.Mesh;
    models.add(rotor.geometry);
    assert.ok(blocked(plinth.x,plinth.z,0,.29));
    for(let i=0;i<=15;i++){
      const step=at(display.u+2.57,9.95+i*.25);
      assert.ok(!blocked(step.x,step.z,0,.29),room.name);
    }
    assert.equal(labels.hotel({...p,height:-rise}),undefined);
    labels(p.x,p.z,0,21);
    assert.ok(room.visible);
    const exhibit=labels.hotel(p)!;
    assert.equal("Lobby collection / "+exhibit.name,rotor.parent!.name);
    works.add(exhibit.action);
    labels(p.x,p.z,0,22);
    const angle=rotor.rotation.y;
    const response=exhibit.use!();
    assert.equal(labels.hotel(p)!.reply,response);
    labels(p.x,p.z,0,25);
    assert.notEqual(rotor.rotation.y,angle);
    labels(p.x,p.z,0,33);
    assert.equal(labels.hotel(p)!.action,exhibit.action);
  }
  assert.equal(works.size,4);
  assert.equal(models.size,4);
});

test("the coffee bars in both lobby orientations serve drinks across from reachable lounge seating",()=>{
  const rooms=world.children.filter(m=>m.name.startsWith("Lobby / "));
  const drinks=new Set<string>();
  assert.equal(city.salons.length,rooms.length);
  const handlers={addEventListener(){},removeEventListener(){}};
  Object.assign(globalThis,{window:handlers});
  const sim={cafes:city.storefronts,blocked,serve(){}} as unknown as ReturnType<typeof createCity>;
  const session=streetSession(),camera=new T.PerspectiveCamera();
  const walk=walkingCamera(session,camera,handlers as HTMLCanvasElement,"bronco");
  for(const [i,salon] of city.salons.entries()){
    const {x,z,side,name,drink}=salon;
    const bar=rooms[i].getObjectByName("Lounge / "+name)!;
    assert.equal(bar.position.z*rooms[i].scale.z+rooms[i].position.z,z);
    const counter={...home.truck,x,z};
    let e:Encounter|undefined;
    reception(counter,1,()=>{},item=>{if(item.cafe)e=item;},city.salons);
    assert.equal(e?.cafe,drink);
    drinks.add(drink);
    assert.ok(blocked(x-1,z,0,.29));
    assert.ok(!blocked(x,z,0,.29));
    const approach={...counter,x:x-serviceX+3.73,z:z-side*1.011};
    for(let j=x;j<=approach.x;j+=.145)assert.ok(!blocked(j,approach.z,0,.29),name);
    const seat=labels.hotel(approach);
    assert.equal(seat?.place?.name,name);
    assert.ok(blocked(seat!.x,seat!.z,0,.29));
    assert.ok(!labels.hotel({...approach,height:-4.6})?.place);
    if(i>4)continue;
    session.pose=counter;
    session.encounter=e;
    session.action=true;
    walk.update(sim,home.truck,.05);
    assert.equal(session.pending?.drink,drink);
    session.pending!.ready=0;
    walk.update(sim,home.truck,.05);
    assert.ok(session.carrying);
    Object.assign(session.pose,approach);
    session.encounter=seat;
    session.toggleStool=true;
    walk.update(sim,home.truck,.05);
    assert.equal(session.seat?.name,name);
    assert.equal(session.pose.heading,-side*Math.PI/2);
    const cup=camera.getObjectByName("Takeaway")!;
    const pos=cup.getWorldPosition(new T.Vector3());
    session.pose.heading+=1.3;
    walk.update(sim,home.truck,.05);
    assert.ok(pos.distanceTo(cup.getWorldPosition(new T.Vector3()))<1e-6);
    session.action=true;
    walk.update(sim,home.truck,.05);
    assert.equal(session.carrying,false);
    session.toggleStool=true;
    walk.update(sim,home.truck,.05);
    assert.deepEqual(session.pose,approach);
  }
  assert.equal(drinks.size,4);
  walk.dispose();
});

test("every sky office connects its street foyer to the exhibit, workrooms and skyline",()=>{
  let t=0,count=0;
  const sides=new Set<number>(),tenants=new Set<string>();
  for(const lobby of world.children.filter(r=>r.name.startsWith("Lobby / "))){
    const {x,z}=lobby.position,d=lobby.scale.z;
    const p={...home.truck,x,z:z+d*(lobbyFace-1.234),height:0};
    const lift=labels.hotel(p);
    if(!lift?.hotelLift || !studios.includes(lift.name))continue;
    const ask=()=>labels.hotel(p)!;
    const wait=()=>{for(let i=0;i<12;i++)labels(p.x,p.z,p.height,t+=.1);};
    const clear=(x:number,z:number)=>assert.ok(!blocked(x,z,p.height,.29),"obstruction at "+[x,z,p.height]);
    wait();
    for(let i=0;i<=48;i++)clear(x,z+d*i*.247);
    p.z=z+d*(lobbyFace+.464);
    assert.ok(ask().use!().includes(lift.name));
    const o=labels.officeAt(p.x,p.z,p.height)!;
    assert.ok(o && p.height>=30);
    sides.add(o.side);
    tenants.add(lift.name);
    count++;
    const visit=(u:number,v:number)=>{
      Object.assign(p,studioPoint(o,u,v));
      clear(p.x,p.z);
      assert.equal(labels.officeAt(p.x,p.z,p.height),o);
    };
    wait();
    assert.ok(blocked(p.x,p.z,p.height,2));
    for(const [u,v] of [[0,.1],[0,28.95],[-15.78,10],[15.78,10],[10.467,7.784],[0,14.5]]){
      const q=studioPoint(o,u,v);
      assert.ok(blocked(q.x,q.z,p.height,.29));
    }
    for(let i=0;i<=32;i++)visit(0,upFace+.56-.24*i);
    const art=world.getObjectByName("Prototype / "+subjects[o.style])!;
    assert.equal(art.rotation.y,0);
    assert.equal(ask().action,"Rotate exhibit");
    ask().use!();
    wait();
    assert.ok(art.rotation.y>.25);
    assert.equal(ask().action,"Pause exhibit");
    ask().use!();
    const angle=art.rotation.y;
    wait();
    assert.equal(art.rotation.y,angle);
    for(let i=0;i<=60;i++)visit(2.79,17.14-i*.25);
    for(let i=-48;i<=48;i++)visit(i*.25,2);
    visit(-10.472,23.714);
    const review=ask();
    const service=review.place!.service!;
    const screen=world.getObjectByName("Project / "+subjects[o.style]) as T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>;
    const texture=screen.material.map!,version=texture.version;
    assert.equal(review.action,"Join review");
    assert.equal(sit({...p},review.place)!.heading,-o.side*Math.PI/2);
    const title=service().line;
    service().use();
    assert.notEqual(service().line,title);
    assert.equal(texture.version,version+1);
    service().use();
    assert.equal(service().action,"Restart slides");
    if(count%2===0){
      service().use();
      assert.equal(service().line,title);
    }
    Object.assign(p,officeLanding(o,true));
    wait();
    visit(0,upFace+.452);
    assert.equal(ask().use!(),"Street lobby");
    assert.equal(p.height,0);
    clear(p.x,p.z);
    assert.equal(labels.officeAt(p.x,p.z,0),undefined);
    assert.equal(world.getObjectByName("Sky office / "+lift.name)!.visible,false);
  }
  assert.equal(count,42);
  assert.equal(sides.size,2);
  assert.equal(tenants.size,studios.length);
  assert.equal(world.children.filter(r=>r.name.startsWith("Sky office / ")).length,studios.length);
});

test("Mariner guests can walk from either lift to the balcony, race twice and leave",()=>{
  const h=hotels.find(v=>v.garage===tidewater)!;
  let t=80;
  for(const side of [-1,1]){
    const p={...home.truck,...hotelLift(h,side)};
    const ask=()=>labels.hotel(p)!;
    ask().use!();
    const tick=()=>labels(p.x,p.z,p.height,t+=.1);
    tick();
    const boat=world.getObjectByName("Alder Cup / Coral")!;
    const walk=(u:number,v:number)=>{
      p.x=h.x-9+u;p.z=h.z-32+v;
      assert.ok(!blocked(p.x,p.z,p.height,.29),"Balcony obstruction at "+[u,v]);
    };
    for(let j=24;j>=3;j-=.2)walk(0,j);
    for(let j=0;j<6;j+=.15)walk(j,3);
    for(let j=0;j<=10;j++)walk(6+.05*j,3+.089*j);
    const {service,stool}=ask().place!;
    assert.ok(blocked(stool.x,stool.z,p.height,.29));
    for(const trim of [false,true]){
      service!().use();
      const start=boat.position.clone();
      let trims=0;
      for(let j=0;j<192 && service!().action!=="Race again";j++){
        tick();
        if(j===18)assert.ok(start.distanceTo(boat.position)>.7);
        if(trim && service!().action==="Trim now!"){service!().use();trims++;}
      }
      assert.equal(trims,trim ? 2:0);
      assert.match(service!().line,trim ? /Coral wins/:/Jade wins/);
    }
    walk(0,24);ask().use!();
    assert.equal(p.z,hotelLift(h,side).z);
    tick();
    assert.ok(!world.getObjectByName("Penthouse / "+h.suite)?.visible);
  }
});

test("Alder Cup uses the same two wind gates at low and high frame rates",()=>{
  for(const dt of [.12,1/60,1/144]){
    const race=regatta();
    race.control().use();
    for(let i=0;i<18/dt;i++){
      const action=race.control();
      if(action.action==="Trim now!")action.use();
      race.advance(dt);
    }
    assert.equal(race.winner,0);
    assert.equal(race.progress[0],2);
    assert.ok(race.progress.slice(1).every(p=>p>1.8 && p<2));
  }
});

test("both hotel entrances serve a furnished suite with a guarded terrace, bedroom and spa",()=>{
  for(const h of hotels){
    const upstairs=hotelLift(h,0);
    for(const side of [-1,1]){
      const lobby=hotelLift(h,side);
      const p={...home.truck,...lobby};
      assert.ok(!blocked(p.x,p.z,0,.29));
      assert.equal(hotelFloor(p.x,p.z,0),undefined);
      assert.match(labels.hotel(p)!.use!(),new RegExp(h.suite));
      assert.equal(p.height,h.floor);
      assert.equal(p.x,upstairs.x);
      assert.equal(p.z,upstairs.z);
      labels(p.x,p.z,p.height,3);
      assert.match(hotelGuide(p)!,/Lobby lift/);
      const room=world.children.find(child=>child.name==="Penthouse / "+h.suite)!;
      assert.ok(room.visible);
      const gallery=(r:T.Object3D)=>r.children.find(o=>o instanceof T.Mesh &&
        o.material.map?.image.width===1024 && o.material.map?.image.height===384) as T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>;
      assert.equal(gallery(room).material.map,gallery(world.getObjectByName("Lobby / "+h.name)!).material.map);
      const at=(u:number,v:number)=>({...p,x:h.x-9+u,z:h.z-32+v});
      const visit=(u:number,v:number)=>{
        const {x,z,height}=at(u,v);
        assert.equal(hotelFloor(x,z,height),height);
        assert.ok(!blocked(x,z,height,.29),h.name+" "+u+" "+v);
        return labels.hotel(at(u,v));
      };
      for(let i=1;i<=48;i++)visit(0,i/2);
      for(let j=-11;j<=11;j++)visit(j*.5,22.08);
      const shade=visit(-5.1,23.4)!;
      assert.match(shade.use!(),/shades.*On/);
      assert.match(visit(-5.1,23.4)!.use!(),/shades.*Off/);
      const tub=room.getObjectByName("Spa jets")!;
      const tap=visit(tub.position.x-2.93,tub.position.z)!;
      for(const state of [true,false]){
        tap.use!();
        labels(p.x,p.z,p.height,5);
        assert.equal(tub.visible,state);
      }
      assert.ok(blocked(p.x,h.z-31.9,h.floor,.29));
      assert.ok(blocked(p.x,p.z,h.floor-.7,.29));
      assert.ok(blocked(p.x,p.z,h.floor+5.4,.29));
      labels.hotel(p)!.use!();
      assert.equal(p.height,0);
      assert.equal(p.z,lobby.z);
      labels(p.x,p.z,0,6);
      assert.ok(!room.visible);
    }
  }
});
