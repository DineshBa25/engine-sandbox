import * as T from "three";
import {downstairs as ground,upstairs as upper,flight,riser,landing} from "./farmGround";
import {soft,turn,ring,flowers,planter,volumes} from "../highlands/interiors/decor";
import type {Batch} from "./bayPavement";
import type {Blocker} from "./farmWalls";
import {farmKitchen} from "./farmKitchen";

const pine="#94552d",oak="#ae7040",nut="#5e3926",brass="#c18f4d",ivory="#fff2d9";
const pineGreen="#526a5b",iron="#2c3638",shade="#ffe2a6",floor="#b37d50";
// Centre the chair on a clear pane. A position between the two
// windows leaves portrait screens looking at plaster.
export const deskX=-2.96;
const linen="#ecdcb9",wine="#933e32",blue="#30535a";

function stairHall(b:Batch,stop:Blocker){
  const {x,start,steps,tread,width}=flight;
  const left=x-width/2,right=x+width/2;
  // Oak flooring and a separate plaster soffit, broken around the stair.
  b.box(floor,[0,ground-.014,0],14.36,.028,9.54);
  b.box(floor,[-3.2,ground-.014,7.24],7.22,.028,5.06);
  b.box("#fff4df",[-3.2,3.304,7.24],7.22,.088,5.06);
  b.box("#fff4df",[0,6.105,0],14.38,.09,9.48);
  function deck(a:number,d:number,w:number,l:number){
    b.box(floor,[a,upper-.062,d],w,.124,l);
    b.box("#fff4df",[a,upper-.17,d],w,.109,l);
  }
  deck((left-7.2)/2,0,7.2+left,9.54);
  deck((right+7.2)/2,0,7.2-right,9.54);
  deck(x,(start-4.77)/2,width,4.77+start);
  deck(x,(landing+4.77)/2,width,4.77-landing);
  for(const y of [ground,upper]){
    for(const s of [-1,1]){
      b.box(ivory,[0,y+2.55,4.52*s],14.12,.112,.142);
      b.box(ivory,[6.976*s,y+2.55,0],.137,.112,9.04);
    }
    // Exposed beams and corbels mark the openings to the main rooms.
    for(const a of [-1.41,2.26]){
      b.box(nut,[a,y+2.46,0],.232,.236,9.19);
      for(const d of [-4.461,-1.78,2.249,4.461]){
        b.box(oak,[a,y+1.19,d],.193,2.37,.199);
        b.box(nut,[a,y+.184,d],.248,.35,.255);
        b.box(pine,[a,y+2.281,d],.256,.159,.248);
        stop(a,d,.212,.212,y-.05,y+2.5);
      }
    }
    // A cased opening midway along the dining room, and a second
    // opening by the front door. The opposite side overlooks the stair.
    b.box(pineGreen,[-1.41,y+1.255,.235],.15,2.51,4.024);
    for(const stripe of [.099,.91,1])b.box(ivory,[-1.41,y+stripe,.24],.203,.072,4.023);
    for(let k=0;k<9;k++)b.box(ivory,[-1.41,y+.5,-1.53+.44*k],.174,.768,.038);
    stop(-1.41,.235,.167,4.024,y-.05,y+2.53);
  }
  for(let i=0;i<steps-1;i++){
    const z=start+(i+.5)*tread,top=ground+(i+1)*riser;
    b.box("#e9dbc0",[x,(top+ground-.042)/2,z],width,top-ground-.042,tread);
    b.box(oak,[x,top-.021,z-.012],width,.042,tread+.024);
    b.box(nut,[x,top-.036,z-tread*.5-.027],width,.017,.009);
    b.box("#923c2e",[x,top+.004,z-.013],.807,.009,tread+.033);
    b.box("#823829",[x,top-riser*.5,z-tread*.5-.006],.809,riser,.014);
    for(const s of [-1,1]){
      b.box("#eac992",[x+.357*s,top+.01,z-.013],.027,.006,tread+.032);
      for(const o of [-.07,.07])b.box(ivory,[x+s*.661,top+.45+o*riser/tread,z+o],.037,.94,.036);
    }
  }
  for(const s of [-1,1]){
    const u=x+s*.661;
    stop(u,(start+landing)/2,.122,landing-start+.072,ground-.18,upper+1.02);
    for(const [z,y] of [[start,ground],[start,upper],[landing,upper]]){
      b.box(nut,[u,y+.54,z],.118,1.088,.118);
      b.box(oak,[u,y+1.084,z],.158,.074,.158);
      b.addOwned(new T.SphereGeometry(.077,10,7),pine,[u,y+1.164,z]);
    }
    b.span(nut,[u,ground+.99,start],[u,upper+.832,landing],.081);
    b.span(oak,[u,ground+.14,start],[u,upper-.026,landing],.109);
    b.span(nut,[u,upper+.958,start],[u,upper+.958,landing],.087);
    b.box(pine,[u,upper+.022,(start+landing)*.5],.127,.09,landing-start);
    for(let k=1;k<34;k++)b.box(ivory,[u,upper+.489,start+k*(landing-start)/34],.038,.93,.039);
  }
  b.box(oak,[x,upper+.96,start],width,.083,.102);
  stop(x,start,width,.1,upper-.055,upper+1.02);
  for(let k=-5;k<=5;k++)b.box(ivory,[x+.121*k,upper+.486,start],.039,.932,.04);
  b.box(iron,[-1.29,1.85,-2.03],.046,.182,.108);
  b.box(ivory,[-1.26,1.85,-2.03],.026,.113,.06);
  // Regulator clock facing the hall. Keep its case out of the
  // cross-passage behind the stairs.
  b.box(nut,[-.22,2.028,4.466],.599,1.202,.206);
  b.box(oak,[-.22,2.026,4.338],.521,1.041,.066);
  b.box(nut,[-.22,1.753,4.296],.413,.438,.027);
  for(const y of [1.452,2.617])b.box(pine,[-.22,y,4.421],.695,.08,.283);
  b.box(brass,[-.22,1.964,4.25],.02,.52,.021);
  for(const [h,r,d,c] of [[1.713,.103,4.239,brass],[2.267,.253,4.281,brass],
    [2.267,.222,4.253,ivory]] as const)
    b.addOwned(new T.CylinderGeometry(r,r,.034,24).rotateX(Math.PI/2),c,[-.22,h,d]);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    b.box(iron,[-.22+.177*Math.sin(a),2.267+.177*Math.cos(a),4.23],.023,.026,.017);
  }
  b.span(iron,[-.22,2.267,4.217],[-.307,2.308,4.217],.023);
  b.span(iron,[-.22,2.267,4.211],[-.09,2.33,4.211],.015);
}

