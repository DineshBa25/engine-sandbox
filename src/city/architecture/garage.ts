import * as T from "three";
import type {City} from "../scenery";
import {lawnHeight} from "../paving";
import type {Entrance} from "./homeAccess";

const steel="#353e48",oak="#985931",ivory="#f2ecde",gold="#d39e56";
const matrix=new T.Matrix4();
export const garageFloor=lawnHeight+.014;

// Track the ends of each rigid section up the jamb and under the ceiling.
// Folding top to bottom keeps both the hand pull and the lights on the door.
function shutter(city:City,e:Entrance,style:number){
  const {x,z,side}=e;
  const wood=style===3 || style===2,paint=wood ? oak:style===4 ? "#415668":"#d9d3c4";
  const h=.691,top=garageFloor+4*h;
  const sheet=city.solids.add(x,z,4.67,.16,2.94,-Infinity,()=>e.travel<.98);
  sheet.clearance=garageFloor;
  e.draw.push(travel=>{
    // As each section rounds the head track, its vertical projection
    // shrinks by h*(1-cos(bend)). Follow the actual bottom seal.
    const f=travel*4,n=Math.min(3,Math.floor(f));
    sheet.clearance=garageFloor+h*(n+1-Math.cos((f-n)*Math.PI/2));
  });
  for(let j=0;j<4;j++){
    const y=top-(j+.5)*h;
    function piece(c:string,u:number,a:number,d:number,l:number,t:number,w:number){
      const size=new T.Vector3(l,t,w);
      city.part("box",c,x+u,y+a,z+d*side,l,t,w,c!==paint,undefined,set=>{
        e.draw.push(travel=>{
          const f=travel*4;
          // The hinge at the bend joins the vertical and horizontal runs.
          const n=Math.min(3,Math.floor(f)),bend=(f-n)*Math.PI/2;
          const angle=j<n ? -Math.PI/2:j===n ? -bend:0;
          const cos=Math.cos(angle),sin=Math.sin(angle);
          const b=Math.max(0,j-n-1+Math.cos(bend))*h;
          const v=Math.max(0,n+Math.sin(bend)-j)*h;
          matrix.makeRotationX(side*angle).scale(size).setPosition(x+u,
            top-b+(a-h/2)*cos-d*sin,z+side*(-v+(a-h/2)*sin+d*cos));
          set(matrix);
        });
      });
    }
    piece(paint,0,0,0,4.66,h-.012,.101);
    piece(steel,0,-h*.5,0,4.64,.016,.092);
    const count=style===1 ? 4:3;
    for(let i=0;i<count;i++){
      const width=4.41/count,u=(i-(count-1)/2)*width;
      if(!j){
        piece(steel,u,0,.056,width-.14,.454,.037);
        piece("#496980",u,0,.08,width-.211,.375,.02);
        piece("#7b99a7",u,.129,.094,width-.211,.049,.014);
        if(!wood)piece(ivory,u,0,.096,.04,.391,.028);
      }else if(!wood){
        piece(style===4 ? "#314451":"#b1aa9a",u,0,.059,width-.065,.546,.026);
        piece(style===4 ? "#475d70":ivory,u,0,.083,width-.157,.45,.037);
      }
    }
    if(j && wood)for(let i=-1;i<=1;i++)piece("#703926",0,i*.211,.053,4.64,.019,.018);
    if(j===2)for(const s of [-1,1])piece(steel,s*.124,-.071,.121,.046,.276,.108);
  }
}

