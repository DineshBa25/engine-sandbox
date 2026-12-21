import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import type {Interior} from "../hotels/kit";
import type {Encounter} from "../sidewalks";
import {charcoal} from "../parking/kit";
import {conferenceSeat,point,studios,subjects,type Tower} from "./plan";

type Paper=CanvasRenderingContext2D;

const briefs=[
  [
    ["Harbor quarter","A new city block at the water's edge.","CLAY MODEL"],
    ["The skyline","Low terraces frame the landmark tower.","STREET ELEVATION"],
    ["A public spine","Follow the amber walks to the square.","GROUND PLAN"],
  ],[
    ["Cormorant","A coastal vessel for the survey crew.","STUDY MODEL"],
    ["At sea","The stern crane lowers a sampler.","STARBOARD VIEW"],
    ["On station","Three labs sit aft of the bridge.","DECK PLAN"],
  ],[
    ["Winter garden","An arrangement in ten pieces.","STUDIO EDITION"],
    ["Slip and gold","Four gilt bands follow the shoulder.","VESSEL PROFILES"],
    ["Petal spiral","Vary the height around a single stem.","SETTING OUT"],
  ],[
    ["Swift","A twin jet for short regional routes.","WIND TUNNEL MODEL"],
    ["A low profile","The wing sits below the flight deck.","SIDE ELEVATION"],
    ["Across the wing","Swept tips turn up at the trailing edge.","PLAN VIEW"],
  ],
];

const paper="#ffe6bc",ink="#0c2636",mint="#86cdca",ochre="#ffb664";
function drawing(c:Paper,style:number,top:boolean){
  function path(d:string,fill?:string,stroke=paper){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p);}
    c.strokeStyle=stroke;
    c.stroke(p);
  }
  const box=(x:number,y:number,w:number,h:number,fill=ink)=>{
    c.fillStyle=fill;c.fillRect(x,y,w,h);
    c.strokeStyle=paper;c.strokeRect(x,y,w,h);
  };
  const dot=(x:number,y:number,r:number,fill:string)=>{
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
    c.strokeStyle=paper;c.stroke();
  };
  c.lineWidth=2;
  if(style===0){
    if(top){
      for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
        if(!i && !j)continue;
        const h=(i-j)%2 ? 26:42;
        box(79*i-31,61*j-h/2,62,h,i*j ? ink:"#467072");
      }
      path("M-224 -31H-43L0 0L43 31H224M0 -169V169",undefined,ochre);
      dot(0,0,25,ochre);
    }else{
      for(let j=-4;j<=4;j++){
        const h=[248,147,123,73,105][Math.abs(j)]+(j>0 ? 19:0);
        box(j*48-20,113-h,40,h,j ? ink:"#467072");
        for(let i=1;i<h/15;i++)box(j*48-19,112-i*15,38,1);
      }
      path("M-243 114H243M0 -135V-171",undefined,ochre);
    }
  }else if(style===1){
    if(top){
      path("M-205 -57Q30 -111 210 0Q30 111 -205 57Z",ink);
      for(let i=0;i<3;i++)box(-153+i*58,-44,46,88,"#88482b");
      box(53,-43,62,86,"#396567");box(117,-33,12,66);
      dot(-177,0,12,ochre);dot(155,0,9,paper);
    }else{
      path("M-218 25H201L231 1L194 60L141 88H-186Z",ink);
      path("M-199 66H184L142 88H-186Z","#af5639");
      box(10,-48,147,73);box(21,-84,121,36,"#437581");
      for(let i=0;i<6;i++)box(25+19*i,-77,12,19);
      path("M80 -84V-165M30 -124H130M-41 25V-113M-41 -100H-172V-11",undefined,ochre);
      for(let i=-8;i<=8;i++)dot(i*22,44,4,ochre);
      path("M-233 67H237",undefined,mint);
    }
  }else if(style===2){
    if(top){
      for(let i=0;i<10;i++){
        const a=i*2.399,r=i===0 ? 0:i%2 ? 145:97;
        const x=Math.sin(a)*r,y=Math.cos(a)*r;
        dot(x,y,i===0 ? 47:31,i%2 ? "#397b7a":"#ae593e");
        dot(x,y,i===0 ? 24:13,ink);
      }
    }else{
      for(let i=-1;i<=1;i++){
        c.save();c.translate(145*i,139);c.scale(.95,i ? .66:1);
        path("M-44 0Q-88 -73 -56 -141Q-14 -220 -32 -265H32Q14 -220 56 -141Q88 -73 44 0Z",i ? "#964a3d":"#18545a");
        for(let j=0;j<4;j++)path("M-65 "+(-85-9*j)+"h130",undefined,ochre);
        c.restore();
      }
    }
  }else if(top){
    for(let j=0;j<2;j++){
      c.scale(1,-1);
      path("M68 0L-18 158L-54 161L-5 0M-118 0L-163 66L-196 66L-165 0Z","#456d76");
      box(-24,61,67,27,"#a65932");
    }
    path("M-215 0Q-14 -47 150 -23Q253 0 150 23Q-14 47 -215 0Z",ink);
    path("M68 -19L132 -13L151 0L132 13L68 19Z","#356e7c");
    path("M-215 0H209",undefined,ochre);
  }else{
    path("M-215 -10L-236 -101H-204L-134 -13L58 -25Q160 -26 212 15Q136 83 -215 -10Z","#335663");
    path("M47 -23Q95 -68 139 -14L52 -15Z",ink);
    path("M-162 7L39 20L-61 31Z",paper);
    box(-25,32,82,31,"#ac5230");
    path("M-230 -76H-190M45 34V63",undefined,ochre);
    for(let i=-5;i<6;i++)dot(i*18,1,4,ink);
  }
}

