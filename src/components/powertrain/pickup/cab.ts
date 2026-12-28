import { halfGap, seams, type CrewDoors } from "./doors";
import type { Material } from "three";
import { belt, box, cabEnd, line, samples, sides, surface } from "./parts";
import { cowl, width } from "./panels";
import { unitsPerMetre } from "../layout";
import { windshield as fitWipers } from "../wipers";
import type { Body, Point } from "./parts";

const roofY = 5.29;
const roofFront = -1.48;
const roofBack = cabEnd - 0.31;
const roofWidth = 3.58;

export function cab({ skin, detail, m }: Body,doors:CrewDoors) {
  const atHeight = (y: number) => width - (width - roofWidth) * (y - belt) / (roofY - belt);
  // Each weatherstrip joins the exact edge loops of the glass and the
  // painted opening. There is no painted panel behind the transparent glass.
  function frame(outer: Point[][], inner: Point[][], material: Material,group=skin) {
    for (const row of [0, outer.length - 1]) surface(group, material, [outer[row], inner[row]]);
    for (const col of [0, outer[0].length - 1]) {
      surface(group, material, outer.map((row, i) => [row[col], inner[i][col]]));
    }
  }

  for (const sign of sides) {
    const point = (x: number, y: number, offset = 0): Point => [x, y, sign * (atHeight(y) + offset)];
    const [frontDoor,rearDoor]=doors.pair(sign);
    const a=(y:number)=>cowl+(roofFront-cowl)*(y-belt)/(roofY-belt);
    const c=(y:number)=>cabEnd+(roofBack-cabEnd)*(y-belt)/(roofY-belt);
    const leading=(y:number)=>a(y)+seams[0]-cowl;
    const trailing=(y:number)=>c(y)+seams[2]-cabEnd;
    const band=(start:number,end:number,min:(y:number)=>number,max:(y:number)=>number,offset=0)=>
      samples(start,end,8,y=>[point(min(y),y,offset),point(max(y),y,offset)]);
    const header=5.1;
    surface(skin,m.paint,band(belt,header,a,leading));
    surface(skin,m.paint,band(belt,header,trailing,c));
    surface(skin,m.paint,band(header,roofY,a,c));
    for(const [i,door] of [frontDoor,rearDoor].entries()) {
      const left=i ? ()=>seams[1]+halfGap:leading;
      const right=i ? trailing:()=>seams[1]-halfGap;
      const edge=band(belt,header,left,right);
      const seal=band(2.65,5.025,y=>left(y)+.104,y=>right(y)-.105,-.025);
      const glass=band(2.76,4.94,y=>left(y)+.184,y=>right(y)-.19,-.067);
      frame(edge,seal,m.paint,door);
      frame(seal,glass,m.black,door);
      surface(door,m.glass,glass);
      line(door,m.rubber,edge[0],.05);
      line(door,m.rubber,edge.map(row=>row[i ? 0:1]),halfGap*.92);
    }
    surface(frontDoor, m.black, [
      [point(-2.99, 2.69, 0.06), point(-2.32, 2.69, 0.06)],
      [point(-2.38, 3.5, 0.06), point(-2.32, 3.5, 0.06)],
    ]);
    box(frontDoor, m.black, [-2.59, 2.77, sign * 4.72], [0.57, 0.24, 1.11], 0.1);
    const mirror = box(frontDoor, m.black, [-2.62, 3.13, sign * 5.26], [0.65, 0.91, 1.16], 0.23);
    mirror.rotation.y = 0.19 * sign;
    const lens=box(frontDoor,m.steel,[-2.31,3.13,sign*5.2],[.08,.68,.96],.04);
    lens.rotation.y=mirror.rotation.y;
    lens.name=sign>0 ? "LeftMirror":"RightMirror";
    box(frontDoor, m.led, [-2.92, 3.05, sign * 5.45], [0.05, 0.056, 0.58], 0.025).rotation.y = mirror.rotation.y;
  }

  const windshield = (rear: boolean) => {
    const start = rear ? cabEnd : cowl;
    const end = rear ? roofBack : roofFront;
    const dir = rear ? 1 : -1;
    const row = (v: number, inset: number, offset: number) => samples(-1, 1, 18, (u): Point => {
      const y = belt + v * (roofY - belt);
      const z = u * (atHeight(y) - inset);
      const bow = (1 - u * u) * Math.sin(Math.PI * v);
      return [start + (end - start) * v + dir * (offset + bow * (rear ? 0.04 : 0.27)), y, z];
    });
    const frameEdge = samples(0, 1, 12, v => row(v, 0, 0));
    const seal = samples(0.05, 0.96, 12, v => row(v, 0.13, 0));
    const pane = samples(0.097, 0.92, 12, v => row(v, 0.22, -0.02));
    frame(frameEdge, seal, m.paint);
    frame(seal, pane, m.black);
    const glass=surface(skin, m.glass, pane);
    if(!rear) fitWipers(glass,pane[0].length,detail,m.rubber,unitsPerMetre);
  };
  windshield(false);
  windshield(true);
  box(skin, m.paint, [(roofFront + roofBack) / 2, roofY, 0], [roofBack - roofFront + 0.13, 0.22, 7.25], 0.11);
  for (const z of [-3.23, 3.23]) box(detail, m.black, [2.75, 5.402, z], [8.23, 0.037, 0.07], 0.017);
  for (const z of [-2.46, -1.23, 0, 1.23, 2.46]) {
    box(detail, m.paint, [3.12, 5.408, z], [6.81, 0.062, 0.26], 0.03);
  }
  box(detail, m.black, [roofBack, 5.16, 0], [0.28, 0.28, 1.94], 0.11);
  box(detail, m.ruby, [roofBack + .135, 5.16, 0], [.05,.208,1.28], .024);
  for(let i=0;i<8;i++)
    box(detail,m.stopLamp,[roofBack+.16,5.16,(i-3.5)*.15],[.022,.163,.141]);
  for(const sign of sides)
    box(detail,m.steel,[roofBack+.135,5.16,sign*.762],[.047,.174,.193],.019);
  box(detail, m.black, [5.93, 5.51, -2.4], [0.65, 0.24, 0.28], 0.11).rotation.z = 0.19;
}
