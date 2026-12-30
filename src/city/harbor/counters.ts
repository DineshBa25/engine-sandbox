import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { menu } from "../coffee";
import { pier, type Point } from "../plan";
import type { City } from "../scenery";
import { interval, wheel } from "./ride";

type Service="coffee"|"fish"|"wheel";
const cream="#fff1cc",brass="#dea552",steel="#bdc7c7",ink="#182931";
const boards={
  coffee:{base:"#103d39",accent:"#f6ba71",left:["HOUSE ROAST",menu.bay.name,"Dark cocoa & sea salt"],right:["BREW BAR","Pour over","Ground to order"]},
  fish:{base:"#10364a",accent:"#ffc277",left:["FROM THE POT","Cod chowder","Potato & smoked salt"],right:["OFF THE GRILL","Fish tacos","Slaw, lime & crema"]},
  wheel:{base:"#22314c",accent:"#ffc87d",left:["ALDER EYE","One circuit",Math.floor(wheel.period/60)+" min "+wheel.period%60+" sec"],
    right:["BOARDING","Red rails  →","Cabins every "+interval+" sec"]},
};

function paint(c:CanvasRenderingContext2D,service:Service) {
  const {base,accent,left,right}=boards[service];
  c.fillStyle=base;c.fillRect(0,0,1024,256);
  c.lineWidth=2;c.strokeStyle=accent;c.strokeRect(12,12,1000,232);
  c.fillStyle=accent;
  for(const x of [24,1000])for(const y of [24,232]){
    c.beginPath();c.arc(x,y,4,0,Math.PI*2);c.fill();
  }
  c.textAlign="center";
  for(const [x,lines] of [[233,left],[791,right]] as const){
    c.fillStyle=accent;c.font="bold 26px sans-serif";c.fillText(lines[0],x,62,346);
    c.fillRect(x-148,78,296,2);
    c.fillStyle=cream;c.font="bold 53px Georgia,serif";c.fillText(lines[1],x,138,363);
    c.font="29px sans-serif";c.fillText(lines[2],x,185,367);
  }
  // Put the crest above the attendant's head. Both sides remain readable
  // looking straight at the counter from the pedestrian interaction point.
  c.translate(512,78);
  c.strokeStyle=accent;c.lineWidth=4;
  c.beginPath();c.arc(0,0,48,0,Math.PI*2);c.stroke();
  c.lineCap="round";
  if(service==="fish"){
    c.beginPath();c.moveTo(-17,0);c.lineTo(-32,-13);c.lineTo(-32,13);c.closePath();c.fill();
    c.beginPath();c.ellipse(6,0,25,14,0,0,Math.PI*2);c.fill();
    c.fillStyle=base;c.beginPath();c.arc(20,-3,3,0,Math.PI*2);c.fill();
  }else if(service==="coffee"){
    c.beginPath();c.arc(19,4,9,0,2*Math.PI);c.stroke();
    c.beginPath();c.arc(-2,-2,20,0,Math.PI);c.fill();
    c.fillRect(-26,21,48,3);
    for(const x of [-12,-2,8]){
      c.beginPath();c.moveTo(x,-11);c.bezierCurveTo(x+6,-16,x-6,-19,x,-26);c.stroke();
    }
  }else{
    for(let i=0;i<8;i++){
      c.rotate(Math.PI/4);
      c.fillRect(-1,0,2,32);c.fillRect(-5,29,10,8);
    }
    c.beginPath();c.arc(0,0,7,0,Math.PI*2);c.fill();
  }
}

