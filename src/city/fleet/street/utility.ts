import * as T from "three";
import { circle, type P } from "../panels";
import type { Shell } from "./coachwork";

export function westfalia(s:Shell) {
  const {skin,solo,start:a,end:b,m,waist,panel}=s;
  // Cream upper section wraps onto the nose, up to the curved windshield.
  const stripe=s.points.map(x=>[0,.16,.66,1].map((t):P=>{
    const y=waist(x)-.118+t*.094;
    const base=panel(x,0)[1];
    return [x,y,panel(x,(y-base)/(waist(x)-.024-base))[2]+.01];
  }));
  skin.surface(m.ivory,stripe);
  skin.surface(m.chrome,stripe.map(row=>row.slice(0,2).map(([x,y,z])=>[x,y,z+.005])));
  for(const x of [a,b]) solo.box(m.ivory,x+Math.sign(x)*.007,waist(x)-.062,0,.021,.102,2*(s.width(x)-.02));
  for(const sign of [-1,1]) {
    const x=sign<0 ? a:b;
    const bumper=(height:number,d:number):P[]=>[[x+sign*d,height,0],[x+sign*d,height,.664],
      [x+sign*(d-.043),height,.782],[x-sign*.156,height,.858],[x-sign*.241,height,.862]];
    skin.surface(m.ivory,[bumper(.238,-.041),bumper(.253,.016),bumper(.374,.016),bumper(.401,-.052)]);
    skin.surface(m.black,[bumper(.293,.021),bumper(.332,.021)]);
  }
  solo.box(m.black,a-.019,.951,0,.031,.188,1.057);
  for(let j=0;j<6;j++) solo.box(m.steel,a-.039,.884+.027*j,0,.009,.009,1.03);
  for(const [r,d,mat] of [[.117,.025,m.chrome],[.098,.037,m.lens],[.084,.044,m.led]] as const)
    skin.face(mat,circle(22,(u,v)=>[a-d,.658+r*u,.566+r*v]));
  skin.box(m.signal,a-.016,.958,.593,.036,.102,.129);
  const roundel=(r:number)=>circle(28,(c,b)=>[a-.045,.669+r*c,r*b]);
  solo.surface(m.chrome,[roundel(.119),roundel(.103)],true);
  skin.rod(m.chrome,[a-.045,.761,.044],[a-.045,.67,0],.012);
  skin.rod(m.chrome,[a-.045,.68,0],[a-.045,.582,.043],.012);
  skin.rod(m.chrome,[a-.045,.582,.043],[a-.045,.718,.094],.012);
  skin.box(m.black,b+.003,.684,.571,.026,.372,.154);
  skin.box(m.signal,b+.021,.794,.571,.021,.12,.132);
  skin.box(m.brake,b+.021,.647,.571,.021,.157,.132);
  skin.box(m.ivory,b+.021,.536,.571,.021,.053,.132);
  solo.box(m.black,b+.014,.713,0,.022,.194,.393);
  solo.box(m.ivory,b+.03,.715,0,.013,.149,.327);
  solo.box(m.chrome,b+.024,.864,0,.051,.036,.195);
  solo.box(m.dark,b+.01,.464,0,.023,.011,1.026);
  skin.box(m.black,b+.009,.742,.489,.017,.572,.008);
  for(let i=0;i<6;i++) solo.box(m.pad,b+.018,.508+i*.022,0,.012,.009,.742);
  for(let i=0;i<8;i++) {
    const x=1.593+i*.04;
    skin.rod(m.pad,[x,1.345,s.width(x)-.041],[x+.042,1.73,s.width(x)-.072],.011);
  }
  // Closed fibreglass pop-top, separate front luggage tray and rain gutters.
  const shell=(x:number,h:number):P[]=>[[x,1.875,.784],[x,h-.057,.746],[x,h-.016,.679],[x,h,0]];
  skin.surface(m.ivory,[shell(-1.019,1.96),shell(-.93,2.023),shell(-.67,2.055),shell(1.759,2.055),shell(1.95,1.988),shell(2.002,1.92)]);
  for(const x of [-1.014,2.002]) skin.face(m.ivory,[...shell(x,x<0 ? 1.96:1.92),[x,1.87,0]]);
  skin.box(m.black,.475,1.89,.788,2.965,.032,.02);
  skin.rod(m.chrome,[-1.89,1.909,.722],[-1.06,1.965,.722],.028);
  for(let i=0;i<5;i++) solo.box(m.ivory,-1.777+i*.157,1.973,0,.061,.046,1.472);
  // Curtains, galley and a folded bed behind the second bench.
  for(const x of [-.797,.151,.408,1.33]) for(let j=0;j<4;j++)
    skin.box(m.ivory,x+.034*j,1.486,.696+.009*(j%2),.034,.518,.022);
  solo.box(m.oak,.065,.654,.559,1.032,.638,.356);
  solo.box(m.ivory,.065,.985,.559,1.066,.047,.39);
  solo.box(m.leather,1.662,.841,0,.665,.198,1.421);
}

