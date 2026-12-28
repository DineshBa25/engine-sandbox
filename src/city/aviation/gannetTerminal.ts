import * as T from "three";
import {bay} from "../../aircraft/gannet";
import {canvasMap} from "../../aircraft/geometry";
import {model} from "../harbor/model";
import type {Lamp} from "./bayLights";
import {surface,type Batch} from "./bayPavement";

const steel="#9baeb8",rubber="#202b32",navy="#243849",glass="#346886",edge="#d1d9d9",teal="#087b80";
function lettering(root:T.Group,u:number,v:number,h:number,title:string,w:number,size:number){
  const map=canvasMap(512,128,c=>{
    c.fillStyle="#142938";c.fillRect(0,0,512,128);
    c.fillStyle="#ffc245";c.fillRect(0,0,9,128);
    c.fillStyle=title.length<4 ? "#ffcb51":"#f4fafb";
    c.textAlign="center";c.textBaseline="middle";
    c.font="bold 95px sans-serif";
    c.save();c.translate(256,69);c.scale(4*size/w,1);
    c.fillText(title,0,0,w/size*120);c.restore();
  });
  const sign=new T.Mesh(new T.PlaneGeometry(w,size),new T.MeshBasicMaterial({map,toneMapped:false}));
  sign.rotation.y=-Math.PI/2;
  sign.position.set(v,h,-u);
  root.add(sign);
}

function tower(b:Batch,u:number,v:number,lamp:Lamp){
  const tiers=[
    [17,12,14,7,navy],[8,5,56.5,42.25,edge],[6,16,9,75,navy],[16,17,3,81,edge],
    [14,17,6.5,85.75,glass],[18,16,2,90,navy],[9,8,4,93,edge],[.5,.4,16,103,navy]
  ] as const;
  // Only the exposed ledge joins adjacent tiers. Two complete end discs
  // would compete for depth across the full width of the control room.
  for(const [i,[bottom,top,height,y,color]] of tiers.entries()){
    b.addOwned(new T.CylinderGeometry(top,bottom,height,12,1,true),color,[v,y,-u]);
    const next=tiers[i+1]?.[0]??0;
    if(top===next)continue;
    const ledge=new T.RingGeometry(Math.min(top,next),Math.max(top,next),12);
    ledge.rotateX(top>next ? -Math.PI/2:Math.PI/2);
    b.addOwned(ledge,top>next ? color:tiers[i+1][4],[v,y+height/2,-u]);
  }
  for(let i=0;i<12;i++){
    const s=Math.sin(i*Math.PI/6),c=Math.cos(i*Math.PI/6);
    b.span(edge,[v+s*14,82,-u+14*c],[v+s*17,89,-u+17*c],.65);
    lamp(u-17*c,v+17*s,88,"#ffdeb0",1.8);
  }
  b.addOwned(new T.SphereGeometry(4,14,8),edge,[v,97,-u-5]);
  lamp(u,v,111,"#ff321c",2.7);
}

function bridge(b:Batch,u:number,lamp:Lamp){
  b.box(steel,[323.8,5,-u-15],13,3.3,3.4);
  b.box(glass,[323.8,5,-u-13.26],12.8,1.8,.1);
  b.box(glass,[323.8,5,-u-16.74],12.8,1.8,.1);
  b.box(steel,[317.6,5,-u-11.8],3.9,3.46,8.9);
  b.box(glass,[315.62,5,-u-11.8],.1,1.85,8.2);
  for(let i=0;i<6;i++)b.box(edge,[315.5,5,-u-8-i*1.5],.21,2.9,.11);
  b.box(rubber,[317.5,5,-u-7.44],3.5,3.2,1.6);
  for(let i=0;i<6;i++)b.box("#535d66",[317.5,5,-u-6.7-i*.26],3.61,3.31,.08);
  for(const z of [10,15]){
    b.box(navy,[317.6,1.85,-u-z],.9,3.6,.78);
    b.box(steel,[317.6,2.8,-u-z],1.17,1.12,1.02);
    for(const s of [-1,1])b.addOwned(new T.CylinderGeometry(.52,.52,.29,14).rotateX(Math.PI/2),
      rubber,[317.6,.52,-u-z+.5*s]);
  }
  lamp(u+7,315.8,6.5,"#ffb034",1.1);
}

function carts(b:Batch,u:number){
  for(let i=0;i<3;i++){
    const z=-u+24+i*3.5;
    b.box(navy,[305,.47,z],1.7,.26,3.2);
    b.box(i===1 ? teal:steel,[305,1.31,z],1.52,1.5,2.6);
    for(const a of [-1,1])for(const d of [-1,1])b.box(rubber,[305+.69*a,.24,z+1.1*d],.2,.49,.46);
  }
}

