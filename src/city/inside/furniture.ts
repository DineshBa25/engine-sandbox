import * as T from "three";
import {airframe,dimensions,propeller} from "../aviation/airframe";
import {flightLine} from "../aviation/pattern";
import {seeded} from "../plan";
import type {Kit} from "./kit";
import type {Bay,Layout} from "./layout";
import {bathroom} from "./washroom";
import {kitchen} from "./kitchen";
import {crop} from "./marketSigns";
import {checkout} from "./shopping";

const coal="#20272d",ivory="#fff4df",brass="#c9924b",leaves=["#284e3b","#57733a","#799452","#3f764f"];
const sides=[-1,1];

export function furnish(k:Kit,plan:Layout,b:Bay){
  const {box,lit,ball,round,ring,padded}=k;
  const {ink,wood,stone,rust,gold}=plan.palette;
  const colors=[gold,stone,ink,rust,ivory,brass,"#6f8382","#3c584a"];
  const rand=seeded(b.id+1);
  const pick=()=>colors[Math.floor(rand()*colors.length)];
  const {kind,turn}=b;
  const rotated=Math.abs(turn)===1;
  const w=rotated ? b.d:b.w,d=rotated ? b.w:b.d;
  if(kind==="counter" && plan.market)return checkout(k,b,plan.palette);
  const wide=["stacks","tools","cases","map","nursery","bench","counter","kitchen","market","tickets","bank"].includes(kind);
  const sx=Math.min(w/3.4,wide ? 1.46:1.16),sz=Math.min(d/2.6,1.17);
  k.local(b.x,b.z,-turn*Math.PI/2,sx,sz);
  if(kind==="plane"){
    const model=flightLine[b.id%flightLine.length],{hub}=dimensions(model.kind);
    const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    k.local(b.x,b.z,-turn*Math.PI/2);
    k.attach(new T.Mesh(airframe(model),mat),0,0,0);
    k.attach(new T.Mesh(propeller(),mat),-3.139,hub,0);
    return;
  }
  const rug=()=>{
    box(ink,0,.012,0,3.39,.018,2.59);
    box(gold,0,.023,0,3.25,.011,2.42);
    box(rust,0,.031,0,3.19,.008,2.36);
    for(const s of sides)for(let i=-6;i<=6;i++){
      if(b.id%3===0)box(i%2 ? ink:gold,i*.224,.037,s*.988,.11,.008,.258);
      else box(stone,i*.224,.037,s*1.071,.078,.008,.108,0,0,Math.PI/4);
    }
  };
  function plant(x:number,y:number,z:number,h:number){
    const pot=rand()<.5 ? rust:stone;
    round(pot,x,y+h*.148,z,h*.292,h*.3,h*.292);
    round(gold,x,y+h*.26,z,h*.314,h*.027,h*.314);
    round(wood,x,y+h*.302,z,h*.241,.014,h*.241);
    for(let i=0;i<11;i++){
      const a=i*2.4,l=.34+rand()*.39,r=.11+rand()*.057;
      ball(leaves[i%4],x+Math.sin(a)*h*r,y+(.26+l*.47)*h,z+Math.cos(a)*h*r,h*.112,h*l,h*.081,
        -Math.sin(a)*.72,Math.cos(a)*.72);
    }
  }
  function table(x:number,z:number,w:number,d:number,h:number,top=wood){
    for(const i of sides)for(const j of sides)box(coal,x+w*.416*i,h/2,z+d*.39*j,.064,h,.064);
    box(top,x,h,z,w,.106,d);
    box(brass,x,h-.067,z,w*.97,.03,d*.97);
  }
  function chair(x:number,z:number,s:number){
    for(const a of sides)for(const c of sides)box(wood,x+a*.216,.212,z+c*.188,.05,.424,.05);
    box(ink,x,.47,z,.571,.141,.545);
    box(ink,x,.755,z+.26*s,.55,.56,.105,0,s*.097);
    box(brass,x,.93,z+.289*s,.556,.027,.107);
  }
  function lamp(x:number,y:number,z:number){
    round(brass,x,y+.044,z,.279,.083,.279);
    round(coal,x,y+.283,z,.028,.48,.028);
    lit("#ffe4ac",x,y+.545,z,.373,.309,.373);
    round(wood,x,y+.706,z,.381,.02,.381);
  }
  function screen(x:number,y:number,z:number,w:number){
    box(coal,x,y,z,w,.61*w,.074);
    lit("#24526a",x,y,z+.041,.93*w,.523*w,.013);
    for(let i=0;i<7;i++){
      const t=(.11+rand()*.31)*w;
      lit(i%3 ? "#73c3c5":gold,x+(i-3)*.109*w,y-.214*w+t*.5,z+.052,.072*w,t,.013);
    }
  }
  function cushion(x:number,y:number,z:number,c:string){
    padded(c,x,y,z,.49,.48,.225,(rand()-.5)*.64,-.24);
    ball(gold,x,y,z+.109,.031,.031,.031);
  }
  function stillLife(){
    box(coal,0,.451,.69,1.55,.086,.73);
    for(const s of sides) box(wood,.55*s,.227,.69,.092,.436,.613);
    for(let i=0;i<3;i++)box(pick(),-.39,.53+i*.067,.686,.41,.06,.311,0,0,i*.21);
    plant(.41,.498,.67,.53);
  }
  switch(kind){
    case "bath":
      bathroom(k,plan,b);break;
    case "kitchen":
      kitchen(k,plan,b);break;
    case "hearth":
      box(ink,0,1.096,0,3.22,2.192,2.18);
      for(let i=0;i<9;i++)for(let j=-2;j<=2;j++){
        if(i<4 && Math.abs(j)<2)continue;
        box((i+j)%3 ? stone:"#af9378",j*.639,.117+i*.236,1.095,.619,.219,.135);
      }
      box(wood,0,1.017,.002,3.39,.144,2.531);
      box(coal,0,.488,1.098,1.929,.841,.137);
      box(wood,0,.239,1.174,1.591,.131,.14);
      box(coal,0,1.603,1.141,1.761,.872,.063);
      box(rust,0,1.608,1.191,1.632,.776,.032);
      ball(gold,.244,1.687,1.223,.472,.418,.023);
      for(let i=-4;i<=4;i++)box(ink,i*.179,1.37,1.254,.25,.244,.03,.748);
      plant(-1.204,1.064,.411,.704);
      for(let i=0;i<3;i++)round(ink,1.02+i*.148,1.18,.59,.103,.21+i*.075,.12);
      break;
    case "media":
      box(coal,0,.989,-.599,3.313,1.971,.172);
      box("#141c24",0,1.34,-.447,2.353,1.435,.074);
      box(gold,0,.653,-.399,.153,.028,.013);
      box(wood,0,.267,.111,3.317,.522,1.971);
      for(let j=-5;j<=5;j++) box(ink,j*.277,.276,1.098,.032,.424,.108);
      for(const s of sides){
        box(coal,s*1.427,.927,.158,.324,.831,.623);
        for(let i=0;i<2;i++)ring(gold,s*1.427,.772+.363*i,.513,.193,.21,.234);
      }
      break;
    case "aquarium":
      box(wood,0,.367,0,3.282,.729,2.34);
      box("#10415b",0,1.295,-1.15,3.181,1.181,.122);
      for(let i=-6;i<=6;i++){
        const x=i*.222;
        ball(i%2 ? "#578f61":"#509882",x,.881,(rand()-.5)*1.36,.172,.295+rand()*.611,.152,rand()-.5);
      }
      for(const s of sides){
        k.glass("#48bbcb",0,1.294,s*1.129,3.22,1.192,.045);
        box(ink,s*1.621,1.291,0,.077,1.161,2.283);
      }
      lit("#93feff",0,1.842,.001,3.219,.032,2.312);
      box(ink,0,1.92,0,3.292,.141,2.337);
      break;
    case "island":
      box(ink,0,.492,0,2.946,.989,1.859);
      for(let j=-5;j<=5;j++)box(wood,j*.259,.512,.936,.216,.849,.042);
      box(stone,0,1.014,0,3.35,.092,2.416);
      round(wood,.621,1.112,0,.759,.117,.847);
      for(let i=0;i<7;i++)
        ball(i%2 ? rust:gold,.621+.213*Math.cos(i),1.226,.213*Math.sin(i),.215,.182,.222);
      plant(-1.06,1.058,.12,.811);
      break;
    case "wardrobe":
      box(wood,0,1.11,0,3.291,2.22,2.073);
      for(let j=-1;j<=1;j++){
        box(j ? ink:stone,j*1.058,1.149,1.027,1.007,2.06,.148);
        box(gold,j*1.058+.287,1.122,1.163,.044,.509,.089);
      }
      break;
    case "atelier":
      rug();
      for(const s of sides)box(wood,s*.506,.953,-.516,.09,1.92,.094,s*.212);
      box(wood,0,.758,-.35,1.94,.082,.404);
      box(ivory,0,1.428,-.411,1.566,1.293,.086);
      for(let i=0;i<7;i++)ball(pick(),(rand()-.5)*.976,1.176+rand()*.442,-.341+i*.021,.555,.344,.024,i*.971);
      table(.966,.636,1.164,.527,.731);
      round(ink,1.137,.919,.641,.249,.286,.216);
      for(let i=-2;i<=2;i++)box(gold,1.141+i*.044,1.165,.651,.016,.314,.028,-i*.253);
      chair(-.356,.683,1);
      plant(-1.282,0,-.216,1.36);
      break;
    case "sofa":case "armchair":{
      rug();
      const n=kind==="sofa" ? 3:1;
      const length=n*.747;
      box(wood,0,.185,-.52,length+.324,.22,1.1);
      padded(ink,0,.693,-1,length+.31,.925,.258,0,-.1);
      for(let i=0;i<n;i++){
        const x=(i-(n-1)*.5)*.747;
        padded(ink,x,.414,-.455,.737,.271,.892);
        padded(ink,x,.828,-.851,.74,.645,.285,0,-.13);
        box(gold,x,.326,-.009,.733,.014,.013);
      }
      for(const s of sides){
        padded(ink,s*(length*.5+.088),.488,-.481,.188,.639,1.046);
        if(n>1 || s===1)cushion(n>1 ? s*(length/2-.27):0,.793,-.599,s===1 ? stone:rust);
      }
      if(n>1 && b.id%2){
        padded(stone,.759,.555,-.284,.493,.036,.642);
        box(stone,.759,.418,.023,.491,.273,.029);
        for(const y of [.318,.359])box(rust,.759,y,.039,.491,.018,.009);
        for(let i=-5;i<=5;i++)box(stone,.759+i*.044,.259,.027,.017,.055,.014);
      }
      if(n===1){lamp(-1.12,0,-.62);plant(1.09,0,-.56,1.47);}
      if(n>1 && plan.style===3){
        padded(ink,-.868,.155,.531,.646,.287,1.068);
        padded(ink,-.868,.425,.531,.646,.291,1.068);
      }
      stillLife();break;
    }
    case "bed":
      rug();
      box(wood,0,.657,-1.153,2.19,1.32,.143);
      for(let i=-4;i<=4;i++)box(ink,i*.229,.931,-1.043,.218,.727,.136);
      box(wood,0,.267,.012,2.12,.38,2.245);
      padded(stone,0,.51,.017,2.076,.24,2.241);
      padded(ivory,0,.64,.306,2.13,.22,1.78);
      box(rust,0,.757,.811,2.148,.063,.551);
      for(const s of sides){
        box(gold,0,.794,.81+s*.209,2.151,.013,.025);
        padded(stone,s*.512,.734,-.768,.94,.314,.537,0,-.18,s*.06);
        table(s*1.38,-.85,.515,.583,.64);lamp(s*1.38,.7,-.85);
      }
      break;
    case "table":
      rug();table(0,0,2.69,1.02,.793);
      for(const s of sides)for(let i=-1;i<=1;i++){
        chair(i*.85,.86*s,s);
        round(ivory,i*.85,.858,.29*s,.315,.024,.315);
        round(stone,i*.85,.873,.29*s,.258,.01,.258);
        box(brass,i*.85+.221,.86,.29*s,.02,.016,.236);
      }
      plant(0,.852,0,.532);break;
    case "bench":
      for(const s of sides)box(coal,s*1.226,.249,0,.127,.5,1.18);
      for(let i=0;i<5;i++) box(wood,0,.496,.61-i*.28,3.05,.093,.25);
      for(let i=0;i<3;i++) box(wood,0,.651+i*.165,-.72,3.05,.145,.121);
      for(const s of sides)box(coal,s*1.226,.753,-.675,.09,.55,.091);
      break;
    case "desk":case "flight":
      table(0,-.432,2.98,1.057,.79);
      for(let i=-1;i<=1;i++){
        if(!i || kind==="flight"){
          box(coal,i*.948,1,-.66,.096,.382,.103);
          screen(i*.948,1.31,-.629,.901);
          box(ink,i*.948,.867,-.12,.697,.031,.221);
          for(let j=-3;j<=3;j++)box(stone,i*.948+.085*j,.887,-.12,.068,.011,.072);
        }
      }
      if(kind==="desk"){lamp(-1,.849,-.58);plant(1.12,.85,-.52,.734);}
      chair(0,.53,1);break;
    case "stacks":
      box(ink,0,1.06,-.48,3.19,2.12,1.249);
      for(let i=0;i<5;i++){
        box(wood,0,.108+.402*i,.344,3.25,.05,.719);
        for(let j=0;j<23;j++){
          const h=.166+rand()*.171,x=(j-11)*.134;
          box(pick(),x,.135+.402*i+h/2,.342,.12,h,.52);
          box(gold,x,.189+.402*i,.608,.106,.018,.018);
        }
      }
      for(const j of [-1,0,1])box(wood,j*1.577,1.06,.178,.065,2.12,1.14);
      box(wood,0,2.132,-.183,3.281,.075,1.765);
      break;
    case "fern":case "nursery":
      if(kind==="fern"){rug();plant(0,0,0,2.2);break;}
      box(wood,0,.19,0,3.29,.376,1.84);
      for(let i=-2;i<=2;i++)plant(i*.634,.37,(rand()-.5)*.72,.66+rand()*.96);
      break;
    case "map":case "art":
      box(wood,0,.099,0,2.64,.19,1.34);
      if(kind==="art"){
        box(stone,0,.58,0,1.22,.804,.96);
        const c=pick();
        ring(brass,0,1.537,0,1.55,1.12,1.08,.34);
        ring(c,0,1.55,0,1.13,.832,1.17,-.48,0,.94);
        ball(rust,0,1.542,0,.381,.381,.381);
      }else{
        box(coal,0,1.15,0,2.98,1.918,.244);
        box(stone,0,1.17,.13,2.841,1.723,.027);
        for(let i=0;i<5;i++){
          const h=.54+rand()*.9;
          box(pick(),(i-2)*.51-.079,1.138,.161,.272,h,.026,rand()*.25);
          box(ink,(i-2)*.51+.129,.771,.161,.085,.363,.023);
        }
        lit("#ffefc6",0,2.126,.144,2.72,.054,.24);
      }
      break;
    case "piano":
      box(coal,0,.876,-.632,2.58,1.09,.793);
      table(0,-.207,2.49,.442,.721,coal);
      for(let j=0;j<35;j++){
        const x=(j-17)*.066;
        box(ivory,x,.792,-.146,.062,.044,.32);
        if(![2,6].includes(j%7))box(coal,x+.032,.849,-.195,.04,.043,.202);
      }
      box(brass,0,.914,-.217,2.398,.047,.072);
      box(wood,0,1.121,-.177,.694,.394,.08);
      table(0,.631,1.339,.571,.431,ink);break;
    case "bike":
      for(const s of sides){
        ring(coal,s*.95,.515,.09,1.031,1.031,.936);
        round(ink,s*.95,.509,0,.125,.117,.125,0,Math.PI/2);
        for(let j=0;j<8;j++)box("#858985",s*.95,.517,.089,.014,.915,.018,j*Math.PI/8);
        box(rust,s*.47,.542,.091,.953,.092,.095);
      }
      box(rust,-.177,.959,.084,.091,1.013,.086,.319);
      box(rust,.741,.984,.087,.088,1.228,.091,.35);
      box(rust,.349,.91,.085,.083,1.059,.08,-.745);
      box(rust,.173,1.26,.087,1.018,.101,.078);
      box(coal,-.353,1.456,.081,.466,.103,.28);
      box(coal,.554,1.572,.091,.091,.091,.834);break;
    case "cases":
      for(const s of sides)for(let i=0;i<(s>0 ? 3:2);i++){
        const y=.321+i*.645,x=s*.748,c=pick();
        box(c,x,y,0,1.428,.624,1.849);
        for(const a of sides)box(coal,x+a*.48,y,0,.067,.638,1.877);
        box(stone,x,y,.937,.44,.244,.027);
        for(let j=0;j<7;j++)box(coal,x+(j-3)*.037,y,.953,.022,.128,.006);
      }
      break;
    case "oven":
      box(ink,0,1,0,2.39,2,1.519);
      box(coal,0,.79,.772,1.72,1.22,.085);
      lit("#e3823f",0,.718,.818,1.439,.843,.012);
      for(let j=-4;j<=4;j++)ball(j%2 ? gold:wood,j*.147,.454,.857,.189,.188,.18);
      box(wood,0,1.489,.879,2.603,.162,.401);
      break;
    default:{
      box(ink,0,.472,.216,3.071,.936,1.495);
      for(let i=-5;i<=5;i++)box(wood,i*.268,.496,.986,.243,.77,.065);
      box(stone,0,.989,.22,3.211,.127,1.734);
      box(gold,0,.859,.996,3.097,.033,.094);
      if(kind==="market"){
        const fruit=plan.market && crop(plan,b);
        for(let i=-2;i<=2;i++){
          box(wood,i*.618,1.117,.218,.58,.132,1.36);
          if(fruit){
            for(const s of sides){
              box(wood,i*.618+s*.279,1.222,.218,.022,.092,1.34);
              box(gold,i*.618,1.215,.218+s*.658,.55,.081,.023);
            }
          }
          for(let j=-1;j<=1;j++)for(let l=-2;l<=2;l++){
            const x=i*.618+j*.168,z=l*.219+.24;
            if(!fruit){
              ball([rust,"#b94323",gold,"#ecb239","#7ca449"][i+2],x,1.222,z,.186,.207,.17);
              continue;
            }
            const size=.124+rand()*.027;
            const h=size*(fruit[0]==="Pears" || fruit[0]==="Lemons" ? 1.27:.95);
            ball(fruit[rand()<.53 ? 1:2],x+.012*(rand()-.5),1.183+h/2,z+.062*(rand()-.5),size,h,size,.54*(rand()-.5));
          }
        }
      }else if(kind==="tools"){
        box(wood,0,1.57,-.68,3.191,1.193,.16);
        for(let i=-5;i<=5;i++){
          box(coal,i*.246,1.65,-.536,.049,.601,.057);
          box(pick(),i*.246,1.428,-.552,.104,.243,.117);
          box(stone,i*.246,1.927,-.536,.158,.082,.102);
        }
      }else{
        screen(.719,1.372,.282,.713);
        if(kind==="bank"||kind==="tickets"){
          for(const s of sides)box(coal,s*1.49,1.629,.043,.068,1.128,.065);
          k.glass(stone,0,1.75,.061,2.867,.859,.029);
          box(ink,0,2.171,.041,3.056,.134,.182);
        }else{
          for(let i=0;i<3;i++) round(i===1 ? ink:stone,-1.197+i*.232,1.187,.626,.169,.26,.169);
          lamp(-.24,1.064,.055);
        }
      }
    }
  }
}