// Small landscape paintings are built from overlapping cut shapes. They
// sit on the exposed sides of the central wall at both storeys.
function art(b:Batch,y:number,side:number,warm:boolean){
  const x=-1.41+side*.085,z=.235;
  const strip=(c:string,a:number,h:number,d:number,l:number,t:number,w:number)=>
    b.box(c,[x+side*a,y+h,z+d],l,t,w);
  strip(nut,.04,0,0,.08,1.314,2.154);
  strip(brass,.085,0,0,.02,1.221,2.058);
  strip(ivory,.098,0,0,.013,1.158,1.99);
  strip(warm ? "#eea368":"#8fc7d5",.112,0,0,.018,.97,1.78);
  b.addOwned(new T.CircleGeometry(.116,20).rotateY(Math.PI/2),"#ffdf84",[x+side*.129,y+.274,z+.397]);
  for(let j=0;j<2;j++)for(let i=0;i<4;i++){
    const u=x+side*(.137+.006*j),center=z-.61+i*.39;
    b.faces(j ? "#3b675d":"#708e9f",[[u,y-.206,z+Math.max(-.886,center-z-.42)],
      [u,y+.28-j*.153-(Math.cos(i*4)+1)*.07,center],[u,y-.206,z+Math.min(.886,center-z+.487)]]);
  }
  strip(warm ? "#b66747":"#356570",.148,-.309,0,.006,.35,1.78);
  for(let i=0;i<9;i++)strip("#e4b573",.156,-.169-i*.036,.394+.055*Math.sin(i*52),.005,.015,.181-i*.015);
}

