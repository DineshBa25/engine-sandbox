import * as T from "three";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
import type {LobbyPrints} from "../salonArt";
import {ring,soft,turn,type Builder} from "../../highlands/interiors/decor";
import {gold,ivory,charcoal} from "../kit";
import {podium} from "../valet";
import type {Hotel} from "../hotels";

export function valetDesk(group:T.Group,b:Builder,lit:Builder,h:Hotel,print:LobbyPrints) {
  const {u:x,d:z}=podium;
  const stain=["#69402d","#12494c","#5a272b","#293745"][h.style];
  soft(b,stain,[x,.737,z],.731,1.202,1.834,.059);
  b.box(charcoal,[x,.222,z],.776,.179,1.86);
  b.box(gold,[x,.34,z],.758,.044,1.856);
  for(let i=-10;i<=10;i++)b.box(i%5===0 ? gold:stain,[x+.371,.813,z+.084*i],.04,.874,.044);
  soft(b,ivory,[x,1.351,z],.866,.098,1.968,.042);
  b.box(gold,[x,1.272,z],.829,.048,1.945);
  lit.box("#ffd687",[x+.394,1.235,z],.038,.03,1.797);
  b.box(gold,[x+.41,.861,z],.067,.611,1.474);
  // Brass service bell, a numbered ticket book and a leather writing mat.
  const bell=z-.611;
  turn(b,gold,[x+.119,1.406,bell],[[.113,0],[.114,.027],[.104,.064],[.071,.102],[.01,.122],[.011,.145],[.033,.153],[0,.17]]);
  ring(b,charcoal,[x+.119,1.436,bell],.118,.011);
  soft(b,charcoal,[x,1.409,z+.044],.568,.023,.658,.01);
  soft(b,"#eed8b6",[x+.034,1.432,z+.038],.407,.034,.296,.012);
  for(let i=0;i<7;i++)b.box(stain,[x-.096+.038*i,1.45,z+.037],.006,.004,.243);
  b.box(gold,[x+.179,1.466,z+.025],.019,.016,.213);
  for(let i=0;i<4;i++)b.box(i%2 ? gold:stain,[x-.089,1.427+i*.033,z+.595],.312,.036,.23);
  // The porter stands between the counter and the illuminated key safe.
  const safe=x-1.57;
  b.box(stain,[safe,1.434,z],.297,2.593,1.892);
  b.box(charcoal,[safe+.157,1.728,z],.031,1.619,1.726);
  const keyRing=new T.TorusGeometry(.058,.011,4,12).rotateY(Math.PI/2);
  const tag=new RoundedBoxGeometry(.038,.163,.106,1,.016);
  for(let j=0;j<4;j++) {
    const y=1.056+j*.36;
    b.box(gold,[safe+.197,y+.234,z],.054,.038,1.744);
    for(let i=0;i<7;i++){
      if((j*4+i)%5===2)continue;
      const v=z+.238*(i-3);
      b.box(gold,[safe+.224,y+.136,v],.127,.024,.028);
      b.add(keyRing,gold,[safe+.256,y+.092,v]);
      b.add(tag,i%2 ? "#ae5733":"#628483",[safe+.256,y-.031,v]);
      b.box(ivory,[safe+.279,y-.031,v],.009,.038,.084);
    }
  }
  lit.box(ivory,[safe+.189,2.561,z],.104,.056,1.721);
  const map=print("valet",768,300,c=>{
    c.fillStyle="#14292c";c.fillRect(0,0,768,300);
    c.strokeStyle="#daab66";c.lineWidth=7;c.strokeRect(9,9,750,282);
    c.textAlign="center";
    c.fillStyle="#fff3cc";c.font="bold 128px Georgia, serif";c.fillText("VALET",384,155);
    c.fillStyle="#ffcc88";c.font="bold 45px sans-serif";c.fillText("PARKING   /   CLAIMS",384,237);
  });
  const sign=new T.Mesh(new T.PlaneGeometry(1.414,.548),new T.MeshBasicMaterial({map}));
  sign.position.set(x+.447,.861,z);
  sign.rotation.y=Math.PI/2;
  sign.name="Valet sign";
  group.add(sign);
}
