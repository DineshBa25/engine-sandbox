import * as T from "three";
import {soft,ring,turn,leaf,type Builder} from "../../highlands/interiors/decor";
import {gold,ivory} from "../kit";
import {annex,type Garage} from "../sites";

const ink="#182332",scarlet="#d94538";
const details={
  Vault:["#062d2a","#66edbf","ALDER RESERVE","Cut stones and crystal"],
  Jazz:["#350f24","#ff9a69","BLUE NOTE ROOM","A trio after dark"],
  Paint:["#132542","#6ccbff","BEACON STUDIO","The colour collection"],
  Tea:["#45192b","#ffb18d","LE VERGER","Tea and patisserie"],
  Reef:["#0c2a48","#54ffdd","ALDER REEF","Meet the shoal"],
  Wash:["#172d3b","#9ddfff","STUDIO EAST","Drive-in detailing"],
  Stars:["#1e163b","#91dfff","AURORA SKY","A theatre of stars"],
  Bowl:["#3d1030","#fc9188","RIALTO LANES","Three duckpin lanes"],
  Grill:["#411619","#ff8652","EMBER","Three courses on fire"],
  Dive:["#082d42","#64efea","ORCA LOUNGE","Hydrophones and the pod"],
} as const;
export function show(g:Garage){
  const wing=annex(g,g.levels);
  const id=wing?.stop??"Wash";
  const [base,tint,name,note]=details[id];
  return {id,base,tint,name,note};
}

type V=[number,number,number];
// Small sculptures inside the street vitrines, all baked into the
// existing two lobby geometry batches. Coordinates are local to the foyer.
export function miniature(b:Builder,lit:Builder,g:Garage,x:number,y:number,z:number) {
  const {id,tint}=show(g);
  const p=(u:number,h:number,d=0):V=>[x+u,y+h,z+d];
  function ball(c:string,u:number,h:number,r:number,d=0){
    b.add(new T.SphereGeometry(r,16,10).scale(1,1,.298),c,p(u,h,d));
  }
  if(id==="Stars"){
    ball("#c77b4c",-.043,.033,.491);
    b.add(new T.TorusGeometry(.69,.061,6,48).rotateX(1.292).rotateZ(-.395).scale(1,1,.363),gold,p(-.043,.033));
    lit.add(new T.TorusGeometry(.759,.015,6,52).rotateX(1.292).rotateZ(-.395).scale(1,1,.363),tint,p(-.043,.033));
    for(const [u,h,r] of [[-.5,.619,.113],[.418,-.576,.158]])ball(ivory,u,h,r);
  }else if(id==="Grill"){
    turn(b,scarlet,p(0,-.486),[[0,0],[.287,.012],[.614,.286],[.671,.393],[0,.393]],32);
    ring(b,gold,p(0,-.147),.648,.029);
    for(let i=-2;i<=2;i++){
      const u=.2*i,h=.695-.135*Math.abs(i);
      lit.add(new T.OctahedronGeometry(.168).scale(.598,h*3,.843).rotateZ(-.071*i-.174),i%2 ? tint:"#ffca63",p(u,h*.326));
    }
    for(let i=0;i<3;i++)b.span(gold,p(-.582+i*.098,-.51,-.191),p(.339+i*.098,-.51,-.191),.032);
  }else if(id==="Bowl"){
    for(const [u,h] of [[0,0],[.398,-.127],[-.398,-.127]]){
      turn(b,ivory,p(u,h),[[.138,-.33],[.196,-.19],[.192,.02],[.117,.24],[.087,.349],
        [.133,.501],[.105,.588],[0,.616]]);
      ring(b,scarlet,p(u,h+.314),.096,.027);
    }
    ball("#91314c",-.18,-.361,.32,-.207);
    for(let i=0;i<3;i++)ball(ink,-.18+.093*Math.cos(i*2.094),-.32+.093*Math.sin(i*2.094),.034,-.303);
  }else if(id==="Vault"){
    const point=(j:number,r:number,h:number)=>p(r*Math.sin(Math.PI*j/6),h,r*.602*Math.cos(Math.PI*j/6));
    for(let i=0;i<12;i++){
      const t=point(i,.37,.491),u=point(i+1,.37,.491),v=point(i,.664,.171),w=point(i+1,.664,.171);
      const c=[tint,"#237667","#6ca983","#b5f9d7"];
      b.faces(c[i%4],[t,v,w,p(0,-.687),w,v]);
      b.faces(c[(i+1)%4],[w,u,t]);
      b.span(gold,t,v,.014);
      b.span(gold,v,p(0,-.687),.014);
    }
  }else if(id==="Tea"){
    turn(b,ivory,p(-.09,-.42),[[.199,0],[.436,.141],[.513,.499],[0,.501]],24);
    ring(b,gold,p(-.09,.033),.514,.021);
    b.add(new T.TorusGeometry(.21,.051,6,24),ivory,p(.405,-.152));
    for(let i=-1;i<=1;i++)leaf(b,p(-.09,.092),i*2.334,.41,.395+.085*i,.188,"#4a945a");
  }else if(id==="Jazz"){
    for(let i=0;i<2;i++){
      const u=i*.624-.348,h=i ? .277:.08;
      b.add(new T.SphereGeometry(.217,14,8).scale(1,.627,.38).rotateZ(.381),gold,p(u,h-.455));
      b.box(gold,p(u+.166,h),.064,.921,.093);
    }
    lit.span(tint,p(-.199,.464),p(.473,.677),.117);
    b.span(gold,p(-.199,.319),p(.473,.532),.041);
  }else if(id==="Paint"){
    for(let i=0;i<7;i++){
      const a=(i-3)*.386;
      const u=.465*Math.sin(a),h=.465*Math.cos(a)-.351;
      soft(b,["#ba2121","#da6e32","#edc458","#67b64c","#328795","#2740a1","#973570"][i],
        p(u,h,-.039*i),.272,1.106,.05,.021,0,0,-a);
      ball(ivory,u*1.71,h+(h+.351)*.71,.055,-.039*i-.026);
    }
    ball(gold,0,-.351,.073,-.292);
  }else if(id==="Reef"){
    for(const d of [-1,1]){
      const h=.317*d;
      b.add(new T.SphereGeometry(.307,16,10).scale(1.587,.713,.612),d>0 ? "#ef7642":tint,p(-d*.092,h));
      b.faces(gold,[p(.198*d,h),p(.688*d,h+.258),p(.688*d,h-.258)]);
      ball(ink,-d*.389,h+.039,.059,-.138);
      for(let i=-1;i<=1;i++)b.box(ivory,p(.078*i,h),.029,.318,.354);
    }
  }else if(id==="Wash"){
    turn(b,tint,p(0,-.627),[[0,0],[.264,.055],[.414,.271],[.42,.49],[.253,.852],[0,1.33]],24);
    for(let i=-2;i<=2;i++)lit.add(new T.TorusGeometry(.138-.028*Math.abs(i),.014,6,20),
      ivory,p(Math.sin(i*1.77)*.569,.292*i,-.246));
  }else{
    for(const r of [.28,.547,.605])lit.add(new T.TorusGeometry(r,.023,6,32),tint,p(0,0));
    for(const d of [-1,1]){
      b.faces(d===1 ? gold:scarlet,[p(-.137,.077,-.064),p(.137,-.077,-.064),p(d*.346,d*.685,-.064)]);
    }
  }
}
