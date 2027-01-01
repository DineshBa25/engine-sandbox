import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import type {obstacles} from "../plan";
import type {Batch} from "./bayPavement";
import type {Lamp} from "./bayLights";
import {workshop as site} from "./farmGround";

export const sweep=4.04,track=9.72,opening=3.12;
const cream="#fff1cf",siding="#d4cdaf",iron="#344447";
const green="#185047",brick="#813e2b",gold="#eca338",wood="#805a38";

// The 20 x 13 m equipment shed has its gable end on the yard.
// Keep the timber frame and the floor open all the way to the back wall.
export function workshopFrame(b:Batch,glass:Batch,solids:ReturnType<typeof obstacles>,lamp:Lamp){
  const {box,span}=b;
  function wall(x:number,z:number,w:number,d:number,base=-.12){
    box(siding,[x,(5+base)/2,z],w,5-base,d);
    solids.add(site.x+x,site.z+z,w,d,site.level+5,base>0 ? site.level+base:-Infinity).overhang=0;
  }
  // Build returns and sills around each opening. The mullions are
  // continuous through the jamb, so the inward view matches the yard.
  function windows(side:number,alongX:boolean){
    const edge=alongX ? side*6.39:9.89;
    const panels=alongX ? [-5.45,0,5.45]:[side*4.98];
    const first=alongX ? -10:side>0 ? opening:-6.28;
    const last=alongX ? 10:side>0 ? 6.28:-opening;
    const h=alongX ? 2.754:2.21,w=alongX ? 1.696:.791,r=alongX ? .954:.688;
    const piece=(batch:Batch,color:string,u:number,y:number,width:number,height:number,depth:number)=>{
      if(alongX)batch.box(color,[u,y,edge],width,height,depth);
      else batch.box(color,[edge,y,u],depth,height,width);
    };
    const mid=(first+last)/2,l=last-first;
    piece(b,siding,mid,(h-r-.12)/2,l,h-r+.12,.22);
    piece(b,siding,mid,(h+r+5)/2,l,5-h-r,.22);
    let cursor=first;
    for(const u of panels){
      piece(b,siding,(cursor+u-w)/2,h,u-w-cursor,r*2,.22);
      piece(glass,"#ffffff",u,h,w*2,r*2,.012);
      for(const s of [-1,1]){
        piece(b,green,u+s*w,h,.118,2*r+.124,.334);
        piece(b,green,u,h+s*r,w*2,.115,.335);
      }
      piece(b,cream,u,h,w*2,.066,.302);
      const count=alongX ? 2:1;
      for(let j=1-count;j<count;j++)piece(b,cream,u+w*j/count,h,.064,r*2,.301);
      cursor=u+w;
    }
    piece(b,siding,(cursor+last)/2,h,last-cursor,r*2,.22);
    solids.add(site.x+(alongX ? mid:edge),site.z+(alongX ? edge:mid),
      alongX ? l:.22,alongX ? .22:l,site.level+5).overhang=0;
  }
  wall(-9.89,0,.22,12.56);
  wall(9.89,0,.22,opening*2,sweep);
  solids.add(site.x,site.z,20,13,site.level+7.57,site.level+4.94);

  for(const s of [-1,1]){
    const end=9.96*s,lip=10.08*s;
    windows(s,false);
    windows(s,true);
    // The gables are the only single sheets. Face both the loft and
    // the yard so the solid jambs, roof and siding can cull back faces.
    for(const dir of [-1,1])
      b.faces(siding,[[end,5,-6.5*dir],[end,5,6.5*dir],[end,7.47,0]]);
    box(green,[lip,4.95,0],.22,.28,13.43);
    box(green,[0,.544,6.52*s],20.08,1.19,.084);
    box(cream,[0,1.143,6.56*s],20.23,.091,.091);
    box(green,[10.027,.544,4.811*s],.087,1.19,3.365);
    box(cream,[10.093,1.143,4.811*s],.088,.091,3.363);
    box(cream,[10.039,2.44,6.395*s],.228,5.04,.239);
    // Galvanized rainwater goods with straps down to the grass.
    const slope=Math.atan(.38);
    b.addOwned(new T.BoxGeometry(20.99,.132,6.94/Math.cos(slope)).rotateX(s*slope),
      brick,[0,7.55-3.47*.38,s*3.47]);
    box(iron,[0,4.895,6.946*s],21,.186,.172);
    for(const side of [-1,1]){
      const x=side*9.498;
      b.addOwned(new T.CylinderGeometry(.086,.086,4.58,10),iron,[x,2.393,s*6.672]);
      span(iron,[x,4.634,s*6.672],[x,4.835,s*6.935],.155);
      span(iron,[x,.185,s*6.672],[x,.023,s*7.034],.155);
      for(const y of [.63,3.58])box("#9baba6",[x,y,s*6.668],.217,.069,.273);
      span(cream,[s*10.49,7.59,0],[s*10.49,4.908,side*6.995],.171);
      span(green,[lip,4.99,side*3.21],[lip,5.802,side*4.385],.141);
    }
    for(let j=-1;j<=1;j++){
      const x=j*5.45;
      for(const d of [-1,1])box(cream,[x+d*1.696,2.754,s*6.572],.095,1.94,.071);
      box(green,[x,1.741,6.673*s],3.74,.128,.275);
      box(cream,[x,3.798,6.671*s],3.819,.121,.352);
    }
    // Rolled steel jamb, photo eye, wall light and a guard on the apron.
    box(cream,[10.017,2.176,s*3.226],.201,4.457,.245);
    box(iron,[track,2.133,s*opening],.139,4.393,.142);
    box(iron,[track,.32,s*3.032],.093,.12,.09);
    box("#ff4e24",[track,.337,s*2.984],.067,.037,.017);
    const post=3.682*s;
    b.addOwned(new T.CylinderGeometry(.119,.119,1.047,12),gold,[10.892,.5,post]);
    b.addOwned(new T.SphereGeometry(.12,12,6),gold,[10.892,1.025,post]);
    for(const y of [.26,.84])b.addOwned(new T.CylinderGeometry(.122,.122,.136,12),iron,[10.892,y,post]);
    solids.add(site.x+10.892,site.z+post,.25,.25,site.level+1.15);
    const u=s*4.52;
    box(iron,[10.091,3.532,u],.17,.381,.171);
    box(iron,[10.385,3.666,u],.594,.068,.081);
    b.addOwned(new T.CylinderGeometry(.108,.346,.226,18),green,[10.601,3.535,u]);
    b.addOwned(new T.SphereGeometry(.152,12,7),"#ffd688",[10.601,3.402,u]);
    lamp(-site.z-u,site.x+10.601,site.level+3.402,"#ffd999",.93);
    // High side vents and a pair of timber-framed lights.
    box(iron,[10.037,5.557,s*2.832],.133,.749,.972);
    for(let j=0;j<4;j++)box(wood,[10.134,5.269+j*.179,s*2.832],.121,.098,.984);
    for(const i of [-1,1]){
      box(cream,[10.093,2.21,s*4.98+.791*i],.073,1.417,.082);
      box(cream,[10.091,2.21+.688*i,s*4.98],.077,.082,1.629);
    }
    box(cream,[10.194,1.46,s*4.98],.361,.124,1.949);
  }
  box(iron,[0,7.586,0],21.14,.183,.327);
  // The shutter retracts behind the lintel into a steel hood.
  box(iron,[9.411,4.525,0],.847,.832,6.772);
  box(cream,[10.122,4.162,0],.347,.208,6.684);
  box(green,[10.098,5.859,0],.192,1.38,4.418);
  box(iron,[10.257,4.389,0],.601,.103,5.16);
  box("#ffd688",[10.44,4.321,0],.176,.053,4.98);
  for(const x of [9.682,10.111]){
    box(iron,[x,1.351,-3.679],.209,.468,.231);
    for(const i of [-1,1])box(i>0 ? "#54be69":"#ea4933",[x+(x<10 ? -.117:.117),1.351+i*.093,-3.679],.055,.11,.117);
  }
  // The concrete apron and the slab inside meet at the same height.
  box("#958876",[11.278,-.124,0],2.556,.182,8.42);
  for(const s of [-1,1])box("#eabe6d",[11.264,-.026,2.24*s],2.521,.014,.109);
}

export function workshopSign(){
  const map=canvasMap(1024,320,c=>{
    c.fillStyle="#154439";c.fillRect(0,0,1024,320);
    c.strokeStyle="#ffd298";c.lineWidth=5;c.strokeRect(12,12,1000,296);
    c.textAlign="center";
    c.fillStyle="#ffd68d";c.font="bold 54px sans-serif";
    c.fillText("O R C H A R D   F A R M",512,91);
    c.fillStyle="#fff6d9";c.font="bold 137px Georgia,serif";
    c.fillText("WORKSHOP",512,221,867);
    c.fillStyle="#ffcc77";c.fillRect(133,260,758,6);
  });
  map.anisotropy=4;
  const sign=new T.Mesh(new T.PlaneGeometry(4.283,1.34),new T.MeshBasicMaterial({map,toneMapped:false}));
  sign.rotation.y=Math.PI/2;sign.position.set(10.205,5.862,0);
  return sign;
}
