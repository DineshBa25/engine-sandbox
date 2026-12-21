import * as T from "three";
import {model} from "../harbor/model";
import {soft,turn,type Builder} from "../highlands/interiors/decor";
import {charcoal,sand,ivory,cedar,type Kit} from "./kit";
import {rack,control,platformName} from "./service";

const red="#ae2e23",metal="#acb8bc",tire="#202021",slate="#334243",yellow="#f5aa32";

function fourPost({b,lit,root,sign}:Kit){
  const lift=model(),{u,v,span,half,h}=rack;
  for(const s of [-1,1]){
    const z=v+s*half;
    lift.box(charcoal,[u,.097,z],span*2,.142,.241);
    lift.box(metal,[u,.121,z+s*.137],span*2,.042,.025);
    for(const d of [-1,1]){
      const x=u+d*span;
      b.box(slate,[x,.035,z],.527,.068,.48);
      for(const a of [-1,1])for(const t of [-1,1])
        b.add(new T.CylinderGeometry(.031,.031,.059,6),metal,[x+.193*a,.071,z+.163*t]);
      b.box(red,[x,1.575,z],.238,3.15,.27);
      b.box(charcoal,[x,3.148,z],.282,.123,.323);
      b.box(metal,[x-d*.126,1.561,z],.051,3.12,.173);
      for(let j=0;j<14;j++)b.box(charcoal,[x-d*.149,.41+j*.183,z],.021,.043,.071);
      for(const y of [.497,2.469]){
        b.box(charcoal,[x,y,z],.25,.483,.278);
        for(let j=-1;j<=1;j++)b.box(yellow,[x,y+j*.154,z],.262,.081,.286);
      }
      lift.box(slate,[x,.229,z],.313,.394,.361);
      lift.box(yellow,[x,.349,z],.321,.067,.369);
    }
    const x=u+s*.736;
    lift.box(slate,[x,h-.073,v],.533,.146,4.924);
    lift.box(yellow,[x+s*.261,h-.039,v],.04,.079,4.909);
    lift.box(yellow,[x,h+.076,v-2.392],.529,.164,.094);
    for(let i=0;i<42;i++)lift.box(metal,[x,h,v-2.321+i*.113],.452,.014,.042);
    lift.box(steelBlue,[x,h+.063,v+2.29],.54,.136,.104);
  }
  const panel=control;
  soft(b,charcoal,[panel.u,1.277,panel.v],.372,.666,.19,.037);
  b.box(metal,[panel.u,1.266,panel.v+.098],.291,.52,.017);
  for(const s of [-1,1]){
    const y=1.27+s*.127;
    b.add(new T.CylinderGeometry(.074,.074,.044,16).rotateX(Math.PI/2),charcoal,[panel.u,y,panel.v+.114]);
    lit.add(new T.CylinderGeometry(.053,.053,.054,16).rotateX(Math.PI/2),s>0 ? "#68ebad":"#fa4431",
      [panel.u,y,panel.v+.133]);
  }
  b.box(charcoal,[panel.u,1.817,panel.v],.716,.201,.089);
  sign(panel.u,1.817,panel.v+.048,.681,.169,0,"LIFT   /   01");
  const mesh=new T.Mesh(lift.finish(),new T.MeshStandardMaterial({vertexColors:true,metalness:.24,roughness:.44,
    emissive:"#251910"}));
  mesh.name=platformName;
  root.add(mesh);
}

const steelBlue="#3c545a";

function drawers(b:Builder,x:number,z:number,width:number,y:number,paint:string){
  b.box(charcoal,[x,y+.491,z],width,.923,.648);
  for(let i=0;i<6;i++){
    const cy=y+.127+i*.143;
    b.box(paint,[x,cy,z+.326],width-.034,.127,.06);
    b.box(metal,[x,cy+.029,z+.367],width*.859,.037,.022);
    b.box(sand,[x+width*.34,cy-.027,z+.361],.156,.029,.013);
  }
  b.box(cedar,[x,y+.991,z],width+.011,.101,.776);
}

