import { canvasMap } from "../../aircraft/geometry";
import { seeded } from "../plan";
import { trail } from "./trail";

// Six panoramic screen prints, drawn in wall space. No image loads, fonts or
// external textures are needed to paint a street in either simulator.
export function print(index:number) {
  const {artist}=trail[index];
  return canvasMap(1024,384,c=>{
    const random=seeded(302311+index*183);
    const paper="#fff0c8",navy="#132947",red="#ed5940",gold="#ffbf43",mint="#93e5c8";
    const rect=(ink:string,x:number,y:number,w:number,h:number)=>{
      c.fillStyle=ink;c.fillRect(x,y,w,h);
    };
    const path=(ink:string,...p:number[])=>{
      c.beginPath(); c.moveTo(p[0],p[1]);
      for(let i=2;i<p.length;i+=2) c.lineTo(p[i],p[i+1]);
      c.fillStyle=ink;c.fill();
    };
    const disk=(ink:string,x:number,y:number,r:number,ry=r,rotation=0)=>{
      c.beginPath();c.ellipse(x,y,r,ry,rotation,0,Math.PI*2);c.fillStyle=ink;c.fill();
    };
    const arc=(ink:string,x:number,y:number,r:number,w:number)=>{
      c.lineWidth=w;c.strokeStyle=ink;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();
    };
    function sky(ink:string,glint:string,n:number) {
      rect(ink,0,0,1024,384);
      for(let i=0;i<n;i++) {
        const x=random()*1024,y=random()*243,r=random()*7+1;
        path(glint,x-r,y,x-.2*r,y-r*.24,x,y-1.6*r,x+r*.2,y-r*.24,x+r,y,x+r*.2,y+r*.19,x,y+1.6*r,x-r*.2,y+r*.19);
      }
    }
    function water(ink:string,y:number,shine:string) {
      rect(ink,0,y,1024,384-y);
      for(let i=0;i<102;i++) {
        const x=random()*1024,v=y+random()*(384-y);
        rect(i%3 ? shine:mint,x,v,random()*74+4,1+random()*4);
      }
    }
    function pines(ink:string,y:number,x0:number,x1:number,size:number) {
      for(let x=x0;x<x1;x+=17+random()*26) {
        const h=size*(.26+random());
        rect(ink,x-2,y-h,4,h+12);
        for(let i=0;i<4;i++) {
          const v=y-h+i*h*.172,w=(.102+.036*i)*h;
          path(ink,x,v-6,x-w,v+h*.35,x+w,v+h*.35);
        }
      }
    }
    function gull(x:number,y:number,s:number,ink:string) {
      path(ink,x,y+13*s,x-30*s,y-2*s,x-9*s,y,x,y+5*s,x+11*s,y-7*s,x+28*s,y-11*s,x+10*s,y-2*s);
    }
    if(index===0) {
      sky("#f59050",paper,0);
      for(let i=0;i<14;i++) {
        const a=i*.225;
        path("#ffbd54",650,180,650+860*Math.cos(a),180-860*Math.sin(a),
          650+860*Math.cos(a+.085),180-860*Math.sin(a+.085));
      }
      disk(paper,650,184,147);
      path("#c84d40",0,133,199,239,331,141,493,264,759,170,814,202,926,95,1024,125,1024,384,0,384);
      path("#6f3d62",0,202,212,298,303,224,524,310,728,207,870,287,1024,177,1024,384,0,384);
      pines(navy,347,0,225,132);pines(navy,347,700,1040,96);
      path(navy,0,294,298,345,613,361,1024,292,1024,384,0,384);
      c.save();c.translate(516,152);c.rotate(-.162);
      for(const y of [0,13]) rect(paper,-660,y,439,3);
      path(navy,-265,-41,-236,-41,-201,-4,-62,-9,-39,-38,47,-38,96,-12,155,-7,178,7,159,24,59,37,-231,14);
      path(mint,-33,-30,42,-30,77,-11,-54,-10);
      path(red,-226,1,157,4,159,13,-216,8);
      path(navy,-54,-42,-160,-79,-117,-82,104,-44,302,-28,234,-21,22,-30);
      path(navy,-113,-52,11,30,21,28,-110,-57);
      rect(navy,4,-33,8,26);
      for(const u of [-11,124]) {
        rect(navy,u-3,27,7,25);disk(navy,u,55,12);disk(paper,u,55,4);
      }
      disk(navy,179,7,4,69,.24);disk(red,182,6,9);
      c.restore();
    } else if(index===1) {
      sky("#1ca49b",paper,16);disk(gold,327,156,134);disk("#ff9352",327,156,114);
      path("#205776",0,143,103,95,275,184,371,151,650,204,803,132,935,176,1024,120,1024,300,0,300);
      gull(118,62,.88,paper);gull(187,39,.57,paper);gull(160,79,.49,paper);
      water("#173852",213,"#367f9a");
      for(const [x,y,s] of [[566,184,1],[235,260,.53]]) {
        c.save();c.translate(x,y);c.scale(s,s);c.rotate(-.13);
        c.beginPath();c.moveTo(-205,18);c.bezierCurveTo(-99,-34,-71,-114,97,-108);
        c.bezierCurveTo(201,-106,270,-4,236,8);c.bezierCurveTo(151,56,-39,93,-205,18);
        c.fillStyle="#101f36";c.fill();
        path("#101f36",-92,-52,-123,-176,-78,-150,15,-94,-15,-46);
        path("#101f36",-172,18,-232,-50,-310,-68,-268,-18,-218,6,-233,37,-208,83,-181,48);
        path(paper,-160,26,-93,17,-45,-11,-10,14,72,30,225,10,146,51,23,62,-62,58);
        disk(paper,142,-49,43,14,.24);disk(mint,195,-13,3);
        path("#101f36",46,19,-44,79,-53,117,1,109,76,64,99,24);
        c.restore();
      }
      for(let i=0;i<24;i++) disk(paper,750+random()*175,284+random()*48,random()*6+.5);
      for(let i=0;i<4;i++) {
        c.beginPath();c.moveTo(-10,296+i*24);
        c.bezierCurveTo(184,390+i*20,390,238+i*19,595,315+i*19);
        c.bezierCurveTo(845,405+i*19,932,220+i*19,1035,229+i*19);
        c.lineTo(1035,420);c.lineTo(-10,420);c.fillStyle=[mint,"#248d98","#295279",navy][i];c.fill();
      }
    } else if(index===2) {
      sky("#3b3477",paper,127);
      disk(gold,336,132,104);
      for(let i=0;i<6;i++) rect("#3b3477",221,143+14*i,222,2+i);
      for(const [y,ink] of [[230,"#985077"],[267,navy]] as const) {
        for(let x=0;x<1024;) {
          const w=30+Math.floor(58*random()),h=24+Math.floor(141*random());
          rect(ink,x,y-h,w,h);rect(ink,x+9,y-h-7,w-18,9);
          for(let j=x+6;j<x+w-7;j+=11) for(let k=y-h+7;k<y-6;k+=15)
            if(random()<.44) rect(random()>.5 ? gold:mint,j,k,6,9);
          x+=w+2;
        }
      }
      water("#312858",267,"#a65684");
      for(let i=0;i<33;i++) rect(i%2 ? gold:red,234+random()*218,269+random()*107,8+random()*57,3);
      for(const x of [190,781]) {
        rect(navy,x-14,56,28,257);rect(mint,x-10,60,4,236);disk(red,x,52,6);
      }
      for(let x=0;x<1024;x+=12) {
        const y=59+137*(1-((x-485)/295)**2);
        const cable=x<190 ? 61+(190-x)*.69:x>781 ? 61+(x-781)*.62:y;
        rect(navy,x,cable,3,235-cable);disk(paper,x,cable,2.6);
      }
      rect(navy,0,224,1024,19);rect(red,0,227,1024,5);
    } else if(index===3) {
      sky("#eca298",paper,0);disk("#ffdb85",613,171,139);
      path("#a06685",0,90,200,174,282,111,386,189,545,129,690,193,831,133,1024,190,1024,330,0,330);
      water("#446480",208,"#e89785");
      for(const [x,y,s] of [[515,264,1],[775,220,.54]]) {
        c.save();c.translate(x,y);c.scale(s,s);
        for(const d of [-9,9]) {
          path(navy,d,-60,d+5,-60,d+12,7,d+3,48,d,48,d+6,8);
          rect(mint,d-21,48,43,2);
        }
        disk(paper,-21,-74,92,34,-.24);
        path("#244666",-124,-24,-79,-78,-4,-109,30,-89,-31,-58);
        path(paper,22,-66,71,-87,93,-129,63,-188,41,-177,62,-129,12,-93);
        disk(paper,63,-185,32,16,-.25);disk(navy,74,-191,5);disk(gold,75,-192,2);
        path("#d9533d",88,-193,173,-183,88,-180);
        path(navy,66,-200,5,-186,-27,-160,14,-180,79,-195);
        c.restore();
      }
      for(const x of [0,115,270,926,1020]) for(let i=-3;i<=3;i++) {
        disk(navy,x+18*i,368,17,80+101*random(),i*.23);
        disk("#c35252",x+18*i,392,11,90+78*random(),i*.31);
      }
      gull(194,63,1,navy);gull(268,94,.7,navy);
    } else if(index===4) {
      sky("#13545b",paper,65);
      disk(mint,735,89,72);disk("#13545b",699,68,80);
      pines("#10303c",229,0,1060,168);
      rect("#10303c",0,228,1024,156);
      for(let i=0;i<8;i++) {
        rect("#1a7371",35+i*143,246,24,141);
        path("#1a7371",35+i*143,238,110+i*143,238,35+i*143,314);
      }
      c.save();c.translate(0,86);c.rotate(-.056);
      for(let i=0;i<3;i++) {
        const u=i*244-29;
        rect(navy,u+4,79,236,66);
        for(const v of [36,188]) disk(navy,u+v,135,14);
        rect(paper,u,45,239,85);rect(red,u,102,239,19);
        for(let j=0;j<8;j++) {
          const x=u+6+29*j;
          rect(navy,x,55,24,42);rect(j%3===0 ? mint:gold,x+3,58,18,35);
          if(random()>.51) {disk(navy,x+12,81,5);disk(navy,x+12,93,9,8);}
        }
      }
      path(gold,698,105,1073,95,1073,158);
      rect(mint,0,151,1024,9);rect("#0c2732",0,163,1024,21);
      c.restore();
      pines("#0a1d30",377,0,320,139);pines("#0a1d30",381,744,1024,95);
    } else {
      sky("#722749",gold,86);
      for(let i=0;i<5;i++) {
        const ink=[red,gold,paper,"#ef8154","#401e40"][i];
        arc(ink,70,95,91+i*15,14);arc(ink,971,292,158+i*15,14);
      }
      c.save();c.translate(391,212);c.rotate(-.246);
      disk(red,-85,0,143,121);disk(red,81,0,109,98);
      disk(gold,-85,0,132,110);disk(gold,80,0,98,89);
      disk("#391e3e",4,0,58);arc(red,4,0,68,4);
      rect(navy,80,-24,364,48);rect(navy,-119,-45,22,90);
      for(let i=0;i<15;i++) rect(gold,127+i*20,-24,3,48);
      rect(red,426,-32,116,64);
      for(let i=0;i<3;i++) for(const v of [-1,1]) disk(paper,447+i*35,v*38,8);
      for(let i=-2;i<=2;i++) rect(paper,-109,i*8,627,2);
      c.restore();
      for(const x of [86,171,640,837,920]) {
        const y=241+random()*121;
        disk(mint,x,y,25,14,-.52);rect(mint,x+15,y-89,7,86);rect(mint,x+15,y-89,37,13);
      }
    }

    // Let the mortar and broken flecks of paint read at walking distance.
    c.globalAlpha=.155;
    for(let j=0;j<24;j++) {
      rect(navy,0,j*16,1024,1);
      for(let x=(j%2)*22;x<1024;x+=44) rect(navy,x,j*16,1,16);
    }
    for(let i=0;i<3900;i++) rect(i%2 ? paper:navy,random()*1024,random()*384,random()*3+1,1);
    c.globalAlpha=1;
    rect(navy,805,336,219,48);
    c.fillStyle=paper;c.font="bold 21px monospace";
    c.fillText("0"+(index+1)+"  "+artist.toUpperCase(),820,367,192);
  });
}