function pendant(b:Batch,x:number,y:number,z:number,drop=.52){
  b.box(brass,[x,y-drop/2,z],.027,drop,.027);
  turn(b,iron,[x,y-drop,z],[[.037,.122],[.078,.068],[.115,0],[.268,-.12],[.272,-.143]]);
  ring(b,brass,[x,y-drop-.145,z],.273,.016);
  turn(b,shade,[x,y-drop-.142,z],[[.247,0],[.164,-.042],[.074,-.065],[0,-.068]]);
}

function dining(b:Batch,stop:Blocker){
  const x=-4.63,z=-.14,y=ground+.77;
  b.box(nut,[x,y-.078,z],1.04,.106,2.47);
  for(let i=-2;i<3;i++)b.box(oak,[x+.229*i,y-.03,z],.225,.062,2.614);
  stop(x,z,1.16,2.62,ground-.04,y);
  for(const s of [-1,1]){
    for(const d of [-1,1])turn(b,pine,[x+s*.437,ground,z+d*1.098],[[.055,0],[.066,.065],[.041,.35],[.083,.51],[.068,.704]],8);
    for(const off of [-.786,0,.786]){
      const u=x+s*.929,v=z+off;
      stop(u,v,.5,.529,ground-.024,y+.28);
      soft(b,blue,[u,ground+.461,v],.485,.086,.493,.04);
      for(const k of [-1,1]){
        b.box(nut,[u+s*.208,ground+.51,v+k*.199],.042,1.02,.042);
        b.box(nut,[u-s*.168,ground+.224,v+k*.199],.048,.445,.044);
      }
      for(let i=0;i<3;i++)b.box(pine,[u+s*.208,ground+.764+.108*i,v],.046,.066,.422);
      const place=x+s*.376;
      b.box("#b04c39",[place,y+.005,v],.367,.007,.523);
      turn(b,ivory,[place,y+.011,v],[[.084,.001],[.148,.023],[.146,.036],[.105,.019],[0,.015]],16);
      b.box("#d3cdc3",[place,y+.02,v+.182],.024,.012,.174);
    }
  }
  flowers(b,x,y,z,.11,blue);
  pendant(b,x,ground+2.6,z,.688);
  // Sideboard with recessed panels, a pitcher and a row of earthenware.
  b.box(pineGreen,[-6.721,1.084,.004],.59,.884,2.94);
  b.box(oak,[-6.723,1.551,.004],.654,.074,3.01);
  stop(-6.72,0,.63,3,ground-.05,1.6);
  for(let i=-2;i<3;i++){
    const d=i*.565;
    b.box("#647e67",[-6.404,1.098,d],.057,.738,.524);
    b.box(pineGreen,[-6.368,1.098,d],.023,.643,.442);
    b.box(brass,[-6.338,1.331,d+.13],.054,.042,.047);
    turn(b,i%2 ? "#ce874f":ivory,[-6.697,1.588,d],[[.095,0],[.142,.118],[.106,.233],[.059,.27],[.074,.336],[.042,.327]],12);
  }
  planter(b,-6.37,-3.84,.312,ground);
}

