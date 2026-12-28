import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import {seeded} from "../plan";

// One woven runner for both levels. Lay it along each sloping flight so
// the repeat and shadow at the edge stay continuous across the landings.
export function runner(root:T.Group){
  const positions:number[]=[],uv:number[]=[];
  function panel(across:boolean,c:number,a:number,b:number,y:number,h=y){
    const point=(s:number,t:number)=>{
      const d=t ? b:a,f=t ? h:y;
      positions.push(across ? d:c+s*1.19,f,across ? c-s*1.19:d);
      uv.push(.5+s*.5,d/2.38);
    };
    point(-1,0);point(-1,1);point(1,1);
    point(-1,0);point(1,1);point(1,0);
  }
  function finish(){
    const map=canvasMap(512,512,c=>{
      const rand=seeded(431);
      c.fillStyle="#325565";c.fillRect(0,0,512,512);
      for(let i=0;i<1700;i++){
        c.fillStyle=i%3 ? "#072e421e":"#d9efea13";
        c.fillRect(Math.floor(rand()*512),0,1+rand()*2,512);
      }
      // The two oblique threads meet the next tile at the same height.
      for(let k=-2;k<12;k++){
        for(const s of [-1,1]){
          c.beginPath();
          c.moveTo(256,k*64);c.lineTo(256+s*256,k*64+64);
          c.strokeStyle="#9ccabc2e";c.lineWidth=3;c.stroke();
        }
      }
      for(let i=0;i<12000;i++){
        c.fillStyle=i%2 ? "#a1c9c325":"#11263531";
        c.fillRect(rand()*511,rand()*512,1.9,.94);
      }
      const edge=c.createLinearGradient(0,0,512,0);
      edge.addColorStop(0,"#011426b8");edge.addColorStop(.15,"#02152200");
      edge.addColorStop(.85,"#02152200");edge.addColorStop(1,"#011426b8");
      c.fillStyle=edge;c.fillRect(0,0,512,512);
    });
    map.wrapT=T.RepeatWrapping;
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();
    const carpet=new T.Mesh(geo,new T.MeshStandardMaterial({map,roughness:.96,emissiveMap:map,emissive:"#91a0a1"}));
    carpet.receiveShadow=true;
    root.add(carpet);
  }
  return {panel,finish};
}

// A pair of backlit prints facing arriving and departing passengers.
// The headland, wheel and ferry are landmarks on the trip from the gate.
export function soundPrints(root:T.Group){
  const map=canvasMap(1536,448,c=>{
    const rand=seeded(580);
    const sky=c.createLinearGradient(0,0,0,335);
    sky.addColorStop(0,"#286079");sky.addColorStop(.58,"#f0b583");sky.addColorStop(1,"#f8d695");
    c.fillStyle=sky;c.fillRect(0,0,1536,448);
    c.fillStyle="#ffedb2";c.beginPath();c.arc(1120,210,105,0,Math.PI*2);c.fill();
    for(const [i,color] of ["#8b8587","#516c7b","#214a60"].entries()){
      c.beginPath();c.moveTo(0,367);
      for(let x=0;x<=1560;x+=16){
        c.lineTo(x,207+i*51+42*Math.sin(x*.006+i*2)+21*Math.cos(x*.023+i)+rand()*18);
      }
      c.lineTo(1560,373);c.closePath();c.fillStyle=color;c.fill();
    }
    c.fillStyle="#143449";
    for(let x=425;x<928;x+=18){
      const h=18+rand()*91;
      c.fillRect(x,339-h,15,20+h);
      for(let y=344-h;y<335;y+=8){
        if(rand()<.4)continue;
        c.fillStyle="#f7ca82";c.fillRect(x+3,y,8,3);c.fillStyle="#143449";
      }
    }
    c.strokeStyle="#fbce85";c.lineWidth=5;
    c.beginPath();c.arc(283,249,95,0,Math.PI*2);c.stroke();
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16,x=283+95*Math.cos(a),y=249+95*Math.sin(a);
      c.beginPath();c.moveTo(283,249);c.lineTo(x,y);c.lineWidth=1.34;c.stroke();
      c.fillRect(x-5,y-3,10,9);
    }
    c.fillStyle="#23576d";c.fillRect(0,342,1536,106);
    for(let i=0;i<425;i++){
      const x=rand()*1536;
      c.fillStyle=Math.abs(x-1100)<105*rand() ? "#ffc986":"#6797999a";
      c.fillRect(x,343+rand()*105,rand()*40,2+rand());
    }
    c.fillStyle="#fff1d3";c.fillRect(1232,347,205,28);c.fillRect(1262,331,142,19);
    c.fillStyle="#113046";c.fillRect(1214,373,239,15);
    for(let i=0;i<15;i++)c.fillRect(1241+i*13,355,9,10);
    c.fillStyle="#fff2d7";c.font="bold 54px sans-serif";c.fillText("G A N N E T   B A Y",510,112);
  });
  const art=new T.MeshBasicMaterial({map,toneMapped:false});
  for(const s of [-1,1]){
    const print=new T.Mesh(new T.PlaneGeometry(21.6,6.3),art);
    print.rotation.y=s<0 ? Math.PI:0;
    print.position.set(341.5,s<0 ? 7.21:8.66,s<0 ? -16.075:-104.85);
    root.add(print);
  }
}
