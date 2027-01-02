import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {fieldSurface} from "../src/aircraft/airfield";
import {strip} from "../src/aircraft/flight";
import {bottomland,buildLowlands,channelX,coastalView} from "../src/city/aviation/lowlands";
import {bankRise,bridge,canalStation,frontPier,onGravel,swales} from "../src/city/aviation/farmGround";
import {approachSlab,datum} from "../src/city/aviation/canalDeck";
import {buildNow} from "../src/city/entry";
import {lighting} from "../src/city/lighting";
import {district,home,obstacles} from "../src/city/plan";
import {paintFields} from "../src/aircraft/fields";
import {berrySignPosts} from "../src/city/aviation/berryStop";
import {fenceLine,herd,pasturePoint} from "../src/city/aviation/pastureLayout";
import {pasture} from "../src/city/aviation/farmGround";
import {highTunnels,houses} from "../src/city/aviation/highTunnels";
import {grapeHarvest} from "../src/city/aviation/grapeHarvest";
import {gate as ridgeGate,plot as vines,lastVine,stop as turnout,hillsidePoint} from "../src/city/aviation/vineyardLayout";
import {farmReading} from "../src/city/aviation/farmDashboard";
import {dryingShed,flowerBench,plotPoint} from "../src/city/aviation/lavenderLayout";
import {apiary,hives,trailZ,trailScale} from "../src/city/aviation/meadowTrail";
import {trailhead} from "../src/city/orchardEntry";
import {orchardBasket} from "../src/city/retail/orchardBasket";
import {berryPlot,berryBay,berryBayEdge,crossings,downstairs,farmFloor,fieldRise,flight,footway,homesteads,inFarmhouse,orchardGate,roads,upstairs,yards} from "../src/city/aviation/farmGround";
import {blueberryPlants,rowPosts} from "../src/city/aviation/blueberries";
import {scenery} from "../src/city/scenery";
import {sidewalks} from "../src/city/sidewalks";
import {appleStand,stand} from "../src/city/aviation/appleStand";
import {insert} from "../src/city/aviation/appleTrays";
import {orchardEdges} from "../src/city/aviation/orchardEdges";
import {arbor,pickingPath} from "../src/city/aviation/orchardArbor";
import {gate as fieldGate,plot,ridge,rowZ,verge,vergeRows} from "../src/city/aviation/sunflowerPlot";
import {driverBody} from "../src/city/fleet/footprint";
import {orderAt,service} from "../src/city/coffee";
import {packCityShading} from "../src/city/packedShading";
import {orchardTractor} from "../src/city/aviation/orchardTractor";
import {frontAxle,rearAxle,track as halfTrack,tractorPoint,tractorLocal,tractorSite} from "../src/city/aviation/tractorSite";
import {windmill,farmLoop,farmRoad,fork,orchardLane,visitorBay,packingHouse,farmHint,overlook,orchardEntry,mailboxPost,visitorSign,gardenBox} from "../src/city/aviation/farmGround";
import {gardenMail} from "../src/city/aviation/farmMail";
import {porchTable,separation} from "../src/city/aviation/porchChairs";
import {cottageFlowers,drainRoots,fieldstones,flowerRoots,type FlowerGroup} from "../src/city/aviation/farmFlowers";
import {orchardRails} from "../src/city/aviation/orchardRails";
import {bins,tripods} from "../src/city/aviation/harvestLane";
import {applePitch,driveOrchard,driveRows} from "../src/city/aviation/farmGround";
import {aisleLamps} from "../src/city/aviation/orchardLights";
import {doorX,run} from "../src/city/aviation/barnFrame";
import {orchardBarn} from "../src/city/aviation/orchardBarn";
import {packingLine} from "../src/city/aviation/packingLine";
import {farmWorkshop} from "../src/city/aviation/farmWorkshop";
import {garageCamera} from "../src/city/parking/camera";
import {roadBodies} from "../src/city/fleet/specs";
import {wagon} from "../src/city/aviation/flowerWagon";
import {serviceLoop,visitorLens,visitorMap,visitorTurn,workshop} from "../src/city/aviation/farmGround";
import {applePath,millPath} from "../src/city/aviation/yardMap";
import {overlapsBody} from "../src/city/parked";
import {track,sweep} from "../src/city/aviation/workshopFrame";
import {roadSurface} from "../src/city/roadSurface";
import {gravelStart,orchardApron} from "../src/city/orchardEntry";
import {cityView} from "../src/city/visibility";
import {windpump} from "../src/city/aviation/windpump";
import {yardPosts} from "../src/city/aviation/yardLamps";
import {fieldCrates} from "../src/city/aviation/fieldCrates";
import {roadsideHay,rolls,runs} from "../src/city/aviation/hayMeadow";
import {swathClearance} from "../src/city/aviation/cutFields";
import {hayTurn,hayIsland as island,oakBench} from "../src/city/aviation/farmGround";
import {meadowTracks} from "../src/city/aviation/meadowTracks";
import {rainGarden} from "../src/city/aviation/kitchenYard";
import {waterButt} from "../src/city/aviation/farmGround";
import {kitchenWalk,pathLights} from "../src/city/aviation/kitchenWalk";
import {fenceGrass,frontBeds,millBorder} from "../src/city/aviation/farmGarden";
import {orchardShade,shadeFrame} from "../src/city/aviation/orchardShade";
import {gateOrchard,meadowGate as opening,picnicTable,pickingBoard} from "../src/city/aviation/farmGround";
import {pickingRow} from "../src/city/aviation/pickingRow";
import {ciderRoof,orchardRainGain,parasolRoof} from "../src/city/aviation/orchardCover";
import {picnic} from "../src/city/inside/picnic";
import {tableSeat} from "../src/city/aviation/orchardTable";
import {unitsPerMetre,vehicleLayout} from "../src/components/powertrain/layout";
import type {Purchase} from "../src/city/inside/shopping";
import {envelope} from "../src/city/aviation/farmWalls";
import {model} from "../src/city/harbor/model";

test("the farmhouse corners show siding outdoors and plaster indoors on both floors",()=>{
  const inside=model(),shell=envelope(["#aa4230","","#224431","#17443b"],false,inside);
  const paint=new T.MeshBasicMaterial({side:T.DoubleSide});
  const siding=new T.Mesh(shell.finish(),paint),lining=new T.Mesh(inside.finish(),paint);
  for(const [x,z] of [[-7.25,4.8],[7.25,4.8],[-7.25,-4.8],[7.25,-4.8],[-6.9,9.8],[.5,9.8]]){
    const dx=Math.sign(x),dz=Math.sign(z);
    for(const floor of z>6 ? [downstairs]:[downstairs,upstairs]){
      // Look along the exposed edge at skirting height and at eye level.
      for(const [h,d] of [[.09,.22],[1.58,.2]]){
        const outside=new T.Raycaster(new T.Vector3(x+dx,floor+h,z-dz*d),new T.Vector3(-dx,0,0));
        const room=new T.Raycaster(new T.Vector3(x-.7*dx,floor+h,z-.7*dz),new T.Vector3(dx,0,dz).normalize());
        const separation=(r:T.Raycaster)=>r.intersectObject(lining)[0].distance-r.intersectObject(siding)[0].distance;
        assert.ok(separation(outside)>.17,"the plaster must end behind the cladding");
        assert.ok(separation(room)<0,"the plaster must meet at the interior corner");
      }
    }
  }
});

test("grower aisles stay open in rain and picking leaves the right vine bare",()=>{
  const c=new Proxy({}, {get:()=>()=>c});
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>c})}});
  const root=new T.Group(),solids=obstacles();
  const update=buildNow(highTunnels)(root,solids,lighting(),[]);
  assert.equal(houses.length,20);
  for(const {x,y,z} of houses){
    for(let i=-31;i<=31;i++){
      assert.ok(!solids.blocked(x,z+i,y+.09,.36));
      assert.ok(Math.abs(fieldRise(x,z+i)-y-.09)<.002);
    }
    for(const s of [-1,1]){
      assert.ok(solids.blocked(x+s*1.44,z,y+.09,.25));
      assert.ok(solids.blocked(x+s*2.04,z+s*30.5,y+.09,.25));
    }
    assert.ok(orchardRainGain({x,z,height:y+1.73})<.5);
    assert.equal(orchardRainGain({x,z:z+31,height:y+1.73}),1);
    assert.equal(orchardRainGain({x,z,height:y+6}),1);
  }
  const {x,y,z}=houses[0];
  const p={...home.truck,x,z:z+25.125,height:y+.09,heading:Math.PI};
  const crop=root.getObjectByName("Alder Valley / ripe tomatoes") as T.InstancedMesh;
  const initial=crop.count;
  const offer=update(p)!;
  assert.equal(offer.action,"Pick tomato");
  assert.ok(offer.x>x);
  assert.ok(offer.pick!());
  assert.equal(offer.pick!(),false);
  assert.equal(crop.count,initial-1);
  update();
  assert.equal(update(p),undefined);
  const opposite=update({...p,heading:0})!;
  assert.ok(opposite.x<x && opposite.pick!());
  const basket=orchardBasket();
  basket.fill([offer.fruit!,opposite.fruit!],true,1);
  assert.equal(basket.tomatoes.count,2);
  assert.equal(basket.apples.count,0);
  const grapes=grapeHarvest(root,[]);
  const {z:row}=hillsidePoint(lastVine,vines.front+vines.span/8);
  const u=lastVine+1.25;
  const guest={...p,x:u,z:row,height:fieldRise(u,row),heading:0};
  assert.equal(grapes({...guest,heading:Math.PI}),undefined);
  const bunch=grapes(guest)!;
  assert.equal(bunch.action,"Pick grapes");
  assert.equal(bunch.line,"Row 56 · Table grapes");
  const clusters=root.getObjectByName("Alder Ridge / ripe bunches") as T.InstancedMesh;
  const target=new T.Vector3(bunch.x,bunch.pickHeight,bunch.z),matrix=new T.Matrix4();
  const atTarget=()=>{
    for(let i=0;i<clusters.count;i++){
      clusters.getMatrixAt(i,matrix);
      if(target.distanceTo(new T.Vector3().setFromMatrixPosition(matrix))<.001)return true;
    }
    return false;
  };
  assert.ok(atTarget(),"the walking camera aims at the displayed fruit");
  assert.ok(bunch.pick!());
  assert.ok(!atTarget(),"the exact bunch disappears after picking");
  assert.equal(bunch.pick!(),false);
  grapes();
  assert.equal(grapes(guest),undefined);
  basket.fill([offer.fruit!,bunch.fruit!],true,1);
  assert.equal(basket.tomatoes.count,1);
  assert.equal(basket.bunches.count,1);
  assert.equal(basket.apples.count,0);
  basket.fill([],false,1);
  assert.equal(basket.bunches.count,0);
  basket.dispose();
});

test("apples sit on the slats, leave the right tray and keep their variety at the picnic",()=>{
  const c=new Proxy({}, {get:()=>()=>c});
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>c})}});
  const root=new T.Group(),update=appleStand(root,lighting(),obstacles(),()=>{});
  const near=root.getObjectByName("Orchard Farm / apple trays") as T.InstancedMesh;
  const far=root.getObjectByName(near.name+" / distant") as T.InstancedMesh;
  const m=new T.Matrix4(),point=new T.Vector3(),vertices=near.geometry.attributes.position;
  const normal=new T.Vector3(0,Math.cos(insert.angle),-Math.sin(insert.angle));
  const slat=normal.dot(new T.Vector3(0,insert.y,insert.z));
  for(let i=0;i<near.count;i++){
    near.getMatrixAt(i,m);
    let bottom=Infinity;
    for(let j=0;j<vertices.count;j++){
      point.fromBufferAttribute(vertices,j).applyMatrix4(m);
      bottom=Math.min(bottom,normal.dot(point)-slat);
    }
    assert.ok(Math.abs(bottom)<1e-6);
  }
  const customer={...home.truck,...stand,z:stand.z-2};
  const meet=(dx:number,now:number)=>{
    const x=stand.x+dx;
    return update(x,customer.z,{...customer,x},undefined,now);
  };
  const order=service(orderAt(meet(0,0)!,0),1);
  assert.equal(update(stand.x+1,customer.z,{...customer,x:stand.x+1},order,1)?.action,"Pour cider");
  const items:Purchase[]=[];
  for(let i=0;i<80;i++){
    const side=i%2 ? 1:-1,t=3+i;
    const sale=meet(side,t)!;
    assert.equal(sale.action,i%2 ? "Take Orin":"Take Honeycrisp");
    assert.ok(sale.pick!());
    assert.equal(meet(side,t+.21),undefined);
    update(stand.x,stand.z-13,undefined,undefined,t+.6);
    assert.ok(!near.visible && far.visible===(i<79));
    assert.equal(far.count,79-i);
    assert.equal(sale.pick!(),false);
    items.push(sale.fruit!);
  }
  assert.equal(meet(1,84)?.action,"Pour cider");
  assert.equal(meet(-1,84)?.action,"Pour cider");
  const basket=orchardBasket();
  basket.fill(items,true,1);
  assert.deepEqual([...basket.apples.geometry.attributes.orin.array],[0,1,0,1,0,1]);
  basket.dispose();
});

