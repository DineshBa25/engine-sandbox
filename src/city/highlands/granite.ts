import * as T from "three";
import {seeded} from "../plan";

// Weathered granite with a broken crown and a flatter, buried foot.
// Each face samples the same grain at shared corners.
export function granite(){
  const shape=new T.IcosahedronGeometry(.5,1);
  const {position,uv}=shape.attributes;
  for(let i=0;i<position.count;i++){
    const a=position.getX(i),b=position.getY(i),c=position.getZ(i);
    const k=.91+.091*Math.sin(9*a+3*c+15*b)+.066*Math.sin(21*c+12*b);
    const x=a*k,z=c*k;
    const y=b*k*(b>0 ? .84:1)+.086*x-.17*z;
    position.setXYZ(i,x,y,z);
    uv.setXY(i,x+.71*z-y*.43,y+z*.52);
  }
  shape.computeVertexNormals();
  const r=seeded(378);
  const data=Uint8Array.from({length:128**2},()=>255*r());
  const map=new T.DataTexture(data,128,128,T.RedFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=map.needsUpdate=true;
  const material=new T.MeshLambertMaterial({map});
  material.onBeforeCompile=shader=>{
    shader.vertexShader="varying float stoneHeight;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\nstoneHeight=position.y;");
    shader.fragmentShader="varying float stoneHeight;\n"+shader.fragmentShader.replace("#include <map_fragment>",`
      float fleck=texture2D(map,vMapUv*1.41).r;
      float bands=texture2D(map,vMapUv*vec2(.087,.213)).r;
      float stain=texture2D(map,vMapUv*.042).r;
      float moss=smoothstep(.56,.83,stain+.28*(bands-.5)-stoneHeight*.55);
      vec3 rock=mix(vec3(1.24,1.18,1.13),vec3(.45,.62,.22),moss);
      diffuseColor.rgb*=rock*(.29+.72*fleck+.43*bands+.31*stoneHeight);
    `);
  };
  return {shape,material};
}
