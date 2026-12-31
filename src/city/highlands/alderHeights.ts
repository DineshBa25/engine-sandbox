import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import type {model} from "../harbor/model";
import {seeded} from "../plan";
import {reflectiveFace} from "../routeSigns";
import type {City} from "../scenery";
import type {ForestFloor} from "./forestFloor";
import {center,groundAt,heightsSign} from "./route";

// Signed distance from the centre line, station and height. Leave the
// sight line to Juniper Lodge open past the near end of its garden wall.
const firs=[
  [-21,1579,14],[-26,1585,17],[-23,1589,9],[-36,1580,20],[-32,1592,12],
  [-19,1594,13],[-24,1598,9],[-20,1602,17],[-28,1603,13],[-39,1598,15],
  [-43,1589,18],[-48,1596,13],[-50,1581,10],
  [15,1579,9],[18,1583,16],[24,1581,13],[32,1579,19],[26,1588,10],
  [17,1590,12],[21,1594,15],[37,1589,18],[44,1586,15],[46,1597,12],
  [30,1601,16],[34,1598,9],[24,1604,10],[18,1609,14],[14,1614,10],
  [22,1616,17],[29,1621,13],[37,1615,15],[42,1611,9],[45,1624,19],
  [33,1629,17],[23,1633,15],[18,1631,11],[26,1642,9],[41,1640,12],
];
const stone=[
  [-10.8,1585,.74],[-12,1587,.52],[-11.6,1595,.64],[-15.5,1595,.73],
  [-16.6,1595.4,1.2],[-17.9,1595.8,.83],[-13.1,1603,1.57],[-11.8,1604.4,.94],
  [11.7,1579,1.14],[10.6,1581,.63],[15.3,1589,2.1],[13.4,1590,1.53],
  [12.7,1588,.76],[15,1592,1.09],[12,1602,.71],[13.6,1601,1.2],
  [17.4,1611,1.74],[14.3,1619,.74],[13.4,1620,.59],[16.2,1636,1.62],
];

// Use the existing two stand buffers and their LODs, with an independent
// placement stream so nothing else moves on the way up to Cedar Pass.
export function crestStand(start:number,trees:boolean){
  return heightsSign.z>=start && heightsSign.z<start+200 ? trees ? firs:stone:[];
}

function panel(){
  return canvasMap(1024,384,c=>{
    c.fillStyle="#103e3c";c.fillRect(0,0,1024,384);
    const gold="#edbf73",cream="#ffefca";
    c.strokeStyle=gold;c.lineWidth=5;
    c.beginPath();c.roundRect(13,13,998,358,22);c.stroke();
    c.fillStyle=gold;
    c.beginPath();c.arc(183,150,77,0,Math.PI*2);c.fill();
    function ridge(color:string,...points:number[]){
      c.fillStyle=color;c.beginPath();c.moveTo(points[0],points[1]);
      for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
      c.closePath();c.fill();
    }
    ridge("#73b0a0",42,226,104,144,136,175,202,86,311,226);
    ridge(cream,139,172,202,86,261,162,213,130,193,153,186,137);
    ridge("#164746",79,226,142,184,192,211,267,155,320,226);
    for(let i=0;i<4;i++){
      c.fillStyle=i%2 ? "#80c4b0":gold;
      c.fillRect(52+i*19,230+i*19,248-i*38,7);
    }
    for(const x of [62,88,298]){
      const h=x===88 ? 116:84;
      for(let j=0;j<3;j++){
        const y=216-h+j*27,w=14+j*4;
        ridge("#092325",x,y,x+w,y+h*.55,x-w,y+h*.55);
      }
    }
    c.textAlign="center";c.fillStyle=gold;
    c.font="bold 33px sans-serif";c.fillText("W E L C O M E   T O",652,105);
    for(const x of [357,849])c.fillRect(x,92,98,3);
    c.fillStyle=cream;c.font="bold 112px Georgia,serif";c.fillText("Alder Heights",651,225,625);
    c.fillStyle=gold;c.font="bold 37px sans-serif";c.fillText("L A K E   A L D E R     •     R O U T E   8",651,308,589);
  });
}

export function lodgeEntrance(city:City,group:T.Group,b:ReturnType<typeof model>,floor?:ForestFloor){
  const {z,offset,half}=heightsSign,x=center(z)-offset,y=groundAt(x,z);
  const wood="#744125",iron="#2c3e40",brass="#cf944f";
  const rand=seeded(94781);
  for(const side of [-1,1]){
    const post=x+side*2.49,base=groundAt(post,z);
    // Stagger the cut blocks at each plinth and bury the first course.
    for(let j=0;j<4;j++){
      const split=side*(j%2 ? -.095:.123);
      for(const s of [-1,1]){
        const w=.375-s*split;
        b.box(["#726453","#99816d","#a89076","#806e61"][Math.floor(4*rand())],
          [post+split+s*w*.5,base+.086+j*.197,z],w-.009,.192,.758-.04*rand());
      }
    }
    b.box("#c4ac84",[post,base+.819,z],.86,.117,.84);
    b.box(wood,[post,(base+y+4.09)/2,z],.41,y+2.35-base,.446);
    for(const h of [1.01,2.88]){
      b.box(iron,[post,y+h,z],.43,.183,.462);
      for(const s of [-1,1])b.box(brass,[post+.107*s,y+h,z-.239],.043,.048,.025);
    }
    b.box(iron,[post,y+3.22,z],.51,.135,.57);
    b.box(brass,[post,y+3.296,z],.389,.037,.42);
    floor?.shade(post,z,3.3,.76,false);
    city.solids.add(post,z,.84,.84,y+3.31);
  }
  b.box(wood,[x,y+1.98,z],4.62,1.78,.28);
  for(let i=0;i<10;i++)
    b.box(["#93613a","#895533","#96582e"][i%3],[x,y+1.212+i*.167,z+.146],4.57,.159,.041);
  for(const side of [-1,1]){
    const u=x+1.68*side;
    b.box(iron,[u,y+2.01,z+.198],.103,1.72,.09);
    for(const h of [1.32,2.72])b.box(brass,[u,y+h,z+.249],.057,.052,.028);
    b.span("#a36d44",[u,y+1.211,z+.254],[x,y+2.768,z+.254],.12);
  }
  b.box(iron,[x,y+3.034,z],half*2,.131,.636);
  b.box(brass,[x,y+2.952,z],half*2-.135,.045,.552);
  b.box(wood,[x,y+1.084,z],4.64,.117,.443);
  b.box(brass,[x,y+1.146,z-.195],4.58,.034,.039);
  city.solids.add(x,z,4.62,.45,y+3.09,y+1.02);
  const face=new T.Mesh(new T.PlaneGeometry(4.48,1.68),reflectiveFace(city,panel()));
  face.name="Alder Heights / lakeside entrance";
  face.position.set(x,y+2.02,z-.155);
  face.rotation.y=Math.PI;
  group.add(face);
}
