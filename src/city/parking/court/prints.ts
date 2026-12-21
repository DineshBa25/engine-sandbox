import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {canvasMap} from "../../../aircraft/geometry";
import type {Pose} from "../../plan";
import type {Encounter} from "../../sidewalks";
import {archiveBays,exhibits} from "../exhibits";
import {villa,worldPoint,floorY} from "../sites";
import {dataCard} from "./telemetry";

type C=CanvasRenderingContext2D;
const cream="#fff1c9",black="#111c26";
const series=[
  {title:"OVERLAND",subtitle:"HIGH COUNTRY   /   TRAIL SERIES",color:"#379e8d",sky:"#c3623e",shadow:"#632e34",date:"66"},
  {title:"STUTTGART",subtitle:"REAR ENGINE   /   FLAT SIX",color:"#e63b33",sky:"#599eae",shadow:"#233850",date:"63"},
  {title:"DEARBORN",subtitle:"GRAND TOURING   /   FASTBACK",color:"#ffb425",sky:"#ae584e",shadow:"#502c49",date:"64"},
];
function shape(c:C,color:string,d:string) {
  c.fillStyle=color;c.fill(new Path2D(d));
}
function disc(c:C,color:string,x:number,y:number,r:number) {
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
}
function wheel(c:C,x:number,y:number,r:number,trail:boolean) {
  for(const [i,color] of [black,cream,black,"#839598",black].entries())
    disc(c,color,x,y,r*[1,.773,.741,.65,.51][i]);
  for(let j=0;j<(trail ? 8:5);j++){
    c.save();c.translate(x,y);c.rotate(2*Math.PI*j/(trail ? 8:5));
    c.fillStyle=cream;c.fillRect(-.066*r,.11*r,.132*r,.447*r);
    if(trail) {
      c.fillStyle=black;
      c.fillRect(-r*.71,-r*.71,r*1.42,.13*r);
    }
    c.restore();
  }
  disc(c,"#81969b",x,y,.267*r);disc(c,black,x,y,.115*r);
}
function coupe(c:C,i:number){
  const {color}=series[i];
  const classic=i===1;
  shape(c,black,"M4 142L116 131L523 135L600 150L43 154Z");
  shape(c,color,classic ?
    "M16 102Q16 83 76 73L203 14Q222 6 280 8Q327 8 406 65Q465 64 546 81L568 99L563 124L494 139H51L15 119Z":
    "M10 59L69 65L210 11L315 9L399 58L559 74L569 86L561 120L517 139H49L11 119Z");
  shape(c,black,classic ?
    "M95 71Q154 40 213 21L247 18L240 67ZM256 18Q310 10 389 63L251 66Z":
    "M108 63L216 19L249 18L239 61ZM261 18L309 17L383 59L250 60Z");
  shape(c,"#71979c",classic ? "M165 57L217 26L233 24L230 55Z M266 23L285 23L337 56L282 56Z":
    "M151 53L221 24L237 24L220 53Z M278 25L306 23L354 50L306 50Z");
  shape(c,cream,classic ? "M42 88L84 75L402 70L535 83L399 76Z":"M9 63L169 71L434 65L556 77L171 78Z");
  shape(c,black,"M8 115L185 125H428L564 110L556 122L499 140H52Z");
  shape(c,cream,"M176 118L410 117L405 124L181 125Z");
  c.fillStyle=black;c.fillRect(227,79,23,4);
  shape(c,black,"M373 69L359 53L380 54L388 69Z");
  if(!classic)shape(c,"#74352c","M54 99L354 89L212 103L176 121L141 100Z");
  shape(c,cream,"M533 84L558 88L564 101L540 100Z");
  shape(c,"#85182b","M16 90L61 89L52 104H16Z");
  c.fillStyle=cream;c.fillRect(7,109,46,6);c.fillRect(517,108,54,6);
  for(const x of [111,459]){
    disc(c,black,x,114,45);
    wheel(c,x,118,37,false);
  }
}
function trail(c:C){
  shape(c,black,"M0 150L132 134L480 127L549 151Z M52 100H489V127H52Z");
  shape(c,series[0].color,"M42 52H326L398 59L498 62L504 102L474 120H64L37 99Z");
  shape(c,black,"M49 58L53 3L338 2L391 57Z M9 49H44V103H9Z");
  shape(c,cream,"M47 7L58 -4H339L349 7Z M45 58L364 58L483 66H45Z");
  for(let i=0;i<3;i++){
    const x=64+94*i;
    c.fillStyle="#4f8493";c.fillRect(x,13,83,36);
    c.fillStyle="#b7cdc2";c.fillRect(x,13,15,36);
    c.fillStyle=black;c.fillRect(x+83,68,2,43);c.fillRect(x+4,73,18,4);
  }
  shape(c,"#4f8493","M349 21L375 51H349Z");
  c.fillStyle=black;c.fillRect(342,41,15,26);c.fillRect(48,97,447,5);
  c.fillStyle=cream;c.fillRect(471,73,30,12);c.fillRect(479,102,32,7);
  for(const x of [116,419]){
    disc(c,black,x,114,52);wheel(c,x,119,42,true);
  }
}
function print(c:C,i:number){
  const {sky,shadow,title,subtitle,date}=series[i];
  c.fillStyle=sky;c.fillRect(0,0,1024,512);
  disc(c,"#ffc76d",723,181,156);
  c.fillStyle=sky;
  for(let j=0;j<7;j++)c.fillRect(561,153+j*16,326,j+1);
  c.fillStyle=shadow;c.font="italic bold 280px sans-serif";
  c.fillText(date,29,340);
  shape(c,shadow,"M0 361L114 304L227 339L429 191L548 273L639 238L677 245L808 142L850 179L924 113L1024 198V448H0Z");
  if(i===0 || i===1) {
    shape(c,cream,"M355 249L429 191L491 237L445 214L451 236L418 211L392 238L406 215Z M875 158L924 113L984 164L936 140L925 152L914 130Z");
    for(let j=0;j<11;j++) {
      const x=826+j*21,h=74+57*Math.sin(j*1.62);
      c.fillStyle=black;
      c.fillRect(x,307-h,5,h);
      for(let a=0;a<3;a++)shape(c,black,"M"+x+" "+(304-h-a*19)+"l-24 74h48Z");
    }
  } else {
    c.fillStyle=black;
    for(let j=0;j<11;j++)c.fillRect(796+22*j,181+Math.sin(j*1.2)*47,19,168);
    c.fillRect(922,103,5,231);
  }
  shape(c,black,"M0 358L1024 248V512H0Z");
  shape(c,"#40555a","M0 389L1024 300V442H0Z");
  shape(c,cream,"M0 405L341 382L318 391L0 419Z M744 348L1024 331V342Z");
  c.save();c.translate(290,244);c.scale(1.19,1.17);
  if(i===0)trail(c);else coupe(c,i);
  c.restore();
  c.fillStyle=cream;c.font="italic 900 81px sans-serif";c.fillText(title,38,94,554);
  c.font="bold 22px monospace";c.fillText("GLASSHOUSE     /     MOTOR ARCHIVE",43,128);
  c.fillText("0"+(i+1)+"    +    "+subtitle,48,484);
  c.textAlign="right";c.fillText("SERIES   /   19"+date,984,484);
  c.strokeStyle=cream;c.lineWidth=4;c.strokeRect(19,19,986,474);
}