test("pick only a reachable apple and keep its branch bare after leaving the farm",()=>{
  const c=new Proxy({}, {get:()=>()=>c});
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>c})}});
  const root=new T.Group(),update=pickingRow(root,new T.MeshLambertMaterial(),lighting());
  const apples=root.getObjectByName("Orchard Farm / ripe apples") as T.InstancedMesh;
  const [first,next]=gateOrchard,yard=yards[0];
  const x=yard.x+first.x-3.06,z=yard.z+first.z;
  const p={...home.truck,x,z,height:yard.level,heading:Math.PI};
  assert.equal(apples.count,36);
  assert.equal(update(x,z,2),undefined);
  assert.equal(update(x,z,3,{...p,heading:0}),undefined);
  assert.equal(update(x-2,z,3,{...p,x:x-2}),undefined);
  const offer=update(x,z,4,p)!;
  assert.equal(offer.action,"Pick apple");
  assert.equal(offer.pick!(),true);
  assert.equal(offer.pick!(),false);
  function height(){
    const m=new T.Matrix4();
    for(let i=0;i<apples.count;i++){
      apples.getMatrixAt(i,m);
      const a=new T.Vector3().setFromMatrixPosition(m).add(apples.parent!.position);
      if(Math.hypot(a.x-offer.x,a.z-offer.z)<.12)return a.y;
    }
  }
  const initial=height()!;
  assert.ok(Math.abs(offer.pickHeight!-initial)<.00001);
  assert.equal(update(x,z,4.18,p),undefined);
  assert.ok(height()!>initial+.05);
  update(0,0,5);
  assert.equal(apples.count,35);
  assert.equal(height(),undefined);
  assert.equal(offer.pick!(),false);
  const v=yard.z+next.z;
  const second=update(x,v,7,{...p,z:v})!;
  assert.ok(second.pick?.());
  update(x,z,8,p);
  assert.equal(apples.count,34);
  const camera=new T.PerspectiveCamera(72,320/568),items:Purchase[]=[];
  const carry=picnic(camera,items);
  carry.collect(offer.fruit!,4);
  carry.show(4.3,0);
  const basket=camera.getObjectByName("Orchard Farm / picked apples") as T.InstancedMesh;
  assert.equal(basket.count,0);
  carry.show(5,0);
  assert.equal(basket.count,1);
  carry.collect(second.fruit!,7);
  carry.hide();carry.show(8,1);
  assert.equal(basket.count,2);
  const matrix=new T.Matrix4(),color=new T.Color();
  for(const [i,{picked}] of items.entries()){
    basket.getMatrixAt(i,matrix);
    basket.getColorAt(i,color);
    assert.equal(color.getHex(),new T.Color(picked!.tint).getHex());
    assert.ok(Math.abs(new T.Vector3().setFromMatrixScale(matrix).x-picked!.size)<1e-6);
  }
  const place=tableSeat({...p,x:picnicTable.x+1.49,z:picnicTable.z-.44})!.place!;
  const seat={...place,returnTo:p};
  const spot=place.basket!;
  const ground=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
  const point=new T.Vector3(spot.x,spot.y,spot.z).multiplyScalar(unitsPerMetre);
  point.y+=ground;
  camera.position.set(seat.stool.x,p.height+1.424,seat.stool.z).multiplyScalar(unitsPerMetre);
  camera.position.y+=ground;
  camera.rotation.set(place.pitch,Math.PI/2-place.heading,0,"YXZ");
  carry.hide();carry.show(9,0,seat,1);
  const crate=basket.parent!,position=new T.Vector3();
  assert.ok(crate.getWorldPosition(position).distanceTo(point)<1e-6);
  camera.updateMatrixWorld();
  assert.ok(point.clone().project(camera).y>-.46,"keep the base clear of the portrait action");
  camera.rotation.y+=.86;
  carry.hide();carry.show(10,0,seat,1);
  assert.ok(crate.getWorldPosition(position).distanceTo(point)<1e-6);
  for(const time of [11,14]){
    carry.offer(seat,time)!.use();
    carry.hide();carry.show(time+.7,0,seat,1);
    assert.ok(crate.visible && camera.getObjectByName("Market slice")?.visible);
    assert.equal(basket.count,items.length);
    carry.hide();carry.show(time+2,0,seat,1);
  }
  assert.equal(basket.count,0);
  carry.hide();carry.show(17,0);
  assert.ok(!crate.visible);
  carry.dispose();
  assert.equal(camera.children.length,0);
});

test("pick apples on either side of the farm drive without emptying the garden row",()=>{
  const c=new Proxy({}, {get:()=>()=>c});
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>c})}});
  const trees=driveOrchard.flat().filter(t=>Math.abs(t.x)===driveRows.x);
  const root=new T.Group();
  let crowns=0;
  const update=pickingRow(root,new T.MeshLambertMaterial(),lighting(),undefined,(mesh,_,__,parts)=>{
    if(!Array.isArray(parts))return;
    const p=mesh.geometry.attributes.position,point=new T.Vector3();
    crowns+=parts.length;
    for(const {box,full,middle,far} of parts){
      assert.ok(full.length>middle.length && middle.length>far.length && far.length>0);
      for(const set of [full,middle,far]){
        for(const i of set)assert.ok(i<p.count && box.containsPoint(point.fromBufferAttribute(p,i)));
      }
    }
  });
  assert.equal(crowns,trees.length);
  const crop=root.getObjectByName("Orchard Farm / lane apples") as T.InstancedMesh;
  const garden=root.getObjectByName("Orchard Farm / ripe apples") as T.InstancedMesh;
  assert.equal(crop.count,trees.length*3);
  for(const [i,t] of trees.entries()){
    const x=yards[0].x+Math.sign(t.x)*5.66,z=yards[0].z+t.z;
    const p={...home.truck,x,z,height:fieldRise(x,z),heading:t.x>0 ? Math.PI:0};
    const time=i*2;
    assert.equal(update(x,z,time,{...p,heading:p.heading+Math.PI}),undefined);
    const offer=update(x,z,time,p)!;
    assert.equal(offer.action,"Pick apple");
    assert.ok(Math.hypot(offer.x-x,offer.z-z)<1.61);
    const target=new T.Vector3(offer.x,offer.pickHeight,offer.z);
    const m=new T.Matrix4();
    assert.ok(Array.from({length:crop.count},(_,j)=>{
      crop.getMatrixAt(j,m);
      return new T.Vector3().setFromMatrixPosition(m).add(crop.parent!.position);
    }).some(apple=>apple.distanceTo(target)<.00001),"the camera frames the selected fruit");
    assert.ok(offer.pick!());
    update(x,z,time+1);
    assert.equal(crop.count,trees.length*3-i-1);
    assert.equal(garden.count,36);
  }
});

test("Orchard Farm grounds the picket and field borders and leaves both gates clear",()=>{
  const map=orchardShade([]),{width,height,data}=map.image;
  const root=(x:number,z:number)=>{
    const i=Math.floor((x-shadeFrame.x)*shadeFrame.z*width);
    const j=Math.floor((z-shadeFrame.y)*shadeFrame.w*height);
    return data![2*(i+j*width)];
  };
  const house=homesteads[0];
  frontBeds((_tile,x,y,z)=>{
    if(y<.15)assert.ok(root(house.x+x,house.z+z)>0,"front border");
  });
  for(const p of flowerRoots)assert.ok(root(house.x+p.x,house.z+p.z)>0);
  for(const p of fieldstones)assert.ok(root(house.x+p.x,house.z+p.z)>0);
  for(const p of drainRoots)assert.ok(root(yards[0].x+p.x,yards[0].z+p.z)>0);
  fenceGrass((x,z)=>assert.ok(root(x,z)>0,"meadow edge"));
  for(const side of [-.5,0,.5]){
    assert.equal(root(house.x+side,house.z-12.1),0);
    assert.equal(root(opening.x+side,opening.z),0);
  }
  assert.ok(root(house.x+waterButt.x,house.z+waterButt.z)>0);
  map.dispose();
});

test("the blooms clear the path, mailbox, cider counter and driving lanes",()=>{
  const house=homesteads[0];
  for(const {x,z,r,d,h} of fieldstones){
    assert.ok(Math.abs(x)-r>1.02 && h<.18);
    assert.ok(Math.abs(x-gardenBox.x)-r>.45);
    assert.ok(Math.abs(house.x+x-stand.x)-r>1.83 || house.z+z-d-stand.z>.62);
  }
  const groups:FlowerGroup[]=[];
  const border=cottageFlowers(false,groups),p=border.attributes.position;
  assert.ok(border.index!.array instanceof Uint16Array,"keep the shared flower batch within 16 bits");
  const lawn=groups.filter(({box})=>box.max.y<.2);
  assert.ok(lawn.some(({box})=>box.min.x>0) && lawn.some(({box})=>box.max.x<0));
  for(const {box} of lawn){
    assert.ok(box.min.z>frontPier.z && box.max.z< -8.44,"keep grass inside the fence and off the stairs");
    for(const h of homesteads){
      for(const x of [box.min.x,box.max.x])for(const z of [box.min.z,box.max.z]){
        const rise=fieldRise(h.x+x,h.z+h.side*z)-h.level;
        assert.ok(box.min.y<rise && rise<.01,"grass roots must reach the soil on either side of the road");
      }
    }
  }
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i);
    assert.ok(Math.abs(x)>1.02);
    assert.ok(Math.abs(x-gardenBox.x)>.25 || Math.abs(z-gardenBox.z)>.34);
    assert.ok(Math.abs(house.x+x-stand.x)>1.83 || house.z+z-stand.z>.62);
  }
  const rain=cottageFlowers(true),q=rain.attributes.position,yard=yards[0];
  let roots=0;
  for(let i=0;i<q.count;i++){
    const x=q.getX(i),z=q.getZ(i);
    const y=q.getY(i)+yard.level-fieldRise(x+yard.x,z+yard.z);
    assert.ok(swales.some(line=>Math.abs(z-line)<.8));
    if(y<-.09)roots++;
  }
  assert.ok(roots>=drainRoots.length*3);
  border.dispose();rain.dispose();
});

test("picnic plants reach the ground and leave space to approach either seat",()=>{
  const {geometry,groups}=orchardEdges(),position=geometry.attributes.position;
  const yard=yards[0],x=picnicTable.x-yard.x,z=picnicTable.z-yard.z;
  const patches=groups.filter(g=>g.box.min.x>31 && g.box.max.x<42 && g.box.min.z> -12);
  assert.ok(patches.length>15);
  for(const {box,full,middle,far} of patches){
    assert.ok(full.length>middle.length && middle.length>far.length);
    const centre=box.getCenter(new T.Vector3());
    assert.ok(box.min.y<fieldRise(centre.x+yard.x,centre.z+yard.z)-yard.level-.09);
    for(const i of full){
      const u=position.getX(i)-x,v=position.getZ(i)-z;
      assert.ok(Math.abs(Math.abs(u)-1.55)>.29 || Math.abs(v)>.89,"keep access from both sides");
      if(Math.abs(v)<1.1 && Math.abs(u)<.96)assert.ok(position.getY(i)<.22,"stay below the bench");
    }
  }
  geometry.dispose();
});

test("the wheat verge leaves walking room from the visitor loop to the mill brake",()=>{
  const x=windmill.x-yards[0].x,z=windmill.z-yards[0].z;
  let low=0,flowers=0;
  millBorder((u,v,h,flower)=>{
    // Sample the centre of the worn path from the lever out to the gravel.
    for(let d=0;d<=5.25;d+=.25){
      const clearance=Math.hypot(u-(x-1.17-1.275*d),v-(z+1+d));
      assert.ok(clearance>.72+.74*h);
    }
    if(h<.32)low++;
    if(flower)flowers++;
  });
  assert.ok(low>80 && flowers>20);
});

test("the yard lights stand off the gravel loop and the track to the sliding gate",()=>{
  const root=new T.Group(),solids=obstacles(),yard=yards[0];
  const lamps:T.Vector3[]=[];
  windpump(root,lighting(),solids,(u,v,y)=>lamps.push(new T.Vector3(v,y,-u)));
  assert.equal(lamps.length,5);
  for(const {base,bulb} of yardPosts){
    const x=windmill.x+base.x,z=windmill.z+base.z;
    assert.ok(solids.blocked(x,z,fieldRise(x,z),.14));
    assert.ok(lamps.some(p=>Math.hypot(p.x-windmill.x-bulb.x,p.z-windmill.z-bulb.z)<.01));
  }
  for(const [u,v] of farmLoop)
    assert.ok(!solids.blocked(yard.x+u,yard.z+v,yard.level,2.98));
  for(let x=yard.x+31;x<fieldGate.x;x+=.25)
    assert.ok(!solids.blocked(x,fieldGate.z,yard.level,2.6));
  for(const {u,v} of fieldCrates){
    const x=yard.x+pickingBoard.x+u,z=yard.z+pickingBoard.z+v;
    assert.ok(solids.blocked(x,z,yard.level,.14));
    assert.ok(!solids.blocked(yard.x+39.82,z,yard.level,.66));
  }
});

test("the well brake furls the mill and stops the geared pump, then catches the wind again",()=>{
  const root=new T.Group(),light=lighting(),solids=obstacles();
  const update=windpump(root,light,solids,()=>{});
  const {x,z,span}=windmill;
  const visitor={...home.truck,x:x-span,z:z+span+1,height:fieldRise(x,z)};
  assert.equal(farmHint(visitor.x,visitor.z),"Orchard Farm · Wind pump");
  assert.equal(farmHint(visitor.x,visitor.z+7),"Mill brake · 8 m");
  assert.ok(!solids.blocked(visitor.x,visitor.z,visitor.height,.38));
  assert.ok(solids.blocked(x,z,visitor.height,.38));
  const part=(name:string)=>root.getObjectByName("Orchard Farm / "+name)!;
  const wheel=part("wind wheel"),rod=part("sucker rod"),head=part("gearbox");
  let t=0;
  function run(frames:number){
    for(let i=0;i<frames;i++){
      update(x,z,t+=.05);
      assert.ok(Math.abs(rod.position.y-.105*Math.cos(wheel.rotation.z/3))<1e-8);
    }
    return update(x,z,t,visitor)!;
  }
  assert.equal(update(x,z,t,{...visitor,z:z-3}),undefined);
  const stop=run(80);
  assert.ok(wheel.rotation.z>1 && Math.abs(head.rotation.y)<.001);
  assert.equal(stop.action,"Stop windmill");
  const handle=part("mill brake"),released=handle.rotation.x;
  stop.use!();
  run(1);
  const travelling=handle.rotation.x;
  const start=run(72);
  assert.ok(released<travelling && travelling<handle.rotation.x);
  const angle=wheel.rotation.z;
  run(20);
  assert.equal(angle,wheel.rotation.z);
  assert.equal(head.rotation.y,-Math.PI/2);
  assert.equal(start.action,"Release brake");
  start.use!();
  run(52);
  assert.ok(Math.abs(handle.rotation.x-released)<.001);
  assert.notEqual(angle,wheel.rotation.z);
  assert.equal(Math.abs(head.rotation.y),0);
  light.front.wind.x=17;
  run(40);
  assert.equal(head.rotation.y,-Math.PI/2);
});

test("packing rollers turn continuously across the fruit loop and lock when stopped",()=>{
  const line=packingLine(model(),obstacles(),lighting());
  const toggle=()=>line.offer(1.16,2.47)!.use!();
  toggle();
  assert.ok(line.pilot.visible);
  const before=line.spin.value.clone();
  let last=0,wrapped=false;
  for(let frame=0;frame<400;frame++){
    before.copy(line.spin.value);
    line.update(1/30);
    const now=line.spin.value;
    // Clockwise roller, counterclockwise fruit. A row returning to the
    // feed hopper should never reset the shaft to its starting angle.
    assert.ok(Math.abs(Math.atan2(before.cross(now),before.dot(now))+.77/30*(1+Math.PI/4)/.057)<1e-6);
    if(line.phase.value<last)wrapped=true;
    last=line.phase.value;
  }
  assert.ok(wrapped);
  toggle();
  before.copy(line.spin.value);
  line.update(.1);
  assert.ok(line.spin.value.equals(before));
  assert.equal(line.phase.value,last);
  assert.ok(!line.pilot.visible);
});

