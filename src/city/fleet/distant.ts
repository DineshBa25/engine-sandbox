import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { StreetModel, TrafficModel } from "./specs";
import { streetCatalogue } from "./street/designs";

// Metre-scale silhouettes for distant traffic. Preserve the axle locations,
// roofline and spare even when the car is too small to resolve the grille.
type Section = [x:number,hood:number,roof:number,width:number];
const shapes:Record<TrafficModel,Section[]>={
  estate:streetCatalogue.estate.sections,
  classic:streetCatalogue.classic.sections,
  camper:streetCatalogue.camper.sections,
  electric:streetCatalogue.electric.sections,
  express:streetCatalogue.express.sections,
  carrera:[[-2.249,.496,.496,.709],[-1.884,.708,.708,.862],[-1.223,.814,.814,.883],
    [-.774,.818,.818,.848],[-.156,.852,1.236,.856],[.254,.879,1.296,.858],
    [.714,.909,1.244,.877],[1.305,.923,1.073,.904],[1.855,.899,.899,.892],[2.249,.812,.812,.778]],
  runner:[[-2.43,1.024,1.024,.775],[-2.238,1.161,1.161,.917],[-1.164,1.226,1.226,.952],
    [-.528,1.225,1.791,.932],[.227,1.242,1.829,.928],[1.362,1.254,1.811,.949],
    [2.186,1.276,1.774,.91],[2.394,1.262,1.262,.876],[2.43,1.182,1.182,.829]],
  integra:[[-2.365,.61,.61,.757],[-1.944,.809,.809,.901],[-.754,.926,.926,.899],[-.087,.962,1.382,.894],
    [.332,.977,1.418,.892],[.841,.992,1.382,.891],[1.62,1.023,1.15,.901],[1.994,1.059,1.059,.892],
    [2.359,.954,.954,.791]],
  sierra:[[-2.883,1.16,1.16,.909],[-2.663,1.219,1.219,.982],[-1.37,1.268,1.268,.968],
    [-.84,1.268,1.914,.967],[.211,1.268,1.939,.967],[.872,1.268,1.91,.967],[.967,1.268,1.268,.966],
    [.997,1.288,1.288,.978],[2.924,1.288,1.288,.982],[3.139,1.218,1.218,.968]],
  pickup:[[-2.943,1.225,1.225,.91],[-2.635,1.345,1.345,.98],[-1.378,1.369,1.369,.97],
    [-.648,1.365,1.923,.97],[.181,1.37,1.961,.98],[.925,1.381,1.939,.97],[1.015,1.381,1.381,.97],
    [1.044,1.43,1.43,.98],[2.809,1.43,1.43,.97],[2.943,1.36,1.36,.94]],
  mini:[[-1.929,.66,.66,.645],[-1.57,.826,.826,.825],[-.85,.886,.886,.845],[-.45,.855,1.39,.838],
    [.345,.858,1.414,.84],[1.555,.895,1.375,.846],[1.824,.903,.903,.758],[1.929,.744,.744,.656]],
  camry:[[-2.43,.69,.69,.76],[-2.05,.79,.79,.923],[-1.02,.91,.91,.92],[-.31,.93,1.397,.938],
    [.42,.94,1.445,.934],[.94,.949,1.392,.924],[1.704,.968,.968,.93],[2.43,.845,.845,.806]],
  bronco:[[-2.3,1.11,1.11,.8],[-2.15,1.2,1.2,.89],[-.91,1.18,1.18,.89],[-.56,1.18,1.87,.89],
    [1.96,1.18,1.87,.89],[2.07,1.18,1.18,.826]],
  mustang:[[-2.395,.73,.73,.752],[-1.953,.838,.838,.92],[-.88,.927,.927,.94],[-.159,.925,1.324,.935],
    [.484,.933,1.38,.943],[.754,.94,1.35,.946],[1.862,.977,.977,.95],[2.381,.968,.968,.83]],
  prius:[[-2.27,.64,.64,.735],[-1.91,.764,.764,.839],[-1.18,.875,.875,.874],[-.24,.88,1.394,.862],
    [.25,.903,1.475,.86],[.94,.957,1.395,.878],[2.07,1.056,1.056,.814],[2.27,1.021,1.021,.745]],
  sienna:[[-2.587,.875,.875,.79],[-2.085,.982,.982,.968],[-1.255,1.065,1.065,.983],[-.31,1.05,1.67,.974],
    [.39,1.061,1.739,.975],[1.44,1.105,1.733,.997],[2.09,1.122,1.688,.963],[2.49,1.124,1.124,.914],
    [2.587,1.045,1.045,.826]],
  miata:[[-1.958,.63,.63,.665],[-1.37,.795,.795,.856],[-.61,.817,.817,.838],[-.1,.799,1.202,.825],
    [-.055,.796,.796,.824],[.475,.815,.815,.841],[.875,.872,.872,.857],
    [1.25,.899,.899,.864],[1.7,.87,.87,.784],[1.958,.788,.788,.657]],
};
const seal=new T.Color("#15181b"), rim=new T.Color("#787b83"), glass=new T.Color("#263849");
const white=new T.Color("#e0f8ff"), ruby=new T.Color("#e2191d");
function combine(parts:T.BufferGeometry[]) {
  return mergeGeometries(parts.map(g=>{
    g.deleteAttribute("uv");
    return g.index ? g.toNonIndexed():g;
  }));
}

