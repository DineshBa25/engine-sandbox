import { buildNow } from "./entry";
import { InstanceBatch, type Binding } from "./instanceBatch";
import { groundShade } from "./shade";
import {pavement} from "./paving";
import {pinePlanting} from "./architecture/edgeIsland";
import {pineCurb} from "./architecture/pine";
import {drivewayGeometry} from "./architecture/driveway";
import {concreteFinish} from "./weather/concrete";
import {cornerGeometry,cornerMaterial,signalBases} from "./curbRamps";
import {homeAccess} from "./architecture/homeAccess";
import {marketDoor} from "./architecture/marketDoor";
import {firCrown,turfMaterial} from "./architecture/planting";
import {gardenLeaves,pineHillsGarden,streetGardens} from "./architecture/gardenTrees";
import {trailPavers} from "./architecture/trailPavers";
import {fenceMaterial} from "./architecture/yards";
import {addresses as directory} from "./inside/addresses";
import {roomCut} from "./inside/cut";
import { cityView } from "./visibility";
import * as T from "three";
import { airportAxis, airportCurb, obstacles, seeded, streets, type Point } from "./plan";
import { ridgeJunction } from "./junctions";
import type { ParkingSpace } from "./fleet";
import type { Salon } from "./parking/arrival/lounge";
import { facadeMaterial, sidewalkMaterial } from "./surfaces";
import {roofMaterial} from "./architecture/roof";
import { weatherFront } from "./weather/conditions";

function gable() {
  const g = new T.BufferGeometry();
  const a = [-.5,-.5,-.5], b = [.5,-.5,-.5], c = [.5,-.5,.5], d = [-.5,-.5,.5];
  const e = [0,.5,-.5], f = [0,.5,.5];
  g.setAttribute("position", new T.Float32BufferAttribute(
    [a,e,b, d,c,f, a,d,f, a,f,e, b,e,f, b,f,c, a,b,c, a,c,d].flat(), 3));
  g.computeVertexNormals();
  return g;
}

function hipRoof() {
  const a=[-.5,-.5,-.5],b=[.5,-.5,-.5],c=[.5,-.5,.5],d=[-.5,-.5,.5];
  const e=[-.22,.5,0],f=[.22,.5,0];
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(
    [a,e,f, a,f,b, b,f,c, c,f,e, c,e,d, d,e,a, a,b,c, a,c,d].flat(),3));
  g.computeVertexNormals();
  return g;
}