function parlor(b:Batch,stop:Blocker){
  const x=4.69;
  const seatZ=-.289;
  stop(x,seatZ,2.88,1.058,ground-.04,ground+1.07);
  soft(b,blue,[x,.926,seatZ],2.86,.448,1.012,.116);
  soft(b,blue,[x,1.297,seatZ-.351],2.83,.853,.264,.115,-.112);
  for(const i of [-1,0,1]){
    soft(b,"#66837a",[x+.837*i,1.117,seatZ+.069],.821,.195,.768,.081);
    soft(b,"#487270",[x+.839*i,1.479,seatZ-.212],.84,.557,.245,.108,-.168);
    if(i){
      soft(b,blue,[x+1.296*i,1.239,seatZ],.285,.512,1.039,.094);
      soft(b,i>0 ? wine:"#cc984f",[x+i*.899,1.404,seatZ+.089],.554,.493,.178,.068,-.28,0,-i*.22);
    }
  }
  const z=1.685;
  stop(x,z,1.79,.791,ground-.027,1.134);
  b.box(oak,[x,1.11,z],1.794,.077,.788);
  b.box(nut,[x,.795,z],1.649,.064,.689);
  for(const s of [-1,1])for(const i of [-1,1])b.box(nut,[x+s*.781,.865,z+i*.291],.063,.431,.059);
  volumes(b,x+.491,1.148,z);
  // The flue passes through the upper storey directly below the stack.
  stop(4.94,4.094,2.32,1.073,ground-.08,3.33);
  b.box("#86412e",[4.94,1.955,4.31],2.113,2.656,.598);
  b.box("#4d4035",[4.94,.73,3.934],2.39,.178,.911);
  b.box(iron,[4.94,1.293,3.993],1.232,.988,.066);
  b.box("#1c2426",[4.94,1.31,3.947],1.013,.828,.032);
  for(const s of [-1,1]){
    b.box(ivory,[4.94+s*.839,1.432,3.898],.283,1.39,.289);
    b.box(ivory,[4.94+s*.839,.909,3.867],.386,.304,.32);
  }
  b.box(ivory,[4.94,2.077,3.877],2.1,.234,.323);
  b.box(nut,[4.94,2.213,3.855],2.31,.089,.453);
  for(const i of [-1,0,1])b.addOwned(new T.CylinderGeometry(.06,.082,.79,8)
    .rotateZ(1.55+i*.16),nut,[4.94,.923+Math.abs(i)*.072,3.809+i*.057]);
  turn(b,blue,[4.267,2.258,3.839],[[.117,0],[.162,.124],[.064,.331],[.074,.416]],14);
  for(const s of [-1,1])b.addOwned(new T.CylinderGeometry(.066,.066,.216+s*.049,11),linen,[5.639+s*.112,2.366+s*.025,3.851]);
  planter(b,6.493,3.85,.288,ground);
  pendant(b,4.71,ground+2.6,1.439,.36);
}

