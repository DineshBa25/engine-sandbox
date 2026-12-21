import * as T from "three";
import type { Resident } from "../people";
import { insideHall } from "../motors/lot";
import { insideCafe } from "../cafe/plan";
import { insideBooks } from "../books/plan";
import { line } from "../rail/line";

export function carriesUmbrella(person:Resident,rain:number) {
  return rain>.22+(person.id%9)*.067 && person.id%5!==1 && !person.barista &&
    !person.sheltered && !person.mechanic && !person.act && !person.running && !person.seated && !insideHall(person) && !insideCafe(person) &&
    !person.book && !insideBooks(person) && person.height!==line.deck;
}

// One instanced canopy per walker. The seams and curved scalloped hem are
// modelled rather than painted onto a cone, so they read from the plane too.
export function canopy() {
  const points:number[]=[], tint:number[]=[];
  const panels=8, columns=4, rings=4;
  function vertex(i:number,j:number) {
    const theta=i*Math.PI*2/(panels*columns);
    const band=j/rings;
    const rib=Math.sin(i*Math.PI/columns)**2;
    const r=(.62-.035*band*rib)*band;
    points.push(r*Math.cos(theta),.226*(1-band*band)+.04*band*rib,r*Math.sin(theta));
    const value=Math.floor(i/columns)%2===0 ? .65:1;
    tint.push(value,value,value);
  }
  for(let i=0;i<columns*panels;i++) for(let j=0;j<rings;j++) {
    vertex(i,j);vertex(i+1,j+1);vertex(i,j+1);
    if(j>0) {vertex(i,j);vertex(i+1,j);vertex(i+1,j+1);}
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(points,3));
  geometry.setAttribute("color",new T.Float32BufferAttribute(tint,3));
  geometry.computeVertexNormals();
  return geometry;
}