test("closed packing doors hide equipment until an eye clears a corner or a door moves",()=>{
  const c=new Proxy({}, {get:()=>()=>c});
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>c})}});
  const root=new T.Group(),view=cityView(root);
  const solids=obstacles();
  const update=orchardBarn(root,lighting(),solids,()=>{},view);
  const interior=root.getObjectByName("Orchard Farm / packing equipment")!;
  const front=new T.PerspectiveCamera(),side=front.clone();
  const {x,z,level}=packingHouse;
  const reach=(d:number)=>solids.cameraReach(x+24,level+1,z+d,x+12,level+3,z+d);
  assert.ok(reach(4)<.6 && reach(0)<.6,"the visitor approach used to put the lens inside the barn");
  assert.equal(solids.cameraReach(x+24,level+1,z+4,x+36,level+3,z+4),1);
  assert.ok(solids.cameraReach(x,level+2,z+12,x,level+3,z)<.3,"a window stops the lens");
  assert.equal(solids.beamReach(x,level+2.8,z+12,x,level+2.8,z),1,"the window still admits light");
  front.position.set(x+26,level+1.74,z);
  side.position.set(x+8,level+2,z+12);
  view.prepare(front);
  update(x+26,z,0);
  assert.ok(!interior.visible);
  view.prepare(front,side);
  update(x+26,z,.1);
  assert.ok(interior.visible,"keep the room through the side windows in a mirror");
  view.defer();
  const p={...home.truck,x:x+18,z,height:level};
  const door=update(p.x,z,.2,p)!;
  view.prepare(front);
  assert.ok(!interior.visible);
  door.use!();
  update(p.x,z,.3,p);
  assert.ok(interior.visible,"the first gap exposes the aisle");
  for(let i=0;i<28;i++)update(p.x,z,.4+.1*i,p);
  assert.equal(reach(0),1);
  assert.ok(reach(4)<.6);
  const rig=new T.Group(),camera=new T.PerspectiveCamera(53,1.25,.55,500);
  rig.position.set(x-11,level,z).multiplyScalar(unitsPerMetre);
  const target=rig.position.clone().add(new T.Vector3(0,.35,0));
  camera.position.copy(target).add(new T.Vector3(-12,4.5,0).multiplyScalar(unitsPerMetre));
  camera.lookAt(target);
  const start=camera.position.clone(),lens=camera.projectionMatrix.clone();
  const orbit=garageCamera(camera,target,roadBodies.sierra);
  orbit.frame(rig,undefined,solids.cameraReach);
  assert.ok(camera.position.x/unitsPerMetre>=x-15.01);
  assert.ok(camera.position.y<rig.position.y+4*unitsPerMetre+vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius);
  orbit.restore();
  assert.ok(start.equals(camera.position) && lens.equals(camera.projectionMatrix));
});

test("the workshop shutter keeps the pickup tailgate and a late walker clear",()=>{
  const brush=new Proxy({}, {get:()=>()=>brush});
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})}});
  const root=new T.Group(),solids=obstacles();
  const update=farmWorkshop(root,lighting(),solids,()=>{});
  const panel=root.getObjectByName("Workshop / rolling steel door") as T.Mesh;
  const tools=root.getObjectByName("Workshop / workbench and tools")!;
  const {x,z,level}=workshop;
  const gate=x+track;
  const reach=()=>solids.cameraReach(x+16,level+1,z,x+4,level+3,z);
  assert.ok(reach()<.5);
  let seconds=.3;
  function walk(u:number,car?:ReturnType<typeof driverBody>){
    const p={...home.truck,x:u,z,height:level};
    return update(u,z,seconds+=.1,p,car)!;
  }
  assert.ok(solids.blocked(gate,z,level,.35));
  const closed=panel.geometry.drawRange.count;
  assert.equal(walk(gate+2).use!(),"Shutter rising");
  for(let i=0;i<27;i++)walk(gate+2);
  assert.equal(panel.position.y,sweep);
  assert.equal(reach(),1);
  assert.ok(panel.geometry.drawRange.count<closed/5);
  for(let u=x+16;u>x-7;u-=.1){
    assert.ok(!solids.blocked(u,z,level,1.2));
    assert.ok(Math.abs(farmRoad(u,z)!-level)<.01);
  }
  assert.ok(solids.blocked(x-9,z,level,.2));
  assert.ok(solids.blocked(x,z+6.4,level,.2));
  assert.ok(!solids.blocked(x,z+2.24,level,.3));
  assert.equal(farmHint(x,z,level),"Orchard Farm · Workshop");
  assert.equal(walk(x-7.61).use!(),"Shop lights off");
  assert.equal(walk(x-7.61).use!(),"Shop lights on");
  const pickup=driverBody({x:gate-3.35,z,heading:0},"sierra");
  assert.equal(walk(gate+1.47,pickup).use!(),"Move clear of the shutter first.");
  assert.equal(walk(gate+1.47).use!(),"Shutter closing");
  for(let i=0;i<4;i++)walk(gate+1.47);
  const height=panel.position.y;
  assert.ok(height<sweep);
  assert.equal(walk(gate).action,"Close workshop");
  assert.ok(panel.position.y>height);
  assert.equal(walk(gate+1.47).use!(),"Shutter closing");
  for(let i=0;i<31;i++)walk(gate+1.47);
  assert.equal(panel.position.y,0);
  assert.ok(reach()<.5);
  assert.ok(solids.blocked(gate,z,level,.35));
  assert.equal(panel.geometry.drawRange.count,closed);
  update(x+200,z,seconds+1);
  assert.ok(!tools.visible);
});

test("meadow tracks follow both axle widths, survive a walk and never join a fast travel jump",()=>{
  const marks=meadowTracks(),axles={front:-1.3,rear:2.5,half:.91,rearHalf:.81};
  const tires={radius:.44,speed:7,slip:0,lateral:0,brakeSlip:0,bump:0,gravel:true,cabin:false};
  const at=(x:number,z:number)=>({...home.truck,heading:-Math.PI/2,x:x+opening.x,z:z+opening.z});
  const steer=(x:number,z:number)=>marks.step(at(x,z),axles,tires,0,.1);
  steer(0,0);
  assert.equal(marks.mask.value,null);
  for(let i=1;i<=20;i++)steer(0,i*.7);
  const map=marks.mask.value!;
  const {width,height,data}=map.image;
  const read=(x:number,z:number,c=0)=>data![4*(Math.floor((z+7)/60*height)*width+Math.floor((.5+x/100)*width))+c];
  for(let j=1;j<140;j++){
    const z=j*.1;
    for(const s of [-1,1])assert.ok(read(.91*s,z)>100);
    assert.equal(read(0,z),0);
  }
  // Only the narrower rear axle runs over the inner edge at 0.71 m.
  assert.ok(read(.71,3)>100);
  assert.equal(read(.71,14),0);
  assert.ok(read(.71,3,1)>read(.71,14,1));
  assert.ok(read(1.02,14,1)>read(1.02,14));
  map.onUpdate?.(map);
  steer(0,14.67);
  assert.ok(map.updateRanges.length>0);
  assert.ok(map.updateRanges.every(r=>r.count<160));
  const version=map.version;
  marks.step(at(0,14.67),axles,undefined,0,.1);
  steer(9,13);
  steer(-9,13);
  assert.equal(map.version,version);
  assert.equal(read(4,13),0);
  assert.ok(read(.91,3)>0);
  marks.dispose();
  assert.equal(marks.mask.value,null);
});

test("the rose walk reaches a usable bench on both banks and leaves the hayfield alone",()=>{
  const walls=obstacles(),walk=rainGarden(new T.Group(),lighting(),walls);
  for(const h of homesteads){
    const x=h.x+waterButt.x,at=(d:number)=>h.z+d*h.side;
    const p={...home.truck,x,z:at(20.24),height:h.level};
    assert.ok(orchardRainGain({...p,x:h.x,z:at(-6.3)})<.6);
    assert.equal(orchardRainGain({...p,x:h.x,z:at(-8.3)}),1);
    if(h===homesteads[0]){
      assert.equal(walk(p.x,p.z,0,p),undefined);
      assert.ok(!walls.blocked(x,at(21.4),h.level,.3));
      continue;
    }
    for(let z=12.26;z<=20.41;z+=.09){
      assert.ok(Math.abs(fieldRise(x,at(z))-h.level)<.001);
      for(const dx of [-.47,0,.47])assert.ok(!walls.blocked(x+dx,at(z),h.level,.31));
    }
    for(const s of [-1,1]){
      assert.ok(walls.blocked(x+1.41*s,at(15.17),h.level,.1));
      assert.ok(walls.blocked(x+4*s,at(16.21),h.level,.1));
    }
    const seat=walk(p.x,p.z,1,p)?.place;
    assert.ok(seat?.picnic && walls.blocked(seat.stool.x,seat.stool.z,h.level,.25));
    assert.ok(h.side*Math.sin(seat.heading!)>.99);
    assert.equal(walk(p.x,p.z,2),undefined);
  }
});

test("a measured pour waters the kitchen bed, closes the tap and leaves other barrels full",()=>{
  const root=new T.Group(),weather=lighting(),walls=obstacles();
  const update=rainGarden(root,weather,walls);
  const jet=root.getObjectByName("Rainwater / flow")!,level=root.getObjectByName("Rainwater / level")!;
  const soil=root.getObjectByName("Rainwater / damp soil")!;
  let t=0;
  function visit(i=0,z=1.8,onFoot=true){
    const h=homesteads[i],p={...home.truck,x:h.x+waterButt.x,z:h.z+(waterButt.z+z)*h.side,height:h.level};
    return update(p.x,p.z,t+=.25,onFoot ? p:undefined);
  }
  for(let i=0;i<homesteads.length;i++){
    const h=homesteads[i],x=h.x+waterButt.x,z=h.z+waterButt.z*h.side;
    assert.ok(walls.blocked(x,z,h.level,.32));
    assert.ok(!walls.blocked(x,z+1.8*h.side,h.level,.32));
    assert.equal(visit(i,-1),undefined);
    assert.equal(visit(i,1.8,false),undefined);
    assert.equal(visit(i)?.action,"Water herbs");
  }
  visit()?.use?.();
  assert.equal(visit()?.action,"Close tap");
  assert.ok(jet.visible);
  const start=level.scale.y;
  for(let j=0;j<120;j++)visit();
  assert.equal(visit()?.line,"Rain barrel · 88 L");
  assert.ok(!jet.visible && soil.visible && level.scale.y<start);
  assert.equal(visit(1)?.line,"Rain barrel · 96 L");
  visit()?.use?.();
  assert.equal(visit()?.use?.(),"Tap closed");
  visit();
  const after=level.scale.y;
  for(let j=0;j<24;j++)visit();
  assert.equal(level.scale.y,after);
  weather.front.rain.value=1;
  for(let j=0;j<160;j++)visit();
  assert.ok(level.scale.y>after);
  visit(0,45);
  assert.equal(root.getObjectByName("South Inlet / rain barrel")!.visible,false);
});

test("the field hides only buried mountain cells and the shoreline stays intact",()=>{
  const world=new T.Group(),view=cityView(world);
  const land=new T.PlaneGeometry(16500,16500,115,115).rotateX(-Math.PI/2).translate(0,-10,0);
  const hills=new T.Mesh(land);
  world.add(hills);
  const draw=coastalView(hills,view);
  const camera=new T.OrthographicCamera(-700,700,700,-700,.1,500);
  camera.position.set(1200,fieldRise(1200,-1140)+4,-1140);
  camera.rotation.x=-Math.PI/2;
  const hits=(x:number,z:number)=>{
    const ray=new T.Raycaster(new T.Vector3(x,140,z),new T.Vector3(0,-1,0));
    ray.layers.mask=camera.layers.mask;
    return ray.intersectObject(hills,false).length;
  };
  view.prepare(camera);
  draw();
  assert.equal(hits(1181,-1190),0);
  assert.equal(hits(1181,-1460),1);
  camera.position.y+=100;
  view.prepare(camera);
  draw();
  assert.equal(hits(1181,-1190),1);
  camera.position.y-=100;
  const waterfront=camera.clone();
  waterfront.position.z=-1490;
  view.defer();
  assert.ok(view.waitForCamera(draw));
  view.prepare(camera,waterfront);
  assert.equal(hits(1181,-1190),1);
  const rear=hills.children[0] as T.Mesh;
  const overlap=land.drawRange.count-rear.geometry.drawRange.start;
  assert.ok(overlap>0 && overlap<rear.geometry.drawRange.count);
  assert.equal(land.index,rear.geometry.index);
  view.prepare();
  draw();
  assert.equal(land.drawRange.count,land.index!.count);
  assert.equal(rear.visible,false);
});

test("mailbox tray clears the visitor, posts and retrieves a card separately on each side of the road",()=>{
  const root=new T.Group(),solids=obstacles(),post=gardenMail(root,lighting(),solids);
  let time=0;
  for(const i of [0,1]){
    const {x,z,side,level}=homesteads[i];
    const u=x+gardenBox.x,v=z+side*gardenBox.z;
    const p={...home.truck,x:u,z:v-side*.86,height:level};
    const tick=(n=1)=>{
      for(let k=1;k<n;k++)post(p.x,p.z,time+=.05,p);
      return post(p.x,p.z,time+=.05,p);
    };
    const frame=root.children[i];
    const door=frame.getObjectByName("Farmhouse / mailbox door")!;
    const flag=frame.getObjectByName("Farmhouse / pickup flag")!;
    const card=frame.getObjectByName("Farmhouse / valley postcard")!;
    assert.ok(solids.blocked(u,v,level,.12));
    assert.equal(solids.blocked(u,v-.61*side,level,.1),false);
    assert.ok((flag.position.x-gardenBox.x)*side<0);
    assert.match(tick()?.use?.()??"",/Step back/);
    p.z=v-side*1.32;
    assert.equal(tick()?.action,"Open mailbox");
    tick()?.use?.();
    assert.equal(tick(11)?.action,"Leave postcard");
    assert.equal(door.rotation.x,-Math.PI/2);
    assert.ok(solids.blocked(u,v-side*.61,level,.1));
    assert.ok(!solids.blocked(p.x,p.z,level,.29));
    tick()?.use?.();
    tick(3);
    assert.ok(card.visible && card.position.z<door.position.z);
    tick(21);
    assert.equal(flag.rotation.x,0);
    assert.ok(!card.visible && !door.rotation.x);
    tick()?.use?.();
    assert.equal(tick(22)?.action,"Take postcard");
    assert.ok(card.visible && card.position.z<door.position.z);
    tick()?.use?.();
    tick(12);
    assert.equal(flag.rotation.x,Math.PI/2);
    assert.equal(solids.blocked(u,v-side*.61,level,.1),false);
  }
});

