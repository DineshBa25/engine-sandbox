import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import type { City } from "../scenery";
import { coffee, gate, pitch } from "./shootout";

const steel="#203444", silver="#a0b6bc", white="#ffffec", red="#df4739", navy="#164a60";
const {x,z,half,y}=pitch;

function banner(w:number,h:number,title:string,color:string) {
  const width=1024,height=Math.round(width*h/w);
  const map=canvasMap(width,height,c=>{
    c.fillStyle=color;
    c.fillRect(0,0,width,height);
    c.fillStyle=white;
    c.fillRect(9,9,5,height-18);
    c.fillRect(width-14,9,5,height-18);
    c.textAlign="center";
    c.textBaseline="middle";
    c.font="900 "+height*.65+"px sans-serif";
    c.fillText(title,width/2,height*.55,width-82);
  });
  const plane=new T.PlaneGeometry(w,h);
  const face=new T.MeshBasicMaterial({map,toneMapped:false});
  return (city:City,cx:number,cy:number,cz:number,reverse=false)=>{
    const board=new T.Mesh(plane,face);
    board.position.set(cx,cy,cz);
    if(reverse)board.rotation.y=Math.PI;
    city.world.add(board);
  };
}

function* buildField({part,box,world,floodlight}:City) {
  const turf=canvasMap(2048,1024,c=>{
    c.scale(20,20);
    c.translate(51.2,25.6);
    c.fillStyle="#32804a";
    c.fillRect(-52,-26,104,52);
    for(let i=-6;i<7;i++) {
      c.fillStyle=i%2 ? "#6ab653":"#5ba24e";
      c.fillRect(8*i-4,-24.4,8,48.8);
    }
    c.strokeStyle=c.fillStyle="#fffee4";
    c.lineWidth=.14;
    c.strokeRect(-half,-23,2*half,46);
    c.fillRect(-.07,-23,.14,46);
    function arc(cx:number,cz:number,r:number,start=0,end=Math.PI*2) {
      c.beginPath();
      c.arc(cx,cz,r,start,end);
      c.stroke();
    }
    arc(0,0,9.15);
    arc(0,0,.13);
    for(const d of [-1,1]) {
      c.save();
      c.scale(d,1);
      c.strokeRect(half-16.5,-20.16,16.5,40.32);
      c.strokeRect(half-5.5,-9.16,5.5,18.32);
      arc(pitch.spot,0,.13);
      const a=Math.acos(5.5/9.15);
      arc(pitch.spot,0,9.15,Math.PI-a,Math.PI+a);
      arc(half,23,1,Math.PI,Math.PI*1.5);
      arc(half,-23,1,Math.PI*.5,Math.PI);
      c.restore();
    }
  });
  const grass=new T.Mesh(new T.PlaneGeometry(102.4,51.2),new T.MeshLambertMaterial({map:turf}));
  floodlight(grass.material,.78);
  grass.rotation.x=-Math.PI/2;
  grass.position.set(x,y,z);
  grass.receiveShadow=true;
  world.add(grass);
  yield;
  const mesh=canvasMap(512,512,c=>{
    c.strokeStyle="#ffffffca";
    c.lineWidth=3;
    for(let i=0;i<=512;i+=32) {
      c.strokeRect(i,0,32,512);
      c.strokeRect(0,i,512,32);
    }
  });
  const net=new T.MeshBasicMaterial({map:mesh,transparent:true,depthWrite:false,side:T.DoubleSide});
  function panel(cx:number,cy:number,cz:number,w:number,h:number,angle:number,roof=false) {
    const plane=new T.PlaneGeometry(w,h);
    const uv=plane.getAttribute("uv");
    for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*w/2.44,uv.getY(i)*h/2.44);
    const wall=new T.Mesh(plane,net);
    wall.position.set(cx,cy,cz);
    wall.rotation.set(roof ? Math.PI/2:0,angle,0,"YXZ");
    world.add(wall);
  }
  mesh.wrapS=mesh.wrapT=T.RepeatWrapping;
  for(const side of [-1,1]) {
    const gx=x+half*side;
    for(const s of [-1,1]) {
      const post=z+s*3.66;
      part("column",white,gx,y+1.25,post,.122,2.5,.122,true);
      part("column",silver,gx+side*1.64,y+1.22,post,.047,2.44,.047,true);
      box(white,gx+.82*side,y+2.44,post,1.64,.05,.05,true);
      panel(gx+side*.82,y+1.22,post,1.64,2.44,0);
      part("column",white,gx,y+.78,z+s*23,.043,1.56,.043,true);
      box("#fbb637",gx+side*.23,y+1.41,z+s*23,.46,.32,.024,true);
    }
    box(white,gx,y+2.5,z,.12,.12,7.44,true);
    panel(gx+side*1.64,y+1.22,z,7.32,2.44,Math.PI/2);
    panel(gx+side*.82,y+2.44,z,7.32,1.64,Math.PI/2,true);
  }
}

