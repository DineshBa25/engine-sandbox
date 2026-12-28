import {runner,soundPrints} from "./galleryFinish";
import {vestibule} from "./vestibule";
import * as T from "three";
import {galleries,hallEdge,arrivalsLevel,type Gallery} from "../../aircraft/widebody/galleries";
import {model} from "../harbor/model";
import {surface,type Batch} from "./bayPavement";
import {luminous,windows} from "./boardingBridge";
import {sign} from "./concourse";

const shell="#dbe1df",ink="#183043",steel="#778e99",brass="#efb84c",blue="#126974";
const timber="#b97f4d",cream="#fff3d4",water="#326275";
const half=1.48;
// Adjacent straight sections share a boundary. Omit the concealed end
// caps where they meet instead of stacking two faces on the same plane.
function openEnds(l:number,h:number,w:number,axis:"x"|"z"="z"){
  const geo=new T.BoxGeometry(l,h,w);
  const normals=geo.attributes.normal;
  const index=geo.index!.array;
  return geo.setIndex(new T.BufferAttribute(index.filter(j=>
    (axis==="x" ? normals.getX(j):normals.getZ(j))===0),1));
}
type Parts={root:T.Group;carpet:ReturnType<typeof runner>;b:Batch;glass:Batch;lit:Batch};

// The passenger layer uses the docked bridge end positions. Build hollow
// passages with an open side at each turn instead of looking through the
// solid sleeves that represent the moving bridges during a flight.
function walkway({root,b,glass,lit,carpet}:Parts,g:Gallery){
  const {corner,turn,door,upper}=g;
  const y=g.floor(corner.z)-arrivalsLevel;
  const trim=upper ? brass:"#5be0c9",accent=upper ? "#94562e":blue;
  const x=corner.x,z=corner.z,level=upper ? "Upper deck":"Main deck";
  const a=door.z-.11,edge=z+half;
  function passage(across:boolean,start:number,end:number){
    const length=end-start,mid=(start+end)*.5;
    function beam(batch:Batch,color:string,along:number,off:number,h:number,l:number,d:number,w:number){
      if(across)batch.box(color,[along,y+h,z+off],l,d,w);
      else batch.box(color,[x+off,y+h,along],w,d,l);
    }
    for(const [color,height,thickness] of [[water,-.112,.224],[shell,2.59,.24]] as const){
      if(across)b.addOwned(openEnds(length,thickness,half*2,"x"),color,[mid,y+height,z]);
      else b.addOwned(openEnds(half*2,thickness,length),color,[x,y+height,mid]);
    }
    carpet.panel(across,across ? z:x,start,end,y+.002);
    const count=Math.ceil(length/1.82),pitch=length/count;
    for(const s of [-1,1]){
      beam(b,accent,mid,1.411*s,.235,length,.47,.136);
      beam(b,steel,mid,1.41*s,2.36,length,.216,.128);
      beam(glass,"#93cfe4",mid,1.421*s,1.36,length,1.78,.019);
      beam(b,ink,mid,1.275*s,.92,length,.067,.067);
      beam(b,trim,mid,1.166*s,.006,length,.006,.037);
      beam(lit,cream,mid,.86*s,2.453,length,.032,.084);
      for(let i=0;i<count;i++){
        const t=start+i*pitch+.076;
        beam(b,shell,t,1.398*s,1.36,.084,1.89,.168);
        beam(b,steel,t,1.32*s,.892,.075,.044,.115);
        if(i%2===0)beam(b,trim,t+.31,1.403*s,1.15,.28,.043,.032);
      }
    }
  }
  passage(false,edge,a);
  passage(true,x+half,turn.x-half);
  // Two turning bays. The airway-side corner has an opaque wind wall
  // for the wayfinding board. The arrivals side opens into the atrium.
  for(const [cx,s] of [[x,-1],[turn.x,1]]){
    b.box(ink,[cx,y-.112,z],2*half,.224,2*half);
    b.box(shell,[cx,y+2.59,z],2*half,.24,2*half);
    b.box(accent,[cx+s*1.415,y+1.23,z],.13,2.48,2.95);
    b.box(ink,[cx,y+1.23,z-1.407],2.695,2.46,.14);
    for(let j=-7;j<=7;j++)b.box(timber,[cx+.179*j,y+1.21,z-1.309],.094,2.42,.058);
    lit.box(cream,[cx,y+2.45,z],1.56,.047,.13);
  }
  sign(root,[x,y+1.796,z-1.262],2.43,.739,"Arrivals   →","GANNET BAY    /    B3",0);
  sign(root,[x-1.33,y+1.714,z],2.32,.68,"←   "+level,"B3   /   ALDER AIR",Math.PI/2);
  sign(root,[turn.x+1.33,y+1.72,z],2.41,.75,"Arrivals   →","Baggage claim    /    Exit");
  sign(root,[turn.x,y+1.77,z-1.264],2.43,.72,"←   Gate B3",level,0);
  // Compression seal and striped threshold plate.
  for(let i=0;i<5;i++){
    const u=a-.08-i*.118;
    for(const s of [-1,1])b.box(i%2 ? steel:ink,[x+s*1.22,y+1.21,u],.315,2.457,.098);
    b.box(ink,[x,y+2.312,u],2.117,.302,.094);
  }
  vestibule(root,b,lit,g);
  b.box(brass,[x,y+.009,a-.68],2.21,.014,.166);
  for(let i=-7;i<=7;i++)b.box(ink,[x+i*.139,y+.018,a-.68],.067,.005,.158);
  sign(root,[x,y+2.24,a-.631],2.07,.32,"B3    /    "+level,"",Math.PI);
}