function serviceBay(b:Batch,u:number,lamp:Lamp){
  // B3 has two galleries to port. Keep the container train on the other
  // side, beyond the parked nose and the tug's turn.
  const amber="#ffb936",z=-u;
  for(const s of [-1,1]){
    b.box(steel,[325.91,4.27,z+s*2.66],.47,7.37,.22);
    b.box(navy,[325.37,8.02,z+s*2.74],1.24,.14,.61);
    b.box(edge,[325.31,7.91,z+s*2.74],.39,.044,.3);
    lamp(u-s*2.74,325.05,7.89,"#ffebbc",1.07);
    for(let i=0;i<3;i++){
      const shift=4.98+1.61*i;
      b.addOwned(new T.CylinderGeometry(.123,.154,1.16,8),amber,[326,.58,z+s*shift]);
      b.addOwned(new T.CylinderGeometry(.145,.146,.22,8),rubber,[326,.906,z+s*shift]);
    }
  }
  // Recessed arrivals gallery. The existing vertical mullions separate
  // the lit bays. Small groups of passengers wait by the handrail.
  for(let j=-2;j<2;j++){
    const a=z+4*j+2;
    b.box("#506773",[329.38,10.21,a],.09,3.64,3.79);
    b.box("#fde5be",[329.29,11.64,a],.067,.119,3.28);
    b.box("#81a6b4",[329.17,9.53,a],.067,.077,3.93);
    b.box(steel,[329.06,8.42,a],.46,.14,3.88);
    for(let k=0;k<[2,0,1,3][j+2];k++){
      const p=a-.82+.91*k+.32*Math.cos(j*3.4+k),h=9.94+.078*Math.sin(p);
      const coat=[navy,"#754944",teal,"#2f3b53"][(j+k+4)%4],x=329.238;
      for(const side of [-1,1]){
        const hand=h-(k===1 && side===1 ? .09:.713);
        b.span(rubber,[x,9.26,p+side*.087],[x,8.49,p+side*.114],.118);
        b.span(coat,[x,h-.224,p+side*.166],[x,h-.465,p+side*.238],.106);
        b.span(coat,[x,h-.465,p+side*.238],[x,hand,p+side*.266],.089);
        b.addOwned(new T.SphereGeometry(.056,6,4),"#875f46",[x,hand,p+side*.266]);
      }
      b.addOwned(new T.CylinderGeometry(.205,.165,h-9.31,8).scale(.55,1,1),coat,[x,(h+9.01)*.5,p]);
      b.addOwned(new T.SphereGeometry(.122,8,6).scale(.78,1.32,1),"#845f4b",[x,h,p]);
      b.addOwned(new T.SphereGeometry(.132,8,5).scale(.84,.83,1),rubber,[x+.013,h+.078,p]);
      if(k===0){
        b.box(navy,[x,8.746,p-.419],.152,.485,.337);
        b.box(rubber,[x,9.053,p-.384],.038,.148,.079);
      }
    }
  }
  for(let i=0;i<4;i++){
    const p=z+12+i*3.42;
    b.box(navy,[320.66,.403,p],1.91,.18,2.96);
    b.box(amber,[320.66,.31,p+1.69],.116,.081,.48);
    for(const a of [-1,1])for(const d of [-1,1])
      b.addOwned(new T.CylinderGeometry(.196,.196,.19,10).rotateZ(Math.PI/2),rubber,
        [320.66+.82*a,.196,p+1.02*d]);
    for(const sign of [-1,1]){
      b.box(edge,[320.66,1.39,p+1.19*sign],1.75,1.58,.065);
      b.box(steel,[319.796,1.38,p+1.09*sign],.066,1.6,.1);
    }
    b.box(i===1 ? teal:"#aab8bf",[320.66,1.378,p],1.7,1.61,2.311);
    b.box(navy,[319.792,1.74,p-.617],.04,.34,.634);
    b.box(amber,[319.76,1.74,p-.617],.036,.059,.54);
    b.box(edge,[320.66,2.22,p],1.84,.079,2.46);
  }
  for(let k=0;k<6;k++){
    const a=9.7+k*2.87;
    b.box(rubber,[318.61,.041,z+a],.52,.075,.52);
    b.addOwned(new T.CylinderGeometry(.046,.18,.66,8),"#eb5e29",[318.61,.403,z+a]);
    b.addOwned(new T.CylinderGeometry(.082,.115,.148,8),edge,[318.61,.49,z+a]);
  }
}