function equipment(city:City,at:Point,service:Service) {
  // All offsets above the existing worktop. Keep the centre of the
  // serving window and the deck in front of it clear.
  const top=pier.deck+1.02;
  const block=(color:string,x:number,y:number,z:number,w:number,h:number,d:number)=>
    city.box(color,at.x+x,top+y,at.z+z,w,h,d,true);
  const round=(color:string,x:number,y:number,z:number,d:number,h:number)=>
    city.part("column",color,at.x+x,top+y,at.z+z,d,h,d,true);
  const trim=service==="fish" ? "#aa4230":service==="coffee" ? "#267063":"#385278";
  for(const side of [-1,1]){
    block(brass,side*2.96,.98,-.145,.038,1.55,.076);
    block(ink,side*1.58,1.96,.81,1.35,.08,.24);
    city.part("light","#fff3cc",at.x+side*1.58,top+1.91,at.z+.81,1.27,.025,.19,true);
  }
  city.shade.pool(at.x,at.z+.81,7.2,false,.82);
  block(brass,0,.21,-.13,5.96,.053,.10);
  block(brass,0,1.755,-.13,5.96,.053,.10);
  block(trim,0,-.135,1.251,6.23,.085,.026);
  // Register and customer display.
  block(ink,.98,.025,.88,.35,.05,.27);
  block(steel,.98,.11,.84,.08,.14,.06);
  block(ink,.98,.236,.84,.33,.205,.058);
  block("#467d80",.98,.236,.873,.292,.165,.012);
  if(service==="fish"){
    // Two 16-inch countertop kettles. Each lid has a rim, raised
    // handle and a ladle.
    for(const x of [-1.93,-1.39]){
      round(ink,x,.046,.84,.27,.092);
      round("#293239",x,.214,.84,.397,.285);
      round(steel,x,.359,.84,.406,.035);
      round("#909c9c",x,.379,.84,.32,.018);
      round(ink,x,.4,.84,.073,.025);
      block(steel,x,.17,1.04,.118,.09,.023);
      round(ink,x,.175,1.055,.045,.044);
      block(steel,x+.137,.467,.79,.023,.19,.021);
      block(ink,x+.137,.573,.79,.04,.097,.035);
    }
    for(const x of [1.67,1.94,2.21]){
      round(cream,x,.09,.82,.174,.18);
      for(let i=0;i<5;i++)round("#fff9e6",x,.116+i*.022,.82,.198,.013);
    }
    for(const [i,color] of ["#c43b1a","#f5af37","#73924f"].entries()){
      const x=-2.62+i*.112;
      round(color,x,.103,.91,.091,.206);
      round(cream,x,.222,.91,.083,.032);
      round(cream,x,.261,.91,.02,.046);
    }
  }else if(service==="coffee"){
    // Two-group machine, 28 x 23 x 20.5 inches. Group heads and
    // handles project over the drain tray, clear of the cups.
    block(ink,-1.65,.04,.79,.712,.08,.584);
    block(steel,-1.65,.269,.63,.708,.40,.258);
    block(trim,-1.65,.42,.79,.712,.18,.584);
    block(steel,-1.65,.503,.79,.735,.036,.601);
    for(const x of [-1.81,-1.49]){
      round(steel,x,.304,.936,.137,.064);
      block(ink,x,.292,1.042,.036,.033,.22);
      for(const dx of [-.045,0,.045])block(cream,x+dx,.425,1.086,.023,.024,.012);
      round(cream,x,.136,.936,.094,.112);
    }
    round(ink,-2.28,.036,.76,.274,.072);
    round(steel,-2.28,.202,.76,.173,.324);
    round("#654435",-2.28,.46,.76,.24,.19);
    round(ink,-2.28,.559,.76,.255,.023);
    for(const [i,x] of [1.48,1.65,1.82,2.12,2.29].entries()){
      const h=i<3 ? .268:.192;
      round(cream,x,h/2,.91,.103,h);
      round(menu.bay.sleeve,x,.071,.91,.108,.056);
      for(let j=0;j<5;j++)round("#fff9ed",x,h-.015*j,.91,.112,.008);
    }
  }else{
    // Brass grilles stop short of the open ticket window.
    for(const side of [-1,1]){
      block(trim,side*2.13,.395,1.12,1.62,.05,.079);
      for(let i=0;i<8;i++)round(brass,side*(1.38+i*.214),.19,1.12,.028,.38);
      block(trim,side*2.13,.1,.77,1.44,.20,.4);
    }
    block(ink,-1,.13,.85,.36,.26,.378);
    block(steel,-1,.19,1.05,.26,.052,.035);
    block(cream,-1,.188,1.139,.129,.008,.15);
    block(trim,-1,.194,1.172,.123,.005,.024);
  }
}

export function pierCounters(city:City,stands:Record<Service,Point>) {
  // One texture and one mesh for all three back walls. Stop just
  // inside the edge of each band to leave space for mip filtering.
  const services:Service[]=["coffee","fish","wheel"];
  const map=canvasMap(1024,768,c=>{
    services.forEach((service,i)=>{
      c.save();c.translate(0,i*256);paint(c,service);c.restore();
    });
  });
  const vertices:number[]=[],indices:number[]=[],uv:number[]=[];
  services.forEach((service,i)=>{
    const at=stands[service],base=vertices.length/3;
    equipment(city,at,service);
    for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]]){
      vertices.push(at.x+(a-.5)*5.88,pier.deck+2+(b-.5)*1.49,at.z-.153);
      uv.push((2+a*1020)/1024,1-(256*i+254-b*252)/768);
    }
    indices.push(base,base+1,base+2,base+2,base+1,base+3);
  });
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  const panels=new T.Mesh(geometry,new T.MeshBasicMaterial({map}));
  panels.name="Harbor Pier counter boards";
  city.world.add(panels);
}
