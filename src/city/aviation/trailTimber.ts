import * as T from "three";
import {trailhead} from "../orchardEntry";
import type {obstacles} from "../plan";
import type {Lamp} from "./bayLights";
import type {Batch} from "./bayPavement";
import {fieldRise} from "./farmGround";
import {apiary,hives,trailLamps} from "./meadowTrail";

const iron="#323e3c",cedar="#945934",oak="#a87141",honey="#c18b54",brass="#b99854";
type Solids=ReturnType<typeof obstacles>;

function arch(b:Batch,solids:Solids,lamp:Lamp){
  const {fence:x,z,opening}=trailhead;
  for(const s of [-1,1]){
    const u=z+s*opening/2;
    b.box(cedar,[x,1.494,u],.269,3.31,.26);
    b.box("#95816b",[x,.095,u],.356,.465,.36);
    for(const y of [.33,2.18,3.04])b.box(iron,[x,y,u],.288,.083,.286);
    for(const t of [-1,1]){
      b.box(brass,[x+t*.15,2.18,u],.027,.044,.047);
      b.span(oak,[x+t*.34,3.1,u],[x+t*.139,2.43,u],.093);
      b.box(iron,[x+s*.323,3.116,z+t*1.65],.117,.157,.11);
    }
    b.box(oak,[x+.294*s,3.127,z],.153,.184,3.77);
    b.box(honey,[x,2.724+.336*s,z],.306,.095,2.82);
    b.box(iron,[x+.187*s,3.039,z],.092,.093,2.516);
    b.box("#ffd688",[x+.19*s,2.978,z],.067,.04,2.461);
    lamp(-z,x+s*.22,2.95,"#ffe3a2",.59);
    // Shielded square lantern on the approach face. The hood and
    // fasteners stay inside the width of the stone plinth below.
    const face=x-.315;
    b.box(iron,[x-.147,1.866,u],.046,.417,.16);
    b.box(iron,[x-.227,1.703,u],.165,.049,.085);
    b.box(iron,[face,1.717,u],.224,.064,.238);
    b.box("#ffd688",[face,1.877,u],.157,.254,.161);
    for(const a of [-1,1])for(const d of [-1,1])
      b.box(iron,[face+a*.087,1.873,u+d*.089],.024,.276,.024);
    b.box(brass,[face,2.009,u],.234,.037,.241);
    b.box(iron,[face,2.062,u],.315,.076,.315);
    b.box(iron,[face,2.122,u],.131,.045,.14);
    lamp(-u,face-.05,1.877,"#ffe1a5",.39);
    solids.add(x,u,.36,.36,3.43);
    solids.add(face,u,.315,.315,2.15,1.68);
  }
  for(let i=-5;i<=5;i++)b.box(honey,[x,3.255,z+.332*i],1.14,.109,.115);
  b.box(iron,[x,2.724,z],.22,.584,2.84);
  solids.add(x,z,1.14,3.74,3.33,2.327);
}

function hiveBoxes(b:Batch,solids:Solids){
  const paint=["#ebc156","#8db8aa","#d4773b","#b5ce80","#75a6c2","#eeb662","#c98468"];
  for(const [i,{x,z}] of hives.entries()){
    const y=fieldRise(x,z)-.09;
    for(const side of [-1,1]){
      for(const k of [-1,1])b.box(cedar,[x+.216*side,y+.096,z+k*.221],.068,.33,.078);
      b.box(oak,[x+.214*side,y+.26,z],.077,.086,.734);
    }
    // Brood boxes, shallower supers, recessed handles and telescoping caps.
    b.box("#59412b",[x,y+.318,z],.548,.041,.636);
    b.box(honey,[x,y+.335,z-.36],.562,.033,.183);
    b.box("#382d17",[x,y+.359,z],.482,.054,.598);
    let level=.379;
    for(let j=0;j<3+i%2;j++){
      const h=j<2 ? .24:.158;
      b.box(j===1 ? "#f6e6b8":paint[i],[x,y+level+h/2,z],.508,h-.009,.608);
      b.box("#775441",[x,y+level,z],.5,.013,.601);
      for(const s of [-1,1]){
        b.box("#665036",[x,y+level+h*.59,z+s*.305],.189,.037,.009);
        b.box("#f2dda7",[x,y+level+h*.72,z+s*.31],.211,.021,.033);
      }
      level+=h;
    }
    b.box("#485954",[x,y+level,z],.567,.055,.665);
    b.box("#b5b9b2",[x,y+level+.036,z],.596,.04,.695);
    b.box("#b56b45",[x+.06,y+level+.103,z],.223,.095,.115);
    solids.add(x,z,.61,.86,y+level+.15,y-.06);
  }
}

