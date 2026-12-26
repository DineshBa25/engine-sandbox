import * as T from "three";
import { canvasMap } from "../aircraft/geometry";
import { crossingCenter, crossingDepth, stopBar, stopLanes } from "./junctions";
import { halfRoad, travelWidth } from "./plan";
import type { City } from "./scenery";
import { roadName } from "./streetNames";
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
  return new T.InstancedMesh(face,metal,stopLanes.length);
}

function stopWords() {
  const map=canvasMap(256,256,c=>{
    c.fillStyle="#eae9df";
    c.textAlign="center";
    c.font="bold 318px sans-serif";
    c.fillText("STOP",128,243,249);
  });
  const paint=new T.MeshStandardMaterial({map,alphaTest:.46,roughness:.86});
  const road=new T.PlaneGeometry(2.54,2.72).rotateX(-Math.PI/2);
  return new T.InstancedMesh(road,paint,stopLanes.length);
}

export function stopSigns(city:City,blades:ReturnType<typeof streetBlades>) {
  const signs=stopFaces(),words=stopWords();
  const label=blades("Corner street names",stopLanes.length*4,2.26,.305);
  const transform=new T.Matrix4();
  signs.name="Minor road stop signs";
  words.name="Stop lettering";
  words.receiveShadow=true;
  city.shade.receive(words.material);
  stopLanes.forEach((lane,i)=>{
    // u looks back up the incoming road. v points to the driver's right.
    const {to:n,dx,dz,offset}=lane;
    const x=(u:number,v:number)=>n.x-u*dx-v*dz;
    const z=(u:number,v:number)=>n.z-u*dz+v*dx;
    const post=halfRoad+.59;
    const px=x(stopBar,post),pz=z(stopBar,post);
    city.box("#858e94",px,1.893,pz,.079,3.786,.079,true);
    city.box("#646f78",px,.17,pz,.151,.34,.151,true);
    city.solids.add(px,pz,.08,.08,3.79);
    transform.makeRotationY(Math.atan2(-dx,-dz));
    signs.setMatrixAt(i,transform.setPosition(px-.055*dx,2.75,pz-.055*dz));
    words.setMatrixAt(i,transform.setPosition(x(stopBar+4,offset),.015,z(stopBar+4,offset)));
    const cross=roadName(n.exits.find(exit=>!!exit.dx!==!!dx)!);
    for(const side of [-1,1]) {
      const slot=i*4+(side===1 ? 2:0);
      label(slot,cross,side*dx,side*dz,px,3.405,pz,.048);
      label(slot+1,roadName(lane),-side*dz,side*dx,px,3.743,pz,.048);
    }
    function stripe(u:number,v:number,length:number,width:number) {
      city.box("#f2f0e6",x(u,v),.013,z(u,v),dx ? length:width,.023,dx ? width:length,true);
    }
    stripe(stopBar,offset,.4,travelWidth);
    for(const side of [-1,1])stripe(crossingCenter+side*(crossingDepth-.18)/2,0,.18,2*halfRoad);
  });
  city.world.add(signs,words);
}
