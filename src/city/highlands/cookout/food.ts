import * as T from "three";
import {brass,white} from "../houseKit";
import {leaf,ring,soft,turn,type Builder} from "../interiors/decor";

const roast="#8e371d",corn="#f5a12b",herbs=["#438447","#698b32","#417137"];
export function lemon(b:Builder,x:number,y:number,z:number,a:number,s=.049){
  b.add(new T.CylinderGeometry(s,s,.019,18).rotateX(a),"#ffad23",[x,y,z]);
  b.add(new T.CylinderGeometry(s*.9,s*.9,.021,18).rotateX(a),"#fff3b9",[x,y,z]);
  for(let j=0;j<7;j++){
    const g=new T.CylinderGeometry(s*.789,s*.789,.022,4,1,false,j*.898,.806);
    b.add(g.rotateX(a),"#ffcc35",[x,y,z]);
  }
}

// The same skewers are scaled and turned onto each guest's plate.
export function brochette(b:Builder,x:number,y:number,z:number,s=1){
  b.box("#e9bb66",[x,y,z],.012*s,.012*s,.52*s);
  for(let i=0;i<7;i++){
    const a=z+(i-3)*.053*s;
    if(i%2===0) {
      const tint=["#cf3e19","#5d9531","#f2a425","#ac3933"][i/2];
      soft(b,tint,[x,y,a],.129*s,.116*s,.033*s,.013*s,0,0,i*.48);
      b.box("#673522",[x+.029*s,y+.056*s,a],.056*s,.006*s,.013*s);
    } else {
      soft(b,i===3 ? roast:"#af592e",[x,y,a],.125*s,.117*s,.081*s,.024*s,0,0,.18);
      for(const d of [-1,1]){
        const g=new T.BoxGeometry(.013*s,.006*s,.061*s).rotateY(.173).rotateZ(.18);
        b.add(g,"#541c0d",[x+(.029*d-.011)*s,y+(.058+.005*d)*s,a]);
      }
    }
  }
}

export function maize(b:Builder,x:number,y:number,z:number,s=1){
  b.add(new T.CylinderGeometry(.061*s,.061*s,.313*s,12).rotateX(Math.PI/2),corn,[x,y,z]);
  for(let j=0;j<10;j++){
    const a=j*.6283;
    for(let i=0;i<10;i++){
      const color=(i*13+j*31)%17<2 ? "#aa4f16":(i+j)%3 ? "#ffd74a":"#ffb719";
      b.add(new T.IcosahedronGeometry(.021*s),color,
        [x+.059*s*Math.cos(a),y+.059*s*Math.sin(a),z+(i-4.5)*s*.0316]);
    }
  }
}

export function salad(b:Builder,x:number,y:number,z:number,r:number){
  for(let i=0;i<17;i++){
    const a=2.399*i,s=i/17;
    leaf(b,[x,y,z],a,r*(1.04-s*.52),r*(.15+.33*s),r*.232,herbs[i%3]);
    if(i%2===1)b.add(new T.IcosahedronGeometry(r*.164,1),i%3 ? "#db381d":"#f8831a",
      [x+Math.cos(a)*r*.628,y+r*.35,z+Math.sin(a)*r*.628]);
  }
}
export function dinner(b:Builder,x:number,y:number,z:number){
  brochette(b,x-.069,y+.045,z,.645);
  maize(b,x+.032,y+.05,z-.078,.564);
  salad(b,x+.061,y+.013,z+.071,.086);
  lemon(b,x+.071,y+.064,z+.018,.332,.044);
}
export function tart(b:Builder,x:number,y:number,z:number){
  turn(b,"#af5220",[x,y,z],[[.113,0],[.124,.049],[.115,.066],[0,.066]],32);
  turn(b,"#fbba42",[x,y,z],[[0,.065],[.112,.066],[.101,.074],[0,.075]],28);
  for(let i=0;i<14;i++){
    const a=i*Math.PI/7,u=x+.089*Math.cos(a),v=z+.089*Math.sin(a);
    turn(b,white,[u,y+.069,v],[[.021,0],[.023,.014],[.016,.021],[.016,.026],[.001,.039]],9);
    if(i%3===1)b.add(new T.IcosahedronGeometry(.016,1),"#3e3256",[u,y+.097,v]);
    b.add(new T.IcosahedronGeometry(.009),i%2 ? "#c32719":"#d9501b",
      [x+.145*Math.sin(a),y+.003,z+.145*Math.cos(a)]);
  }
  ring(b,brass,[x,y+.049,z],.122,.005);
  lemon(b,x,y+.109,z,.757);
  for(const d of [-1,1])leaf(b,[x,y+.078,z],d*.537,.067,.031,.02,herbs[0]);
}
