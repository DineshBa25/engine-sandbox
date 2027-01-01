import {farmLoop,gateOrchard,homesteads,packingHouse,pickingTrees,serviceLoop,visitorBay,visitorMap,windmill,workshop,yards,yardSpurs} from "./farmGround";
import {arbor,pickingPath,standSite} from "./orchardArbor";
import {gate} from "./sunflowerPlot";

type Point=readonly [number,number];
type Site={x:number;z:number};
export type Trail="all"|"apples"|"mill";
const pine="#0b322d",cream="#fff9e0",gold="#edba62",red="#b52d23",ink="#182e2a";
const yard=yards[0],local=(s:Site):Point=>[s.x-yard.x,s.z-yard.z];
// A heads-up map from the parking bay. Straight ahead is decreasing X,
// right is decreasing Z. Stretch the cross aisles to fill the wide board.
const u=(z:number)=>392-13.4*z,v=(x:number)=>234+4.65*x;
const here=local(visitorMap),mill=local(windmill),house=local(homesteads[0]);
const first=pickingTrees[0],apples:Point=[first.x,first.z],flowers=local(gate);
export const applePath:Point[]=[here,[23,here[1]],[arbor.x,arbor.z]];
// End at arm's length in front of the overhanging branches.
for(let x=33;x<=40;x++)applePath.push([x,pickingPath(x)]);
// Round the end of the parking stripe. Cutting behind the board can
// put the walker between the planter and the bumper on the way back.
const clearBay=visitorBay.x-yard.x+4.2;
export const millPath:Point[]=[here,[clearBay,here[1]],[clearBay,-23],[26,-23],[mill[0]-windmill.span,mill[1]+windmill.span+1]];

export function paintYard(c:CanvasRenderingContext2D,trail:Trail){
  function rect(x:number,y:number,w:number,h:number,color:string){
    c.fillStyle=color;c.fillRect(x,y,w,h);
  }
  function dot(x:number,y:number,r:number,color:string){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
  }
  function stroke(points:readonly Point[],width:number,color:string){
    c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  function path(points:readonly Point[],width:number,color:string){
    stroke(points.map(([x,z])=>[u(z),v(x)]),width,color);
  }
  function text(label:string,x:number,y:number,max:number){
    c.font="bold 51px sans-serif";c.textAlign="left";
    c.lineWidth=13;c.strokeStyle=cream;c.strokeText(label,x,y,max);
    c.fillStyle=pine;c.fillText(label,x,y,max);
  }
  function building([x,z]:Point,wall:string,roof:string,barn=false){
    const a=u(z),b=Math.max(144,v(x));
    rect(a-42,b-15,94,54,"#786c434d");
    rect(a-46,b-22,92,54,ink);rect(a-40,b-16,80,42,wall);
    rect(a-12,b-10,24,36,ink);
    for(const side of [-1,1]){
      if(barn)stroke([[a+side*12,b-9],[a-side*12,b+25]],4,cream);
      else rect(a+side*26-6,b-8,12,16,pine);
    }
    const gable:Point[]=[[a-46,b-19],[a,b-45],[a+46,b-19]];
    c.beginPath();for(const [x,y] of gable)c.lineTo(x,y);
    c.fillStyle=wall;c.fill();stroke(gable,14,roof);
    rect(a-6,b-32,12,10,barn ? cream:ink);
  }
  c.save();
  rect(0,0,1024,512,"#d7dfae");
  c.beginPath();c.rect(0,83,1024,429);c.clip();
  c.lineCap=c.lineJoin="round";
  rect(0,83,100,220,"#eacd87");
  for(let i=0;i<10;i++)stroke([[-20,109+i*20],[96,69+i*20]],6,"#cd9d54");
  rect(704,262,320,250,"#f4da87");
  for(let i=0;i<12;i++)rect(713+27*i,262,9,250,"#deb25a");
  rect(834,76,190,142,"#92b273");
  for(let i=0;i<5;i++)for(let j=0;j<3;j++){
    dot(855+i*36,103+j*35,14,"#44754a");
    dot(850+i*36,98+j*35,10,"#669654");
  }
  rect(0,423,545,89,"#97b773");
  for(const tree of gateOrchard){
    const i=u(tree.z),j=v(tree.x);
    dot(i+7,j+3,16,"#527348");dot(i,j-3,17,"#427544");dot(i-6,j-9,10,"#76a44a");
  }
  for(const [width,color] of [[32,"#98885a"],[24,cream]] as const)
    for(const line of [farmLoop,serviceLoop,yardSpurs[0],yardSpurs[1]])path(line,width,color);
  c.setLineDash([3,14]);
  path([house,applePath[1]],9,pine);
  path([...applePath,[40,flowers[1]],flowers],9,pine);
  path(millPath,9,pine);
  c.setLineDash([]);
  const highlight=trail==="apples" ? applePath:trail==="mill" ? millPath:undefined;
  if(highlight){
    path(highlight,23,cream);path(highlight,14,"#ae311e");
    const [x,z]=trail==="mill" ? mill:apples;
    dot(u(z),v(x)-13,53,red);dot(u(z),v(x)-13,45,cream);
  }
  building(local(workshop),"#80b7a6",pine);text("Workshop",224,142,218);
  building(local(packingHouse),red,ink,true);text("Barn",574,148,135);
  text("Orchard Walk",678,217,317);
  building(house,cream,red);text("House",21,351,126);
  const a=u(standSite.z)-14,b=v(standSite.x)+12;
  rect(a-32,b-20,64,46,pine);rect(a-22,b-13,44,20,gold);
  for(let i=-2;i<=2;i++)rect(a+14*i-7,b-29,14,17,i%2 ? cream:red);
  text("Cider",213,411,115);
  const i=u(first.z),j=v(first.x);
  rect(i-6,j-23,12,53,"#73462c");
  for(const [x,y] of [[-14,-15],[13,-14],[0,-32]])dot(i+x,j+y,21,pine);
  for(const [x,y] of [[-17,-15],[13,-11],[0,-36]])dot(i+x,j+y,7,"#ff6941");
  text("Apples",287,479,174);
  const f=u(flowers[1]),g=v(flowers[0]);
  for(let n=0;n<10;n++){
    const x=f+25*Math.cos(n*Math.PI/5),y=g+25*Math.sin(n*Math.PI/5);
    dot(x,y,13,"#974c23");dot(x,y,10,"#ffcb1b");
  }
  dot(f,g,20,"#5c321d");text("Sunflowers",640,475,336);
  const m=u(mill[1]),h=v(mill[0]);
  stroke([[m-25,h+14],[m,h-66],[m+25,h+14]],9,pine);
  stroke([[m-19,h-4],[m+12,h-24],[m-12,h-24],[m+19,h-4]],5,pine);
  dot(m,h-66,39,pine);
  for(let n=0;n<12;n++){
    const t=n*Math.PI/6;
    stroke([[m,h-66],[m+30*Math.cos(t),h-66+30*Math.sin(t)]],7,cream);
  }
  dot(m,h-66,13,red);text("Mill",842,393,131);
  dot(u(here[1]),v(here[0]),26,cream);dot(u(here[1]),v(here[0]),19,red);
  c.restore();
  rect(0,0,1024,84,pine);c.fillStyle=cream;
  c.font="bold 65px serif";c.textAlign="left";c.fillText("Orchard Farm",38,65,500);
  c.font="bold 50px sans-serif";c.fillText("You are here",649,61,346);
  dot(607,45,25,cream);dot(607,45,18,red);
  c.strokeStyle=gold;c.lineWidth=7;c.strokeRect(9,9,1006,494);
}