export function terminal(root:T.Group,lamp:Lamp){
  const b=model(),shell=model();
  // Low pier faces 09L. Sawtooth canopy bays and the elevated arrivals hall
  // frame the lead-ins while leaving the apron clear for the wingtips.
  // Reserve a full-height 32 m bay around the B2 gallery.
  // Only replace the B3 frontage with its walkable interior on foot.
  for(const [a,c] of [[-396,-120],[-120,-31],[1,396]]){
    const z=-bay.gate+(a+c)/2;
    if(a===-120){
      b.box(navy,[375.5,8,z],45,16,c-a);
      shell.box(navy,[341.5,8,z],23,16,c-a);
      shell.box(glass,[329.8,9.6,z+.105],.64,10,c-a-.21);
    }else{
      b.box(navy,[364,8,z],68,16,c-a);
      b.box(glass,[329.8,9.6,z-(c===-120 ? .105:0)],.64,10,c-a-(c===-120 ? .21:.42));
    }
  }
  b.box(teal,[329.45,15,-bay.gate],.8,1.9,7*96-.42);
  for(let i=-3;i<=3;i++){
    const u=bay.gate+i*96;
    for(const h of [4.5,8.3,12.2,14.7]){
      if(!i && h===4.5){
        b.box(edge,[329.2,h,-u-32.5],.55,.21,31);
        b.box(edge,[329.2,h,-u+17.5],.55,.21,61);
      }else if(i===1 && h===8.3){
        b.box(edge,[329.2,h,-u+16.25],.55,.21,63.5);
        b.box(edge,[329.2,h,-u-33.75],.55,.21,28.5);
        shell.box(edge,[329.2,h,-u-17.5],.55,.21,4);
      }else b.box(edge,[329.2,h,-u],.55,.21,96);
    }
    for(let j=-12;j<12;j++){
      if(!i && j===-4)continue;
      (i===1 && (j===-3 || j===-4) ? shell:b).box("#a1b6bc",[329.12,9.8,-u+j*4],.36,10.7,.21);
      if(j%3===0)lamp(u-j*4-1,329,10.8,"#ffdf9e",1.9);
    }
    if(i===1){
      b.box(edge,[329,3,-u+3.25],2,5.7,24.5);
      b.box(edge,[329,2.4,-u-12.25],2,4.5,6.5);
    }else b.box(edge,[329,3,-u+(i ? 0:1.25)],2,5.7,i ? 31:28.5);
    for(const s of [-1,1]){
      b.box(glass,[327.91,2.08,-u+s*2.2],.19,4.1,4.1);
      b.span(edge,[324,0,-u+s*22],[322,16,-u+s*27],.81);
      b.span(edge,[324,7,-u+s*24],[322,16,-u+s*17],.65);
      b.addOwned(new T.BoxGeometry(87,1.5,48.2).rotateX(s*.115),edge,[362,19,-u+24*s]);
    }
    b.box("#132835",[326.4,6.6,-u],2.4,2.75,6.1);
    b.box(navy,[327,3,-u],.6,6,.46);
    lettering(root,u,325.16,6.6,["A2","A4","B1","B2","B3","C1","C2"][i+3],6,2.65);
    if(i!==1){
      if(i)bridge(b,u,lamp);
      carts(b,u);
    }else{
      serviceBay(b,u,lamp);
      for(const v of [311,306,301])lamp(u+17,v,10.4,"#ffe3ad",1.22);
      lettering(root,u,326,18,"B3   /   GANNET BAY",33,3.4);
      b.box(teal,[327,18,-u],1.6,4.1,34);
    }
    for(let j=0;j<7;j++){
      b.box(navy,[366+j*2,21,-u],1.3,1.7,16);
      lamp(u+j*12-36,321,15.8,"#ffffd8",2);
    }
  }
  b.box(teal,[327,18,-bay.gate],1.6,4.1,53);
  lettering(root,bay.gate,326,18,"GANNET  /  INTERNATIONAL",52,3.8);
  for(const u of [1120,2970]){
    if(u===1120){
      // Leave the airport road a clear 18 m opening beneath the connector.
      b.box("#657580",[421,7,-u],76,14,53);
      b.box("#657580",[704,7,-u],454,14,53);
      b.box("#61717c",[468,10.82,-u],18,6.36,53);
      for(const s of [-1,1])for(let i=0;i<7;i++){
        b.box(steel,[468+s*8.75,3.65,-u-24+i*8],.44,7.5,.69);
        lamp(u+24-i*8,468+3.2*s,7.44,"#fff6d2",1.17);
      }
    }else b.box("#657580",[657,7,-u],548,14,53);
    for(let i=0;i<8;i++){
      const x=412+i*70;
      b.box(edge,[x,15,-u],62,3,68);
      b.box(glass,[x,9,-u],60,7,55);
      for(const side of [-1,1])lamp(u+side*29,x,10,"#ffefbe",2);
    }
  }
  b.box(navy,[900,11,-2040],190,22,1420);
  for(let i=0;i<14;i++){
    const z=-1390-i*100;
    b.box(glass,[899,17,z],212,15,93);
    b.addOwned(new T.CylinderGeometry(56,56,226,12,1,true,Math.PI*.22,.56*Math.PI)
      .rotateY(-Math.PI/2).rotateZ(Math.PI/2),edge,[900,1,z]);
    for(const s of [-1,1])b.box(edge,[900,22,z+s*48],215,2,5);
  }
  tower(b,1485,542,lamp);
  for(let i=0;i<6;i++){
    const u=450+i*126;
    b.box("#bcc3c1",[1210,13,-u],116,26,119);
    b.box(navy,[1268,10,-u],1,20,90);
    b.box(edge,[1210,26,-u],121,1,122);
    lamp(u,1270,21,"#ffe6a4",1.9);
  }
  surface(root,b);
  return surface(root,shell);
}
