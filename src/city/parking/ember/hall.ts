import * as T from "three";
import {type Kit,ivory,gold} from "../kit";
import {hearth} from "../sites";
import {seeded} from "../../plan";
import {soft,turn,ring,leaf,flowers,type Builder} from "../../highlands/interiors/decor";
import {paintedScreen} from "./screen";
import {seats,chair,grill,plate} from "./plan";

const wood="#56281c",ink="#171a23",red="#aa3423",honey="#9e5530",jade="#104847",front=-Math.PI/2;
const light="#ffb95b",paper="#ffe3a2";

function lantern({b,lit}:Pick<Kit,"b"|"lit">,x:number,y:number,z:number,r:number,c:string){
  b.box(ink,[x,(4.4+y)/2,z],.022,4.4-y,.022);
  turn(lit,c,[x,y,z],[[.47*r,-1.44*r],[.93*r,-1.18*r],[r,-r],[r,r],[.93*r,r*1.18],[.47*r,r*1.44]],16);
  for(const s of [-1,1]){
    b.add(new T.CylinderGeometry(.61*r,.61*r,.198*r,14),ink,[x,y+s*1.43*r,z]);
    ring(b,gold,[x,y+s*r*1.41,z],r*.553,r*.044);
  }
  for(let i=-4;i<=4;i++)ring(b,"#863822",[x,y+i*.249*r,z],r,r*.023);
  b.add(new T.CylinderGeometry(.039*r,.145*r,.66*r,9),red,[x,y-r*1.83,z]);
}

export function grillFront(k:Kit){
  const {b,lit,sign}=k;
  const {entry:x,centre:z,door}=hearth;
  b.box(wood,[x-.17,3.87,z],.84,1.42,9.238);
  b.box(ink,[x-.641,3.804,z],.4,1.17,8.01);
  for(const y of [3.241,4.347])lit.box(light,[x-.848,y,z],.027,.019,7.83);
  sign(x-.864,3.822,z,4.045,.967,front,"E M B E R","B4    /    CHEF'S COUNTER",red);
  for(const d of [-1,1]){
    const v=z+d*(door+1.041);
    b.box(ink,[x-.2,1.59,v],.54,3.221,2.098);
    for(let j=-6;j<=6;j++)b.box(honey,[x-.496,1.59,v+.15*j],.16,3.167,.062);
    b.box(gold,[x-.519,1.556,z+d*door],.221,3.112,.104);
    sign(x-.62,.83,v,1.815,.457,front,d<0 ? "TEPPANYAKI":"OMAKASE",d<0 ? "SEA   /   LAND   /   GARDEN":"TAKE A SEAT AT THE GRILL",gold);
    lantern(k,x-.795,2.179,v,.479,"#ff522b");
    b.box(ink,[x-.79,3.912,v],.13,1.112,.152);
    lit.add(new T.TorusGeometry(.347,.016,5,32).rotateY(front),light,[x-.872,3.822,v]);
  }
  for(let i=-2;i<=2;i++){
    b.box(red,[x-.461,2.79,z+i*.816],.034,.84,.787);
    b.box(gold,[x-.48,2.542,z+i*.816],.018,.023,.793);
    lit.add(new T.TorusGeometry(.126,.013,6,18).rotateY(front),ivory,[x-.498,2.886,z+i*.816]);
  }
}

function grove(b:Builder,x:number,z:number,seed:number){
  const rand=seeded(seed);
  const wood="#482a23";
  b.span(wood,[x,.18,z],[x+.08,1.516,z+.22],.151);
  b.span(wood,[x+.08,1.48,z+.22],[x-.21,2.707,z],.116);
  for(let i=0;i<16;i++){
    const angle=i*2.4,u=x+.99*Math.cos(angle),v=z+.935*Math.sin(angle),h=1.824+i*.106;
    b.span(wood,i<8 ? [x+.08,1.478,z+.22]:[x-.21,2.634,z],[u,h,v],.051);
    for(let j=0;j<36;j++){
      const a=2.4*j,r=.514*rand();
      leaf(b,[u+r*Math.sin(a),h+rand()*.27,v+r*Math.cos(a)],a,.197+rand()*.218,.199*(rand()-.536),
        .133,["#ec561b","#b32919","#f59a29","#ffba4f","#872719"][j%5]);
    }
  }
}

