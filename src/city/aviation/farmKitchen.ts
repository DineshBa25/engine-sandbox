import * as T from "three";
import {soft,turn,ring,flowers} from "../highlands/interiors/decor";
import type {Batch} from "./bayPavement";
import type {Blocker} from "./farmWalls";

const cream="#fff2d9",jade="#42635b",sea="#577769",oak="#ae7040",brass="#ca9457";
const iron="#263235",steel="#bfc9c5";
export const brewer={x:-1.54,z:9.176,y:1.579};
export const dial={x:-1.434,y:2.314,face:"#fff1d7"};

function pantry(b:Batch,stop:Blocker){
  // Two shelves of orchard preserves. Keep the brackets, glass and
  // shelf lips within the same narrow footprint, outside the passage.
  const x=-5.543;
  stop(x,4.984,1.9,.326,.64,2.914);
  for(const h of [1.963,2.531]){
    b.box(oak,[x,h-.029,4.985],1.912,.058,.303);
    b.box("#805333",[x,h-.027,5.141],1.914,.073,.025);
    for(const s of [-1,1]){
      const u=x+.749*s;
      b.box(jade,[u,h-.179,4.871],.065,.28,.081);
      b.span(jade,[u,h-.286,4.892],[u,h-.063,5.084],.048);
    }
    for(let i=0;i<8;i++){
      const u=x-.778+i*.222,v=4.981+.018*Math.sin(i*37+h);
      const tall=h>2 ? i<3:i>4;
      const cap=h+(tall ? .273:.218);
      const tint=h>2 ? i<3 ? "#c87730":"#704143":i<5 ? "#a63926":"#617142";
      const height=cap-h;
      turn(b,tint,[u,h,v],[[.068,0],[.082,.019],[.082,height-.052],[.059,height-.03],[.059,height]],10);
      turn(b,i%5 ? brass:cream,[u,cap-.024,v],[[.068,0],[.068,.024],[0,.024]],10);
      // Wrap the paper band around the front of each jar.
      const label: [number,number,number][]=[];
      for(let j=-2;j<2;j++){
        const point=(k:number,y:number):[number,number,number]=>[u+.084*Math.sin(k*Math.PI/5),h+y,v+.084*Math.cos(k*Math.PI/5)];
        const a=point(j,.058),c=point(j+1,.142);
        label.push(a,point(j+1,.058),c,a,c,point(j,.142));
      }
      b.faces("#f1deb1",label);
      b.box(tint,[u,h+.104,v+.085],.052,.022,.005);
    }
  }
  // The clock goes on the fridge side, visible from the chopping block.
  const {x:a,y}=dial;
  for(const [z,r,color] of [[4.85,.319,oak],[4.888,.292,brass],[4.91,.275,dial.face]] as const)
    b.addOwned(new T.CylinderGeometry(r,r,.04,32).rotateX(Math.PI/2),color,[a,y,z]);
  for(let i=0;i<12;i++){
    const s=Math.sin(i*Math.PI/6),c=Math.cos(i*Math.PI/6);
    b.span(iron,[a+.223*s,y+.223*c,4.934],[a+.257*s,y+.257*c,4.934],i%3 ? .013:.021);
  }
  b.box(brass,[a,y,4.943],.042,.042,.032);
}