// One texture and draw for all three original screen prints.
export function prints(root:T.Group) {
  const showing=series.map(()=>false);
  function paint(c:C,i:number) {
    c.save();
    c.translate(0,i*512);
    c.beginPath();c.rect(0,0,1024,512);c.clip();
    if(showing[i])dataCard(c,i);else print(c,i);
    c.restore();
  }
  const texture=canvasMap(1024,1536,c=>{
    series.forEach((_,i)=>paint(c,i));
  });
  const panels=archiveBays.map((x,j)=>{
    const face=new T.PlaneGeometry(5.523,2.762);
    const uv=face.getAttribute("uv");
    for(let i=0;i<4;i++)uv.setY(i,(2.002-j+.996*uv.getY(i))/3);
    return face.translate(x,2,4.474);
  });
  const mount=new T.Group();
  mount.name="Glasshouse / motor archive";
  mount.add(new T.Mesh(mergeGeometries(panels),new T.MeshBasicMaterial({map:texture})));
  root.add(mount);
  return (p:Pose):Encounter|undefined=>{
    if(Math.abs(p.height-floorY(villa,1))>.29)return;
    for(const [i,x] of archiveBays.entries()){
      const point=worldPoint(villa,x,4.474);
      if(Math.abs(p.x-point.x)>2.728 || p.z<point.z || p.z>point.z+4.493)continue;
      const e=exhibits[i];
      return {...point,name:"Motor archive / "+series[i].title,line:e.spec,
        action:showing[i] ? "Show print":"Torque curve",reply:"",use:()=>{
          showing[i]=!showing[i];
          paint(texture.image.getContext("2d")!,i);
          texture.needsUpdate=true;
          return showing[i] ? "Full throttle / Simulator engine data":"Series 19"+series[i].date+" / "+e.stamp;
        }};
    }
  };
}