function side(k:Kit,d:number){
  const {b,lit}=k;
  b.box(wood,[7.45,2.19,d*7.41],15,4.48,.12);
  b.box("#152626",[7.45,.154,d*5.91],15,.31,2.97);
  b.box(honey,[7.45,.163,d*4.477],15,.349,.097);
  lit.box(light,[7.45,.271,d*4.416],15,.028,.035);
  lit.box("#fcad62",[7.45,2.249,d*7.331],14.8,3.329,.078);
  for(let i=0;i<54;i++)b.box(i%6 ? wood:ink,[i*.278,2.18,d*7.276],i%6 ? .035:.122,4.396,.126);
  for(let i=0;i<11;i++)b.box(wood,[7.44,i*.331+.61,d*7.173],15,.047,.212);
  const rand=seeded(d+944);
  for(let i=0;i<89;i++){
    const x=.33+14.29*rand(),z=d*(4.782+rand()*1.993);
    b.add(new T.DodecahedronGeometry(.099+rand()*.24).scale(1,.577,1),i%2 ? "#5b5949":"#36373a",[x,.334,z]);
  }
  grove(b,1.622,d*4.181,556+d);
  grove(b,8.96,d*5.7,982+d);
  for(let i=0;i<4;i++)lantern(k,i*3.306+2.28,2.738,d*4.29,.353,"#ff6531");
  const x=5.553,z=d*3.549;
  for(const s of [-1,1]){
    const u=x+s;
    soft(b,jade,[u,.305,z],.607,.546,1.754,.086);
    soft(b,jade,[u+s*.239,.851,z],.158,.724,1.748,.069);
    for(let j=-3;j<=3;j++)b.box(gold,[u+s*.147,.873,z+j*.242],.013,.604,.009);
  }
  b.box(wood,[x,.426,z],.213,.853,1.211);
  soft(b,honey,[x,.821,z],1.282,.088,1.681,.038);
  flowers(b,x,.868,z,.096,red);
  for(const s of [-1,1])setting(b,x+s*.398,.868,z,s);
  lantern(k,x,2.219,z,.252,paper);
  const back=12.476;
  b.box(ink,[back,2.24,d*4.286],4.889,4.48,.179);
  for(let i=0;i<7;i++){
    const y=.381+i*.477;
    b.box(honey,[back,y,d*4.016],4.44,.075,.521);
    lit.box(light,[back,y-.047,d*3.86],4.39,.019,.028);
    for(let j=0;j<13;j++){
      const u=back+(j-6)*.328;
      const c=[ink,red,jade,ivory][Math.floor(rand()*4)];
      turn(b,c,[u,y+.04,d*4],[[.089,0],[.095,.194],[.039,.251],[.037,.337],[0,.337]],8);
      b.box(gold,[u,y+.184,d*3.909],.116,.12,.018);
    }
  }
}

function setting(b:Builder,x:number,h:number,z:number,d:number){
  b.box("#25212a",[x,h+.004,z],.483,.008,.717);
  turn(b,jade,[x,h+.01,z],[[0,0],[.158,0],[.213,.032],[.209,.043],[.157,.017],[0,.017]],32);
  ring(b,gold,[x,h+.052,z],.209,.005);
  for(const s of [-1,1]){
    const v=z+s*.287;
    turn(b,s<0 ? "#fce7c5":red,[x-.112*d,h+.01,v],[[.044,0],[.054,.101],[0,.101]]);
    ring(b,gold,[x-.112*d,h+.112,v],.051,.003);
    b.add(new T.CircleGeometry(.045,16).rotateX(-Math.PI/2),"#623415",[x-.112*d,h+.112,v]);
  }
  for(let i=0;i<2;i++){
    b.box("#c98148",[x+d*(.222+.017*i),h+.027,z],.009,.009,.32);
    b.box(red,[x+d*(.222+.017*i),h+.027,z+.131],.01,.01,.059);
    b.box(gold,[x+d*(.222+.017*i),h+.027,z+.104],.011,.011,.006);
  }
  b.box(ivory,[x+d*.231,h+.015,z-.099],.048,.017,.021);
}

