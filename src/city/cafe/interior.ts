import * as T from "three";
import { seeded } from "../plan";
import type { City } from "../scenery";
import { flagship, ledge, opening, room, stools, tables } from "./plan";
import { signs } from "./signs";
import { shopGlass } from "../weather/shopGlass";

const {x,z}=flagship;
const {left,right,front,back,ceiling,floor}=room;
const ink="#192827",tile="#1d695a",oak="#d89151",dark="#734530",gold="#e7aa51",cream="#ffe4bf";

function fittings(city:City) {
  const shape=(kind:Parameters<City["part"]>[0],color:string,u:number,h:number,v:number,w:number,y:number,d:number)=>
    city.part(kind,color,x+u,h,z+v,w,y,d,true);
  const box=(c:string,u:number,h:number,v:number,w:number,y:number,d:number)=>shape("box",c,u,h,v,w,y,d);
  const post=(c:string,u:number,h:number,v:number,w:number,y:number)=>shape("column",c,u,h,v,w,y,w);
  const solid=(u:number,v:number,w:number,d:number,h:number)=>city.solids.add(x+u,z+v,w,d,h);
  function pendant(u:number,v:number,y:number) {
    post(ink,u,(ceiling+y)/2,v,.021,ceiling-y);
    post(gold,u,y+.26,v,.079,.17);
    shape("pine",tile,u,y+.148,v,.64,.32,.64);
    post(gold,u,y-.016,v,.574,.031);
    shape("light","#ffefc2",u,y-.047,v,.258,.055,.258);
    city.shade.pool(x+u,z+v,4);
  }
  function plant(u:number,v:number) {
    post("#b7553d",u,.419,v,.5,.54);
    post("#d27854",u,.66,v,.56,.108);
    post(dark,u,.714,v,.48,.009);
    for(let j=0;j<9;j++) {
      const a=j*2.4,r=.07+j*.033;
      const y=.92+(9-j)*.061;
      shape("leaf",j%2 ? "#388258":"#79a24f",u+r*Math.sin(a),y,v+r*Math.cos(a),.31,(y-.72)*2,.32);
    }
    solid(u,v,.54,.54,1.8);
  }
  return {box,post,shape,solid,pendant,plant};
}
type Fittings=ReturnType<typeof fittings>;

function shell(city:City,{box,solid,shape}:Fittings,len:number,wid:number) {
  // Subtract the room from the original ground storey, not from the upper
  // floors. Keep the neighbouring windows and rear of the block solid.
  for(const [a,b] of [[-len/2,left],[right,len/2]]) {
    box("#273e4c",(a+b)/2,ceiling/2,(back-1)/2,b-a,ceiling,-1-back);
    box(dark,Math.abs(a)>Math.abs(b) ? a+.1:b-.1,ceiling/2,-.4,.2,ceiling,1.2);
    solid((a+b)/2,(back+.17)/2,b-a,.17-back,ceiling);
  }
  box("#824635",0,ceiling/2,(back-wid)/2,len,ceiling,wid+back);
  solid(0,(back-wid)/2,len,wid+back,ceiling);
  const width=right-left,depth=front-back,middle=(left+right)/2,center=(front+back)/2;
  box(dark,middle,.1,center,width,.08,depth);
  const rand=seeded(4903);
  for(let i=0;i<36;i++) {
    const v=back+(i+.5)*depth/36;
    let u=left;
    while(u<right) {
      const l=Math.min(u===left ? .6+rand()*3 : 3.66,right-u);
      box(["#b77749","#c38454","#bf7f51","#c98f5e"][Math.floor(rand()*4)],
        u+l/2,floor-.006,v,Math.max(.001,l-.008),.012,depth/36-.007);
      u+=l;
    }
  }
  box("#f9d9ab",middle,3.603,center,width,.1,depth);
  for(let u=left;u<right;u+=2.6) box(dark,u,3.46,center,.153,.23,depth);
  for(const u of [left+.025,right-.025]) {
    box(cream,u,1.8,center,.05,3.6,depth);
    box(tile,u, .65,center,.107,1.16,depth);
    box(oak,u,1.25,center,.145,.074,depth);
  }
  box("#f3b383",middle,1.8,back+.022,width,3.6,.061);
  const glass=shopGlass(new T.MeshPhysicalMaterial({color:"#9bdbdd",roughness:.18,transparent:true,
    depthWrite:false,opacity:.115,side:T.DoubleSide}),city.front);
  const panel=new T.PlaneGeometry();
  for(const [a,b] of [[left,opening.left],[opening.right,right]]) {
    const pane=new T.Mesh(panel,glass);
    pane.position.set(x+(a+b)/2,1.69,z+front);
    pane.scale.set(b-a,2.83,1);
    city.world.add(pane);
    solid((a+b)/2,front,b-a,.143,3.1);
    box(tile,(a+b)/2,.315,front,b-a,.4,.152);
    for(const h of [.53,2.61,3.065]) box(ink,(a+b)/2,h,front,b-a,.069,.174);
    const count=Math.ceil((b-a)/2.52);
    for(let i=0;i<=count;i++) box(ink,a+(b-a)*i/count,1.63,front,.095,3,.183);
  }
  box(tile,middle,3.29,front,width,.446,.172);
  const entry=(opening.left+opening.right)/2;
  box(tile,entry,2.772,front,2.36,.676,.221);
  box("#294c42",entry,.153,-.15,2,.01,1.38);
  for(const u of [opening.left,opening.right]) {
    box(tile,u,1.33,front,.185,2.42,.22);
    shape("light","#ffe7a8",u,1.33,.408,.026,2.35,.015);
  }
  city.shade.pool(x+entry,z,4);
}

