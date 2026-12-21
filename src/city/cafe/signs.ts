import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { flagship, opening } from "./plan";

// Painted enamel, a chalk menu, and screen prints. Sizes are in metres.
export function signs(world:T.Group) {
  const plane=new T.PlaneGeometry();
  const cream="#fff2d1",gold="#ffbc61",green="#103632";
  function print(x:number,y:number,z:number,w:number,h:number,angle:number,width:number,height:number,
    paint:(c:CanvasRenderingContext2D)=>void) {
    const map=canvasMap(width,height,paint);
    map.anisotropy=4;
    const mesh=new T.Mesh(plane,new T.MeshBasicMaterial({map,toneMapped:false}));
    mesh.position.set(flagship.x+x,y,flagship.z+z);
    mesh.rotation.y=angle;
    mesh.scale.set(w,h,1);
    world.add(mesh);
  }
  function lettering(main:string,suffix:string) {
    return (c:CanvasRenderingContext2D)=>{
      c.fillStyle=green;
      c.fillRect(0,0,768,160);
      c.lineWidth=4;
      c.strokeStyle=gold;
      c.strokeRect(7,7,754,146);
      c.fillStyle=gold;
      c.beginPath(); c.ellipse(83,80,32,50,.51,0,Math.PI*2); c.fill();
      c.strokeStyle=green;
      c.lineWidth=7;
      c.beginPath(); c.moveTo(112,29); c.bezierCurveTo(57,54,114,103,52,128); c.stroke();
      c.fillStyle=cream;
      c.font="bold 69px Georgia, serif";
      c.fillText(main,158,82,566);
      c.fillStyle=gold;
      c.font="bold 34px sans-serif";
      c.fillText(suffix,160,128,560);
    };
  }
  const entrance=(opening.left+opening.right)/2;
  print(entrance,2.67,.414,2.3,.48,0,768,160,lettering("ALDER COFFEE","R O A S T E R Y   /   O P E N"));
  print(entrance,2.67,.16,2.3,.48,Math.PI,768,160,lettering("MARKET ST.","E X I T   /   S E E   Y O U   S O O N"));
  print(10,2.22,-8.807,4.07,1.64,0,1280,512,c=>{
    c.fillStyle="#102824"; c.fillRect(0,0,1280,512);
    c.strokeStyle="#c09d59"; c.lineWidth=3; c.strokeRect(15,15,1250,482);
    c.fillStyle=cream; c.font="italic 82px Georgia, serif";
    c.fillText("Alder Coffee",67,113);
    c.fillStyle=gold; c.font="bold 30px sans-serif";
    c.fillText("M A R K E T    /    R O A S T E R Y",738,91);
    c.fillRect(65,152,1150,3);
    const items=[
      ["01     AT THE BAR","Maple cortado","Double shot, steamed milk","& a dash of local maple."],
      ["02     WALK-UP WINDOW","House roast","Small batch filter coffee","with notes of toasted almond."],
    ];
    items.forEach(([head,drink,a,b],i)=>{
      const x=66+i*588;
      c.fillStyle=gold; c.font="bold 31px sans-serif"; c.fillText(head,x,223);
      c.fillStyle=cream; c.font="bold 61px Georgia, serif"; c.fillText(drink,x,309);
      c.font="38px sans-serif"; c.fillText(a,x,384); c.fillText(b,x,433);
    });
  });
  for(const [i,name] of ["HARBOR PIER","CROWN CENTER","PAWS PARK"].entries()) {
    print(-1.24+(i-1)*2.08,2.09,-8.918,1.28,1.66,0,384,498,c=>{
      c.fillStyle=cream; c.fillRect(0,0,384,498);
      c.fillStyle=["#6daaaa","#f19862","#c6b973"][i]; c.fillRect(12,12,360,415);
      c.fillStyle="#fff0b3"; c.beginPath(); c.arc(248,139,76,0,Math.PI*2); c.fill();
      for(let j=0;j<3;j++) {
        c.fillStyle=["#428689","#13626c",green][j];
        for(let k=0;k<9;k++) {
          const h=54+54*Math.sin(k*3.21+i*4+j)*.82+38*(2-j);
          const x=12+k*40;
          if(i===1) c.fillRect(x,427-h,40,h);
          else {
            c.beginPath();c.moveTo(x,427);
            c.lineTo(x+20,427-h);c.lineTo(x+40,427);c.fill();
          }
        }
      }
      if(!i) {
        c.fillStyle=cream; c.fillRect(142,115,23,216);
        c.fillRect(126,133,55,16);
        c.fillStyle="#af442b"; c.fillRect(142,165,23,29); c.fillRect(142,227,23,29);
      }
      c.textAlign="center"; c.fillStyle=green; c.font="bold 31px sans-serif"; c.fillText(name,192,473);
    });
  }
}
