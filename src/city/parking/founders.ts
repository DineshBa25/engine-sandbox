import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import type {City} from "../scenery";
import {rise,apron,near,far,run,founders,worldPoint} from "./sites";
import {ivory,charcoal,gold,type Kit} from "./kit";

const red="#bd2331",cherry="#811f29",clay="#b65237",cream="#ebd4ac",bronze="#a76d40";

// A knitted supporters' scarf folded into angled fins, built in the same
// batches as the deck rails. Leave the roof terrace sightline unobstructed.
export function scarf({b,lit,level}:Pick<Kit,"b"|"lit"|"level">,side:number,distant=false){
  for(let i=0;i<10;i++){
    const x=-apron+i*6;
    const z=side<0 ? near:far;
    for(let j=0;j<4;j++){
      const u=x+.81+j*1.46,phase=i*4+j;
      const edge=Math.cos(phase*.38+level*.46)*1.86+level;
      const band=Math.abs(edge-5);
      const tone=band<.63 ? cream:band>2.04 ? (j%2 ? cherry:red):clay;
      const fin=distant ? new T.PlaneGeometry(1.172,4.24):new T.BoxGeometry(1.172,4.24,.132);
      b.add(fin.rotateY(side*(.617+.282*Math.sin(.37*phase+level*.73))),tone,[u,2.231,z+side*.67]);
    }
    if(i%2===0)lit.box("#ffbe81",[x,2.224,z+side*.393],.105,4.146,.089);
  }
  const u=side<0 ? -apron:run+apron;
  for(let i=0;i<6;i++){
    const v=near+i*9;
    for(let s=0;s<9;s++){
      const w=v+.5+s;
      const index=s+9*i;
      const tone=(index+2*level)%18;
      const col=tone<2 ? cream:tone<6 ? red:tone<8 ? cherry:tone<11 ? bronze:charcoal;
      const fin=distant ? new T.PlaneGeometry(.779,4.246).rotateY(Math.PI/2):new T.BoxGeometry(.169,4.246,.779);
      b.add(fin.rotateY(side*.52),col,[u+side*.604,2.223,w]);
    }
    lit.box("#ffc783",[u+side*.389,2.264,v],.082,4.226,.095);
  }
}

function badge(c:CanvasRenderingContext2D){
  const shield=(x:number,y:number,w:number,h:number,color:string)=>{
    c.beginPath();c.moveTo(x-w/2,y);
    c.lineTo(x+w/2,y);c.lineTo(x+w/2,y+.53*h);
    c.quadraticCurveTo(x+w*.5,y+.81*h,x,y+h);
    c.quadraticCurveTo(x-w*.5,y+.81*h,x-w*.5,y+.53*h);
    c.closePath();c.fillStyle=color;c.fill();
  };
  c.fillStyle="#11222a";c.fillRect(0,0,512,1024);
  for(let i=-2;i<6;i++){
    c.beginPath();c.moveTo(0,160+i*196);c.lineTo(512,i*196);c.lineTo(512,i*196+83);
    c.lineTo(0,243+i*196);c.fillStyle="#172f39";c.fill();
  }
  c.textAlign="center";c.fillStyle="#ffe2ae";c.font="900 56px sans-serif";c.fillText("PORT ALDER",256,111);
  c.font="bold 32px monospace";c.fillText("S T A D I U M",256,162);
  shield(256,231,380,462,"#ffde99");shield(256,245,353,428,"#24262c");
  shield(256,257,324,398,"#b91c2b");
  c.save();c.clip();
  for(let i=0;i<5;i++){
    c.fillStyle="#751528";c.fillRect(100+i*70,380,33,350);
  }
  c.fillStyle="#fff6dc";c.font="900 86px sans-serif";c.fillText("ALDER",256,347,292);
  c.fillRect(94,367,324,12);
  c.beginPath();c.arc(256,482,78,0,Math.PI*2);c.fill();c.fillStyle="#172a33";
  for(let j=0;j<6;j++){
    c.save();c.translate(256,482);c.rotate((j%5)*Math.PI*.4);
    if(j<5){c.fillRect(-3,-76,6,64);c.translate(0,-78);}
    c.beginPath();for(let k=0;k<5;k++)c.lineTo(Math.sin(k*Math.PI*.4)*32,-Math.cos(k*Math.PI*.4)*32);
    c.closePath();c.fill();c.restore();
  }
  c.font="bold 48px sans-serif";c.fillStyle="#fff4d6";c.fillText("F C",256,616);c.restore();
  c.fillStyle="#ffd591";c.fillRect(60,746,392,5);
  c.font="900 80px sans-serif";c.fillStyle="#fff6de";c.fillText("PARK",256,855);
  c.font="700 42px monospace";c.fillText("VIEW   /   L9",256,934);
}