test("the parked tractor rests on four tyres and can be boarded from either footboard",()=>{
  const ctx=new Proxy({}, {get:()=>()=>ctx});
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>ctx})}});
  const root=new T.Group(),solids=obstacles();
  const tractor=orchardTractor(root,lighting(),solids);
  packCityShading(root);
  const {x,y,z}=tractorSite;
  const glass=root.getObjectByName("Orchard Farm / tractor instruments and lenses") as T.Mesh;
  const tint=glass.geometry.attributes.color;
  const body=root.children[0].children[0] as T.Mesh;
  const wheels=body.geometry.attributes.position;
  const pads=new Set<string>();
  for(let i=0;i<wheels.count;i++){
    if(wheels.getY(i)>.012)continue;
    const u=wheels.getX(i),v=wheels.getZ(i);
    const spot=tractorPoint(u,v);
    assert.ok(Math.abs(y+wheels.getY(i)-fieldRise(spot.x,spot.z)+.09)<.013);
    assert.ok(Math.abs(Math.abs(v)-halfTrack)<.17);
    assert.ok(Math.abs(u-(u>0 ? rearAxle:frontAxle))<.26);
    pads.add([Math.sign(u),Math.sign(v)].join());
  }
  assert.equal(pads.size,4);
  assert.ok(solids.blocked(x,z,y+.09,.29));
  for(const side of [-1,1]){
    const p={...home.truck,...tractorPoint(.31,side*1.33),height:y+.09};
    assert.ok(!solids.blocked(p.x,p.z,p.height,.29));
    const prompt=tractor.visit(p.x,p.z,p);
    assert.equal(prompt?.action,"Climb on");
    const seat=prompt!.place!;
    const eye=tractorLocal(seat.stool.x,seat.stool.z);
    assert.ok(eye.x>.85 && Math.abs(eye.z)<.001);
    assert.equal(seat.service!().action,side<0 ? "Lights on":"Lights off");
    const before=tint.getX(0);
    seat.service!().use();
    tractor.visit(p.x,p.z,p);
    assert.equal(tractor.lights.value,side<0);
    assert.ok(tint.getX(0)>0 && (tint.getX(0)-before)*side<0);
    assert.equal(tractor.visit(x,z,{...p,height:p.height+1.2}),undefined);
  }
  const full=body.geometry.drawRange.count;
  tractor.visit(x+100,z);
  assert.ok(body.geometry.drawRange.count>0 && body.geometry.drawRange.count<full);
  tractor.visit(x+201,z);
  assert.equal(root.children[0].visible,false);
  tractor.visit(x,z);
  assert.equal(body.geometry.drawRange.count,full);
});

