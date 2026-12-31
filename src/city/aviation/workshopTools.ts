import * as T from "three";
import type {Batch} from "./bayPavement";
import type {obstacles} from "../plan";
import {workshop as site} from "./farmGround";

const pine="#bf8851",timber="#996134",steel="#9aa8ab",iron="#303e40",red="#a83822",rubber="#22262a";
export function workshopTools(b:Batch,solids:ReturnType<typeof obstacles>){
  const {box,span}=b;
  const block=(x:number,z:number,w:number,d:number,h:number)=>
    solids.add(site.x+x,site.z+z,w,d,site.level+h);
  // Concrete expansion joints and painted guides pick out the central bay.
  box("#9d9285",[0,-.123,0],20,.18,13);
  for(const side of [-1,1]){
    box("#f5c15a",[1.481,-.026,side*2.24],17.038,.014,.109);
    for(const x of [-9.48,-7.79,-2.72,2.72,7.79,9.48]){
      box(timber,[x,2.438,6.133*side],.223,4.925,.25);
      block(x,6.133*side,.223,.25,4.91);
      box(iron,[x,4.868,side*3.13],.185,.154,6.27);
      span(timber,[x,4.865,6.022*side],[x,7.246,0],.158);
      span(timber,[x,4.841,3.984*side],[x,6.571,1.664*side],.12);
      if(side>0)box(timber,[x,6.031,0],.135,2.334,.135);
    }
    for(const x of [-6.6,0,6.6]){
      const z=side*2.821;
      for(const d of [-1,1])box(iron,[x+.771*d,4.962,z],.027,1.326,.027);
      box(iron,[x,4.335,z],2.159,.119,.378);
      for(const d of [-1,1])box("#fff4d3",[x,4.255,z+d*.083],2.039,.063,.093);
    }
    // Ribbed steel storage lockers with paired latch plates and vents.
    const z=side*4.478;
    box("#27595b",[-9.306,1.12,z],.884,2.306,2.716);
    for(let i=-1;i<=1;i++){
      const a=z+i*.898;
      box("#56817c",[-8.826,1.161,a],.076,2.139,.871);
      box(iron,[-8.772,1.105,a+.28],.061,.212,.098);
      box(steel,[-8.734,1.10,a+.28],.023,.136,.023);
      for(let j=0;j<4;j++)box(iron,[-8.78,1.789+j*.079,a],.022,.025,.493);
    }
    block(-9.274,z,.955,2.716,2.27);
  }
  box("#edbb5e",[-6.979,-.026,0],.107,.014,4.36);

  // Laminated worktop, peg rail, spanners, bench vise and tool drawers.
  box(timber,[-9.169,.958,0],1.147,.115,5.529);
  box("#785538",[-9.091,.162,0],.997,.081,5.349);
  box("#6f837e",[-9.661,1.842,0],.144,1.617,5.55);
  for(const s of [-1,1]){
    box(iron,[-8.757,.443,2.618*s],.112,.956,.134);
    box(iron,[-9.543,.443,2.618*s],.112,.956,.134);
    box(steel,[-9.555,1.834+s*.704,0],.083,.075,5.534);
  }
  for(let i=0;i<10;i++){
    const z=-1.106+i*.231,y=2.184,h=.363+.029*i;
    box(iron,[-9.51,y,z],.18,.041,.041);
    box(steel,[-9.486,y-h/2,z],.042,h,.052);
    for(const side of [-1,1])b.addOwned(new T.TorusGeometry(.062,.021,5,12,
      side<0 ? 4.771:Math.PI*2).rotateZ(-.817).rotateY(Math.PI/2),steel,[-9.486,side<0 ? y-h:y,z]);
  }
  const blue="#396480";
  box(blue,[-8.785,1.124,1.862],.41,.211,.254);
  for(const x of [-8.94,-8.644]){
    box(blue,[x,1.265,1.86],.122,.399,.278);
    box(steel,[x,1.481,1.86],.148,.051,.31);
  }
  box(steel,[-8.565,1.195,1.861],.31,.052,.052);
  box(steel,[-8.427,1.16,1.861],.04,.404,.04);
  block(-9.09,0,1.33,5.536,1.52);
  box("#ede6cd",[-9.545,1.569,-2.276],.119,.292,.203);
  box("#344342",[-9.476,1.569,-2.276],.056,.183,.116);
  // Small-parts trays beneath the bench and a run of drivers in a timber rack.
  for(let i=0;i<6;i++){
    const z=-2.015+i*.729;
    box(i%2 ? "#496668":"#786147",[-9.095,.37,z],.86,.334,.678);
    box("#e1d9ba",[-8.654,.39,z],.036,.111,.297);
    const a=-2.044+i*.121;
    box(steel,[-9.425,1.584,a],.028,.361,.028);
    box(i%2 ? red:"#deb84a",[-9.425,1.846,a],.065,.211,.064);
  }
  box(pine,[-9.46,1.728,-1.749],.198,.054,.899);
  // Wall-mounted hose reel with a feed pipe and hanging nozzle.
  const reel=new T.TorusGeometry(.355,.037,7,24);
  for(const s of [-1,1])box(iron,[1.325+s*.169,1.21,-6.097],.067,.589,.393);
  for(let i=0;i<5;i++)b.add(reel,"#d27222",[1.325,1.278,-5.97+i*.071]);
  reel.dispose();
  b.addOwned(new T.CylinderGeometry(.236,.236,.492,14).rotateX(Math.PI/2),"#2e6672",[1.325,1.278,-5.89]);
  span("#d27222",[1.68,1.278,-5.694],[1.708,.593,-5.723],.071);
  box(steel,[1.71,.52,-5.719],.088,.178,.085);
  block(1.325,-5.939,.819,.689,1.69);
  for(const [x,z] of [[-5.27,4.393],[3.97,-4.812]]){
    box(red,[x,.639,z],1.634,.993,.816);
    box(rubber,[x,1.172,z],1.73,.076,.897);
    for(let j=0;j<6;j++){
      const y=.261+j*.151;
      box("#be3e2c",[x,y,z-Math.sign(z)*.429],1.524,.137,.064);
      box(steel,[x,y+.025,z-Math.sign(z)*.484],1.227,.036,.058);
    }
    for(const u of [-.715,.715])for(const v of [-.281,.281])
      b.addOwned(new T.CylinderGeometry(.099,.099,.087,10).rotateX(Math.PI/2),rubber,[x+u,.069,z+v]);
    block(x,z,1.73,.982,1.21);
  }

  // Open shelving carries oil jugs and parts bins below the windows.
  for(const x of [-4.31,0,4.31]){
    const z=5.469;
    for(const u of [-1.834,1.834])for(const v of [-.433,.433])
      box(iron,[x+u,.873,z+v],.104,1.81,.098);
    for(let k=0;k<=2;k++){
      const y=.193+.769*k;
      box(pine,[x,y,z],3.743,.103,.994);
      for(let i=0;i<5 && k<2;i++){
        const u=x-1.394+.676*i;
        if(k===1){
          box(i%2 ? "#527f68":"#c19647",[u,y+.299,z],.346,.493,.38);
          box(iron,[u+.083,y+.578,z],.097,.09,.12);
          box("#e3d4b6",[u,y+.259,z-.191],.241,.157,.014);
        }else{
          box(k ? "#426673":"#845035",[u,y+.24,z],.582,.381,.814);
          box(iron,[u,y+.313,z-.41],.162,.083,.023);
          box("#e5d7bb",[u,y+.159,z-.412],.295,.086,.023);
        }
      }
    }
    block(x,z,3.817,1.012,1.78);
  }
  // A radial section, from bead to shoulder, with three tread grooves.
  // Revolve one shared profile instead of joining overlapping ring meshes.
  const section=[
    [.216,-.113],[.25,-.13],[.353,-.139],[.398,-.133],[.421,-.113],
    [.425,-.067],[.413,-.064],[.413,-.053],[.425,-.051],
    [.425,-.009],[.413,-.006],[.413,.006],[.425,.009],
    [.425,.051],[.413,.053],[.413,.064],[.425,.067],
    [.421,.113],[.398,.133],[.353,.139],[.25,.13],[.216,.113],[.216,-.113]
  ].map(([r,y])=>new T.Vector2(r,y));
  const tyre=new T.LatheGeometry(section,24);
  for(const [x,n] of [[-6.63,4],[-5.68,3],[-4.72,5]]){
    for(let i=0;i<n;i++)b.add(tyre,rubber,[x,.106+i*.278,-5.19]);
    block(x,-5.19,.85,.85,n*.278);
  }
  tyre.dispose();
}