function cabinet(b:Batch,solids:Solids,lamp:Lamp){
  const {x,z}=apiary;
  for(const s of [-1,1]){
    const u=x+1.148*s;
    b.box(cedar,[u,1.033,z],.159,2.46,.18);
    b.box("#95816b",[u,.066,z],.26,.392,.32);
    b.box(iron,[u,.294,z],.191,.094,.203);
    b.span(honey,[u,.42,z],[u-.418*s,.915,z],.087);
    b.box("#283d34",[x+s*.828,1.34,z-.09],.52,.626,.117);
    for(let j=0;j<4;j++)b.box("#487166",[x+s*(.636+j*.128),1.34,z-.15],.117,.602,.019);
    b.box(oak,[x+s*.554,1.34,z-.142],.038,.502,.093);
    // Two green standing seam roof slopes with a shared ridge.
    const slope=-s*.267;
    b.addOwned(new T.BoxGeometry(1.489,.08,1.18).rotateZ(slope),"#355047",[x+s*.708,2.394,z]);
    b.span(oak,[x,2.54,z-.536],[x+s*1.414,2.156,z-.536],.082);
    for(let j=-2;j<=2;j++)
      b.span("#517065",[x,2.646,z+j*.255],[x+1.431*s,2.255,z+j*.255],.026);
    b.box(iron,[x+s*1.172,2.155,z],.154,.146,1.02);
  }
  b.faces("#a87141",[[x-1.357,2.13,z-.07],[x,2.51,z-.07],[x+1.357,2.13,z-.07]]);
  b.box("#47705e",[x,1.401,z+.074],2.28,1.581,.064);
  b.box("#2d403b",[x,1.94,z-.123],2.232,.45,.217);
  b.box(cedar,[x,1.341,z],1.113,.587,.321);
  for(const s of [-1,1]){
    b.box(oak,[x,1.345+s*.255,z-.137],1.124,.059,.105);
    b.box(iron,[x,1.345+s*.307,z-.195],2.397,.048,.164);
    b.box(brass,[x,1.345+s*.307,z-.283],2.413,.017,.019);
  }
  b.box(oak,[x,.963,z-.066],2.512,.102,.548);
  b.box(honey,[x,.867,z],2.352,.09,.164);
  b.box(iron,[x,2.183,z-.34],1.14,.072,.128);
  b.box("#ffd688",[x,2.136,z-.346],1.07,.028,.087);
  lamp(-z+.394,x,2.11,"#ffdb90",.59);
  solids.add(x,z-.093,2.564,.559,2.68);
}

export function trailTimber(b:Batch,solids:Solids,lamp:Lamp){
  arch(b,solids,lamp);
  cabinet(b,solids,lamp);
  hiveBoxes(b,solids);
  for(const {x,z} of trailLamps){
    const y=fieldRise(x,z)-.09;
    b.box(cedar,[x,y+.363,z],.157,.995,.162);
    b.box(iron,[x,y+.827,z],.218,.058,.213);
    b.box("#ffd688",[x,y+.932,z],.143,.158,.142);
    b.box(iron,[x,y+1.023,z],.268,.047,.267);
    for(const s of [-1,1])b.box(iron,[x+s*.08,y+.932,z],.02,.164,.17);
    b.addOwned(new T.CylinderGeometry(.043,.194,.093,4).rotateY(Math.PI/4),iron,[x,y+1.092,z]);
    solids.add(x,z,.229,.22,y+1.151,y-.09);
    lamp(-z,x,.937+y,"#ffdc94",.46);
  }
}
