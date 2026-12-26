import * as T from "three";
import type {LobbyPrints} from "../salonArt";
import type {Hotel} from "../hotels";
import {gold} from "../kit";
import type {Builder} from "../../highlands/interiors/decor";

export function marquee(group:T.Group,b:Builder,lit:Builder,hotel:Hotel,print:LobbyPrints) {
  const aria=hotel.style===3,cassia=hotel.style===2;
  const dark=["#31201b","#072f38","#4a1927","#122541"][hotel.style];
  const metal=["#e5ae55","#fea96d","#ffba89","#afcfea"][hotel.style];
  const light=["#ffe4a6","#cbfff3","#ffe1bb","#c4f6ff"][hotel.style];
  const map=print("marquee/"+hotel.name,1536,192,c=>{
    c.fillStyle=dark;c.fillRect(0,0,1536,192);
    c.strokeStyle=metal;c.lineWidth=3;
    c.strokeRect(12,11,1512,171);
    c.textAlign="center";
    c.font=aria ? "500 86px sans-serif":"bold 88px Georgia,serif";
    c.fillStyle=light;
    c.fillText(hotel.name.toUpperCase().split("").join(aria ? "  ":" "),768,104,1124);
    c.font="bold 32px sans-serif";
    c.fillStyle=metal;
    c.fillText("V A L E T      /      A R R I V A L S",768,154);
    for(const x of [104,1432]) {
      c.save();c.translate(x,96);
      const mariner=hotel.style===1;
      if(mariner)for(const r of [10,39,45]){
        c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
      }
      const n=cassia ? 6:mariner ? 8:12;
      for(let j=0;j<n;j++){
        c.rotate(2*Math.PI/n);
        c.beginPath();
        if(cassia)c.ellipse(0,-32,17,27,0,0,Math.PI*2);
        else if(aria)c.ellipse(0,0,65,21,0,0,Math.PI*2);
        else if(mariner) {
          c.moveTo(0,-10);c.lineTo(0,-62);
          c.ellipse(0,-56,3,7,0,0,Math.PI*2);
        } else {
          c.moveTo(0,-61);c.lineTo(12,-27);c.lineTo(-12,-27);c.closePath();
        }
        c.stroke();
      }
      c.restore();
    }
  });
  const name=new T.Mesh(new T.PlaneGeometry(7.47,.938),new T.MeshBasicMaterial({map}));
  name.name="Lettering";name.rotation.y=Math.PI;name.position.set(15,4.538,-3.261);
  group.add(name);
  b.box(dark,[15,4.518,-3.221],10.37,1.135,.065);
  for(const s of [-1,1]) {
    for(let j=0;j<4;j++) {
      const y=4.529+(j-1.5)*.187;
      const l=1.041-Math.abs(j-1.5)*.216;
      b.box(metal,[15+s*4.374,y,-3.264],l,.046,.038);
    }
    b.box(metal,[15,4.52+s*.547,-3.26],10.419,.064,.189);
    for(let j=-22;j<=22;j++)lit.box(light,[15+.221*j,4.52+s*.541,-3.364],.074,.041,.032);
    for(const d of [0,-3.134]) {
      const x=15+4.328*s;
      b.box(gold,[x,3.999,d],.612,.081,.061);
    }
  }
}