export function* buildStadium(city:City) {
  const {box,part,beam,solids,shade}=city;
  yield* buildField(city);
  yield;
  // Both stands repeat the same four designs. Keep the textured planes
  // local to this city so a new visit never borrows a disposed map.
  const signs:ReturnType<typeof banner>[]=[];
  for(const label of ["ALDER  /  FC","ALDER COFFEE","PORT ALDER","SALT & FIN"]) {
    signs.push(banner(11.2,1.23,label,signs.length%2 ? navy:red));
    yield;
  }
  for(const dx of [-35,0,35]) shade.pool(x+dx,z,42,true,.63);
  for(const s of [-1,1]) {
    // Leave the inside sightlines open. The outer concourse is at street level.
    const front=z+s*25,back=z+s*33;
    box(navy,x,3.7,back,116,7.4,.45);
    solids.add(x,z+s*29,116,8.6,7.4);
    shade.building(x,z+s*29,116,8,9);
    for(let row=0;row<9;row++) {
      const h=1.04+row*.7;
      box("#506574",x,h/2,z+s*(25.57+row*.86),115,h,.89);
      for(let i=-4;i<=4;i++) {
        box((s*i<0 ? "#bd403b":"#167680"),x+i*12.6,h+.21,z+s*(25.57+row*.86),11.36,.41,.54,true);
        if(i<4){
          const u=x+i*12.6+6.26;
          // Four risers per row, with the first flight through the hoardings.
          for(let j=0;j<4;j++){
            const y=h+.13-j*.175;
            box(silver,u,y-.108,z+s*(25.57+row*.86-j*.215),1.15,.216,.216,true);
          }
          if(!row)box(silver,u,.351,z+s*24.71,1.15,.238,.216,true);
        }
      }
    }
    yield;
    for(let i=-4;i<=4;i++) {
      box(steel,x+i*12.6,.86,front,11.36,1.59,.25);
      box(i%2 ? navy:red,x+i*12.6,1,front-s*.1,11.36,1.25,.11,true);
      signs[(i+4)%signs.length](city,x+i*12.6,1,front-s*.165,s>0);
    }
    box(steel,x,11.4,z+s*30,118,.34,10);
    box("#d3dce0",x,11.66,z+s*30,118,.24,10);
    box(red,x,11.35,z+s*25,118,.73,.12);
    for(let i=-5;i<=5;i++) {
      const u=x+i*11.48;
      if(i>-5) box(steel,u-5.74,6,back+s*.35,.39,12,.39);
      beam(silver,[u,8.1,back+s*.35],[u,11.25,z+s*25.4],.18);
      box(steel,u,11.14,z+s*30,.19,.23,10);
      box("#459099",u,5.3,back+s*.24,10.93,1.88,.05,true);
      box("#be4a39",u,2.1,back+s*.24,10.93,3.9,.05,true);
      box(steel,u,1.69,back+s*.29,4.1,3,.06,true);
      for(let j=-2;j<=2;j++) box(silver,u+j*.89,1.58,back+s*.34,.045,2.9,.05,true);
      part("light","#ffdeb0",u,3.6,back+s*.29,3.7,.16,.12,true);
    }
    const end=x+58*s;
    box(navy,end,.97,z,.47,1.94,66);
    solids.add(end,z,.5,66,1.94);
    for(const a of [-1,1]) {
      const l=x+a*57;
      part("column",steel,l,12,back,.53,24,.53);
      solids.add(l,back,.53,.53,25.5);
      box(steel,l,23,back,8.8,3.72,.46);
      for(let i=-5;i<=5;i++) for(let j=-2;j<=2;j++)
        part("light",j%2 ? "#fff4cb":"#ffecca",l+i*.768,23+j*.68,back-s*.25,.633,.55,.13,true);
      box(steel,end,5.6,z+a*7.3,.64,11.2,.64);
    }
    box(steel,end,8.2,z,.72,6.2,18.5);
    solids.add(end,z,.78,18.5,11.3);
    box(red,end,11.44,z,.81,.3,18.5);
    yield;
  }
  const {x:gx,z:gz}=gate;
  solids.add(gx,gz-1.14,8.9,.95,1.4);
  box(steel,gx,3.64,gz-1.38,9.2,.22,2.82);
  box(red,gx,4.03,gz-.02,9.21,1.21,.16);
  banner(9,1.15,"ALDER  FC    /    GATE  04",red)(city,gx,4.03,gz+.07);
  yield;
  for(const dir of [-1,1]) {
    box(steel,gx+dir*4.37,1.86,gz-.36,.25,3.64,.25);
    solids.add(gx+dir*4.37,gz-.36,.25,.25,4.38);
    for(let j=1;j<=3;j++) {
      box(silver,gx+dir*(j+.37),.73,gz-.79,.14,1.2,1.57,true);
      box(red,gx+dir*(j+.37),1.36,gz-.79,.17,.07,1.58,true);
    }
  }
  // Striped sunshade, serving counter and takeaway cups.
  const {x:k,z:b}=coffee;
  box(steel,k,1.35,b-.1,4.4,2.59,.22);
  box("#167561",k,.58,b+1.31,4.4,.96,.62);
  box(white,k,1.11,b+1.31,4.58,.09,.79,true);
  for(let i=-5;i<=5;i++) box(i%2 ? white:"#268a6d",k+i*.4,2.67,b+.88,.4,.09,2.13,true);
  for(let i=-2;i<=2;i++) part("column",white,k+i*.22,1.25,b+1.45,.105,.2,.112,true);
  for(const a of [-1,1]) box(steel,k+a*2.13,1.46,b+1.22,.09,2.45,.09,true);
  banner(4.58,.78,"ALDER COFFEE","#1c6550")(city,k,2.68,b+1.964);
  solids.add(k,b-.1,4.4,.22,2.64);
  solids.add(k,b+1.31,4.58,.79,2.74);
}