function bedrooms(b:Batch,stop:Blocker){
  const base=upper;
  b.box("#86412e",[4.94,4.776,4.06],1.056,2.596,1.116);
  stop(4.94,4.06,1.077,1.123,base-.04,6.212);
  // A partition divides the landing from the sleeping room. The two
  // metre opening leaves the stair head and return path clear.
  for(const [z,span] of [[-.989,7.22],[4.488,.222]]){
    b.box("#8eab9d",[2.26,4.741,z],.176,2.524,span);
    stop(2.26,z,.176,span,base-.03,6.1);
  }
  b.box(ivory,[2.26,5.827,3.495],.177,.48,1.799);
  // Fit the headboard between the two gable windows. The landing
  // opens onto the foot of the bed and both sides remain accessible.
  const x=5.822,z=0;
  stop(x,z,2.275,2.154,base-.05,base+1.35);
  b.box(nut,[x,base+.277,z],2.218,.429,2.018);
  soft(b,ivory,[x,base+.549,z],2.141,.267,2.027,.088);
  soft(b,"#8ba295",[x-.316,base+.677,z],1.623,.17,2.072,.06);
  soft(b,linen,[x+.374,base+.775,z],.251,.088,2.082,.04);
  soft(b,wine,[x-.692,base+.784,z],.518,.059,2.093,.027);
  b.box(oak,[x+1.078,base+.689,z],.118,1.319,2.189);
  b.box(pine,[x+1.068,base+1.37,z],.164,.092,2.263);
  for(let i=-3;i<=3;i++)b.box(nut,[x+1.012,base+1.024,i*.296],.049,.526,.042);
  for(const i of [-1,1]){
    soft(b,"#fff7e1",[x+.708,base+.83,z+i*.489],.526,.274,.879,.102,0,0,.266);
    b.box("#e3b474",[x-.692+.179*i,base+.818,0],.031,.009,2.045);
    const a=x+.827,d=i*1.431;
    b.box(pineGreen,[a,base+.306,d],.564,.61,.521);
    stop(a,d,.581,.534,base-.05,base+.714);
    b.box(pine,[a,base+.634,d],.598,.047,.569);
    for(const h of [.197,.449]){
      b.box("#66837a",[a-.303,base+h,d],.047,.223,.449);
      b.box(brass,[a-.345,base+h,d],.057,.041,.075);
    }
    turn(b,brass,[a,base+.657,d],[[.11,0],[.109,.046],[.058,.126],[.032,.349]],12);
    turn(b,shade,[a,base+.971,d],[[.181,0],[.126,.207],[0,.214]],14);
  }
  b.box(pineGreen,[2.677,base+.449,.088],.624,.899,1.926);
  b.box(oak,[2.677,base+.93,.088],.703,.068,2.03);
  stop(2.677,.088,.712,2.038,base-.05,base+.954);
  for(const k of [-1,0,1])for(const j of [-1,1]){
    const d=.088+j*.469,h=base+.469+.258*k;
    b.box("#66837a",[3.006,h,d],.052,.237,.879);
    b.box(brass,[3.049,h,d],.048,.036,.135);
  }
  flowers(b,2.725,base+.969,.638,.096,ivory);
  volumes(b,2.713,base+.967,-.397);
  planter(b,6.498,-3.788,.314,base);
  // A study occupies the opposite side of the landing.
  b.box(oak,[deskX,base+.784,-4.032],2.344,.082,.906);
  stop(deskX,-4.032,2.35,.91,base-.025,base+.84);
  for(const s of [-1,1])b.box(pineGreen,[deskX+s*.856,base+.39,-4.032],.512,.762,.824);
  volumes(b,deskX+.709,base+.831,-4.01);
  b.box(linen,[deskX-.107,base+.832,-3.974],.634,.011,.369);
  b.box(nut,[deskX-.107,base+.84,-3.974],.014,.012,.369);
  for(let i=0;i<7;i++)b.box("#b4a384",[deskX-.259,base+.841,-4.082+.036*i],.213,.004,.008);
  turn(b,pineGreen,[deskX-.74,base+.826,-4.157],[[.084,0],[.089,.132],[.076,.148],[.052,.116]],11);
  for(const i of [-1,0,1])b.span(i ? brass:wine,[deskX-.74,base+.934,-4.157],
    [deskX-.74+i*.064,base+1.094+i*.031,-4.157+.027*i],.016);
  soft(b,wine,[deskX,base+.397,-3.145],.66,.677,.539,.096);
  soft(b,wine,[deskX,base+.744,-2.89],.676,.729,.159,.058);
  stop(deskX,-3.11,.676,.73,base-.056,base+1.17);
  b.box(nut,[-6.831,base+.946,.019],.424,1.89,3);
  stop(-6.81,0,.52,3.05,base-.06,base+1.94);
  for(let i=0;i<5;i++){
    const y=base+.163+i*.342;
    b.box(oak,[-6.739,y,.01],.513,.047,2.996);
    for(let j=0;j<32;j++){
      const h=.16+.09*Math.sin(i*29+j*32)**2;
      b.box([wine,blue,"#cf9c5d","#5b8072",linen][(j+i*7)%5],[-6.576,y+.027+h/2,-1.356+j*.087],.15,h,.074);
    }
  }
  planter(b,-6.22,3.786,.319,base);
  pendant(b,-4.41,base+2.565,.126,.316);
}

export function furnish(b:Batch,stop:Blocker){
  stairHall(b,stop);
  for(const y of [2.28,5.12])for(const s of [-1,1])art(b,y,s,y<3);
  dining(b,stop);
  parlor(b,stop);
  farmKitchen(b,stop);
  bedrooms(b,stop);
  for(const y of [ground,upper]){
    for(const x of [-5.3,-2.72,2.72,5.3]){
      const h=y+1.32;
      b.box(brass,[x,h+1.021,-4.337],1.793,.046,.046);
      for(const s of [-1,1])for(let i=0;i<4;i++){
        const length=1.783+i*.064;
        b.box(i%2 ? "#ecd9ae":"#dcb890",[x+s*(.592+.068*i),h+1.03-length*.5,-4.332+.028*(i%2)],.073,length,.066);
      }
    }
  }
}