export function silhouette(kind:TrafficModel,car:T.Object3D) {
  const truck=kind==="bronco";
  const pickup=kind==="pickup" || kind==="sierra";
  const design=streetCatalogue[kind as StreetModel];
  const sections=shapes[kind].slice();
  const paint:number[]=[];
  const trim:T.BufferGeometry[]=[];
  const floor=design?.floor??(truck ? .4:pickup || kind==="runner" ? .32:.187);
  function fixed(g:T.BufferGeometry,color:T.Color) {
    const attr=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3);
    for(let i=0;i<attr.count;i++) attr.setXYZ(i,color.r,color.g,color.b);
    g.setAttribute("color",attr);
    trim.push(g);
  }
  type P=[number,number,number];
  function quad(a:P,b:P,c:P,d:P,color?:T.Color) {
    if(!color) return void paint.push(...a,...b,...c,...a,...c,...d);
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute([...a,...b,...c,...a,...c,...d],3));
    g.computeVertexNormals();
    fixed(g,color);
  }
  // Sample the same axle and pillar boundaries as the close-up model. Without
  // these sections the body becomes a solid slab hiding the wheels at 74 m.
  if(design) {
    const insert=(x:number)=>{
      const i=sections.findIndex(p=>p[0]>x);
      if(i<1 || Math.abs(sections[i-1][0]-x)<.0001) return;
      const a=sections[i-1],b=sections[i],f=(x-a[0])/(b[0]-a[0]);
      const at=(j:number)=>a[j]+(b[j]-a[j])*f;
      sections.splice(i,0,[x,at(1),at(2),at(3)]);
    };
    for(const post of design.posts) {insert(post-.05);insert(post+.05);}
    for(const x of [design.front,design.front+design.base]) {
      for(const t of [-1.12,-.78,0,.78,1.12]) insert(x+t*design.radius);
    }
  }
  const ivory=new T.Color(0xe7dfd0);
  const slices=sections.map(([x,y,h,w]):P[]=>{
    const u=w-(design && y<h ? design.inset:(h-y)*.226);
    let foot=floor;
    if(design) {
      const d=Math.min(Math.abs(x-design.front),Math.abs(x-design.front-design.base));
      if(d<design.radius*1.12) foot=Math.min(y,design.radius+Math.sqrt(Math.max(0,(design.radius*1.08)**2-d*d)));
    }
    return [[x,foot,-w],[x,y,-w],[x,h,-u],[x,h,u],[x,y,w],[x,foot,w]];
  });
  for (let i=1;i<slices.length;i++) {
    const a=slices[i-1], b=slices[i];
    const raisedA=a[1][1]!==a[2][1], raisedB=b[1][1]!==b[2][1];
    const canopy=raisedA || raisedB;
    for(let j=0;j<5;j++) {
      if (!canopy && (j===1 || j===3)) continue;
      const window=j===1 || j===3 || j===2 && raisedA!==raisedB;
      if(kind==="miata" && i===4 && j===2) continue;
      if(pickup && j===2 && i===8) {
        // Recess the liner below the bed rails so the truck reads from above.
        const front=a[2][0]+.07,rear=b[2][0]-.07,y=a[2][1]-.54;
        const base:P[]=[[front,y,-.82],[front,y,.82],[rear,y,.82],[rear,y,-.82]];
        const lip=[a[2],a[3],b[3],b[2]];
        quad(base[0],base[1],base[2],base[3],seal);
        for(let k=0;k<4;k++) {
          const l=(k+1)%4;
          quad(lip[k],lip[l],base[l],base[k],seal);
        }
        continue;
      }
      const x=(a[0][0]+b[0][0])/2;
      const blackRoof=(kind==="mini" || kind==="electric") && canopy && j===2;
      const cargo=kind==="express" && x>=-1.267;
      const pillar=window && j!==2 && (design?.posts.some(p=>Math.abs(x-p)<.05) ||
        kind==="classic" && x>.88 || kind==="camper" && x>1.48);
      const trimColor=kind==="camper" ? ivory:seal;
      quad(a[j],a[j+1],b[j+1],b[j],cargo ? seal:pillar ? trimColor:window ? glass:blackRoof ? seal:undefined);
    }
    quad(a[0],b[0],b[5],a[5],seal);
  }
  for(const i of [0,sections.length-1]) {
    const [x,y,,w]=sections[i];
    const slice=slices[i];
    quad(slice[0],slice[5],slice[4],slice[1]);
    const high=kind==="camper" ? .667:kind==="express" ? .764:y-.141;
    const lampWidth=kind==="estate" ? .485:kind==="camper" ? .169:.343;
    const offset=kind==="express" && i ? .706:w-lampWidth*.46;
    for(const s of [-1,1]) {
      const at=i ? x+.029:x-.029;
      const h=kind==="camper" || kind==="express" ? .208:.113;
      const z=s*offset;
      quad([at,high-h/2,z-lampWidth/2],[at,high+h/2,z-lampWidth/2],
        [at,high+h/2,z+lampWidth/2],[at,high-h/2,z+lampWidth/2],i ? ruby:white);
    }
    if(!i || !design) fixed(new T.BoxGeometry(.049,(y-floor)*.43,1.21).translate(x,floor+(y-floor)*.41,0),seal);
  }
  for(const pivot of car.children) {
    if (pivot.name!=="wheel") continue;
    const {x,y,z}=pivot.position;
    const side=Math.sign(z);
    const half=design ? design.tread/2:.1225;
    fixed(new T.CylinderGeometry(y,y,2*half,10).rotateX(Math.PI/2).translate(x,y,z+side*.031),seal);
    fixed(new T.CircleGeometry(y*.62,8).translate(x,y,z+side*(half+.036)),rim);
  }
  if(truck) fixed(new T.CylinderGeometry(.411,.411,.32,10).rotateZ(Math.PI/2).translate(2.25,1.075,0),seal);
  if(kind==="express") {
    fixed(new T.BoxGeometry(4.16,2.22,2.16).translate(.9,1.99,0),ivory);
    fixed(new T.BoxGeometry(4.1,.47,2.17).translate(.9,1.39,0),new T.Color(0x19475e));
    for(const s of [-1,1]) quad([-2.58,2.19,s*.83],[-1.32,2.97,s*.95],[-1.32,2.19,s*.95],[-2.58,2.17,s*.83],ivory);
    quad([-2.58,2.19,-.83],[-1.32,2.97,-.95],[-1.32,2.97,.95],[-2.58,2.19,.83],ivory);
  }
  if(kind==="camper") fixed(new T.BoxGeometry(3.04,.15,1.52).translate(.47,1.98,0),ivory);
  if(kind==="classic") for(const side of [-1,1]) {
    for(let i=1;i<sections.length;i++) {
      const [x,l,h]=sections[i-1],[u,k,r]=sections[i];
      if(h!==l || k!==r) continue;
      quad([x,l+.006,side*.04],[x,l+.006,side*.314],[u,k+.006,side*.314],[u,k+.006,side*.04],ivory);
    }
  }
  if(kind==="runner") fixed(new T.BoxGeometry(1.78,.146,1.27).translate(.953,1.883,0),seal);
  if(kind==="miata") {
    fixed(new T.BoxGeometry(1,.12,1.46).translate(.36,.77,0),seal);
    for(const side of [-1,1]) fixed(new T.BoxGeometry(.22,.39,.36).translate(.58,.926,side*.34),seal);
  }
  const shell=new T.BufferGeometry();
  shell.setAttribute("position",new T.Float32BufferAttribute(paint,3));
  shell.computeVertexNormals();
  return {shell, trim:combine(trim)};
}