test("South Inlet replaces a single patch of grass and keeps runway 36 clear",()=>{
  const c=new Proxy({}, {get:()=>()=>c});
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>c})}});
  const root=new T.Group(),solids=obstacles();
  const ground=new T.Mesh(fieldSurface(bottomland,orchardGate));
  ground.position.y=-.09;
  root.add(ground);
  const lens=cityView(root);
  const sun=lighting(),setView=buildNow(buildLowlands)(root,sun,solids,undefined,lens);
  root.updateMatrixWorld();
  const inset=root.children.find(child=>child!==ground && child instanceof T.Mesh) as T.Mesh;
  // The soil is single-sided even where the fine grid meets the coarse
  // valley mesh. A reversed triangle would leave a hole on a hillside.
  assert.equal((inset.material as T.Material).side,T.FrontSide);
  const soilIndex=inset.geometry.index!.array,vertices=inset.geometry.attributes.position;
  for(let i=0;i<soilIndex.length;i+=3){
    const a=soilIndex[i],b=soilIndex[i+1],c=soilIndex[i+2];
    const x=vertices.getX(a),z=vertices.getZ(a);
    assert.ok((vertices.getZ(b)-z)*(vertices.getX(c)-x)>(vertices.getX(b)-x)*(vertices.getZ(c)-z));
  }
  const canopy=root.getObjectByName("Alder Ridge / Table grapes") as T.Mesh;
  const blades=root.getObjectByName("Alder Ridge / fruiting shoots") as T.InstancedMesh;
  const firs=root.getObjectByName("Orchard Farm / Douglas-firs") as T.InstancedMesh;
  const matrix=new T.Matrix4();
  const crown=new T.Box3();
  assert.ok(firs.count>0);
  for(let i=0;i<firs.count;i++){
    firs.getMatrixAt(i,matrix);
    crown.copy(firs.geometry.boundingBox!).applyMatrix4(matrix);
    assert.ok(crown.max.y<(crown.min.x-strip.start)/50,"the visible leader clears runway 36");
    const [x,y,z]=matrix.elements.slice(12,15);
    assert.ok(x>ridge.x+ridge.length+4);
    assert.ok(Math.abs(y+.08-fieldRise(x,z))<.001);
    assert.ok(solids.blocked(x,z,y+.8,.25));
  }
  const leafMaterial=blades.material as T.MeshLambertMaterial;
  assert.ok(leafMaterial.map);
  assert.equal(leafMaterial.map,(canopy.material as T.MeshLambertMaterial).map);
  assert.equal(blades.geometry.attributes.uv.count,blades.geometry.attributes.position.count);
  const numbers=root.getObjectByName("Alder Ridge / Row numbers") as T.Mesh;
  assert.equal(numbers.material,canopy.material);
  assert.equal(numbers.geometry.attributes.position.count,(vines.rows-vines.breaks)*2*4*4);
  const [north,south,sea,hill]=bottomland;
  for(const x of [north-.1,north+.1,south-.1,south+.1]){
    for(const z of [sea+.3,-17.3,hill-.1,hill+.1]){
      const ray=new T.Raycaster(new T.Vector3(x,10,z),new T.Vector3(0,-1,0));
      const hits=ray.intersectObjects([ground,inset]);
      assert.equal(hits.length,1);
      assert.equal(hits[0].object,x>north && x<south && z<hill ? inset:ground);
      assert.ok(Math.abs(hits[0].point.y+.09)<1e-5);
    }
  }
  // Both sides of the paved taper should share an edge with the grass.
  // Check all the joins, including the switch to gravel at the end.
  const asphalt=new T.Mesh(roadSurface());
  for(let i=2;i<orchardApron.length;i++){
    const a=orchardApron[i-1],b=orchardApron[i];
    for(const side of [-1,1])for(const d of [-.012,.012]){
      const x=(a.x+b.x)/2,z=footway(x)+side*((a.r+b.r)/2+d);
      const ray=new T.Raycaster(new T.Vector3(x,10,z),new T.Vector3(0,-1,0));
      const hits=ray.intersectObjects([asphalt,inset]);
      assert.equal(hits.length,1);
      assert.equal(hits[0].object,d<0 ? asphalt:inset);
      assert.ok(Math.abs(hits[0].point.y)<.004);
    }
  }
  for(const x of [749.2,gravelStart-.01,gravelStart+.01,768.2,north-.1,north+.1]){
    const z=footway(x)+.83;
    const ray=new T.Raycaster(new T.Vector3(x,10,z),new T.Vector3(0,-1,0));
    const hits=ray.intersectObjects([asphalt,ground,inset]);
    assert.equal(hits.length,1);
    assert.equal(hits[0].object,x<gravelStart ? asphalt:inset);
    if(x<gravelStart)continue;
    const uv=hits[0].uv!;
    assert.ok(Math.abs(north+uv.x*(south-north)-x)<.001);
    assert.ok(Math.abs(hill-uv.y*(hill-sea)-z)<.001);
  }
  let roofs=0;
  solids.forEachBeamBlock(2300,-300,1700,b=>{
    assert.ok(b.height<(b.x-b.length/2-strip.start)/50,"clear the approach slope");
    assert.ok(Math.abs(b.x-channelX(b.z))>b.length/2+10,"keep the canal open");
    if(b.height>15)roofs++;
  });
  assert.ok(roofs>0);
  const farms=root.getObjectByName("South Inlet / tide farms")!;
  const apples=farms.getObjectByName("South Inlet / apple rows") as T.InstancedMesh;
  const placement=new T.Matrix4();
  const stacks=farms.children.filter(m=>m.name==="South Inlet / round bales") as T.InstancedMesh[];
  assert.equal(stacks.length,homesteads.length);
  for(const stack of stacks){
    assert.equal(stack.count,7);
    stack.geometry.computeBoundingBox();
    for(let i=0;i<stack.count;i++){
      stack.getMatrixAt(i,placement);
      const {x,y,z}=new T.Vector3().setFromMatrixPosition(placement);
      const base=y+stack.geometry.boundingBox!.min.y;
      const ground=fieldRise(x,z)-.09;
      assert.ok(base<=ground && ground-base<.01,"roll meets the recessed field");
      assert.ok(solids.blocked(x,z,y,.1));
    }
  }
  let byDrive=0;
  for(let i=0;i<apples.count;i++){
    apples.getMatrixAt(i,placement);
    const {x,y,z}=new T.Vector3().setFromMatrixPosition(placement);
    assert.ok(Math.abs(y+.08-fieldRise(x,z))<.002,"orchard root at field grade");
    assert.ok(Math.abs(z-orchardLane(x))>9,"keep orchard rows back from the road");
    if(z>orchardLane(x) && z<yards[0].z){
      const d=Math.abs(x-yards[0].x);
      assert.ok(d>8,"keep the driveway clear");
      if(d<12)byDrive++;
    }
  }
  assert.ok(byDrive>=12);
  for(const {x,y,z,ground} of aisleLamps){
    assert.ok(solids.blocked(x,z,ground+.1,.09),"each lantern has a solid foot");
    assert.ok(y-ground>1 && y-ground<1.3,"lanterns remain below eye height");
  }
  for(const side of [-1,1]){
    const u=yards[0].x+side*(driveRows.x+applePitch/2);
    for(let v=-84;v< -49;v+=.25){
      const z=yards[0].z+v;
      assert.ok(!solids.blocked(u,z,fieldRise(u,z),1.35),"the two grass aisles stay open");
    }
  }
  for(const bin of bins){
    assert.ok(Math.abs(bin.y+.09-fieldRise(bin.x,bin.z))<.001);
    assert.ok(solids.blocked(bin.x,bin.z,bin.y+.1,.3));
  }
  for(const {left,right,prop} of tripods)for(const p of [left,right,prop])
    assert.ok(solids.blocked(p.x,p.z,p.y+.1,.22),"tripod legs meet the soil");
  for(let v=-93;v< -46;v+=.25){
    const {x,z}=yards[0];
    assert.ok(!solids.blocked(x,z+v,fieldRise(x,z+v),3.28),"full gravel width past the harvest");
  }
  setView(2200,-26000);
  assert.ok(!farms.visible && inset.visible);
  // A distant flyover can still see the soil. Include the opposite bank
  // when it enters the rear lens, even after culling the farm buildings.
  const surface=(inset as T.Mesh).geometry;
  const overhead=(x:number,z:number)=>{
    const camera=new T.PerspectiveCamera(40,1,.3,240);
    camera.position.set(x,97,z);
    camera.rotation.x=-Math.PI/2;
    return camera;
  };
  {
    const {x,z,level}=yards[3],u=x-4.55;
    const truck=farms.getObjectByName("Alder Ridge / harvest truck") as T.Mesh;
    const small=farms.getObjectByName("Alder Ridge / harvest truck at distance") as T.Mesh;
    const high=overhead(u,z),low=overhead(u,z);
    high.position.y=level+116;
    low.position.y=level+18;
    lens.prepare(high);
    setView(u,z);
    assert.ok(small.visible && !truck.visible);
    assert.ok(small.geometry.index!.count<truck.geometry.index!.count/2);
    lens.prepare(high,low);
    setView(u,z);
    assert.ok(truck.visible && !small.visible);
    assert.ok(solids.blocked(u,z+4.1,level,.23),"keep the front bumper solid on the reversed flatbed");
  }
  // Both sides of the path can be in different lenses. A second house
  // shares the vertices but must never inherit the first house's trim.
  {
    const [a,b]=homesteads.slice(1,3);
    const front=overhead(a.x-5,a.z-6*a.side),rear=overhead(a.x+5,a.z-6*a.side);
    front.position.y=rear.position.y=a.level+15;
    lens.prepare(front,rear);
    setView(a.x,a.z);
    const blooms=root.getObjectByName("South Inlet / cottage border") as T.Mesh;
    assert.ok(blooms.visible && blooms.position.x===a.x && blooms.scale.z===a.side);
    for(const name of ["South Inlet / porch and dormers","South Inlet / garden"]){
      const at=(x:number)=>farms.children.find(m=>m.name===name && m.position.x===x) as T.Mesh;
      const local=at(a.x),other=at(b.x);
      assert.equal(local.geometry.attributes.position,other.geometry.attributes.position);
      assert.notEqual(local.geometry.index,other.geometry.index);
      assert.ok(local.visible && !other.visible);
      assert.ok(local.geometry.drawRange.count>0 && local.geometry.drawRange.count<local.geometry.index!.count);
      assert.ok(local.children.some(child=>child.visible && rear.layers.test(child.layers)));
    }
  }
  const near=overhead(1153.7,-1000.2),far=overhead(3273.1,390.6);
  {
    const h=homesteads[0],front=overhead(h.x-5,h.z-6),rear=overhead(h.x+5,h.z-6);
    front.position.y=rear.position.y=h.level+15;
    lens.prepare(front,rear);
    setView(h.x,h.z);
    const porch=farms.getObjectByName("South Inlet / porch and dormers") as T.Mesh;
    const mirror=porch.getObjectByName(porch.name+" / mirror") as T.Mesh;
    assert.ok(porch.visible && mirror.visible);
    assert.equal(porch.geometry.index,mirror.geometry.index);
    assert.ok(mirror.geometry.drawRange.start>0 && porch.geometry.drawRange.count<porch.geometry.index!.count);
    assert.ok(!rear.layers.test(porch.layers) && !front.layers.test(mirror.layers));
    lens.prepare(front);
    setView(h.x,h.z);
    assert.ok(porch.visible && !mirror.visible);
  }
  const ferns=farms.getObjectByName("Hay Ridge / western sword ferns") as T.InstancedMesh;
  const margin=farms.getObjectByName("Hay Ridge / woodland margin") as T.Mesh;
  const edge=overhead(island.x+15,island.z);
  edge.position.y=32;
  lens.prepare(edge);
  setView(island.x,island.z);
  const count=ferns.count;
  assert.ok(count>0 && ferns.visible && margin.visible);
  for(let i=0;i<count;i++){
    ferns.getMatrixAt(i,placement);
    const {x,y,z}=new T.Vector3().setFromMatrixPosition(placement);
    assert.ok(swathClearance(x,z)>3.47 && Math.abs(z-orchardLane(x))>9);
    assert.ok(Math.abs(fieldRise(x,z)-.113-y)<.001,"fern crown sits in the slope");
  }
  lens.prepare(far);
  setView(far.position.x,far.position.z);
  assert.ok(!ferns.visible && !margin.visible);
  lens.defer();
  setView(island.x,island.z);
  lens.prepare(far,edge);
  assert.ok(ferns.visible && margin.visible && ferns.count===count);
  assert.ok(edge.layers.test(ferns.layers) && !far.layers.test(ferns.layers));
  function under(camera:T.Camera,floor=inset){
    const ray=new T.Raycaster(camera.position,new T.Vector3(0,-1,0));
    ray.layers.mask=camera.layers.mask;
    return ray.intersectObject(floor,false).length;
  }
  lens.prepare(near);
  setView(2200,-26000);
  assert.ok(surface.drawRange.count<surface.index!.count/3);
  assert.equal(under(near),1);
  assert.equal(under(far),0);
  lens.defer();
  setView(2200,-26000);
  lens.prepare(near,far);
  const rearFloor=root.getObjectByName("South Inlet / valley floor / mirror") as T.Mesh;
  assert.equal(under(near),1);
  assert.equal(under(far),0);
  assert.equal(under(far,rearFloor),1);
  assert.equal(under(near,rearFloor),0);
  assert.equal(rearFloor.geometry.index,surface.index);
  // Opposite views down the canal must not draw the full bank twice.
  const upstream=overhead(canalStation(-1146),-1146);
  const downstream=overhead(canalStation(-1061),-1061);
  lens.prepare(upstream,downstream);
  setView(upstream.position.x,upstream.position.z);
  for(const group of ["Reeds and willows","Riprap and bulrushes"]){
    const shore=farms.children.find(o=>o.name==="Alder Canal / "+group &&
      o.visible && o.children.some(c=>c.visible)) as T.Mesh;
    assert.ok(shore,group+" should reach both lenses");
    const opposite=shore.children[0] as T.Mesh;
    assert.equal(shore.geometry.index,opposite.geometry.index);
    for(const [m,camera] of [[shore,upstream],[opposite,downstream]] as const){
      assert.ok(camera.layers.test(m.layers));
      assert.ok(m.geometry.drawRange.count>0 && m.geometry.drawRange.count<m.geometry.index!.count);
    }
    assert.ok(!downstream.layers.test(shore.layers) && !upstream.layers.test(opposite.layers));
  }
  // A camera jump between addresses must show the kitchen on the first
  // frame. Neither an old transform nor a previously empty draw may stick.
  const kitchen=farms.getObjectByName("Farmhouse / walls and furnishings") as T.Mesh;
  const backWindow=new T.PerspectiveCamera(58,844/390,.09,200);
  for(const h of [homesteads[1],homesteads[0]]){
    backWindow.position.set(h.x+4,h.level+1.7,h.z+16*h.side);
    backWindow.lookAt(h.x-3,h.level+2,h.z+7*h.side);
    lens.prepare(backWindow);
    setView(backWindow.position.x,backWindow.position.z);
    const first=kitchen.geometry.drawRange.count;
    assert.ok(kitchen.visible && first>0);
    setView(backWindow.position.x,backWindow.position.z);
    assert.equal(first,kitchen.geometry.drawRange.count);
  }
  lens.prepare();
  setView(2200,0);
  assert.equal(surface.drawRange.count,surface.index!.count);
  assert.ok(farms.visible);

  let peak=0;
  for(let x=north+21;x<south;x+=57)for(let z=sea+31;z<hill;z+=63)peak=Math.max(peak,fieldRise(x,z));
  assert.ok(peak>30);
  for(const {x,z,level} of yards){
    for(const dx of [-52,52])for(const dz of [-33,33]){
      const ray=new T.Raycaster(new T.Vector3(x+dx,70,z+dz),new T.Vector3(0,-1,0));
      const h=ray.intersectObject(inset)[0].point.y+.09;
      assert.ok(Math.abs(h-level)<.001 && Math.abs(fieldRise(x+dx,z+dz)-h)<.001);
    }
  }
  for(let z=sea+24;z<675;z+=20)assert.equal(fieldRise(channelX(z),z),0);
  assert.equal(farmFloor(channelX(-616),-616),undefined);
  function clear(x:number,z:number){
    const y=farmFloor(x,z);
    assert.ok(y!==undefined && !solids.blocked(x,z,y,.29),`path at ${x}, ${z}`);
    return y;
  }
  // Test the visible mesh as well as the wheel heights up from Orchard Bridge.
  for(let x=2359;x<=ridgeGate.x;x++){
    const z=roads[0](x);
    assert.ok(Math.abs(farmRoad(x,z-2.5)-farmRoad(x,z+2.5))<.1);
    for(const s of [-1.64,1.64]){
      const h=farmRoad(x,z+s);
      assert.ok(!solids.blocked(x,z+s,h,1.2));
      assert.ok(Math.abs(h-farmRoad(x-1,roads[0](x-1)+s))<.10);
      if(x%37===0){
        const ray=new T.Raycaster(new T.Vector3(x,70,z+s),new T.Vector3(0,-1,0));
        assert.ok(Math.abs(ray.intersectObject(inset)[0].point.y+.09-h)<.002);
      }
    }
  }
  for(let x=turnout.x-9;x<=turnout.x+9;x++){
    const z=roads[0](x)+turnout.offset;
    assert.ok(!solids.blocked(x,z,clear(x,z),1.34));
    assert.equal(farmReading(x,z),"VINEYARD");
  }
  assert.equal(farmReading(2490,roads[0](2490)),"ALDER RIDGE");
  assert.ok(!solids.blocked(ridgeGate.x,ridgeGate.z,clear(ridgeGate.x,ridgeGate.z),2.4));
  for(let d=0;d<vines.span*vines.sections;d++){
    const {z,y}=hillsidePoint(lastVine,vines.front+d);
    clear(lastVine-vines.spacing/2,z);
    assert.ok(solids.blocked(lastVine,z,y+.09,.3));
  }
  const slab=new T.Mesh(approachSlab());
  for(const [i,{x,z,cs,sn}] of crossings.entries()){
    assert.equal(clear(x,z),.515);
    for(let d=-39;d<39;d+=.5)clear(x+d*cs,z+d*sn);
    assert.equal(farmFloor(x-4*sn,z+4*cs),undefined);
    assert.equal(farmRoad(x-3*sn,z+3*cs,1.2),undefined,"leave room for the pickup body");
    assert.ok(farmFloor(x-3.46*sn,z+3.46*cs)!>0,"a walker can stand by the rail");
    for(const side of [-1,1]){
      let previous=0;
      for(let d=-50.75;d<51;d+=.5){
        const roadX=x+d*cs,roadZ=z+d*sn;
        assert.ok(Math.abs(roads[i](roadX)-roadZ)<.001,"centreline meets the deck");
        const u=roadX-side*1.67*sn,v=roadZ+side*1.67*cs;
        const h=farmRoad(u,v,1.2)!;
        assert.equal(onGravel(u,v),false);
        assert.ok(Math.abs(h-previous)<.02,"approach below 4 percent");
        previous=h;
        const eye=new T.Vector3(d,2,side*1.67);
        const hit=new T.Raycaster(eye,new T.Vector3(0,-1,0)).intersectObject(slab)[0];
        assert.ok(Math.abs(hit.point.y-datum-h)<.001,"tyre profile matches the rendered ramp");
      }
      const station=x+side*(bridge.span+bridge.run+16);
      assert.equal(onGravel(station,roads[i](station)),i!==1);
    }
  }
  for(let z=sea+82;z<637;z+=71.93)for(const d of [-13,-10.17,1.2,9.14,14]){
    const x=canalStation(z)+d;
    const ray=new T.Raycaster(new T.Vector3(x,10,z),new T.Vector3(0,-1,0));
    const hits=ray.intersectObject(inset);
    assert.equal(hits.length,1,"joined bank and water");
    assert.ok(Math.abs(hits[0].point.y-datum-bankRise(d))<.001);
  }
  for(let x=771;x<995;x++)clear(x,footway(x));
  // A person on either side of the trail must be able to walk straight
  // through the old fence, bend past the hive and pass the hilltop seat.
  assert.equal(farmHint(trailhead.x-2.7,trailhead.z),"Meadow Trail");
  assert.equal(farmHint(apiary.x,trailZ(apiary.x)),"Orchard Farm · Meadow Trail");
  assert.equal(district(748,-1123),"Market Street");
  assert.equal(district(770,-1091),"Market Street");
  assert.ok(fieldRise(800,-1079)>3);
  for(const x of [783.3,792.1,800,809.8,814.6])for(const z of [-1095.6,-1082.7,-1066.4]){
    const down=new T.Raycaster(new T.Vector3(x,20,z),new T.Vector3(0,-1,0));
    const hits=down.intersectObject(inset);
    assert.equal(hits.length,1);
    assert.ok(Math.abs(hits[0].point.y+.09-fieldRise(x,z))<.002);
  }
  for(let x=trailhead.x;x<=869;x+=.22){
    const z=trailZ(x),scale=trailScale(x),h=clear(x,z);
    assert.equal(district(x,z),"South Inlet");
    for(const side of [-1,1]){
      const edge=z+side*.53*scale;
      assert.ok(Math.abs(clear(x,edge)-h)<.012,`cross slope at ${x}`);
    }
    if(x<864)assert.ok(Math.abs(h-clear(x+.1,trailZ(x+.1)))<.005,`climb at ${x}`);
  }
  for(const {x,z} of [apiary,...hives])assert.ok(solids.blocked(x,z,0,.29));
  const observe=(time:number)=>setView(apiary.x,trailZ(apiary.x),time,
    {...home.truck,x:apiary.x,z:trailZ(apiary.x),height:0,heading:-Math.PI/2});
  const hiveVisit=observe(0);
  assert.equal(hiveVisit?.action,"Open shutters");
  assert.ok(hiveVisit!.pickHeight!>1.3 && hiveVisit!.pickHeight!<1.4);
  const comb=farms.getObjectByName("Meadow Trail / comb")!;
  const workers=farms.getObjectByName("Meadow Trail / workers") as T.InstancedMesh;
  const left=farms.getObjectByName("Meadow Trail / north shutter")!;
  const right=farms.getObjectByName("Meadow Trail / south shutter")!;
  assert.ok(!comb.visible);
  hiveVisit!.use!();
  observe(.25);observe(.5);
  const shut=observe(.75);
  assert.equal(shut?.action,"Close shutters");
  assert.ok(comb.visible && right.position.x>.8 && left.position.x===-right.position.x);
  const wing=workers.instanceMatrix.array.slice(0,16);
  observe(1);
  assert.notDeepEqual(workers.instanceMatrix.array.slice(0,16),wing);
  shut!.use!();
  observe(1.25);observe(1.5);observe(1.75);
  assert.ok(!comb.visible && right.position.x<.29);
  // The visitor walk climbs the same triangulated ground the wheels
  // sample. Its two edges and the open loop must stay clear of posts.
  for(const side of [-1,1])for(let v=1;v<=28;v++){
    const {x,z}=plotPoint(side*8*T.MathUtils.smoothstep(v,9,24),v);
    assert.ok(!solids.blocked(x,z,clear(x,z),1.48));
  }
  for(let i=0;i<=24;i++){
    const a=i*Math.PI/24;
    const {x,z}=plotPoint(-8*Math.cos(a),28+8*Math.sin(a));
    assert.ok(!solids.blocked(x,z,clear(x,z),1.48));
  }
  for(let u=-18.35;u> -67;u-=1.43)for(const v of [21.38,22,22.68]){
    const {x,z}=plotPoint(u,v),h=clear(x,z);
    const hits=new T.Raycaster(new T.Vector3(x,20,z),new T.Vector3(0,-1,0)).intersectObject(inset);
    assert.equal(hits.length,1);
    assert.ok(Math.abs(hits[0].point.y+.09-h)<.001,`lavender path at ${x}, ${z}`);
    assert.equal(farmRoad(x,z),h);
  }
  const hilltop=plotPoint(-66.7,22);
  const seated=setView(hilltop.x,hilltop.z,0,{...home.truck,...hilltop,height:hilltop.y+.09});
  assert.equal(seated?.place?.stool,flowerBench);
  assert.equal(farmReading(hilltop.x,hilltop.z),"LAVENDER HILL");
  assert.ok(fieldRise(flowerBench.x,flowerBench.z)>1);
  for(const v of [-1,1])
    assert.ok(Math.abs(fieldRise(flowerBench.x,flowerBench.z+v)-flowerBench.y-.09)<.02);
  assert.ok(solids.blocked(dryingShed.x,dryingShed.z,0,.29));
  const counter=plotPoint(-12.3,26.5);
  const visitShed=(t:number)=>setView(counter.x,counter.z,t,{...home.truck,...counter,height:clear(counter.x,counter.z)});
  const action=visitShed(1);
  assert.equal(action?.action,"Lower drying rack");
  const bundles=farms.getObjectByName("Lavender Hill / drying rack")!;
  const cord=farms.getObjectByName("Lavender Hill / tackle")!;
  const lift=bundles.position.y,tie=lift+cord.scale.y;
  action!.use!();
  for(let n=1;n<=8;n++)visitShed(1+n*.25);
  assert.ok(bundles.position.y<lift-.73);
  assert.ok(Math.abs(bundles.position.y+cord.scale.y-tie)<.001);
  const hoist=visitShed(3);
  assert.equal(hoist?.action,"Raise drying rack");
  hoist!.use!();
  for(let n=1;n<=8;n++)visitShed(3+n*.25);
  assert.equal(bundles.position.y,lift);
  // Every tied bunch is in the lens here. Only the whorls should
  // simplify, restoring the same close triangles on the way back.
  const rackMesh=bundles as T.Mesh,rackView=new T.PerspectiveCamera(72,2,.05,80);
  function rackRange(distance:number){
    rackView.position.set(dryingShed.x+distance,1.71,dryingShed.z);
    rackView.lookAt(dryingShed.x,1.71,dryingShed.z);
    lens.prepare(rackView);
    setView(rackView.position.x,rackView.position.z,6);
    return rackMesh.geometry.drawRange.count;
  }
  const fullRack=rackRange(4),middleRack=rackRange(9),farRack=rackRange(26);
  assert.equal(fullRack,rackMesh.geometry.index!.count);
  assert.ok(farRack>0 && farRack<middleRack && middleRack<fullRack);
  assert.equal(rackRange(4),fullRack);
  // Rebuild the unculled terrain index before the off-camera road rays.
  lens.prepare();
  setView(counter.x,counter.z,6);
  for(let x=995;x<=1154;x++)clear(x,roads[0](x));
  // Check both tyre paths through the open shoulders. No second layer
  // under a turn, sudden steering kink, or hidden fence across a driveway.
  const incoming=orchardLane(fork)-orchardLane(fork-1);
  const outgoing=orchardLane(fork+1)-orchardLane(fork);
  assert.ok(Math.abs(incoming-outgoing)<.015);
  for(const run of orchardRails)for(const {x,z,y} of run){
    assert.ok(Math.abs(y+.09-fieldRise(x,z))<.001);
    assert.ok(solids.blocked(x,z,y+.41,.16));
  }
  for(const junction of [fork,yards[0].x]){
    for(const offset of [-2.47,-.81,.81,2.47]){
      const x=junction+offset;
      for(const v of [1.18,3.63,4.37,6.28,10.41,19.4,28.68,37.19]){
        const z=orchardLane(x)+v,y=farmRoad(x,z)!;
        const ray=new T.Raycaster(new T.Vector3(x,50,z),new T.Vector3(0,-1,0));
        const hits=ray.intersectObject(inset);
        assert.equal(hits.length,1);
        assert.ok(Math.abs(hits[0].point.y-y)<.016,`turn height at ${x}, ${z}`);
        assert.ok(!solids.blocked(x,z,y,.39));
      }
    }
    const z=orchardLane(junction);
    assert.ok(fieldRise(junction,z-88)>fieldRise(junction,z)+2.2);
  }
  for(const side of [-1,1]){
    for(let x=750.3;x<1176;x+=3.39){
      const z=orchardLane(x)+side*1.64,y=farmRoad(x,z)!;
      const ray=new T.Raycaster(new T.Vector3(x,50,z),new T.Vector3(0,-1,0));
      const hits=ray.intersectObjects([inset,asphalt]);
      assert.equal(hits.length,1);
      assert.ok(Math.abs(hits[0].point.y-y)<.016,`wheel height at ${x}, ${z}`);
      assert.ok(!solids.blocked(x,z,y,1.2));
    }
    for(let z=-1157;z< -1065;z++){
      const x=yards[0].x+side*1.52;
      assert.ok(!solids.blocked(x,z,farmRoad(x,z),1.2));
    }
  }
  assert.ok(Math.abs(farmRoad(visitorBay.x,visitorBay.z)!-visitorBay.height)<.001);
  const board=farms.getObjectByName("Orchard Farm / visitor map")!;
  const {x:mx,z:mz,level:my}=visitorMap;
  assert.ok(solids.blocked(mx,mz,my,.2));
  assert.ok(!solids.blocked(mx,visitorBay.z,my,1.65));
  const reader={x:mx+1.96,z:mz,height:my,heading:0,pitch:0,bank:0};
  const read=(p=reader)=>setView(p.x,p.z,60,p);
  const ink=(board as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>).material.map!;
  const stamp=ink.version;
  assert.equal(read()?.readingMap,true);
  assert.equal(read()?.action,"Find apples");
  assert.equal(read()?.action,"Find apples");
  assert.equal(ink.version,stamp);
  const fov=visitorLens(reader,844/346,1);
  assert.ok(fov>=53 && fov<60 && visitorLens(reader,320/524,1)>90);
  assert.match(read()!.use!(),/arch/);
  assert.equal(read()?.action,"Find mill");
  assert.equal(ink.version,stamp+1);
  assert.match(read()!.use!(),/wheat/);
  assert.equal(read()?.action,"All paths");
  read({ ...reader,heading:Math.PI });
  assert.equal(read()?.action,"Find apples");
  assert.equal(ink.version,stamp+3);
  assert.notEqual(read({...reader,x:mx-2,heading:Math.PI})?.action,"Find apples");
  for(const trail of [applePath,millPath]){
    let a=reader.x,b=reader.z;
    for(const [u,v] of trail.slice(1)){
      const x=yards[0].x+u,z=yards[0].z+v;
      const n=Math.ceil(Math.hypot(x-a,z-b)*8);
      for(let k=1;k<=n;k++){
        const i=a+(x-a)*k/n,j=b+(z-b)*k/n;
        assert.ok(!solids.blocked(i,j,my,.37),`visitor path blocked at ${i}, ${j}`);
        for(const car of ["integra","sierra"] as const)
          assert.ok(!overlapsBody(car,{...home.truck,...visitorBay},i,j,undefined,.39),`path crosses ${car}`);
      }
      a=x;b=z;
    }
    const expected=trail===applePath ? "Pick apple":"Stop windmill";
    assert.equal(read({...reader,x:a,z:b,heading:Math.PI})?.action,expected);
  }
  for(const side of [-1,1]){
    const eye=new T.Vector3(mx+side*2.3,my+1.7,mz),heading=side<0 ? Math.PI:0;
    const [hit]=new T.Raycaster(eye,new T.Vector3(-side,0,0)).intersectObject(board);
    assert.ok(hit && (hit.uv!.y>.5)===(side<0),"parking faces incoming traffic, map faces the bay");
    assert.ok(visitorLens({x:eye.x,z:mz,heading},320/568)>88);
    assert.equal(visitorLens({x:eye.x,z:mz,heading:heading+Math.PI},320/568),72);
    assert.equal(visitorLens({x:eye.x,z:mz,heading},844/390),72);
    assert.ok(!solids.blocked(eye.x,mz,my,.37));
  }
  const {x:drive,z:gateZ,half,bay}=orchardEntry;
  const boards=farms.getObjectByName("Orchard Walk / farm entrance")!;
  const guides=farms.getObjectByName("Orchard Walk / junction guides")!;
  const exitZ=orchardLane(drive)-4.93;
  const arrow=(x:number)=>new T.Raycaster(new T.Vector3(x,fieldRise(x,exitZ)+1.49,gateZ),
    new T.Vector3(0,0,-1)).intersectObject(guides).length;
  assert.ok(arrow(drive+1.65),"the outbound lane faces the double arrow");
  assert.equal(arrow(drive),0,"no sign behind a truck on the centreline");
  const centre=drive-half-bay/2;
  for(const side of [-1,1]){
    const eye=new T.Vector3(centre,fieldRise(centre,gateZ)+1.2,gateZ+side*4);
    const ray=new T.Raycaster(eye,new T.Vector3(0,0,-side));
    const [hit]=ray.intersectObject(boards);
    assert.ok(hit && Math.abs(hit.point.z-gateZ-side*.098)<.001,"paint faces the incoming and outgoing cars");
    assert.ok(solids.blocked(drive+half*side,gateZ,eye.y,.12));
    assert.ok(solids.blocked(visitorSign.x,visitorSign.z+side*visitorSign.post,eye.y,.12));
    assert.ok(!solids.blocked(drive+side*2.54,gateZ,eye.y,1.32),"full pickup width clears the piers");
  }
  assert.ok(solids.blocked(mailboxPost.x,mailboxPost.z,fieldRise(mailboxPost.x,mailboxPost.z),.12));
  // Check both halves of the small triangles at the crown and channels.
  // The 90 mm difference also applies on the original verge.
  const yard=yards[0];
  // From the gate to the yard the visible aggregate is the finished
  // road surface. Check both tyre tracks and the old drop into the turf.
  for(const u of [-2.88,-.91,.04,.77,2.5]){
    let last=farmRoad(yard.x+u,gateZ)!;
    for(let j=1;j<=71;j++){
      const x=yard.x+u,z=gateZ+j-.19,y=farmRoad(x,z)!;
      assert.ok(Math.abs(y-last)<.052,"gentle grade through the orchard");
      if(j%9===1){
        const hits=new T.Raycaster(new T.Vector3(x,10,z),new T.Vector3(0,-1,0)).intersectObject(inset);
        assert.equal(hits.length,1);
        assert.ok(Math.abs(hits[0].point.y-y)<.001,"wheels on the gravel");
        assert.equal(farmFloor(x,z),y);
      }
      last=y;
    }
  }
  assert.ok(farmRoad(yard.x,yard.z-78)!-yard.level>.5);
  const turnEye=new T.Vector3(visitorTurn.x,visitorTurn.level+1.6,visitorTurn.z-10);
  const [turnFace]=new T.Raycaster(turnEye,new T.Vector3(0,0,1)).intersectObject(boards);
  assert.ok(turnFace && Math.abs(turnFace.point.z-visitorTurn.z+.098)<.001);
  assert.ok(solids.blocked(visitorTurn.x,visitorTurn.z,turnEye.y,.17));
  assert.ok(solids.blocked(yard.x+wagon.x,yard.z+wagon.z,yard.level,.26));
  for(const course of [serviceLoop,farmLoop])for(let i=1;i<course.length;i++){
    const [x,z]=course[i-1],[a,b]=course[i],steps=Math.ceil(Math.hypot(a-x,b-z)*4);
    for(let step=0;step<=steps;step++){
      const u=yard.x+x+(a-x)*step/steps,v=yard.z+z+(b-z)*step/steps;
      assert.ok(!solids.blocked(u,v,farmRoad(u,v),1.65),`visitor loop clearance at ${u}, ${v}`);
    }
  }
  const hay=farms.getObjectByName("Orchard Farm / hay meadow") as T.InstancedMesh;
  assert.equal(hay.count,rolls.length);
  const border=farms.children.find(o=>o.name==="South Inlet / garden" &&
    o.position.x===opening.x && o.position.z===opening.z) as T.Mesh;
  setView(opening.x+140,opening.z);
  const farCount=border.geometry.drawRange.count;
  assert.ok(farCount>0 && farCount<border.geometry.index!.count);
  setView(opening.x,opening.z);
  assert.ok(border.geometry.drawRange.count>=border.geometry.index!.count);
  // Every slanted spray has two roots and two tips. Both ends must
  // straddle the actual meadow, even where the grade changes sign.
  const stems=border.geometry.attributes.position;
  for(let i=farCount/6*4;i<stems.count;i++){
    const y=fieldRise(opening.x+stems.getX(i),opening.z+stems.getZ(i))-.09;
    const gap=stems.getY(i)-y;
    assert.ok(i%4<2 ? gap<0 && gap>-.04:gap>.06 && gap<.36);
  }
  setView(2200,0);
  for(const {transform,center} of [...rolls,...roadsideHay]){
    assert.ok(solids.blocked(center.x,center.z,center.y,.1));
    for(const d of [-.71,.71]){
      const foot=new T.Vector3(d,-.766,0).applyMatrix4(transform);
      assert.ok(Math.abs(foot.y-fieldRise(foot.x,foot.z)+.09)<.06);
    }
  }
  for(const posts of runs)for(const {x} of posts)
    assert.ok(solids.blocked(x,opening.z,fieldRise(x,opening.z),.18));
  // Two wheels on the tractor track and a line over the higher crest.
  // Verify both the cut edges and the grade against the actual mesh.
  for(const offset of [-19.55,-.96,.96]){
    let last=yard.level,high=last;
    for(let i=-5;i<=91;i++){
      const x=opening.x+offset,z=opening.z+i+.23,y=farmRoad(x,z)!;
      const ray=new T.Raycaster(new T.Vector3(x,20,z),new T.Vector3(0,-1,0));
      const hits=ray.intersectObject(inset);
      assert.equal(hits.length,1);
      assert.ok(Math.abs(hits[0].point.y+.09-y)<.001);
      assert.ok(Math.abs(y-last)<.32);
      assert.equal(farmFloor(x,z),y);
      if(Math.abs(offset)<1 && i<40)assert.ok(!solids.blocked(x,z,y,.72));
      high=Math.max(high,y);
      last=y;
    }
    assert.ok(high-yard.level>1.66);
  }
  // The gravel now rounds off the west end of the southern swale.
  for(const u of [5.28,10.42,13.49,18.12,24.71,27.3,29.41]){
    for(const v of [-26.8,-23.16,-22.4,-19.04,-18.39,-9.28,-7.57]){
      const x=yard.x+u,z=yard.z+v,road=farmRoad(x,z)!;
      const ray=new T.Raycaster(new T.Vector3(x,10,z),new T.Vector3(0,-1,0));
      const hits=ray.intersectObject(inset);
      assert.equal(hits.length,1);
      if(u!==5.28 || v< -10)assert.ok(Math.abs(hits[0].point.y+.09-road)<.001);
      else assert.ok(hits[0].point.y>road-.011,"gravel at the bend");
      assert.equal(farmFloor(x,z),road);
    }
  }
  for(const radius of [9.83,12.17])for(let i=0;i<=12;i++){
    const x=yard.x+11-radius*Math.cos(i*Math.PI/24),z=yard.z-16+radius*Math.sin(i*Math.PI/24);
    const hits=new T.Raycaster(new T.Vector3(x,10,z),new T.Vector3(0,-1,0)).intersectObject(inset);
    assert.equal(hits.length,1);
    assert.ok(Math.abs(hits[0].point.y-farmRoad(x,z)!)<.002,"both tracks through the turn");
  }
  assert.ok(fieldRise(yard.x+16,yard.z-23)-fieldRise(yard.x+16,yard.z-18.5)>.27);
  assert.equal(farmRoad(channelX(-616),-616),undefined);
  const customer={...home.truck,...stand,z:stand.z-2};
  for(let x=stand.x;x>=homesteads[0].x;x-=.08){
    // Include both edges of the path between the barrel and garden gate.
    for(const side of [-1,0,1])clear(x,stand.z-2.54+side*.64);
  }
  assert.ok(solids.blocked(stand.x,stand.z,stand.height,.29));
  assert.equal(clear(customer.x,customer.z),fieldRise(customer.x,customer.z));
  const offer=setView(customer.x,customer.z,0,customer)!;
  assert.equal(offer?.action,"Pour cider");
  const order=orderAt(offer,0);
  const cup=service(order,1)!;
  assert.equal(cup.drink,"cider");
  assert.equal(cup.progress,.5);
  setView(customer.x,customer.z,1,customer,cup);
  const kiosk=root.getObjectByName("Orchard Farm / Cider stand")!;
  assert.ok(kiosk.visible);
  const lever=kiosk.getObjectByName("Cider tap")!;
  const stream=kiosk.getObjectByName("Pour")!;
  const level=kiosk.getObjectByName("Cider level")!;
  const halfFull=level.position.y;
  assert.ok(stream.visible && lever.rotation.x<-.8 && halfFull>.053 && halfFull<.077);
  assert.ok(Math.abs(stream.position.y-stream.scale.y/2-halfFull)<.001);
  setView(customer.x,customer.z,1.95,customer,service(order,1.95));
  assert.ok(level.position.y>halfFull+.05 && !stream.visible);
  assert.equal(Math.abs(lever.rotation.x),0);
  setView(customer.x,customer.z,2,customer);
  assert.ok(!level.parent!.visible);
  for(const side of [-1,1]){
    const z=yard.z+arbor.z+side*arbor.half;
    assert.ok(solids.blocked(yard.x+arbor.x,z,yard.level,.29));
    for(let u=30.6;u<39.82;u+=.06)clear(yard.x+u,yard.z+pickingPath(u)+side*.52);
  }
  const firstTree=gateOrchard[0];
  const picker={...customer,x:yard.x+39.82,z:yard.z+pickingPath(39.82),heading:Math.PI};
  assert.equal(picker.z,yard.z+firstTree.z);
  assert.equal(setView(picker.x,picker.z,3,picker)?.action,"Pick apple");
  const {x:tx,z:tz}=picnicTable;
  assert.ok(solids.blocked(tx,tz,yard.level,.29));
  const runoff=root.getObjectByName("Orchard Farm / eave runoff") as T.Mesh<T.InstancedBufferGeometry>;
  assert.ok(!runoff.visible);
  sun.front.rain.value=1;
  setView(tx,tz,4);
  assert.ok(runoff.visible && runoff.geometry.instanceCount===58);
  sun.front.rain.value=0;
  const exposure=(x:number,z:number,height=yard.level)=>orchardRainGain({x,z,height});
  assert.ok(exposure(tx+.75,tz+.46)<.75);
  assert.equal(exposure(tx,tz,parasolRoof.base+parasolRoof.peak+.1),1);
  assert.equal(exposure(tx+1.55,tz+.79),1);
  assert.ok(exposure(ciderRoof.x,ciderRoof.z)<.7);
  assert.equal(exposure(ciderRoof.x,ciderRoof.z-1.5),1);
  assert.ok(exposure(homesteads[0].x,homesteads[0].z-5.7)<.6);
  for(const side of [-1,1]){
    const x=tx+1.55*side;
    for(let j=-15;j<=15;j++)clear(x,tz+j*.12);
    for(let i=-13;i<=13;i++)clear(tx+i*.12,tz+1.85*side);
    for(const end of [-.5,.5]){
      const p={...picker,x,z:tz+end};
      const place=setView(x,p.z,5,p)?.place;
      assert.ok(place?.picnic && Math.abs(place.stool.z-p.z)<.1);
      assert.ok((place.stool.x-tx)*side>.7 && Math.cos(place.heading)*side>.99);
    }
  }
  // Face away from the occupied house. The driving mirror should still
  // see inside, even on the sites that reverse the house's local Z axis.
  const furniture=farms.getObjectByName("Farmhouse / walls and furnishings") as T.Mesh;
  const indices=furniture.geometry;
  for(const sign of [-1,1]){
    const h=homesteads.find(h=>h.side===sign)!;
    const look=(side:number)=>{
      const cam=new T.PerspectiveCamera(43,1,.08,80);
      cam.position.set(h.x,h.level+2,h.z-h.side*15);
      cam.lookAt(h.x,h.level+2,cam.position.z+side*h.side);
      return cam;
    };
    const forward=look(-1),mirror=look(1);
    lens.prepare(forward);
    setView(h.x,h.z-h.side*15);
    assert.equal(indices.drawRange.count,0);
    lens.defer();
    setView(h.x,h.z-h.side*15);
    lens.prepare(forward,mirror);
    assert.ok(furniture.visible && indices.drawRange.count>0);
    lens.prepare();
    setView(h.x,h.z-h.side*15);
    assert.equal(indices.drawRange.count,indices.index!.count);
  }
  setView(plot.x,rowZ(15.5));
  const crop=["sunflower rows","distant sunflowers"].map(s=>farms.getObjectByName("Orchard Farm / "+s) as T.InstancedMesh);
  assert.ok(crop.every(m=>m.count>0) && crop[0].count+crop[1].count>1400);
  const track=(vergeRows[verge.rows-1].x+vergeRows[verge.rows].x)/2;
  let gardenFlowers=0,roadFlowers=0;
  for(const flowers of crop)for(let i=0;i<flowers.count;i++){
    flowers.getMatrixAt(i,placement);
    const {x,y,z}=new T.Vector3().setFromMatrixPosition(placement);
    assert.ok(Math.abs(fieldRise(x,z)-y-.104)<.001);
    assert.ok(Math.abs(z-rowZ(15.5))>1.73,"cross aisle stays open");
    if(z<orchardEntry.z){
      roadFlowers++;
      assert.ok(x>orchardEntry.x+14 && z-orchardLane(x)>8,"open sight lines at the driveway");
      assert.ok(Math.abs(x-track)>2.5,"clear between the two sunflower beds");
    }else gardenFlowers++;
  }
  assert.ok(roadFlowers>1500 && gardenFlowers>1400);
  for(let z=orchardLane(track);z<verge.z+2;z+=.2)
    for(const dx of [-1.4,0,1.4])clear(track+dx,z);
  // From both directions into the gravel turnout and across the bank
  // toward marker eight. Leave the truck clear of the standing sign.
  for(let k=0;k<=40;k++){
    const x=1206+k,lateral=1.64+5.06*(1-T.MathUtils.smoothstep(Math.abs(x-1226),3,18));
    const z=orchardLane(x)-lateral;
    assert.ok(!solids.blocked(x,z,fieldRise(x,z),1.72));
  }
  for(let d=6;d<=36;d+=.25)clear(1225,orchardLane(1225)-d);
  for(let i=-14;i<=14;i++){
    const x=berryBay.x+i,z=orchardLane(x);
    assert.equal(farmHint(x,z-berryBayEdge(x)+.36),"Blueberries · Parking");
    assert.notEqual(farmHint(x,z-2),"Blueberries · Parking");
    assert.notEqual(farmHint(x,z-berryBayEdge(x)-1),"Blueberries · Parking");
  }
  for(const {x,z} of berrySignPosts){
    assert.ok(solids.blocked(x,z,fieldRise(x,z)+.15,.11));
    assert.ok(orchardLane(x)-z>berryBayEdge(x)+.7);
  }
  // The grass bank leaves the shoulder, approach to the valve and both
  // traffic lanes clear. Check the rails between the posts as well.
  for(let x=pasture.start;x<=pasture.end;x++){
    const z=orchardLane(x);
    for(const d of [-1.62,1.62])assert.ok(!solids.blocked(x,z+d,fieldRise(x,z+d),1.75));
    clear(x,z+8.46);
  }
  for(const [i,a] of fenceLine.entries()){
    const b=fenceLine[(i+1)%fenceLine.length],x=(a.x+b.x)*.5,z=(a.z+b.z)*.5;
    assert.ok(solids.blocked(x,z,fieldRise(x,z),.22));
  }
  assert.ok(pasturePoint(1281,39).y-pasturePoint(1281,11).y>1.15);
  for(const animal of herd){
    const d=animal.z-orchardLane(animal.x);
    assert.ok(d>pasture.front+2 && d<pasture.back-2);
    assert.ok(animal.x>pasture.start+2 && animal.x<pasture.end-2);
  }
  {
    const {x,z}=pasturePoint(pasture.tank+.64,8.9);
    const walker={...home.truck,x,z,height:clear(x,z)};
    assert.equal(farmHint(x,z),"Dairy pasture · Water trough");
    assert.equal(setView(x,z,0),undefined);
    const tap=(t:number)=>setView(x,z,t,walker)!;
    assert.equal(tap(0).action,"Fill trough");
    assert.match(tap(0).use!(),/Filling/);
    for(let i=1;i<=8;i++)tap(i*.25);
    assert.equal(tap(2).line,"Water trough · 1024 L");
    assert.equal(tap(2).action,"Close valve");
    assert.equal(tap(2).use!(),"Valve closed");
    assert.equal(tap(2.25).line,"Water trough · 1024 L");
    tap(2.25).use!();
    for(let i=10;i<=150;i++)setView(1130,-1150,i*.25);
    assert.equal(tap(38).action,"Check trough");
    assert.equal(tap(38).line,"Water trough · 1080 L");
    assert.match(tap(38).use!(),/Float valve closed/);
    const detail=farms.getObjectByName("Dairy pasture / Holsteins") as T.InstancedMesh;
    const distant=farms.getObjectByName("Dairy pasture / hillside herd") as T.InstancedMesh;
    const cam=new T.PerspectiveCamera(58,2,.08,700);
    cam.position.set(x,walker.height+1.61,z);
    cam.lookAt(x,walker.height+1,z+10);
    lens.prepare(cam);tap(38);
    assert.ok(detail.count>0 && distant.count>0 && detail.count+distant.count<=herd.length);
    cam.position.x-=360;
    cam.lookAt(x,walker.height,z);
    lens.prepare(cam);tap(38);
    assert.equal(detail.count+distant.count,0);
    lens.prepare();
  }
  // The berry rows curve with the road. Check the path past all eighteen
  // number boards, the gap across the field and the close detail in a turn.
  const bushes=Array.from(blueberryPlants()),posts=Array.from(rowPosts());
  assert.equal(posts.length,18);
  assert.equal(bushes.length,18*50);
  const {start:firstBush,spacing,first:firstRow,across:rowStep}=berryPlot;
  const crossPath=firstBush+27.5*spacing;
  for(const {x,z,radius} of bushes){
    assert.ok(Math.abs(x-crossPath)>radius*1.15+1.8);
    assert.ok(orchardLane(x)-z>12);
  }
  for(const {x,z,y,n} of posts){
    assert.ok(solids.blocked(x,z,y+.3,.1));
    assert.equal(farmHint(x,z),"Orchard Farm · Blueberries");
    if(n===posts.length-1)break;
    for(let i=0;i<=68;i+=1){
      const u=x+i;
      clear(u,orchardLane(u)-firstRow-(n+.5)*rowStep);
    }
  }
  for(let d=8;d<69;d+=.5)clear(crossPath,orchardLane(crossPath)-d);
  const sprays=farms.getObjectByName("Hay Ridge / fruiting shoots") as T.InstancedMesh;
  const berries=farms.getObjectByName("Hay Ridge / northern highbush blueberries") as T.Mesh;
  const fieldCamera=new T.PerspectiveCamera(54,2,.08,600);
  for(const x of [1221,1231,1222]){
    const z=orchardLane(x)-firstRow-rowStep*7.5,y=fieldRise(x,z)+1.58;
    fieldCamera.position.set(x,y,z);
    fieldCamera.lookAt(x+6,y-.75,z);
    lens.prepare(fieldCamera);
    setView(x,z);
    assert.ok(berries.visible && berries.geometry.drawRange.count>0);
    if(x===1231)assert.ok(sprays.visible && sprays.count>0 && sprays.count<55);
    else assert.ok(!sprays.visible || !sprays.count);
  }
  lens.prepare();
  // Follow the headland across the road and around both arms of the
  // turning loop. Check the swept width against the rails, hay and trees.
  const turn=hayTurn;
  assert.ok(Math.abs(turn.x-track)<.001);
  function lane(x:number,z:number){
    assert.ok(swathClearance(x,z)<.001);
    assert.ok(!solids.blocked(x,z,farmRoad(x,z),1.65),`turning clearance at ${x}, ${z}`);
  }
  for(let d=0;d<=turn.split;d+=.5)lane(track+turn.shift*T.MathUtils.smoothstep(d,4,34),turn.z-d);
  for(const side of [-1,1])for(let i=0;i<=20;i++){
    const a=i*Math.PI/60;
    lane(island.x+side*turn.radius*(1-Math.cos(a)),turn.z-turn.split-turn.radius*Math.sin(a));
  }
  for(let i=-20;i<=80;i++){
    const a=i*Math.PI/60;
    lane(island.x+turn.radius*Math.cos(a),island.z-turn.radius*Math.sin(a));
  }
  assert.ok(solids.blocked(island.x,island.z,fieldRise(island.x,island.z),.29));
  const oakVisitor={...picker,x:oakBench.x,z:oakBench.z+.84};
  oakVisitor.height=clear(oakVisitor.x,oakVisitor.z);
  assert.equal(farmHint(oakVisitor.x,oakVisitor.z),"Orchard Farm · Hay ridge");
  const oak=setView(oakVisitor.x,oakVisitor.z,5,oakVisitor);
  assert.equal(oak?.action,"Sit under oak");
  assert.ok(oak?.place?.picnic && Math.sin(oak.place.heading)<-.9);
  for(const mesh of farms.children.filter(o=>o.name==="Orchard Walk / cut hay") as T.Mesh[]){
    const p=mesh.geometry.attributes.position;
    for(let i=0;i<p.count;i+=4){
      const x=p.getX(i)+mesh.position.x,z=p.getZ(i)+mesh.position.z;
      assert.ok(p.getY(i)<fieldRise(x,z)-.09 && orchardLane(x)-z>5);
      assert.ok(swathClearance(x,z)>1.23);
    }
  }
  const {x:gx,z:gz,height}=fieldGate;
  const crest=ridge.x+ridge.length-2;
  // From the sunflower beds, a tree used to block the end of the path.
  // Check the full walkable width through the bend and up the wheel track.
  for(let x=plot.x;x<=crest;x+=.2){
    const bend=T.MathUtils.smoothstep(x,ridge.x-15,ridge.x);
    const z=T.MathUtils.lerp(rowZ(15.5),ridge.z+29,bend);
    for(const side of [-.6,0,.6])clear(x,z+side);
  }
  const rise=clear(crest,rowZ(15.5));
  assert.ok(rise>height+2,"hill beyond the level orchard");
  const wheat=farms.getObjectByName("Orchard Farm / ridge wheat") as T.Mesh;
  const stalks=wheat.geometry.getAttribute("position");
  assert.ok(stalks.count>0);
  // From the end of the cross aisle the mirror catches only a sliver of
  // wheat. A turn back towards the road must not empty that mirror.
  const away=new T.PerspectiveCamera(35,1,.08,85);
  away.position.set(ridge.x-4,rise+1.7,ridge.z+29);
  away.lookAt(ridge.x-25,rise+1,ridge.z+29);
  const back=away.clone();
  back.lookAt(ridge.x+24,rise,ridge.z+29);
  lens.prepare(away);
  setView(away.position.x,away.position.z);
  assert.equal(wheat.geometry.drawRange.count,0);
  lens.defer();
  setView(away.position.x,away.position.z);
  lens.prepare(away,back);
  assert.ok(wheat.visible && wheat.geometry.drawRange.count>0 &&
    wheat.geometry.drawRange.count<wheat.geometry.index!.count);
  lens.prepare();
  setView(away.position.x,away.position.z);
  assert.equal(wheat.geometry.drawRange.count,wheat.geometry.index!.count);
  // Both bottom corners of each group have to reach the soil, even
  // when one end extends downhill from its planting point.
  for(let i=0;i<stalks.count;i+=4)for(const v of [i,i+1]){
    const soil=fieldRise(stalks.getX(v),stalks.getZ(v))-.09;
    assert.ok(stalks.getY(v)<=soil,"wheat rooted on the ridge");
  }
  const down=new T.Raycaster(new T.Vector3(crest,40,rowZ(15.5)),new T.Vector3(0,-1,0));
  assert.ok(Math.abs(down.intersectObject(inset)[0].point.y+.09-rise)<.002);
  for(let x=crest;x<=overlook.x-.68;x+=.12)for(const side of [-.6,0,.6])clear(x,overlook.z+side);
  const visitor={...home.truck,x:overlook.x-1.22,z:overlook.z,height:clear(overlook.x-1.22,overlook.z)};
  const stop=setView(visitor.x,visitor.z,1.1,visitor);
  assert.ok(stop?.place?.picnic);
  assert.deepEqual(stop.place.stool,overlook);
  assert.ok(solids.blocked(overlook.x,overlook.z,visitor.height,.29));
  assert.equal(farmHint(visitor.x,visitor.z),"Orchard Farm · Wheat ridge");
  const {cup:tray}=stop.place;
  const perch=farms.getObjectByName("Orchard Farm / ridge bench")!;
  down.ray.origin.set(tray.x,40,tray.z);
  assert.ok(Math.abs(down.intersectObject(perch)[0].point.y-tray.y)<.002);
  const behind={...visitor,x:overlook.x+1};
  assert.equal(setView(behind.x,behind.z,1.2,behind)?.place,undefined);
  setView(visitorBay.x,visitorBay.z,1.3);
  assert.equal(farms.getObjectByName("Orchard Farm / ridge wildflowers")!.visible,false);
  let clock=2;
  const pickup=driverBody({x:gx-2.8,z:gz,heading:0},"sierra");
  function visit(x:number,car?:typeof pickup){
    const here={...home.truck,x,z:gz,height};
    return setView(x,gz,clock+=.08,here,undefined,car)!;
  }
  assert.ok(solids.blocked(gx+fieldGate.offset,gz,height,.29));
  assert.equal(visit(gx-1).use?.(),"Gate opening");
  for(let i=0;i<26;i++)visit(gx-1);
  for(let x=gx-2;x<plot.x;x+=.16)clear(x,gz);
  assert.equal(visit(gx+.25).use?.(),"Move clear of the gate first.");
  assert.equal(visit(gx+2,pickup).use?.(),"Move clear of the gate first.");
  assert.equal(visit(gx+2).use?.(),"Gate closing");
  for(let i=0;i<5;i++)visit(gx+2);
  assert.equal(visit(gx+.23).action,"Close field gate","reopens on obstruction");
  for(let i=0;i<26;i++)visit(gx+2);
  assert.equal(visit(gx+2).use?.(),"Gate closing");
  for(let i=0;i<26;i++)visit(gx+2);
  assert.ok(solids.blocked(gx+fieldGate.offset,gz,height,.29));

  // Walk the actual lane to the packing house, open it and check both
  // sides of the doorway with the same obstacle map as the pickup.
  const barn=packingHouse;
  const door=barn.x+doorX;
  const here=(a:number,d=0,car?:typeof pickup)=>{
    const p={...home.truck,x:barn.x+a,z:barn.z+d,height:barn.level};
    return setView(p.x,p.z,clock+=.08,p,undefined,car);
  };
  const panel=farms.getObjectByName("Packing house / door 1")!;
  const roller=farms.getObjectByName("Orchard Farm / roller conveyor") as T.InstancedMesh;
  const stopped=roller.instanceMatrix.version;
  for(let x=visitorBay.x;x>door+.55;x-=.16)clear(x,barn.z);
  assert.ok(solids.blocked(door,barn.z,barn.level,.29));
  assert.equal(here(18)?.use?.(),"Doors opening");
  for(let j=0;j<8;j++)here(doorX+.51,5.2);
  assert.equal(panel.position.z,0,"hold if the side track is occupied");
  for(let j=0;j<30;j++)here(18);
  assert.equal(panel.position.z,run);
  for(let x=door+3;x>=barn.x-13;x-=.125){
    clear(x,barn.z);
    assert.ok(!solids.blocked(x,barn.z,barn.level,1.2));
  }
  assert.ok(solids.blocked(door,barn.z+4,barn.level,.29));
  assert.ok(solids.blocked(barn.x,barn.z+4.22,barn.level,.29));
  const parked=driverBody({x:door-3.3,z:barn.z,heading:0},"sierra");
  assert.equal(here(14,0,parked)?.use?.(),"Move clear of the doors first.");
  assert.equal(here(14)?.use?.(),"Doors closing");
  for(let j=0;j<5;j++)here(14);
  assert.equal(here(doorX)?.action,"Close barn doors","reverse if a walker steps into the opening");
  assert.equal(farmHint(barn.x,barn.z,barn.level),"Orchard Farm · Packing house");
  assert.equal(here(1.16,2.55)?.use?.(),"Sorting apples");
  here(1.16,2.55);
  assert.ok(roller.instanceMatrix.version>stopped);
  assert.equal(here(1.16,2.55)?.use?.(),"Rollers stopped");
  const last=roller.instanceMatrix.version;
  assert.equal(here(5.524,2.62)?.fruit?.item[3],"apple");
  assert.equal(roller.instanceMatrix.version,last);
  assert.equal(here(14)?.use?.(),"Doors closing");
  for(let j=0;j<30;j++)here(14);
  assert.ok(solids.blocked(door,barn.z,barn.level,.29));
  // Both sides of the approach are paved all the way to the porch walk.
  const gate=homesteads[0],walk=root.getObjectByName("South Inlet / porch and dormers")!;
  // The post tops stop a low wing, while the full path between the
  // posts is still usable from the stand and the visitor bay.
  for(const s of [-1,1]){
    const x=gate.x+s*frontPier.offset,z=gate.z+gate.side*frontPier.z;
    const ray=new T.Raycaster(new T.Vector3(x,gate.level+2.1,z),new T.Vector3(0,-1,0));
    const hit=ray.intersectObject(walk)[0];
    assert.ok(hit && Math.abs(hit.point.y-gate.level-frontPier.top)<.001);
    assert.ok(solids.blocked(x,z,gate.level+frontPier.glass,.13));
    clear(gate.x+s*1.01,z);
  }
  // The fascia used to break through both slopes just inside its edge.
  const farmyards=root.getObjectsByProperty("name","South Inlet / farmyards");
  // Front sprays used to start in mid-air beyond the soil box. Check
  // their actual roots against the yard mesh, not its contact shadow.
  const groundRay=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.26);
  let rooted=0;
  frontBeds((_tile,x,y,z)=>{
    if(y<0 || y>.15 || Math.abs(x)<2 || z< -9 || z> -7)return;
    groundRay.ray.origin.set(gate.x+x,gate.level+.175,gate.z+gate.side*z);
    const soil=groundRay.intersectObjects(farmyards)[0];
    assert.ok(soil && soil.point.y>=gate.level+y,`unsupported spray at ${x}, ${z}`);
    rooted++;
  });
  assert.ok(rooted>=72);
  for(const side of [-1,1]){
    for(const u of [2.56,3.4,5.04,6.31]){
      groundRay.ray.origin.set(gate.x+side*u,gate.level+.32,gate.z-gate.side*8.48);
      const stone=groundRay.intersectObject(walk)[0];
      assert.ok(stone && stone.point.y>gate.level+.14);
      clear(gate.x+side*u,gate.z-gate.side*8.98);
    }
  }
  for(const sign of [-1,1]){
    const eye=new T.Vector3(gate.x+1,gate.level+10,gate.z+sign*4.927);
    const ray=new T.Raycaster(eye,new T.Vector3(0,-1,0));
    const hit=ray.intersectObjects(farmyards)[0];
    assert.ok(hit?.face && Math.abs(hit.face.normal.z)>.5,"roof sheet must cover the trim");
  }
  // Sample the rendered tops near both nosings and on the centreline.
  // Include the deck so a short final rise cannot hide in the total.
  for(const offset of [-.89,0,.89]){
    for(let step=1;step<=4;step++){
      const x=gate.x+offset,z=gate.z-gate.side*(8.26-.33*(step-.5));
      const ray=new T.Raycaster(new T.Vector3(x,gate.level+.8,z),new T.Vector3(0,-1,0),0,.85);
      const hit=ray.intersectObject(walk)[0];
      const y=clear(x,z);
      assert.ok(Math.abs(y-gate.level-.16*step)<.001);
      assert.ok(hit && Math.abs(hit.point.y-y)<.001,`tread ${step} at ${offset} m`);
    }
  }
  for(const offset of [-.48,.48]){
    let gap=0;
    const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.35);
    for(let z=stand.z-2.8;z<gate.z-8.279;z+=.02){
      ray.ray.origin.set(gate.x+offset,gate.level+.2,z);
      const stones=ray.intersectObjects([kiosk,walk]);
      gap=stones.some(hit=>Math.abs(hit.point.y-gate.level)<.01) ? 0:gap+.02;
      assert.ok(gap<.05,`missing paving at ${z}`);
    }
  }
  assert.equal(setView(visitorBay.x,visitorBay.z,2),undefined);
  const life=sidewalks(scenery(new T.Group()));
  const insetGlass=farms.getObjectByName("Orchard Farm / apple glass")!;
  const pivot=farms.getObjectByName("Farmhouse front door")!;
  assert.equal(insetGlass.parent?.parent,pivot);
  let t=0;
  for(const {x,z,side,level} of homesteads){
    let y=level;
    for(let d=15;d>6;d-=.13){
      const next=clear(x,z-side*d);
      assert.ok(Math.abs(next-y)<.3);
      y=next;
    }
    assert.ok(Math.abs(y-level-.64)<.001);
    assert.equal(district(x,z),"South Inlet");
    const spot={...home.truck,x:x+2,z:z-side*6.24};
    const pose={...spot,height:farmFloor(spot.x,spot.z)!};
    assert.equal(life.update({...spot,height:level},1,home.truck,true)?.place,undefined);
    assert.equal(life.update(pose,1,home.truck,false)?.place,undefined);
    const seat=life.update(pose,1,home.truck,true);
    assert.equal(seat?.action,"Sit on porch");
    assert.ok(seat?.place?.picnic);
    const visit=(u:number,v:number,h=downstairs)=>{
      const p={...spot,x:x+u,z:z+v*side,height:level+h};
      return setView(p.x,p.z,t+=.147,p);
    };
    for(let a=0;a>-5.7;a-=.07)clear(x+a,z-6.219*side);
    for(const s of [1,-1]){
      const a=porchTable.x+s*separation;
      const chairs=visit(a,-6.219);
      if(x!==gate.x){
        assert.notEqual(chairs?.action,"Sit in chair");
        clear(x+a,z+side*porchTable.z);
        continue;
      }
      assert.equal(chairs?.action,"Sit in chair");
      const place=chairs!.place!;
      assert.ok(solids.blocked(place.stool.x,place.stool.z,level+downstairs,.29));
      assert.equal(place.service?.().action,s>0 ? "Lantern on":"Lantern off");
      place.service?.().use();
      const {cup}=place;
      const ray=new T.Raycaster(new T.Vector3(cup.x,cup.y+.2,cup.z),new T.Vector3(0,-1,0));
      assert.ok(Math.abs(ray.intersectObject(walk)[0].point.y-cup.y)<.001);
    }
    const door=visit(0,-6.24);
    assert.equal(insetGlass.parent!.visible,x===gate.x);
    const closed=insetGlass.getWorldPosition(new T.Vector3());
    // Walk to the tap in both orientations, including the inside of
    // the bend past the climbing plants and the two near lanterns.
    for(const p of kitchenWalk){
      for(const offset of [-.18,.18]){
        clear(x+p.x-offset*p.dz,z+side*(p.z+offset*p.dx));
      }
    }
    if(x===gate.x && z===gate.z){
      const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.35);
      for(let i=1;i<kitchenWalk.length;i++){
        const p=kitchenWalk[i-1],q=kitchenWalk[i];
        const u=x+(p.x+q.x)/2-.28*p.dz,v=z+side*((p.z+q.z)/2+.28*p.dx);
        const foot=clear(u,v);
        ray.ray.origin.set(u,foot+.18,v);
        const stone=ray.intersectObject(walk)[0];
        assert.ok(stone && Math.abs(stone.point.y-foot)<.012,`flag ${i} must meet the farm grade`);
      }
    }
    for(const [a,b] of pathLights)assert.ok(solids.blocked(x+a,z+side*b,level,.04));
    const end=kitchenWalk[kitchenWalk.length-1];
    assert.equal(visit(end.x,end.z,0)?.action,"Water herbs");
    const back=visit(waterButt.x,waterButt.z+1.8,0);
    assert.equal(back?.action,"Water herbs");
    assert.equal(farmHint(x+waterButt.x,z+side*(waterButt.z+1.8)),"Kitchen garden · Rain barrel");
    assert.equal(door?.action,"Open door");
    assert.ok(solids.blocked(x,z-side*4.69,y,.29));
    door?.use?.();
    for(let n=0;n<5;n++)visit(0,-6.24);
    assert.ok(Math.abs(insetGlass.getWorldPosition(new T.Vector3()).distanceTo(closed)-.686*Math.SQRT2)<.001);
    for(let d=-6.24;d<-2.9;d+=.11)clear(x,z+d*side);
    assert.equal(visit(-.46,-2.08)?.action,"Lights off");
    assert.equal(visit(-1.57,8.13)?.action,"Brew coffee");
    assert.equal(visit(-2.76,-.1)?.action,"Sit at table");
    assert.equal(visit(4.82,2.78)?.action,"Light fire");
    assert.equal(visit(4.66,.75)?.action,"Sit on sofa");
    assert.ok(inFarmhouse(x-1.57,z+side*8.13));
    assert.ok(!inFarmhouse(x,z-side*6.24));
    const climb=(v:number)=>{
      const a=x+flight.x,b=z+side*v;
      const next=farmFloor(a,b,y)!;
      assert.ok(Math.abs(next-y)<.18 && !solids.blocked(a,b,next,.29),"stair at "+v);
      y=next;
    };
    for(let v=-3.2;v<3.38;v+=.11)climb(v);
    assert.ok(Math.abs(y-level-upstairs)<.001);
    assert.equal(visit(-2.96,-2.27,upstairs)?.action,"Sit at desk");
    assert.equal(visit(-2.96,-2.27),undefined);
    for(let v=3.38;v> -3.2;v-=.11)climb(v);
    assert.ok(Math.abs(y-level-downstairs)<.001);
    visit(0,-6.24)?.use?.();
    for(let n=0;n<5;n++)visit(0,-6.24);
    assert.ok(solids.blocked(x,z-side*4.69,y,.29));
  }
});