function espressoBar({box,solid,post,shape,pendant}:Fittings) {
  const v=-5.37;
  solid(9.81,-7,9.98,4.15,3.09);
  box(tile,9.81,.63,v,9.9,1.05,.78);
  box(cream,9.81,1.19,v,10,.12,.9);
  box(gold,9.81,1.085,v,9.9,.043,.817);
  for(let i=0;i<65;i++) box("#39806b",4.96+i*.151,.67,v+.393,.077,.766,.048);
  box(tile,9.83,1.8,-8.921,10.18,3.6,.104);
  box(dark,9.8,.58,-8.52,9.97,.921,.81);
  box(cream,9.8,1.061,-8.52,10,.085,.85);
  box(oak,10,2.22,-8.842,4.22,1.79,.061);
  for(const u of [6.38,13.56]) {
    for(const y of [1.49,2.16,2.83]) {
      box(oak,u,y,-8.613,2.45,.07,.514);
      shape("light","#ffe499",u,y-.043,-8.531,2.28,.023,.041);
      for(let j=0;j<7;j++) {
        const a=u+(j-3)*.319;
        if(y===2.16) {
          post(j%2 ? "#c26a44":"#80402e",a,y+.232,-8.571,.227,.381);
          post(gold,a,y+.437,-8.571,.235,.037);
          box(cream,a,y+.248,-8.455,.13,.116,.019);
        } else {
          box([cream,"#c77e41","#409677"][j%3],a,y+.205,-8.57,.244,.334,.171);
          box(dark,a,y+.343,-8.57,.268,.04,.186);
          box(ink,a,y+.185,-8.48,.136,.099,.01);
        }
      }
    }
  }
  for(const u of [5.56,7.67,10,12.34,14.29]) pendant(u,v,2.743);
  // Lever machine, dual steam valves, grinder and cup warmer.
  box(ink,12,1.293,v,1.37,.079,.569);
  box("#b54228",12,1.604,v,1.36,.614,.541);
  box("#da552d",12,1.646,v+.281,1.27,.44,.032);
  box(gold,12,1.82,v+.296,1.31,.038,.037);
  box(ink,12,1.932,v,1.429,.066,.606);
  for(let i=0;i<6;i++) {
    const u=11.48+i*.213;
    post(i%2 ? cream:tile,u,2.033,v,.154,.136);
    post(ink,u,2.101,v,.109,.005);
    box(cream,u,1.649,v+.31,.064,.039,.024);
  }
  for(const s of [-1,1]) {
    post(ink,12+s*.723,1.608,v,.086,.452);
    post(gold,12+s*.723,1.818,v,.13,.086);
  }
  box(ink,13.34,1.491,v,.437,.47,.397);
  post("#754331",13.34,1.861,v,.355,.277);
  post(ink,13.34,2.014,v,.376,.04);
  for(let j=0;j<4;j++) {
    post(cream,7.94+j*.2,1.393,v,.14,.281);
    post(tile,7.94+j*.2,1.483,v,.146,.051);
  }
  // Open pastry case with two trays of buns under a brass canopy.
  for(const u of [5.11,7.33]) for(const d of [-.31,.31]) post(gold,u,1.602,v+d,.036,.701);
  box(dark,6.22,1.962,v,2.32,.06,.721);
  for(const h of [1.287,1.614]) {
    box(cream,6.22,h,v,2.32,.04,.69);
    for(let i=0;i<7;i++) for(const d of [-.147,.147]) {
      const u=5.31+i*.299;
      shape("leaf","#bd5c21",u,h+.1,v+d,.269,.164,.23);
      shape("leaf",h>1.5 ? "#ffe7bb":"#773318",u,h+.16,v+d,.2,.078,.184);
    }
  }
}

function seating({box,post,solid,pendant,plant}:Fittings) {
  function stool(u:number,v:number) {
    post(ink,u,.184,v,.48,.063);
    post(ink,u,.398,v,.093,.438);
    post(dark,u,.577,v,.503,.08);
    post("#db7d3b",u,.619,v,.502,.063);
  }
  for(const table of tables) {
    const u=table.x-x,v=table.z-z;
    pendant(u,v,2.23);
    post(ink,u,.194,v,.55,.093);
    post(ink,u,.583,v,.103,.737);
    post(oak,u,.947,v,1.24,.096);
    post(tile,u,1.073,v,.158,.17);
    for(const s of [-1,1]) {
      post("#709354",u+.044*s,1.202,v,.073,.165);
      stool(u+s*.906,v);
    }
    solid(u,v,2.4,.92,1.17);
  }
  box(oak,5.96,ledge.y-.048,ledge.z-z,8.543,.096,ledge.depth);
  solid(5.96,ledge.z-z,8.543,ledge.depth,ledge.y);
  for(const s of stools) {
    stool(s.x-x,s.z-z);
    solid(s.x-x,s.z-z,.457,.457,.65);
    box(ink,s.x-x,.538,-.091,.078,.85,.315);
    pendant(s.x-x,-.104,2.419);
  }
  for(const [u,v] of [[13.96,-.637],[4.02,-8.127],[-5.25,-.606],[-5.21,-8.232],[3.96,-4.04]]) plant(u,v);
}

export function coffeeHouse(city:City,length:number,width:number) {
  const parts=fittings(city);
  shell(city,parts,length,width);
  espressoBar(parts);
  seating(parts);
  signs(city.world);
}
