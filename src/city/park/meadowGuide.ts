import {Quaternion,Vector3} from "three";
import {flowerBench} from "../aviation/lavenderLayout";
import {apiary,trailZ} from "../aviation/meadowTrail";
import {trailBeds,trailGuide,trailhead} from "../orchardEntry";
import {seeded} from "../plan";
import type {City} from "../scenery";

// The reader faces +Z. The path through the pergola on their left
// runs in +X. Keep that relationship, even on the illustrated bends.
export function meadowChart(c:CanvasRenderingContext2D){
  const ink="#123a38",paper="#fff2cf",gold="#ffcc60",red="#bd4124";
  const random=seeded(26051),start=trailhead.x;
  const left=(x:number)=>1104-7.73*(x-start),up=(z:number)=>527-6.65*(z-trailhead.z);
  function box(x:number,y:number,w:number,h:number,fill:string){
    c.fillStyle=fill;c.fillRect(x,y,w,h);
  }
  function oval(x:number,y:number,w:number,h:number,fill:string){
    c.fillStyle=fill;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
  }
  function shape(fill:string,...points:number[][]){
    c.fillStyle=fill;c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    c.closePath();c.fill();
  }
  function label(s:string,x:number,y:number,size:number,fill:string,serif=false){
    c.font="bold "+size+"px "+(serif ? "Georgia, serif":"sans-serif");
    c.fillStyle=fill;c.fillText(s,x,y);
  }
  c.save();c.scale(.8,.8);
  c.beginPath();c.rect(0,0,1280,800);c.clip();
  box(0,0,1280,800,ink);
  box(25,137,1230,620,"#fae8b2");
  c.textAlign="left";label("Meadow Trail",41,100,91,paper,true);
  c.textAlign="right";label("O R C H A R D   W A L K",1227,84,36,gold);
  c.save();c.beginPath();c.rect(25,137,1230,636);c.clip();
  // Warm sky, layered ridge silhouettes and the two field margins.
  oval(882,195,47,47,"#f5a535");
  for(let layer=0;layer<3;layer++){
    const hills=[[0,721]];
    for(let x=0;x<1340;x+=48)
      hills.push([x,227+layer*58-56*Math.sin(x*.014+layer*1.63)-random()*45]);
    shape(["#a6b6a1","#6f9b88","#467b64"][layer],...hills,[1340,721]);
  }
  shape("#c7cc78",[0,293],[362,268],[828,369],[1234,310],[1280,800],[0,800]);
  shape("#a2bf64",[0,434],[328,403],[947,533],[1280,458],[1280,800],[0,800]);
  for(let j=0;j<12;j++){
    const y=259+24*j;
    shape(j%2 ? "#86689b":"#9d78af",[0,y+28],[386,y-18],[422,y+2],[0,y+47]);
  }
  for(let j=0;j<370;j++){
    const x=25+1230*random(),y=285+456*random();
    oval(x,y,2.7+random()*3,3,x<399 ? "#ecceeb":j%3 ? paper:"#ffce42");
  }
  for(const [x,y,h] of [[710,323,79],[760,330,102],[680,335,52],[1167,396,137],[1109,397,95],[1206,410,93],
    [535,679,131],[492,674,89],[470,657,54],[1218,651,93],[1185,661,62]]){
    box(x-4,y-h/2,8,h*.6,"#654627");
    for(let i=0;i<3;i++){
      const base=y-i*h*.19,w=(.26-i*.038)*h;
      shape(i%2 ? "#28614a":"#1b5248",[x-w,base],[x,base-h*.55],[x+w,base]);
    }
  }
  // A continuous pale gravel ribbon sampled from the ground survey.
  c.lineCap=c.lineJoin="round";c.beginPath();
  for(let x=start;x<=flowerBench.x;x+=.5)c.lineTo(left(x),up(trailZ(x)));
  c.strokeStyle=ink;c.lineWidth=33;c.stroke();
  c.strokeStyle=paper;c.lineWidth=21;c.stroke();
  c.setLineDash([1,19]);c.strokeStyle=red;c.lineWidth=8;c.stroke();c.setLineDash([]);
  const here=left(start),hive=left(apiary.x),hill=left(flowerBench.x);
  function stop(x:number,y:number){
    oval(x,y,28,28,ink);oval(x,y,21,21,paper);oval(x,y,13,13,red);
  }
  stop(here,up(trailhead.z));stop(hive,up(trailZ(apiary.x)));stop(hill,up(trailZ(flowerBench.x)));
  // A painted hive on the right hand verge as seen from the gate.
  const hx=hive-15;
  box(hx-42,298,84,122,ink);
  for(let i=0;i<3;i++){
    box(hx-35,304+i*36,70,30,i%2 ? paper:gold);
    box(hx-11,314+i*36,22,6,ink);
  }
  box(hx-54,285,108,18,ink);box(hx-49,278,98,9,paper);box(hx-47,418,94,10,ink);
  c.textAlign="center";
  function tag(s:string,x:number,y:number,w:number){
    box(x-w/2,y-55,w,73,ink);label(s,x,y,48,paper);
  }
  tag("Lavender Hill",228,218,382);
  tag("Apiary",hive,554,202);
  tag("You are here",1054,624,371);
  box(25,682,1230,118,ink);
  label("Lavender Hill   125 m",397,748,50,gold);
  label("Apiary   35 m",994,748,50,gold);
  for(const x of [59,737])shape(gold,[x+27,712],[x,732],[x+27,752],[x+27,738],[x+52,738],[x+52,726],[x+27,726]);
  c.restore();
  c.lineWidth=5;c.strokeStyle=gold;c.strokeRect(18,18,1244,764);
  c.restore();
}