export type City = ReturnType<typeof scenery>;
export function scenery(world: T.Group, lamps={value:0}, front=weatherFront("Clear")) {
  const random = seeded(113419);
  const choose = (options: string[]) => options[Math.floor(random()*options.length)];
  const solids = obstacles();
  const pavingTops=pavement();
  const homes=homeAccess();
  const shopDoor=marketDoor();
  const market:{
    display?:(p:import("./plan").Pose,basket?:import("./architecture/marketGoods").Basket)=>void;
    meter?:import("./fuel").MeterReading;
  }={};
  const addresses=directory();
  const parking: ParkingSpace[] = [];
  const salons: Salon[] = [];
  const studio:{front?:Point & {depth:number}}={};
  const storefronts: { x:number; z:number; side:number; kind:number; length:number; width:number; height:number; end:number }[]=[];
  const shade = groundShade(lamps);
  const view = cityView(world);
  const unit = new T.BoxGeometry();
  const cabin = new T.BoxGeometry();
  const vertices = cabin.attributes.position;
  for (let i=0;i<vertices.count;i++) {
    if (vertices.getY(i)>0) {
      vertices.setX(i,vertices.getX(i)*.62);
      vertices.setZ(i,vertices.getZ(i)*.86);
    }
  }
  cabin.computeVertexNormals();
  const shapes = {
    box: unit, wall: unit, home:unit, sidewalk:unit, cabin, roof: gable(), hip:hipRoof(), pine: new T.ConeGeometry(.5,1,7),
    leaf: new T.IcosahedronGeometry(.5), column: new T.CylinderGeometry(.5,.5,1,9),
    light:unit, fence:unit, turf:unit, fir:firCrown(),approach:unit,corner:cornerGeometry(),
    ramp:cornerGeometry(true),apron:drivewayGeometry(),fieldStrip:unit,trail:unit,
  };
  type Shape = keyof typeof shapes;
  const matte = new T.MeshStandardMaterial({ roughness: .91 });
  shade.receive(matte);
  const facade = facadeMaterial(lamps);
  const home = facadeMaterial(lamps,true);
  const roofs=roofMaterial();
  const paving = sidewalkMaterial(shade,front);
  const trail=trailPavers(shade,front);
  const apron=new T.MeshStandardMaterial({vertexColors:true,roughness:.94});
  shade.receive(apron,1,true);
  concreteFinish(apron,front);
  const anchors=signalBases(world);
  const approach=sidewalkMaterial(shade,front,false),corner=cornerMaterial(shade,front);
  const cedar=fenceMaterial();
  const {grass,contact}=turfMaterial(shade);
  const branches=gardenLeaves();
  const planting=pinePlanting(world,view,solids,apron,shade,grass.map!,branches,contact);
  let drawPlants:ReturnType<typeof planting.finish>|undefined;
  const needles=new T.MeshLambertMaterial({vertexColors:true});
  const luminous = new T.MeshBasicMaterial({ toneMapped: false });
  function floodlight(material:T.MeshLambertMaterial | T.MeshStandardMaterial,strength:number) {
    material.emissiveMap=material.map;
    material.emissive.setRGB(strength,strength,strength);
    material.onBeforeCompile=shader=>{
      shader.uniforms.lamps=lamps;
      shader.fragmentShader="uniform float lamps;\n"+shader.fragmentShader.replace(
        "#include <emissivemap_fragment>","#include <emissivemap_fragment>\n totalEmissiveRadiance*=lamps;");
    };
  }
  const batches = new Map<string, { shape:Shape; local:boolean; instances:InstanceBatch; fittings?:InstanceBatch }>();
  const districtCell=720,edge=streets[streets.length-1];
  const lastCell=Math.floor(edge/districtCell);
  const palette = new Map<string,T.Color>();
  const tiles: {mesh:T.InstancedMesh;range:number;streetDetail:boolean;ground:boolean;structural:number;
    districts?:ReturnType<InstanceBatch["tile"]>["districts"]}[]=[];
  const object = new T.Object3D();
  function part(shape: Shape|"wallReturn"|"gradedApproach"|"shrub"|"blossom"|"maple"|"douglas", color: string, x: number, y: number, z: number,
    length: number, height: number, width: number, local = false, rotation?: T.Quaternion, bind?:Binding) {
    if (shape === "wall" || shape==="home") shade.building(x,z,length,width,y+height/2);
    // Homes cut out doors in the shader. Only uninterrupted static
    // commercial facades can screen distant blocks from the road.
    if(shape==="wall" && !local && !rotation && !bind && Math.min(length,width,height)>3)
      view.solidWall(x,y,z,length,height,width);
    // Ground-storey returns belong to an existing shell. Share its
    // facade batch without registering extra building shadows.
    if(shape==="wallReturn")shape="wall";
    if(shape==="sidewalk" || shape==="approach")pavingTops.add(x,z,length,width,y+height/2);
    // Sloped approaches share the concrete finish. Their builder records
    // the actual gradient instead of inserting a flat second surface.
    if(shape==="gradedApproach")shape="approach";
    let tint = palette.get(color);
    if (!tint) {
      tint = new T.Color(color);
      palette.set(color,tint);
    }
    object.position.set(x,y,z);
    object.scale.set(length,height,width);
    if (rotation) object.quaternion.copy(rotation);
    else object.quaternion.identity();
    object.updateMatrix();
    if(shape==="shrub" || shape==="blossom" || shape==="douglas" || shape==="maple")
      return planting.plant(shape,object.matrix,tint);
    // A single city-wide bounding sphere kept every tree and post in the
    // draw list. Tile the dense shapes, leaving sparse scenery batched.
    const dense = shape==="box" || shape==="column" || shape==="leaf" || shape==="pine" || shape==="fence";
    const cell = shape==="fir" ? 320:local ? (shape==="box" ? 210 : 450) : dense ? districtCell : 0;
    // The two landings extend beyond the city grid. Let the downtown
    // sidewalks and street furniture leave the frustum as the driver
    // passes Westview, even while the last bench is still in view.
    const entrance=z>ridgeJunction.z-18 && Math.abs(x-ridgeJunction.x)<18;
    // All four lamps at the highway entrance fit in the same small
    // tile. Draw their sleeves with the poles to avoid a second batch.
    if(entrance && shape==="column")local=false;
    // Southport Road is 20 m past the last full district. Keep its
    // handful of trunks and crowns with their block across that cut.
    // Bounds still come from the actual matrices, including the fringe.
    // Library Street's firs occupy a 220 m strip. Centre its 320 m
    // tiles on the avenue so one row of trees stays in one draw.
    let col=shape==="fir" ? Math.round((x-ridgeJunction.x)/cell):cell ? Math.floor(x/cell):0;
    if(cell===districtCell && col===lastCell && x<=edge && edge%districtCell<32 &&
      (shape==="column" || shape==="pine" || shape==="leaf" || shape==="fence"))col--;
    // A tile boundary runs down Airport Road's west gutter. Keep each
    // block's curb paint and signposts together on both sides of the road.
    const rowZ=local && shape==="box" && Math.abs(z-airportAxis)<=airportCurb+.1 ? airportAxis:z;
    const key = entrance ? shape+(local ? ":ridge:local":":ridge") :
      cell ? shape + (local ? ":local:" : ":") + col + ":" + Math.floor(rowZ/cell) : shape;
    let batch = batches.get(key);
    if (!batch) {
      batch = {shape,local,instances:new InstanceBatch()};
      batches.set(key,batch);
    }
    // Behind the house silhouettes the garage panels, patio doors and
    // yard paving contribute thousands of tiny faces to the farm view.
    // Keep roofs, street spans and foundations in the permanent range.
    if(shape==="box" && !local && y>=0 && y+height/2<12 &&
       ((Math.max(length,width)<9 && (Math.min(length,width)<.8 || Math.max(length,width,height)<4.5)) ||
        (y+height/2<.58 && height<.4 && Math.max(length,width)<19))){
      (batch.fittings??=new InstanceBatch()).add(object.matrix,tint,bind);
    }else batch.instances.add(object.matrix,tint,bind);
  }
  function box(color: string, x: number, y: number, z: number, l: number, h: number, w: number, local = false) {
    part("box", color, x,y,z,l,h,w,local);
  }
  function beam(color: string, a: [number,number,number], b: [number,number,number], diameter: number) {
    const dir = new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a));
    const size = dir.length();
    part("box",color,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,diameter,size,diameter,false,
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));
  }
  function tree(x: number, z: number, h: number, fir = false, tint?:string,
                bed?:{ground:number;spread:number}) {
    const trunk=Math.min(.61,h*.041);
    const diameter = (fir ? .46 : .67)*h;
    const green = tint??choose(fir ? ["#2f6350","#214e44","#396857"] : ["#71954c","#487e52","#618c49","#97a750","#b07836"]);
    const downtown=streetGardens(x,z);
    const marina=x>540 && x<740 && z> -1300 && z< -1020;
    if(bed || pineHillsGarden(x,z) || downtown || marina){
      contact(x,z,trunk*.87,trunk*.87,.56);
      contact(x,z,.5,.5,1.85,.37);
      const yaw=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),x*6.21+z*1.43);
      const color=new T.Color(green).multiplyScalar(fir ? 4:2.8).lerp(new T.Color(1,1,1),.57);
      // Keep the spreading branches off the shop windows and the row
      // of awnings. Each trunk retains its surveyed position and height.
      const spread=bed?.spread??(downtown || marina ? Math.min(h,8.35):h);
      const base=bed?.ground??0;
      part(fir ? "douglas":"maple","#"+color.getHexString(),x,base,z,spread,h-base,spread,false,yaw);
      solids.add(x,z,.5,.5,h);
      shade.foliage(x,z,h);
      return;
    }
    part("column","#624634",x,h*.28,z,trunk,h*.56,trunk);
    if(fir && Math.abs(x-ridgeJunction.x)<110 && z>108 && z<ridgeJunction.z) {
      // Vary orientation without consuming the district's placement seed.
      const yaw=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),x*6.21+z*1.43);
      const tint="#"+new T.Color(green).lerp(new T.Color("#ffffff"),.77).getHexString();
      part("fir",tint,x,0,z,h,h,h,false,yaw);
    } else if(fir) {
      part("pine",green,x,h*.55,z,diameter,h*.61,diameter);
      part("pine","#38614c",x,h*.78,z,diameter*.83,h*.57,diameter*.83,true);
    } else {
      const angle=x*6.21+z*1.43;
      part("leaf",green,x,h*.757,z,diameter*.87,h*.62,diameter*.89);
      const color=new T.Color(green);
      for(let i=0;i<3;i++) {
        const a=angle+i*2.094;
        const dx=Math.sin(a)*h*.19,dz=Math.cos(a)*h*.19;
        const height=h*(.54+.065*i);
        const tint="#"+color.clone().multiplyScalar(.71+.2*i).getHexString();
        part("leaf",tint,x+dx,height,z,h*.433,h*(.43+.057*i),h*.421,true);
        const branch=new T.Vector3(dx,height-h*.31,dz);
        const l=branch.length();
        part("box","#634b36",x+dx*.5,(height+h*.31)/2,z+dz*.5,trunk*.49,l,trunk*.49,true,
          new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),branch.normalize()));
      }
    }
    solids.add(x,z,.5,.5,h);
    shade.foliage(x,z,h);
  }
  function* finishSteps() {
    drawPlants=planting.finish();
    for (const { shape, local, instances, fittings } of batches.values()) {
      const material = shape==="turf" ? grass : shape==="fir" ? needles :
        shape==="apron" ? apron : shape==="corner" || shape==="ramp" ? corner : shape==="approach" ? approach :
        shape === "wall" ? facade : shape === "home" ? home :
        shape==="fence" ? cedar:shape==="roof" || shape==="hip" ? roofs:
        shape==="trail" ? trail:shape === "sidewalk" ? paving : shape === "light" ? luminous : matte;
      const range=local ? 185 : shape==="column" ? 850 : shape==="leaf" || shape==="pine" || shape==="fir" ? 1450 : 3900;
      const streetDetail=shape==="box" || shape==="column" || shape==="fence" || shape==="trail" ||
        shape==="sidewalk" || shape==="approach" || shape==="corner" || shape==="ramp" || shape==="apron";
      const ground=streetDetail && shape!=="box" && shape!=="column";
      // One sidewalk draw can cover all of Port Alder. Clip the broad
      // batches in runs, using both the main and rear cameras. A local
      // tile can hold several streets of gardens, fences and garage doors.
      const skyline=shape==="wall" || shape==="home" || shape==="roof" || shape==="hip";
      const pavedSurface=ground && shape!=="fence";
      const landscape=shape==="turf" || shape==="column" || shape==="leaf" || shape==="light";
      const clip=(skyline || pavedSurface || landscape || shape==="box") && instances.length+(fittings?.length??0)>=180;
      const {mesh,districts}=instances.tile(shapes[shape],material,fittings,clip ? view.streetMask:undefined);
      tiles.push({mesh,range,streetDetail,ground,structural:instances.length,districts});
      world.add(mesh);
      yield;
    }
    batches.clear();
    palette.clear();
  }
  const eye = new T.Vector3();
  function detail(x: number, z: number, height: number, hazeDepth=Infinity, farmInterior=false) {
    eye.set(x,height,z);
    anchors.update(x,z,height);
    drawPlants?.(eye);
    // Use the nearest edge of the district so an approach restores
    // fittings for the whole block before the first house comes close.
    const streetRange=view.streetRange();
    for (const {mesh,range,streetDetail,ground,structural,districts} of tiles) {
      const bounds=mesh.boundingBox!;
      // The closest city block is over 400 m from the first house.
      // Keep the skyline, trees and lights through its windows without
      // drawing every street fitting and pavement tile across Port Alder.
      const limit=farmInterior && streetDetail ? Math.min(range,360):range;
      const distance=bounds.distanceToPoint(eye);
      mesh.count=distance<streetRange ? mesh.instanceMatrix.count:structural;
      mesh.layers.mask=mesh.count>0 && distance<limit && (!ground || distance<streetRange)
        ? view.streetMask(bounds,hazeDepth):0;
      if(mesh.layers.mask && districts)mesh.layers.mask=districts(hazeDepth,distance<streetRange);
      mesh.visible=mesh.layers.mask!==0;
    }
  }
  return { addresses, pine:pineCurb(), planting, homes, shopDoor, market, studio, pavingTops, anchor:anchors.add, cut:roomCut(), view, shade, turfContact:contact, front, lamps, random, choose, solids, world, box, part, beam, tree, finish:buildNow(finishSteps), finishSteps, detail, parking, storefronts, salons, floodlight };
}
