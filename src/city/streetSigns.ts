import * as T from "three";
import { canvasMap } from "../aircraft/geometry";
import { crossings, type Lane } from "./junctions";
import { crossStreet, streetNames } from "./streetNames";

// Backlit street blades on the arm facing the approaching driver.
export function streetSigns(world:T.Group) {
  const rows=streetNames.length;
  const map=canvasMap(512,64*rows,c=>{
    c.fillStyle="#0b525d";
    c.fillRect(0,0,512,64*rows);
    c.strokeStyle=c.fillStyle="#f1fff3";
    c.lineWidth=2;
    c.font="bold 49px sans-serif";
    c.textAlign="center";
    streetNames.forEach((name,i)=>{
      const y=i*64;
      c.strokeRect(5,y+4,502,56);
      c.fillText(name,256,y+49,463);
    });
  });
  const geometry=new T.PlaneGeometry(4.31,.55);
  const label=new T.InstancedBufferAttribute(new Float32Array(crossings.length*4),1);
  geometry.setAttribute("label",label);
  const material=new T.MeshBasicMaterial({map,toneMapped:false});
  material.onBeforeCompile=shader=>{
    shader.vertexShader="attribute float label;\n"+shader.vertexShader.replace(
      "#include <uv_vertex>","#include <uv_vertex>\nvMapUv.y=(vMapUv.y+label)/"+rows+".;");
  };
  const signs=new T.InstancedMesh(geometry,material,label.count);
  signs.name="Street names";
  world.add(signs);
  const matrix=new T.Matrix4();
  return (i:number,exit:Lane,x:number,z:number)=>{
    label.setX(i,rows-1-streetNames.indexOf(crossStreet(exit)));
    signs.setMatrixAt(i,matrix.makeRotationY(Math.atan2(exit.dx,exit.dz)).setPosition(x,6.63,z));
  };
}