export function garageBay(city:City,e:Entrance,color:string,trim:string,style:number){
  const {x,z,side}=e,center=z-4.04*side;
  const box=(c:string,u:number,y:number,v:number,l:number,h:number,w:number,local=true)=>
    city.box(c,x+u,y,center+side*v,l,h,w,local);
  const solid=(u:number,v:number,l:number,w:number,h:number)=>
    city.solids.add(x+u,center+side*v,l,w,h);
  const ceiling=3.14;
  box("#85817b",0,garageFloor-.045,0,5.31,.09,8,false);
  city.pavingTops.add(x,center,5.31,8,garageFloor);
  box(color,0,3.22,0,5.5,.16,8,false);
  city.solids.add(x,center,5.5,8,style%2===0 ? 4.7:3.73,ceiling);
  box(color,0,1.57,-3.91,5.5,ceiling,.18,false);
  solid(0,-3.91,5.5,.18,ceiling);
  box(color,0,3.024,3.92,5.5,.232,.16,false);
  for(const s of [-1,1]){
    const u=s*2.633;
    box(color,u,1.57,0,.234,ceiling,8,false);
    solid(u,0,.234,8,ceiling);
    box(trim,s*2.54,1.527,3.968,.421,3.054,.29,false);
    solid(s*2.54,3.968,.421,.29,ceiling);
    box(steel,s*2.38,1.52,3.81,.087,2.84,.093);
    box(steel,s*2.38,2.97,2.54,.094,.089,2.79);
    box(steel,s*2.49,.543,0,.058,.812,7.73);
    box(gold,s*2.45,.916,0,.059,.071,7.72);
    box(steel,s*1.54,3.031,-1.41,.289,.146,3.95);
    city.part("light","#fff3d6",x+s*1.54,2.952,center-side*1.41,.208,.017,3.79,true);
    box("#f9d081",s*1.58,garageFloor+.003,.014,.053,.006,7.628);
    box("#e8ddca",s*2.535,2.211,4.149,.172,.519,.144);
    city.part("light","#ffdd94",x+s*2.535,2.24,center+side*4.23,.141,.338,.028,true);
  }
  box(trim,0,3.024,4.088,5.352,.207,.158);
  box(steel,0,3.215,4.132,5.488,.127,.486);
  // Workshop storage hugs the back wall, leaving room for a full-size truck.
  const cabinet=["#29645f","#974535","#59603d","#495466","#96342a"][style];
  box(steel,0,.612,-3.481,4.85,.947,.674);
  solid(0,-3.481,4.85,.72,2.6);
  box(oak,0,1.117,-3.457,4.94,.105,.761);
  box("#554f48",0,1.897,-3.794,4.886,1.514,.093);
  for(let j=-3;j<=3;j++){
    const u=j*.677;
    box(cabinet,u,.619,-3.115,.648,.839,.053);
    box(ivory,u,.906,-3.073,.263,.023,.05);
    box(cabinet,u,2.336,-3.517,.663,.607,.491);
    box(steel,u,2.127,-3.259,.277,.038,.052);
    box(j%2 ? gold:"#bdc5c7",u,1.64,-3.681,.078,.494,.064);
    box(j%2 ? steel:oak,u,1.458,-3.68,.11,.206,.101);
    box(steel,u,1.856,-3.681,.211,.088,.085);
  }
  city.part("light","#ffe7b8",x,2.018,center-side*3.32,4.674,.047,.117,true);
  shutter(city,e,style);
}

export function frontDoor(city:City,e:Entrance,trim:string,color:string,modern:boolean){
  const {x,side,z}=e;
  const w=1.46;
  for(const s of [-1,1]){
    city.box(trim,x+.79*s,1.706,z,.129,2.283,.256,true);
    city.box("#674734",x+.708*s,1.68,z,.043,2.152,.188,true);
  }
  city.box(trim,x,2.833,z,1.831,.144,.254,true);
  city.box("#bfa383",x,.477,z+.305*side,1.831,.286,.637,true);
  function piece(c:string,u:number,y:number,d:number,l:number,h:number,t:number){
    const size=new T.Vector3(l,h,t);
    city.part("box",c,x+u*side,y,z+d*side,l,h,t,l!==w,undefined,set=>{
      e.draw.push(travel=>{
        const a=travel*1.54,cos=Math.cos(a),sin=Math.sin(a);
        matrix.makeRotationY(a).scale(size).setPosition(x+side*((u+w/2)*cos+d*sin-w/2),
          y,z+side*(d*cos-(u+w/2)*sin));
        set(matrix);
      });
    });
  }
  piece(color,0,1.673,0,w,2.155,.114);
  for(const s of [-1,1]){
    piece("#355362",0,2.127,s*.063,1.135,.919,.038);
    for(const i of [-1,1]){
      piece(oak,i*.308,1.169,s*.059,.548,.803,.052);
      piece(color,i*.308,1.169,s*.092,.475,.718,.024);
      if(!modern)piece(color,i*.298,2.127,s*.089,.035,.934,.049);
    }
    piece(color,0,2.133,s*.089,1.154,.042,.049);
    piece(steel,.543,1.45,s*.105,.108,.363,.062);
    piece(gold,.516,1.455,s*.156,.194,.047,.076);
  }
}
