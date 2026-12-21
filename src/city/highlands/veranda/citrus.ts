import * as T from "three";
import {model} from "../../harbor/model";
import {upper} from "../floors";
import {brass,ink,white,oak,type House} from "../houseKit";
import {turn,leaf,ring,flowers,type Builder} from "../interiors/decor";

const syrup="#f5bc3d",rim="#ffcf53";
const top=upper+.768,table=-2.91;

function wheel(m:Builder,x:number,y:number,z:number,r:number){
  m.add(new T.CylinderGeometry(r,r,.012,18),rim,[x,y,z]);
  m.add(new T.CylinderGeometry(.91*r,.91*r,.013,18),white,[x,y,z]);
  for(let j=0;j<8;j++){
    const a=Math.PI*.25*j;
    m.faces("#ffe168",[[x,y+.007,z],[x+.83*r*Math.cos(a+.04),y+.007,z+.83*r*Math.sin(a+.04)],
      [x+.83*r*Math.cos(a+.73),y+.007,z+.83*r*Math.sin(a+.73)]]);
  }
}

export function citrusBar(h:House,s:number){
  const m=model(),z=s*2.42;
  turn(m,ink,[table,upper,z],[[0,.011],[.307,.011],[.307,.037],[.084,.087],[.049,.609],[.313,.728],[0,.73]]);
  for(let j=0;j<3;j++)ring(m,brass,[table,upper+.11+j*.021,z],.066,.008);
  m.add(new T.CylinderGeometry(.526,.511,.046,32),white,[table,top-.023,z]);
  ring(m,brass,[table,top-.019,z],.517,.013);
  h.solid(table,z,.937,.919,top,upper);
  const v=z-.148*s;
  flowers(m,table-.04,top,z+.352*s,.088,"#246a6b");
  m.add(new T.CylinderGeometry(.279,.278,.017,32),oak,[table,top+.009,v]);
  ring(m,brass,[table,top+.021,v],.27,.009);
  const a=top+.02,glassX=table+.122;
  for(const dx of [-.038,.042]){
    wheel(m,table+dx,a+.008,v+.153*s,.052);
    leaf(m,[table,a+.015,v+.119*s],s*1.471+dx*17,.118,.048,.026,"#73a449");
  }
  const glass=new T.MeshStandardMaterial({color:"#d7f4f5",transparent:true,opacity:.262,
    side:T.DoubleSide,depthWrite:false,roughness:.156});
  const tumbler=model();
  turn(tumbler,white,[glassX,a,v],[[0,0],[.062,0],[.066,.184],[.061,.184],[.059,.014],[0,.014]],24);
  for(const y of [.012,.18])ring(m,brass,[glassX,a+y,v],.065,.0036);
  m.span("#f86b48",[glassX-.026,a+.025,v-.029*s],[glassX+.092,a+.267,v-.018*s],.009);
  h.decor(tumbler,"Garden balcony / glass",glass);
  h.decor(m,"Garden balcony / marble table");
  const pitcher=model();
  turn(pitcher,"#197175",[0,0,0],[[0,0],[.09,0],[.11,.123],[.064,.267],[.085,.292],[.079,.299],[.067,.288],[.043,.239],[0,.237]],24);
  ring(pitcher,brass,[0,.291,0],.082,.006);
  ring(pitcher,brass,[0,.046,0],.098,.005);
  for(let j=0;j<8;j++)ring(pitcher,white,[0,.087+j*.011,0],.105-.00178*Math.abs(3-j),.0026);
  pitcher.add(new T.TorusGeometry(.076,.012,6,14).scale(.84,1.14,1),brass,[-.097,.172,0]);
  pitcher.span("#197175",[.063,.241,0],[.128,.303,0],.043);
  const pot=h.movable(h.room,pitcher,"Garden balcony / turquoise pitcher");
  const water=new T.MeshBasicMaterial({color:syrup});
  const pour=new T.Mesh(new T.CylinderGeometry(.0074,.0056,1,8),water);
  const drink=new T.Mesh(new T.CylinderGeometry(.061,.057,1,18),water);
  drink.name="Garden balcony / lemonade";
  pour.name="Garden balcony / pouring";
  const fruit=model();
  wheel(fruit,.014,.005,0,.037);
  for(let j=0;j<4;j++)leaf(fruit,[-.02,.004,0],j*1.81,.037,.028,.014,"#67ad39");
  const mint=h.movable(h.room,fruit,"Garden balcony / mint");
  h.room.add(pour,drink);

  let now=0,started=-Infinity,full=false;
  function service(){
    const busy=now-started<(full ? 2.55:.94);
    return {line:busy ? (full ? "Pouring over fresh mint...":"Fresh Meyer lemon and mint."):
      full ? "Meyer lemon / garden mint":"Press of the day / Meyer lemon",action:full ? "Sip lemonade":"Pour lemonade",
      use(){
        if(busy)return full ? "A moment for the pour.":"Finishing your lemonade.";
        full=!full;
        started=now;
        return full ? "Meyer lemonade with a sprig of mint.":"Cool and tart, with a little honey.";
      }};
  }
  function update(t:number,near:boolean){
    now=t;
    if(!near && !pot.visible)return;
    pot.visible=near;
    const age=t-started;
    const tilt=full ? T.MathUtils.smoothstep(age,.03,.723)-T.MathUtils.smoothstep(age,1.81,2.53):0;
    const fill=full ? T.MathUtils.smoothstep(age,.664,1.829):1-T.MathUtils.smoothstep(age,.04,.861);
    const angle=-1.22*tilt;
    // Rotate about the spout, not the foot of the jug, so the stream
    // stays centred above the tumbler for the duration of the pour.
    const tipX=table+.002+.112*tilt,tipY=a+.303+.154*tilt;
    pot.position.set(tipX-.128*Math.cos(angle)+.303*Math.sin(angle),tipY-.303*Math.cos(angle)-.128*Math.sin(angle),v);
    pot.rotation.z=angle;
    const depth=fill*.145;
    mint.visible=drink.visible=near && depth>.001;
    drink.scale.y=depth;
    drink.position.set(glassX,a+.014+depth/2,v);
    mint.position.set(glassX,a+.014+depth,v);
    pour.visible=near && tilt>.934;
    pour.scale.y=tipY-a-.014-depth;
    pour.position.set(tipX,tipY-pour.scale.y*.5,v);
  }
  update(0,true);
  return {service,update};
}