function slope({b,glass,lit,carpet}:Parts,g:Gallery){
  const {joints,turn:{x}}=g;
  // Sweep each strip from the exact end of the preceding plane. Shearing
  // keeps joints vertical, including the small level rest landings.
  for(let i=1;i<joints.length;i++){
    const z=joints[i-1],to=joints[i],h=g.floor(z)-arrivalsLevel,dh=g.floor(to)-arrivalsLevel-h;
    const run=to-z;
    function strip(batch:Batch,paint:string,u:number,v:number,width:number,height:number){
      const geo=openEnds(width,height,run);
      const pos=geo.attributes.position;
      for(let j=0;j<pos.count;j++)pos.setY(j,pos.getY(j)+(pos.getZ(j)>0 ? dh:0));
      geo.computeVertexNormals();
      batch.addOwned(geo,paint,[x+u,h+v,z+run*.5]);
    }
    strip(b,i%2===0 ? water:ink,0,-.079,2*half,.158);
    if(i%2===0)carpet.panel(false,x,z,to,h+.002,h+dh+.002);
    for(const s of [-1,1]){
      strip(b,steel,s*1.425,.072,.105,.144);
      strip(glass,"#72bbcb",s*1.413,.655,.014,1.022);
      strip(b,ink,s*1.413,1.177,.078,.052);
      strip(b,timber,s*1.282,.912,.054,.062);
      strip(lit,"#ffdf9b",s*1.339,.114,.068,.024);
      strip(b,g.upper ? brass:"#61ddcc",s*1.145,.008,.047,.009);
      const n=Math.ceil(run/1.85);
      for(let j=0;j<n;j++){
        const t=(j+.5)/n;
        b.box(steel,[x+s*1.412,h+t*dh+.624,z+t*run],.062,1.087,.065);
        b.box(steel,[x+s*1.34,h+t*dh+.887,z+t*run],.127,.03,.052);
      }
    }
    if(i%2===0 && h>.56)b.box(steel,[x,h*.5-.137,z],1.66,h,.58);
  }
}