export function fieldHouse({b,lit,sign,root}:Kit,city:City){
  const top=founders.levels*rise;
  const panel=-18.089;
  const material=new T.MeshBasicMaterial({map:canvasMap(512,1024,badge)});
  for(const v of [-12.12,28.12]){
    const p=worldPoint(founders,panel-.148,v);
    city.solids.add(p.x,p.z,9.95,1.01,top,-.12);
    b.box(charcoal,[panel,top*.5,v],.706,top,8.88);
    const crest=new T.Mesh(new T.PlaneGeometry(8.728,17.456),material);
    crest.position.set(panel-.369,top*.61,v);crest.rotation.y=-Math.PI/2;
    crest.name="Founders / club crest";
    root.add(crest);
    for(const d of [-1,1]){
      b.box(red,[panel-.261,top*.5,v+d*4.687],.652,top+.174,.573);
      lit.box("#ff9146",[panel-.606,top*.5,v+d*4.687],.081,top+.181,.097);
    }
    for(let j=1;j<=8;j++) {
      const y=j*rise;
      if(y>16 && y<34)continue;
      b.box(bronze,[panel-.417,y,v],.237,.18,8.64);
      lit.box("#ffc087",[panel-.544,y,v],.023,.072,8.213);
    }
    sign(panel-.369,2.311,v,7.216,1.492,-Math.PI/2,"ALDER    /    FC","FOUNDERS FIELD");
    sign(panel-.369,6.885,v,7.613,2.147,-Math.PI/2,"L9   /   FIELD VIEW","LIFT    +    PAY STATIONS");
  }
  const centre=8;
  b.box(charcoal,[-18.314,23.5,centre],1.458,10.693,29.763);
  b.box(gold,[-19.088,23.5,centre],.23,10.246,29.043);
  b.box(charcoal,[-19.227,23.5,centre],.166,9.961,28.72);
  for(const d of [-1,1]){
    b.box(red,[-18.182,23.5+d*5.346,centre],2.743,.416,30.462);
    lit.box("#ff905b",[-19.583,23.5+d*5.346,centre],.091,.176,30.09);
  }
  for(let i=0;i<3;i++){
    const v=-1.8+9.8*i;
    sign(-19.25,30.235,v,9.712,2.399,-Math.PI/2,["FOUNDERS","FIELD","PARKING"][i]);
    b.box(charcoal,[-18.605,30.201,v],1.224,2.677,9.793);
  }
  // Light gantries at each front corner, supported above the spectator level.
  for(const v of [-15,31]){
    for(const s of [-1,1]){
      b.box(charcoal,[-17.504,top+1.76,v+s*1.732],.317,5.54,.321);
      b.span(charcoal,[-17.504,top+.13,v+s*1.732],[-17.504,top+3.49,v-s*1.732],.159);
    }
    b.box(charcoal,[-17.681,top+4.716,v],.4,2.41,6.66);
    for(let i=-3;i<=3;i++)for(const d of [-1,1])
      lit.box(ivory,[-17.914,top+4.716+d*.522,v+i*.916],.167,.849,.723);
  }
  // Street and viewing-floor screens use the very same live material as
  // the stadium boards; the renderer only uploads a score change once.
  b.box(charcoal,[13,top+5.829,34.33],8.349,2.69,.396);
  for(const d of [-1,1]){
    b.box(charcoal,[13+d*1.46,top+4.764,34.33],.214,2.56,.201);
    lit.box("#ffba75",[13,top+5.829+d*1.358,34.33],8.36,.091,.412);
  }
}

export function relay(root:T.Group,material:T.Material){
  function screen(name:string,width:number,x:number,y:number,z:number,angle:number){
    const board=new T.Mesh(new T.PlaneGeometry(width,width*.3125),material);
    board.name=name;
    board.rotation.y=angle;
    board.position.set(x,y,z);
    root.add(board);
  }
  screen("Founders / marquee",28,-19.333,23.5,8,-Math.PI/2);
  screen("Founders / roof scores",7.94,13,founders.levels*rise+5.829,34.12,Math.PI);
}
