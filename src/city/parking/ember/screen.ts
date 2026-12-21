import * as T from "three";
import {seeded} from "../../plan";
import {canvasMap} from "../../../aircraft/geometry";

// One continuous foil landscape across the folded panels behind the grill.
export function paintedScreen(root:T.Group){
  const rand=seeded(71204);
  const map=canvasMap(2048,768,c=>{
    const sky=c.createLinearGradient(0,0,0,768);
    ["#8c3c23","#ffb258","#ffe293","#d67b45"].forEach((color,i)=>sky.addColorStop(i/3,color));
    c.fillStyle=sky;c.fillRect(0,0,2048,768);
    c.fillStyle="#ffe5a0";
    c.beginPath();c.arc(1380,240,177,0,Math.PI*2);c.fill();
    for(let i=0;i<26;i++){
      const x=rand()*2048,y=rand()*510;
      c.fillStyle="#ffd98d66";
      for(let j=0;j<5;j++)c.fillRect(x+rand()*103-130,y+rand()*27,rand()*279,2+rand()*6);
    }
    // Snowfields follow the mountain ridges, with long streaks of exposed rock.
    c.beginPath();c.moveTo(110,560);
    for(let x=110;x<1400;x+=4)c.lineTo(x,111+Math.abs(736-x)*.72+Math.sin(x*.04)*8+rand()*6);
    c.lineTo(1400,600);c.fillStyle="#5b4650";c.fill();
    c.beginPath();c.moveTo(460,318);c.lineTo(735,102);c.lineTo(993,303);
    for(let x=993;x>=460;x-=10)c.lineTo(x,216+Math.abs(x-735)*.39+42*Math.sin(x*.039)+rand()*39);
    c.fillStyle="#ffe9bc";c.fill();
    for(let i=0;i<4;i++){
      const ink=["#aa5442","#733b3c","#373342","#1c2130"][i];
      c.beginPath();c.moveTo(0,768);
      for(let x=0;x<2052;x+=3)c.lineTo(x,427+72*i+42*Math.cos(x*.008+i)+41*Math.sin(x*.014+i)+rand()*18);
      c.lineTo(2048,768);c.fillStyle=ink;c.fill();
    }
    const dark="#151e24";
    for(let i=0;i<12;i++){
      const x=1029+i*28,y=165-81*Math.sin(i*.31)+rand()*21,w=8+rand()*18;
      c.beginPath();c.moveTo(x-w,y-9);c.lineTo(x,y+2);c.lineTo(x+w,y-7);c.lineTo(x,y-3);c.fillStyle=dark;c.fill();
    }
    function pine(x:number,y:number,len:number,a:number,depth:number){
      const u=x+len*Math.sin(a),v=y-len*Math.cos(a);
      c.lineCap="round";c.strokeStyle=dark;c.lineWidth=depth*depth*1.15+2;
      c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
      if(depth)for(const d of [-1,1])pine(u,v,len*(.64+rand()*.27),a+d*(.35+rand()*.62),depth-1);
      else for(let j=0;j<54;j++){
        c.fillStyle=j%4 ? dark:"#342d2b";c.beginPath();
        c.ellipse(u+(rand()-.5)*117,v-rand()*37,rand()*24+8,rand()*12+3,rand()*.41-.2,0,Math.PI*2);c.fill();
      }
    }
    pine(1995,779,254,-.46,4);
    pine(3,810,245,.57,4);
    for(let i=0;i<9200;i++){
      c.fillStyle=i%2 ? "#fff3a641":"#3e15262b";
      c.fillRect(rand()*2048,rand()*768,rand()*4,rand()*3);
    }
    for(let x=0;x<2048;x+=256){
      c.fillStyle="#49231893";c.fillRect(x,0,3,768);
      c.fillStyle="#ffe3895e";c.fillRect(x+3,0,3,768);
    }
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(8.64,3.24),new T.MeshBasicMaterial({map}));
  mesh.rotation.y=-Math.PI/2;
  mesh.position.set(14.676,2.482,0);
  mesh.name="Ember / Painted sunset";
  root.add(mesh);
}