function atrium({root,b,glass,lit}:Parts){
  const a=-105,z=(a+hallEdge)*.5,length=hallEdge-a;
  // Shell on the far side of the doors, with actual apertures to each
  // glass bridge and no shared face on the B2 floor.
  b.addOwned(openEnds(23,2.99,length),"#748a90",[341.5,-1.73,z]);
  b.addOwned(openEnds(23,.69,length),shell,[341.5,12.6,z]);
  b.box(blue,[341.5,6,a+.071],22.988,12.47,.11);
  b.box("#2e414b",[352.82,5.9,z],.34,12.21,length-.15);
  b.box(ink,[330.18,.47,z],.28,1.421,length-.052);
  b.box(blue,[330.14,10.86,z],.25,2.8,length-.046);
  function pane(y:number,z:number,height:number,width:number){
    glass.addOwned(openEnds(.027,height,width),"#8cc7de",[330,y,z]);
  }
  let last=a;
  for(const g of [galleries[1],galleries[0]]){
    const {z:c}=g.corner;
    const bottom=g.floor(c)-arrivalsLevel-.14,top=bottom+2.78;
    pane(5.32,(last+c-half)/2,8.28,c-half-last);
    pane((bottom+1.18)*.5,c,bottom-1.18,half*2);
    pane((9.46+top)*.5,c,9.46-top,half*2);
    last=c+half;
  }
  pane(5.32,(last+hallEdge)*.5,8.28,hallEdge-last);
  for(let i=0;i<11;i++){
    const station=-19-7.77*i;
    b.box(shell,[341.4,10.97,station],22.81,1.18,.36);
    b.box(steel,[341.43,9.41,station],22.69,.185,.23);
    for(let k=0;k<11;k++)b.span(steel,[330+k*2,9.42+(k%2)*1.37,station],
      [332+k*2,9.42+(1-k%2)*1.37,station],k%2 ? .104:.116);
    for(let k=0;k<10;k++){
      const h=station-k*.777;
      b.box(i%2 ? "#a07150":timber,[352.53,5.89,h],.28,12.21,.394);
    }
    if(i>=9)continue;
    b.box(shell,[330.26,4.76,station],.47,9.98,.31);
    b.box(steel,[330.16,4.65,station-3.885],.26,9.79,.144);
    for(const x of [337.5,347.5]){
      b.box(steel,[x,9.21,station-3.9],.31,.22,7.59);
      lit.box(cream,[x,9.083,station-3.9],.216,.036,7.39);
    }
    // A planted strip separates the ramps and breaks up the long sightline.
    b.box(ink,[342.5,.26,station-3.62],3.07,1,6.7);
    b.box("#564939",[342.5,.8,station-3.62],2.83,.14,6.49);
    for(let j=0;j<5;j++){
      const x=342.5+.72*Math.sin(i*3+j),v=station-.86-j*1.35;
      const scale=1+.22*Math.cos(i*1.3+j*7);
      if(j%3===0){
        b.span("#836045",[x,.86,v],[x+.24,3.77*scale,v],.145);
        for(let k=0;k<4;k++)b.addOwned(new T.IcosahedronGeometry(1,1).scale(1.07,1.36,.96),
          ["#42744f","#477d63","#608849","#769953"][k],[x+.58*Math.sin(k*2),scale*3.72+k*.24,v+.72*Math.cos(k*2)]);
      }
      b.addOwned(new T.IcosahedronGeometry(.88,1).scale(.83,scale,.97),"#547e57",[x,1.09,v]);
    }
  }
  for(const g of galleries){
    const x=g.turn.x;
    for(const station of [-78,-47,-25]){
      const h=g.floor(station)-arrivalsLevel+3.12;
      for(const s of [-1,1])b.box(steel,[x+1.24*s,(h+9.1)/2,station],.04,9.1-h,.04);
      b.box(ink,[x,h,station],3.2,.87,.12);
      sign(root,[x,h,station-.064],3.15,.839,"↑   Arrivals","Baggage claim    /    Taxi",Math.PI);
      sign(root,[x,h,station+.064],3.15,.839,"↑   Gate B3",g.upper ? "Upper deck":"Main deck",0);
    }
    // B3 has two openings through the original partition between B2 seat banks.
    b.addOwned(openEnds(2*half,9.36,.104,"x"),shell,[x,8.18,hallEdge]);
    b.addOwned(openEnds(2*half,1.04,.15,"x"),ink,[x,3.03,hallEdge]);
    sign(root,[x,3.03,hallEdge+.08],2.88,.97,"B3    /    Alder Air",g.upper ? "Upper deck":"Main deck",0);
    sign(root,[x,3.03,hallEdge-.08],2.88,.97,"←   Baggage claim","Exit    /    Pick-up",Math.PI);
  }
  let left=330;
  for(const right of [...galleries.map(g=>g.turn.x-half),398]){
    b.box("#adbdbf",[(left+right)/2,6.4,hallEdge],right-left,12.9,.122);
    left=right+2*half;
  }
  // The passenger can see B2 from the hall, but its bridge is parked.
  glass.box("#94cce2",[330.16,1.5,0],.035,3,2.71);
  for(const y of [1.1,1.24])b.box(blue,[330.18,y,0],.035,.06,2.68);
}

export function b3Arrivals(parent:T.Group){
  const root=new T.Group();
  root.name="B3 · Main and upper galleries";
  parent.add(root);
  const parts={root,carpet:runner(root),b:model(),glass:model(),lit:model()};
  for(const g of galleries){
    walkway(parts,g);
    slope(parts,g);
  }
  atrium(parts);
  parts.carpet.finish();
  soundPrints(root);
  const finish=surface(root,parts.b);
  finish.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace("#include <emissivemap_fragment>",
      "totalEmissiveRadiance+=.29*diffuseColor.rgb;");
  };
  windows(root,parts.glass);
  luminous(root,parts.lit);
  return root;
}