test("parcels crossing the grass texture edge meet identical plots on the opposite edge",()=>{
  type Point=[number,number];
  let marks=0;
  const tile={width:0,height:0,getContext:()=>({fillRect(){marks++;}})};
  Object.assign(globalThis,{document:{createElement:()=>tile}});
  const locations=new Set<string>();
  const plots:{color:string; corners:Point[]}[]=[];
  let path:Point[]=[];
  const brush={
    fillStyle:"",
    beginPath(){path=[];},
    moveTo(x:number,y:number){path.push([x,y]);},
    lineTo(x:number,y:number){path.push([x,y]);},
    fill(){plots.push({color:this.fillStyle,corners:path});},
    closePath(){},stroke(){},fillRect(){},
    drawImage(image:unknown,x:number,y:number){
      assert.equal(image,tile);
      locations.add(x+","+y);
    },
  };
  for(const _ of paintFields(brush as unknown as CanvasRenderingContext2D)){}
  assert.deepEqual([tile.width,tile.height],[256,256]);
  assert.equal(locations.size,16);
  assert.ok(marks*locations.size>=25000);
  for(let y=0;y<1024;y+=256)for(let x=0;x<1024;x+=256)assert.ok(locations.has(x+","+y));
  for(const axis of [0,1]){
    const crossing=plots.filter(({corners})=>
      corners.some(p=>p[axis]<0) && corners.some(p=>p[axis]>0));
    assert.ok(crossing.length>=8);
    for(const plot of crossing){
      const copy=plots.find(candidate=>candidate.color===plot.color &&
        candidate.corners.every((point,i)=>point.every((coordinate,j)=>
          Math.abs(coordinate-plot.corners[i][j]-(axis===j ? 1024:0))<1e-7)));
      assert.ok(copy,"unmatched corner on axis "+axis);
    }
  }
});