// Capped cedar kiosk and two low masonry planters. The board's lower
// edge clears the flowers. The lip shields the strip above the map.
export function meadowFrame(city:City){
  const {x,z}=trailGuide,{box,part,solids,shade}=city;
  const cedar="#a76032",oak="#d69750",iron="#1c3836",edge="#5c341e";
  for(const {x:u,z:v,width,depth,side,soil} of trailBeds){
    const post=x+side*1.304;
    box("#c8ae84",post,.72,z,.343,.096,.377,true);
    for(const y of [.84,2.24,2.49]){
      box(iron,post,y,z,.224,.094,.271,true);
      for(const face of [-1,1]){
        box("#b28447",post,y,z+face*.14,.061,.061,.013,true);
        box("#f1bb5c",post,y,z+face*.152,.036,.035,.017,true);
      }
    }
    solids.add(post,z,.331,.364,2.55);
    box("#75624e",u,.217,v,width,.32,depth,true);
    box("#c0a17a",u,.391,v,width+.043,.097,depth+.044,true);
    box("#442d21",u,soil,v,width-.087,.039,depth-.089,true);
    for(const s of [-1,1])box("#947c5d",u+s*.23,.201,v-depth*.5-.005,.014,.27,.013,true);
    solids.add(u,v,width+.04,depth+.04,.46);
    // Recessed path lantern, with a little brass reveal under its hood.
    const a=u+.344*side;
    box(iron,a,.756,v,.107,.678,.118,true);
    box(iron,a,1.06,v,.222,.076,.224,true);
    part("light","#ffe5af",a,1.21,v,.159,.247,.157,true);
    for(const s of [-1,1])for(const t of [-1,1])
      box(iron,a+s*.087,1.219,v+t*.088,.024,.262,.025,true);
    box(iron,a,1.25,v,.192,.014,.193,true);
    box(oak,a,1.34,v,.246,.052,.252,true);
    box(iron,a,1.4,v,.347,.083,.363,true);
    box(iron,a,1.456,v,.146,.048,.158,true);
    solids.add(a,v,.29,.3,1.48);
    shade.pool(a,v-.35,5.2,false,.52);
  }
  box(edge,x,1.547,z,2.46,1.62,.17,true);
  city.view.solidBoard(x,1.547,z,2.46,1.62);
  for(const h of [.771,2.315])box(oak,x,h,z,2.61,.091,.229,true);
  box(cedar,x,2.406,z,3.048,.129,.254,true);
  for(const i of [-2,-1,0,1,2])box(edge,x+.633*i,2.491,z-.055,.098,.115,.642,true);
  // The standing seams run downhill, draining onto the grass at the
  // back. Fascia and flashing project clear of the map and timber posts.
  const pitch=.136,tilt=new Quaternion().setFromAxisAngle(new Vector3(1,0,0),pitch);
  const rise=Math.cos(pitch),back=Math.sin(pitch);
  function roof(color:string,u:number,t:number,width:number,h:number){
    part("box",color,x+u,2.67+rise*t,z-.055+back*t,width,h,.901,true,tilt);
  }
  box(cedar,x,2.585,z-.055,3.24,.119,.736,true);
  roof("#33605d",0,0,3.36,.082);
  for(let i=-4;i<=4;i++)roof("#497a70",.408*i,.053,.026,.03);
  box("#264a45",x,2.697,z-.509,3.37,.127,.027,true);
  box("#d9a05e",x,2.638,z-.513,3.387,.028,.034,true);
  box(iron,x,2.577,z+.397,3.366,.119,.032,true);
  box(iron,x,2.398,z-.228,2.42,.084,.208,true);
  part("light","#ffe0a3",x,2.348,z-.257,2.31,.024,.071,true);
  solids.add(x,z,2.46,.212,2.67);
  solids.add(x,z-.055,3.37,.939,2.81,2.518);
  shade.building(x,z,2.96,.359,2.64);
  shade.pool(x,z-.89,6.1,false,.68);
}
