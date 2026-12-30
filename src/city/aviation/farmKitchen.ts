import * as T from "three";
import {soft,turn,ring,flowers} from "../highlands/interiors/decor";
import type {Batch} from "./bayPavement";
import type {Blocker} from "./farmWalls";

const cream="#fff2d9",jade="#42635b",sea="#577769",oak="#ae7040",brass="#ca9457";
const iron="#263235",steel="#bfc9c5";
export const brewer={x:-1.54,z:9.176,y:1.579};

// A U-shaped work surface makes the two windows usable above the
// counter. The door from the dining room lines up with the centre aisle.
export function farmKitchen(b:Batch,stop:Blocker){
  const {box,span}=b;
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
  turn(b,"#a3422e",[-6.263,1.625,7.289],[[.104,0],[.145,.054],[.149,.142],[.091,.196],[0,.199]]);
  b.addOwned(new T.TorusGeometry(.11,.015,6,12,Math.PI),"#362f29",[-6.263,1.803,7.289]);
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
  turn(b,iron,[x,y+.308,z-.171],[[.058,0],[.085,.039],[.082,.079]],11);
  span(iron,[x,y+.34,z-.162],[x+.165,y+.34,z-.38],.034);
  turn(b,cream,[x,y+.079,z-.174],[[.051,0],[.084,.119],[.077,.123],[.067,.096],[0,.094]],14);
  b.addOwned(new T.TorusGeometry(.041,.009,6,11),cream,[x+.083,y+.138,z-.175]);
  turn(b,"#56351e",[x-.411,y,z],[[.108,0],[.108,.19],[.076,.206],[.102,.342],[0,.35]],11);
  for(let i=0;i<3;i++)turn(b,cream,[-2.457-.225*i,y,9.238],[[.085,0],[.097,.181],[.075,.215],[0,.215]],10);
  // Butcher's block tucked to the side of the central passage.
  stop(-4.45,6.794,1.414,.897,.605,1.58);
  box(oak,[-4.45,1.546,6.794],1.412,.093,.891);
  for(const i of [-1,1])for(const j of [-1,1])box(jade,[-4.45+i*.598,1.098,6.794+j*.332],.107,.92,.109);
  turn(b,cream,[-4.272,1.593,6.8],[[.124,0],[.261,.128],[.257,.14],[.212,.114],[0,.102]]);
  for(let i=0;i<7;i++){
    const a=i*2.4;
    b.addOwned(new T.SphereGeometry(.074,9,6),i%3 ? "#ac3026":"#a0b754",
      [-4.272+.15*Math.cos(a),1.792+.041*Math.sin(i*5),6.8+.15*Math.sin(a)]);
  }
  flowers(b,-.578,1.58,9.246,.083);
  box(brass,[-3.22,3.092,7.1],.031,.324,.032);
  turn(b,"#ffe2a6",[-3.22,2.938,7.1],[[0,.011],[.208,-.156],[.144,-.194],[0,-.218]]);
}