export function npr(s:Shell) {
  const {skin,solo,start:a,m}=s;
  const orange=new T.MeshStandardMaterial({name:"Courier",color:0xf16c26,side:T.DoubleSide});
  const graphite=new T.MeshStandardMaterial({name:"Livery",color:0x19475e,side:T.DoubleSide});
  solo.box(m.pad,.917,.616,0,4.194,.239,.96);
  skin.box(m.black,.86,.683,.526,4.283,.26,.122);
  skin.box(m.steel,-.303,.524,.78,1.057,.432,.443);
  for(const x of [-.652,.025]) skin.box(m.black,x,.529,.792,.051,.45,.448);
  skin.box(m.black,1.82,.859,.817,1.104,.107,.503);
  for(const x of [1.342,2.303]) skin.box(m.black,x,.586,.839,.074,.54,.466);
  solo.box(m.ivory,.891,1.997,0,4.158,2.214,2.134);
  for(const x of [-1.189,2.969]) skin.box(m.alloy,x,1.997,1.061,.071,2.23,.061);
  for(const y of [.935,3.075]) skin.box(m.alloy,.889,y,1.078,4.171,.09,.031);
  for(let j=0;j<17;j++) skin.box(m.steel,-1.041+j*.243,2.007,1.07,.006,2.01,.007);
  skin.box(graphite,.895,1.34,1.078,4.088,.394,.009);
  skin.box(orange,.895,1.595,1.078,4.088,.072,.009);
  for(let j=0;j<3;j++) {
    const x=-.785+j*.462;
    skin.face(j===2 ? orange:graphite,[[x,1.89,1.086],[x+.316,1.89,1.086],[x+.679,2.57,1.086],[x+.362,2.57,1.086]]);
  }
  // Ribbed roll-up door, fastening hardware, underride beam and marker lamps.
  solo.box(m.steel,2.99,1.942,0,.052,2.147,2.091);
  for(let j=0;j<13;j++) solo.box(m.ivory,3.019,1.02+j*.15,0,.021,.139,1.929);
  skin.box(m.chrome,3.03,1.986,1.021,.036,2.203,.097);
  skin.box(m.red,3.038,1.984,1.022,.039,1.85,.058);
  for(let j=0;j<6;j++) skin.box(m.ivory,3.061,1.205+j*.291,1.022,.009,.158,.059);
  solo.box(m.black,3.051,1.091,0,.036,.079,.315);
  skin.box(m.steel,2.946,.602,.643,.112,.58,.13);
  solo.box(m.steel,3.03,.344,0,.119,.113,2.039);
  skin.box(m.black,2.983,.784,.753,.133,.197,.571);
  for(let j=0;j<3;j++) skin.face(j===2 ? m.signal:m.brake,circle(14,(u,v)=>[3.058,.785+.064*u,.563+.175*j+.064*v]));
  for(const z of [.127,.746,.989]) {
    skin.box(m.brake,3.038,3.046,z,.044,.049,.084);
    skin.box(m.signal,-1.224,3.046,z,.044,.049,.084);
  }
  // Cab-over: a deep step beneath each door, tiered grille and vertical lamps.
  solo.box(m.pad,a-.005,.832,0,.031,.529,1.127);
  for(let i=0;i<4;i++) solo.box(m.alloy,a-.029,.643+i*.108,0,.03,.046,1.144);
  solo.box(m.black,a-.004,.441,0,.038,.146,1.242);
  solo.box(m.steel,a-.019,1.169,0,.023,.07,.41);
  skin.box(m.lens,a-.009,.761,.696,.026,.468,.241);
  for(const h of [.647,.791]) skin.box(m.led,a-.027,h,.696,.019,.118,.198);
  skin.box(m.signal,a-.024,.921,.696,.021,.092,.199);
  for(let j=0;j<2;j++) skin.box(m.steel,-2.647,.376+j*.156,.955,.322,.057,.147);
  const cap=(x:number,y:number,z:number):P[]=>[[x,2.199,z],[x,y-.065,z],[x,y-.016,z-.089],[x,y,0]];
  skin.surface(m.paint,[cap(-2.559,2.262,.808),cap(-2.104,2.544,.862),cap(-1.469,2.915,.961),cap(-1.328,2.956,.983)]);
  skin.rod(m.steel,[-2.868,1.785,.911],[-2.918,1.79,1.134],.024);
  skin.rod(m.steel,[-2.918,1.79,1.134],[-2.918,1.398,1.134],.024);
}