function counter({b,lit,sign}:Kit){
  b.box(ink,[9.389,.456,0],1.58,.9,8.73);
  for(let j=-31;j<=31;j++)b.box(honey,[8.587,.455,j*.138],.063,.862,.057);
  for(const h of [.134,.76])lit.box(light,[8.544,h,0],.026,.021,8.58);
  b.box("#c7773c",[9.388,.915,0],1.685,.093,8.824);
  b.box(ink,[grill,.956,0],.964,.05,7.892);
  b.box("#514e51",[grill,.98,0],.848,.033,7.771);
  b.box(gold,[8.416,.236,0],.053,.062,7.48);
  for(const v of [-3.68,-1.03,1.03,3.68])b.box(gold,[8.521,.236,v],.23,.059,.065);
  for(const z of seats){
    for(const d of [-1,1])for(const s of [-1,1])
      b.span(wood,[chair+s*.239,.005,z+d*.243],[chair+s*.175,.531,z+d*.166],.068);
    soft(b,red,[chair,.566,z],.63,.167,.627,.068);
    soft(b,wood,[chair-.268,.772,z],.11,.543,.646,.05);
    soft(b,red,[chair-.21,.873,z],.061,.304,.61,.027);
    b.box(gold,[chair-.332,.933,z],.018,.016,.396);
    setting(b,plate,.963,z,-1);
  }
  for(let i=-1;i<=1;i++)for(const d of [-1,1]){
    const z=i*2.16+d*.746;
    turn(b,ink,[8.979,.962,z],[[.086,0],[.082,.139],[.049,.205],[0,.205]]);
    ring(b,gold,[8.979,1.129,z],.065,.008);
    b.box(red,[8.899,1.047,z],.022,.074,.081);
  }
  for(const d of [-1,1])flowers(b,8.995,.965,d*3.687,.182,jade);
  b.box(wood,[13.696,.451,0],1.415,.912,8.91);
  b.box(ink,[13.686,.942,0],1.582,.118,8.917);
  for(const d of [-1,1]){
    flowers(b,13.663,1.021,d*3.201,.311,ink);
    for(let i=0;i<3;i++)lantern({b,lit},12.16,2.47+.386*(i%2),d*(1.57+i*.839),.275,paper);
  }
  b.box(ink,[grill,3.97,0],1.516,.871,8.6);
  b.box(honey,[grill,3.385,0],2.13,.329,8.981);
  b.box(ink,[grill,3.17,0],2.319,.139,9.141);
  lit.box(paper,[grill,3.084,0],1.986,.044,8.654);
  for(let i=-17;i<=17;i++)b.box(gold,[8.618,3.403,i*.246],.056,.264,.043);
  sign(8.483,3.472,0,3.487,.854,front,"E M B E R","C H E F ' S    C O U N T E R",red);
}

export function hall(k:Kit){
  const {b,lit,root}=k;
  b.box("#42241f",[7.5,-.037,0],15,.084,14.88);
  b.box(ink,[7.5,4.44,0],15,.191,14.88);
  b.box(wood,[14.885,2.202,0],.381,4.436,14.88);
  for(let i=0;i<51;i++)b.box(i%3 ? wood:honey,[i*.289,4.215,0],.158,.279,14.885);
  for(let i=0;i<6;i++){
    b.box(ink,[7.5,4.072,(i-2.5)*1.437],14.962,.194,.126);
    lit.box(light,[7.5,3.964,(i-2.5)*1.437],14.943,.029,.056);
  }
  for(const d of [-1,1]){
    b.box(wood,[.137,2.23,d*4.785],.249,4.46,5.31);
    for(let i=0;i<4;i++){
      const x=i*2.426+1.304;
      lantern(k,x,3.16,d*1.689,.261,paper);
      b.box(wood,[x,.433,d*4.64],.45,.877,.461);
    }
    side(k,d);
  }
  counter(k);
  paintedScreen(root);
}
