import * as T from "three";
import { canvasMap } from "../aircraft/geometry";
import { depotAirport, meadowJunctions, meadowPost, orchardJunction, stopBar, stopLanes } from "./junctions";
import { walkDepth } from "./aviation/fieldWalks";
import { halfRoad } from "./plan";
import { walkWidth } from "./paving";
import type { City } from "./scenery";
import { roadName, streetAt } from "./streetNames";
import type { streetBlades } from "./streetSigns";

function stopFaces() {
  // The outside of the octagon is actual geometry, including the bare back.
  const map=canvasMap(256,256,c=>{
    c.fillStyle="#ce201e";
    c.fillRect(0,0,256,256);
    c.lineWidth=8;
    c.strokeStyle="#fffef6";
    c.beginPath();
    for(let i=0;i<8;i++) {
      const a=(i+.5)*Math.PI/4;
      c.lineTo(128+118*Math.cos(a),128+118*Math.sin(a));
    }
    c.closePath();
    c.stroke();
    c.fillStyle=c.strokeStyle;
    c.font="bold 96px sans-serif";
    c.textAlign="center";
    c.fillText("STOP",128,162,191);
    for(const y of [43,213]){
      c.fillStyle="#bdc7ca";
      c.beginPath();
      c.arc(128,y,3,0,2*Math.PI);
      c.fill();
    }
  });
  const metal=new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false});
  metal.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace("#include <map_fragment>",
      "#include <map_fragment>\nif(!gl_FrontFacing)diffuseColor.rgb=vec3(.28,.32,.34);");
  };
  const face=new T.CircleGeometry(.457/Math.cos(Math.PI/8),8,Math.PI/8);
  return new T.InstancedMesh(face,metal,stopLanes.length+1);
}

export function stopSigns(city:City,blades:ReturnType<typeof streetBlades>) {
  const signs=stopFaces();
  const label=blades("Corner street names",(stopLanes.length+1)*4,2.26,.305);
  const transform=new T.Matrix4();
  signs.name="Minor road stop signs";
  stopLanes.forEach((lane,i)=>{
    // u looks back up the incoming road. v points to the driver's right.
    const {to:n,dx,dz}=lane;
    const x=(u:number,v:number)=>n.x-u*dx-v*dz;
    const z=(u:number,v:number)=>n.z-u*dz+v*dx;
    // These sidewalks start at the curb. Set the posts back onto the
    // verge so people can pass each other on the way to the ramps.
    const walk=n===depotAirport && dz<0 ? walkDepth:n===orchardJunction && dx>0 ? walkWidth:0;
    const post=halfRoad+(walk ? walk+.48:.59);
    const shared=dx!==0 && meadowJunctions.includes(n);
    const {x:px,z:pz}=shared ? meadowPost(n,dx):{x:x(stopBar,post),z:z(stopBar,post)};
    if(shared){
      // Clamp all three signs to the existing 139 mm lamp column.
      for(const h of [2.45,3.05,3.405,3.743])
        city.box("#858e94",px,h,pz,.19,.053,.19,true);
    }else{
      city.box("#858e94",px,1.893,pz,.079,3.786,.079,true);
      city.box("#646f78",px,.17,pz,.151,.34,.151,true);
      city.solids.add(px,pz,.08,.08,3.79);
    }
    const face=shared ? .102:.055,backing=shared ? .102:.048;
    transform.makeRotationY(Math.atan2(-dx,-dz));
    signs.setMatrixAt(i,transform.setPosition(px-face*dx,2.75,pz-face*dz));
    const cross=roadName(n.exits.find(exit=>!!exit.dx!==!!dx)!);
    for(const side of [-1,1]) {
      const slot=i*4+(side===1 ? 2:0);
      label(slot,cross,side*dx,side*dz,px,3.405,pz,backing);
      label(slot+1,roadName(lane),-side*dz,side*dx,px,3.743,pz,backing);
    }
  });
  // The farm entrance has no AI lane. Give its outbound approach the
  // same octagon as the public road on the other side of Southport.
  const x=orchardJunction.x+stopBar,z=orchardJunction.z-7.39;
  city.box("#858e94",x,1.84,z,.079,3.89,.079,true);
  city.box("#646f78",x,.115,z,.151,.45,.151,true);
  city.solids.add(x,z,.08,.08,3.79);
  signs.setMatrixAt(stopLanes.length,transform.makeRotationY(Math.PI/2).setPosition(x+.055,2.75,z));
  for(const side of [-1,1]){
    const slot=stopLanes.length*4+(side===1 ? 2:0);
    label(slot,streetAt(orchardJunction.x),side,0,x,3.405,z,.048);
    label(slot+1,"Orchard Walk",0,side,x,3.743,z,.048);
  }
  city.world.add(signs);
}