function paint(c:Paper,style:number,page:number){
  const [title,copy,detail]=briefs[style][page];
  c.fillStyle=ink;c.fillRect(0,0,1248,576);
  c.strokeStyle="#bee0ff13";c.lineWidth=1;
  for(let i=0;i<39;i++)for(let j=0;j<18;j++)c.strokeRect(i*32,j*32,32,32);
  c.fillStyle=ochre;c.font="bold 29px sans-serif";c.fillText(studios[style].toUpperCase(),58,83);
  c.font="italic 85px Georgia,serif";c.fillStyle=paper;c.fillText(title,50,246,606);
  c.font="31px sans-serif";c.fillText(copy,58,322,630);
  c.fillStyle=mint;c.font="bold 24px sans-serif";
  c.fillText("0"+(page+1)+"   /   03      "+detail,58,513);
  c.save();c.translate(935,282);
  drawing(c,style,page===2);
  c.restore();
  c.fillStyle=ochre;
  for(let i=0;i<=24;i++)c.fillRect(701+i*19,509,i%6 ? 1:3,i%6 ? 7:17);
  c.fillRect(701,508,459,2);
}

export function presentations({b,room}:Interior,style:number){
  // Repaint the existing texture only on a page change. All four screens
  // show the same project, so there's no render target or per-frame upload.
  const map=canvasMap(1248,576,c=>paint(c,style,0));
  const board=new T.MeshBasicMaterial({map});
  const plane=new T.PlaneGeometry(5.511,2.553);
  for(const x of [-10.556,10.556])for(const d of [-1,1]){
    const v=14.5+d*.243;
    b.box(charcoal,[x,2.837,v],5.716,2.788,.186);
    const panel=new T.Mesh(plane,board);
    panel.position.set(x,2.827,v+.101*d);
    panel.rotation.y=d===1 ? 0:Math.PI;
    panel.name="Project / "+subjects[style];
    room.add(panel);
  }
  let shown=0;
  function show(page:number){
    if(page===shown)return;
    shown=page;
    paint(map.image.getContext("2d")!,style,page);
    map.needsUpdate=true;
  }
  const pages=new Map<Tower,number>();
  function seat(o:Tower,x:number,z:number):Encounter|undefined{
    const a=conferenceSeat;
    if(Math.abs(x-a.x)>3.01 || Math.abs(z-a.z) > 1.945 || z<a.z)return;
    const stool=point(o,a.x,a.z),name=studios[style];
    const service=()=>({
      line:briefs[style][shown][0],action:shown===2 ? "Restart slides":"Next slide",
      use:()=>{
        const n=(shown+1)%briefs[style].length;
        pages.set(o,n);
        show(n);
        return briefs[style][n][1];
      },
    });
    return {...stool,name,line:subjects[style]+" / Boardroom",action:"Join review",reply:"",
      place:{stool,name,heading:-o.side*Math.PI/2,pitch:.117,service,cup:{...point(o,a.x-.344,a.z-.783),y:o.floor+.99}}};
  }
  return {seat,open:(o:Tower)=>show(pages.get(o)??0)};
}
