import * as T from "three";
import {model} from "../../harbor/model";
import {brass,ink,linen,oak,teal,walnut,white,type House} from "../houseKit";
import {flowers,ring,soft,turn,type Builder} from "../interiors/decor";
import {table,tray,stool,offset} from "./plan";

const gold="#edbb77",leather="#67372c",lacquer="#113f40";

function casket(b:Builder,h:House) {
  const {x,y,z,tilt}=tray;
  soft(b,walnut,[x+.022,.978,z],.314,.078,.613,.018);
  soft(b,brass,[x+.022,1.014,z],.291,.008,.598,.003);
  soft(b,leather,[x+.081,1.051,z],.152,.097,.548,.017);
  soft(b,walnut,[x+.028,y-.027,z],.042,.268,.598,.013,0,0,-tilt);
  soft(b,gold,[x+.014,y-.014,z],.006,.253,.579,.002,0,0,-tilt);
  soft(b,lacquer,[x+.011,y-.011,z],.006,.241,.569,.002,0,0,-tilt);
  for(let i=0;i<3;i++){
    const v=z+offset(i);
    soft(b,"#235558",[x+.009,y-.009,v],.009,.207,.143,.004,0,0,-tilt);
    soft(b,"#5a8580",[x+.008,y-.008,v],.011,.176,.057,.005,0,0,-tilt);
  }
  for(const s of [-1,1]){
    for(const v of [.077,.231])
      b.add(new T.BoxGeometry(.01,.234,.004).rotateZ(-tilt),brass,[x+.009,y-.009,z+s*v]);
    b.box(brass,[x+.077,1.045,z+s*.291],.052,.066,.012);
    b.box(gold,[x+.14,1.116,z+s*.282],.04,.245,.015);
  }
  soft(b,leather,[x+.152,1.14,z],.032,.282,.604,.011);
  soft(b,teal,[x+.133,1.14,z],.009,.264,.576,.004);
  h.glow.box("#ffebbe",[x+.12,1.259,z],.029,.01,.55);
  for(const s of [-1,1])soft(b,gold,[x-.136,.974,z+s*.159],.017,.039,.061,.007);
}

function perfume(b:Builder) {
  const x=table.x-.147,z=table.z+.796;
  soft(b,walnut,[x,.947,z],.303,.026,.47,.012);
  soft(b,gold,[x,.963,z],.299,.007,.462,.003);
  soft(b,"#644343",[x,.966,z],.282,.006,.447,.002);
  for(const [i,paint] of ["#853221","#d39755","#31635f","#d6ac98"].entries()){
    const u=x+(i>1 ? .053:-.045),v=z+(i%2 ? .087:-.087);
    const y=.969,r=.047,height=.081+.028*i;
    turn(b,paint,[u,y,v],[[r*.84,0],[r,.016],[r,height*.85],[r*.47,height],[0,height]]);
    ring(b,brass,[u,y+.016,v],r,.003);
    b.box(white,[u-r,y+height*.54,v],.006,.039,.047);
    b.box(leather,[u-r-.004,y+height*.57,v],.002,.005,.028);
    turn(b,brass,[u,y+height,v],[[.017,0],[.018,.017],[.028,.019],[.029,.027],[0,.027]]);
    b.add(new T.DodecahedronGeometry(.028),i%2 ? gold:ink,[u,y+height+.045,v]);
  }
}

function readingLamp(b:Builder,h:House) {
  const x=table.x+.052,z=table.z-.818;
  turn(b,brass,[x,.936,z],[[.172,0],[.176,.027],[.143,.04],[.106,.044],[.047,.093],[.033,.536],[0,.537]]);
  turn(b,lacquer,[x,1.023,z],[[.076,0],[.118,.113],[.075,.239],[.034,.272]]);
  ring(b,gold,[x,1.135,z],.117,.006);
  const y=1.436;
  turn(h.glow,"#ffe5b4",[x,y,z],[[.207,0],[.146,.247],[0,.247]],40);
  for(let j=0;j<32;j++){
    const a=j*Math.PI/16,dx=Math.sin(a),dz=Math.cos(a);
    b.span("#e1bf85",[x+dx*.212,y,z+dz*.212],[x+dx*.149,y+.247,z+dz*.149],.009);
  }
  ring(b,brass,[x,y,z],.212,.007);
  ring(b,gold,[x,y+.247,z],.15,.007);
  b.add(new T.SphereGeometry(.025,12,8),brass,[x,y+.261,z]);
  h.lighting.light(x,z,1.4);
}

export function cabinet(h:House){
  const b=model(),{x,z}=table;
  h.solid(x,z,.851,2.492,.932);
  soft(b,walnut,[x,.745,z],.803,.293,2.482,.05);
  soft(b,brass,[x,.887,z],.846,.044,2.511,.021);
  soft(b,linen,[x,.918,z],.847,.038,2.513,.018);
  soft(b,teal,[x-.037,.94,z],.596,.007,1.006,.003);
  for(const s of [-1,1]){
    const v=z+s*.919;
    soft(b,walnut,[x,.434,v],.721,.641,.548,.038);
    soft(b,ink,[x,.118,v],.706,.087,.511,.034);
    for(let i=-6;i<=6;i++)b.box(oak,[x-.362,.393,v+.039*i],.018,.486,.023);
    b.box(brass,[x-.377,.401,v],.018,.223,.026);
    b.span(brass,[x+.229,.267,v],[x+.229,.267,z],.042);
  }
  for(let i=-1;i<=1;i++){
    const v=z+i*.788;
    soft(b,oak,[x-.4,.755,v],.044,.216,.768,.019);
    soft(b,leather,[x-.419,.755,v],.013,.179,.722,.005);
    soft(b,gold,[x-.448,.757,v],.059,.026,.273,.011);
  }
  casket(b,h);
  readingLamp(b,h);
  perfume(b);
  flowers(b,x+.21,.94,z+.928,.117,leather);
  const u=stool.x;
  h.solid(u,z,.568,.588,.651);
  turn(b,brass,[u,.069,z],[[.273,0],[.284,.023],[.274,.079],[.209,.108]]);
  turn(b,lacquer,[u,.168,z],[[.245,0],[.278,.286],[.25,.337]]);
  for(let i=0;i<36;i++){
    const a=Math.PI*i/18;
    b.span("#236561",[u+.249*Math.cos(a),.174,z+.249*Math.sin(a)],[u+.281*Math.cos(a),.453,z+.281*Math.sin(a)],.019);
  }
  turn(h.cloth,teal,[u,.448,z],[[.268,0],[.296,.052],[.297,.139],[.256,.181],[.133,.19],[0,.186]],36);
  for(const y of [.454,.558])ring(b,brass,[u,y,z],.295,.009);
  h.decor(b,"Suite / lake dressing table");
}