// A U-shaped work surface makes the two windows usable above the
// counter. The door from the dining room lines up with the centre aisle.
export function farmKitchen(b:Batch,stop:Blocker){
  const {box,span}=b;
  pantry(b,stop);
  stop(-3.194,9.236,7.013,.77,.6,1.59);
  box(jade,[-3.2,1.083,9.276],6.983,.855,.643);
  box("#dac7a8",[-3.2,1.546,9.236],7.008,.066,.74);
  for(let i=0;i<10;i++){
    const x=-6.34+i*.698;
    box(sea,[x,1.113,8.933],.666,.709,.046);
    box(jade,[x,1.116,8.904],.534,.563,.021);
    box(brass,[x+.223,1.337,8.873],.036,.128,.056);
  }
  for(const x of [-6.16,-3.495,.014]){
    box(jade,[x,2.622,9.36],.532,.932,.391);
    box(sea,[x,2.622,9.132],.457,.786,.075);
    box(brass,[x+.14,2.362,9.069],.047,.146,.058);
  }
  // Apron-front sink and a curved gooseneck tap.
  soft(b,cream,[-5.084,1.478,9.131],1.185,.277,.637,.055);
  box(steel,[-5.084,1.622,9.143],1.025,.012,.471);
  box("#415453",[-5.084,1.631,9.135],.949,.009,.421);
  span(steel,[-5.08,1.555,9.435],[-5.08,1.843,9.435],.045);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/8,c=a+Math.PI/8;
    span(steel,[-5.08,1.843+.12*Math.sin(a),9.316+.12*Math.cos(a)],
      [-5.08,1.843+.12*Math.sin(c),9.316+.12*Math.cos(c)],.045);
  }
  // Cast iron range with plates, glazed oven and an enamel hood.
  box("#9cbbaa",[-6.673,2.117,7.734],.036,1.068,2.276);
  for(const s of [-1,1])box(brass,[-6.649,2.117,7.734+1.14*s],.041,1.075,.021);
  stop(-6.308,7.734,.818,2.17,.62,1.621);
  box(jade,[-6.32,1.097,7.734],.78,.863,2.164);
  box(iron,[-6.292,1.565,7.734],.812,.094,2.196);
  for(const i of [-1,1]){
    for(const j of [-1,1])ring(b,steel,[-6.275+.185*j,1.617,7.697+.421*i],.148,.019);
    box(iron,[-5.903,1.036,7.735+i*.49],.102,.565,.794);
    box("#405357",[-5.842,1.036,7.735+i*.49],.038,.404,.619);
    box(brass,[-5.8,1.314,7.735+i*.49],.08,.041,.752);
  }
  for(let i=-2;i<3;i++)b.addOwned(new T.CylinderGeometry(.055,.055,.068,12).rotateZ(Math.PI/2),brass,[-5.894,1.443,7.73+i*.379]);
  box(jade,[-6.498,2.964,7.731],.382,.62,.981);
  box(sea,[-6.335,2.657,7.731],.726,.218,1.91);
  box("#ffe2a6",[-6.318,2.534,7.731],.503,.041,1.432);
  const pot=-6.09,burner=7.276;
  turn(b,"#a3422e",[pot,1.62,burner],[[.104,0],[.145,.054],[.149,.142],[.091,.196],[0,.199]]);
  ring(b,steel,[pot,1.813,burner],.092,.008);
  turn(b,iron,[pot,1.819,burner],[[.017,0],[.034,.031],[0,.031]],10);
  b.addOwned(new T.TorusGeometry(.11,.015,6,16,Math.PI).rotateY(Math.PI/2),"#362f29",[pot,1.793,burner]);
  b.addOwned(new T.CylinderGeometry(.036,.064,.162,12).rotateX(.74),steel,[pot,1.775,burner+.163]);
  // Refrigerator with separate freezer drawer and door handles.
  stop(-.184,5.749,.854,1.273,.6,2.714);
  soft(b,steel,[-.178,1.658,5.749],.854,2.03,1.266,.074);
  for(const [y,h] of [[1.028,.623],[2.026,1.325]]){
    soft(b,cream,[-.59,y,5.749],.116,h,1.244,.048);
    box(brass,[-.679,y+.077,5.372],.084,h*.404,.045);
  }
  // Coffee grinder, machine, portafilter, cup and saucer.
  const {x,y,z}=brewer;
  soft(b,iron,[x,y+.214,z+.067],.439,.455,.29,.042);
  soft(b,steel,[x,y+.437,z-.057],.481,.147,.537,.032);
  box(iron,[x,y+.037,z-.087],.481,.066,.431);
  box(brass,[x,y+.466,z-.339],.29,.019,.014);
  for(const s of [-1,1]){
    const u=x+s*.165;
    b.addOwned(new T.CylinderGeometry(.032,.032,.024,16).rotateX(Math.PI/2),brass,[u,y+.423,z-.33]);
    b.addOwned(new T.CylinderGeometry(.023,.023,.012,16).rotateX(Math.PI/2),cream,[u,y+.423,z-.344]);
    span(iron,[u,y+.421,z-.352],[u+s*.013,y+.434,z-.352],.004);
  }
  turn(b,iron,[x,y+.308,z-.171],[[.058,0],[.085,.039],[.082,.079]],11);
  span(iron,[x,y+.34,z-.162],[x+.165,y+.34,z-.38],.034);
  turn(b,cream,[x,y+.079,z-.174],[[.051,0],[.084,.119],[.077,.123],[.067,.096],[0,.094]],14);
  b.addOwned(new T.TorusGeometry(.041,.009,6,11),cream,[x+.083,y+.138,z-.175]);
  turn(b,"#56351e",[x-.411,y,z],[[.108,0],[.108,.19],[.076,.206],[.102,.342],[0,.35]],11);
  ring(b,steel,[x-.411,y+.194,z],.102,.01);
  turn(b,iron,[x-.411,y+.332,z],[[.104,0],[.108,.026],[0,.032]],12);
  for(let i=0;i<3;i++){
    const u=-2.457-.225*i;
    turn(b,cream,[u,y,9.238],[[.085,0],[.097,.181],[.075,.205],[.075,.218]],12);
    turn(b,i===1 ? jade:oak,[u,y+.207,9.238],[[.086,0],[.086,.023],[.023,.026],[.023,.046],[0,.046]],12);
    ring(b,jade,[u,y+.047,9.238],.09,.006);
  }
  // Butcher's block tucked to the side of the central passage.
  stop(-4.45,6.794,1.414,.897,.605,1.58);
  box(oak,[-4.45,1.546,6.794],1.412,.093,.891);
  for(const i of [-1,1])for(const j of [-1,1])box(jade,[-4.45+i*.598,1.098,6.794+j*.332],.107,.92,.109);
  turn(b,cream,[-4.272,1.593,6.8],[[.124,0],[.261,.128],[.257,.14],[.212,.114],[0,.102]]);
  for(let i=0;i<7;i++){
    const r=i===6 ? 0:.15,a=i*Math.PI/3;
    const u=-4.272+r*Math.cos(a),v=6.8+r*Math.sin(a),h=i===6 ? 1.803:1.774;
    b.addOwned(new T.SphereGeometry(.074,10,7).scale(1,.93,1),i%3 ? "#ae3524":"#a0b754",[u,h,v]);
    span("#66412c",[u,h+.052,v],[u+.013,h+.093,v],.011);
    b.faces("#497242",[[u,h+.075,v],[u-.044,h+.095,v-.024],[u-.061,h+.101,v+.02]]);
  }
  flowers(b,-.578,1.58,9.246,.083);
  box(brass,[-3.22,3.092,7.1],.031,.324,.032);
  turn(b,"#ffe2a6",[-3.22,2.938,7.1],[[0,.011],[.208,-.156],[.144,-.194],[0,-.218]]);
}