function tools({b,lit,sign}:Kit){
  b.box(charcoal,[13,2,-18.684],10.818,4,.191);
  for(const s of [-1,1]){
    const x=13+s*3.284;
    b.box("#537073",[x,1.984,-18.483],3.613,3.237,.131);
    b.box(charcoal,[x,1.773,-18.382],3.39,1.164,.074);
    for(let j=0;j<11;j++) {
      const u=x-1.442+j*.143;
      const length=.198+j*.024;
      const y=2.174-length/2;
      b.box(metal,[u,y,-18.324],.029,length,.03);
      for(const d of [-1,1]){
        const rad=.034+.00143*j;
        b.add(new T.TorusGeometry(rad,.012,4,9,d<0 ? 6.283:4.367).rotateZ(-.68),metal,[u,y+d*length/2,-18.324]);
      }
    }
    for(let i=0;i<7;i++){
      const u=x+.182+i*.168;
      b.box(metal,[u,1.944,-18.314],.021,.367,.024);
      soft(b,i%2 ? red:yellow,[u,2.187,-18.308],.083,.202,.079,.035);
      b.box(charcoal,[u,2.104,-18.302],.094,.028,.091);
    }
    for(let j=0;j<3;j++) {
      const u=x+(j-1)*1.193;
      drawers(b,u,-18.167,1.178,.074,j===1 ? red:slate);
      b.box(steelBlue,[u,2.742,-18.329],1.17,.736,.399);
      b.box(sand,[u,2.747,-18.1],1.132,.701,.069);
      b.box(charcoal,[u,2.476,-18.04],.672,.048,.044);
    }
    lit.box(ivory,[x,2.313,-18.176],3.546,.046,.092);
    for(let j=0;j<7;j++) {
      const p:[number,number,number]=[x+.63+j*.129,1.107,-18.088];
      turn(b,[red,steelBlue,sand][j%3],p,[[.052,0],[.052,.204],[.039,.236],[0,.236]],10);
      b.box(charcoal,[p[0],1.355,p[2]],.055,.039,.049);
      b.box(sand,[p[0],1.213,p[2]+.044],.078,.067,.018);
    }
    for(let j=0;j<8;j++){
      const u=x-1.43+j*.123;
      b.add(new T.CylinderGeometry(.029+j*.003,.028+j*.003,.101,8),metal,[u,1.166,-17.994]);
      b.add(new T.CylinderGeometry(.021,.022,.007,8),charcoal,[u,1.216,-17.994]);
    }
    b.box(red,[x,3.421,-18.294],3.644,.52,.312);
    sign(x,3.398,-18.127,3.46,.412,0,s===1 ? "PARTS   /   TOOLS":"SERVICE   /   08");
  }
  b.box("#4c615e",[13,1.81,-18.37],2.943,3.511,.441);
  for(let i=0;i<12;i++)b.box(steelBlue,[13,.34+i*.231,-18.128],2.841,.202,.059);
  lit.box(ivory,[13,3.594,-18.276],2.866,.072,.093);
  sign(13,3.246,-18.141,2.8,.532,0,"GLASSHOUSE   /   MX-5");
}

function trolley(b:Builder){
  const x=17.474,z=-14.97;
  drawers(b,x,z,1.231,.134,red);
  for(const s of [-1,1])for(const t of [-1,1])
    b.add(new T.CylinderGeometry(.081,.081,.064,10).rotateX(Math.PI/2),tire,[x+s*.498,.09,z+t*.24]);
  b.box(slate,[x,1.196,z],1.018,.079,.548);
  for(let j=0;j<10;j++){
    const u=x-.439+j*.097;
    b.box(metal,[u,1.244,z],.049,.039,.219+.014*j);
    b.box(j%2 ? red:yellow,[u,1.251,z+.149],.068,.042,.133);
  }
  for(let n=0;n<3;n++){
    const p:[number,number,number]=[x,.139+n*.232,z-.627];
    turn(b,tire,p,[[.223,-.099],[.31,-.108],[.343,-.087],[.343,.074],[.317,.109],[.219,.103],[.223,-.099]],26);
    for(const d of [-1,0,1])b.add(new T.TorusGeometry(.342,.006,4,26).rotateX(Math.PI/2),"#14191c",[p[0],p[1]+d*.039,p[2]]);
  }
}

export function workshop(k:Kit){
  const {b,lit}=k;
  b.box(slate,[13,.005,-15.327],10.72,.019,6.986);
  for(const s of [-1,1]){
    b.box(sand,[13+s*1.972,.017,-15.105],.067,.013,5.871);
    b.box(charcoal,[13+s*1.986,3.918,-15.36],.343,.201,6.151);
    lit.box(ivory,[13+s*1.986,3.804,-15.36],.161,.054,6.04);
  }
  for(let j=0;j<27;j++)b.span(yellow,[8.11+j*.369,.014,-12.06],[8.271+j*.369,.014,-11.894],.063);
  fourPost(k);
  tools(k);
  trolley(b);
}
