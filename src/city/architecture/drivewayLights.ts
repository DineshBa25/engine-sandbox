import type { City } from "../scenery";

// The four square pump numbers read only the middle 64 pixels of their
// 512 px rows. Use the spare left margin for a single 192 px sign face.
export const yieldTile={x:104,y:4*64+104,half:96};

export function paintYield(c:CanvasRenderingContext2D) {
  const black="#10181c",red="#c71923",white="#fffdf6";
  c.save();
  c.translate(yieldTile.x-yieldTile.half,yieldTile.y-yieldTile.half);
  c.fillStyle=white;
  c.fillRect(-5,-5,202,202);
  c.lineJoin=c.lineCap="round";
  c.lineWidth=4;
  c.strokeStyle=black;
  c.beginPath();
  c.roundRect(5,5,182,182,10);
  c.stroke();
  c.lineWidth=9;
  c.strokeStyle=red;
  c.beginPath();
  c.moveTo(20,21);c.lineTo(111,21);c.lineTo(65,98);c.closePath();
  c.stroke();
  c.fillStyle=red;
  c.font="900 18px sans-serif";
  c.fillText("YIELD",65,44,49);
  c.fillStyle=black;
  c.font="900 31px sans-serif";
  c.fillText("HERE",134,70,80);
  c.fillText("TO",76,158,49);
  c.beginPath();
  c.moveTo(118,90);
  c.quadraticCurveTo(98,123,49,125);
  c.lineTo(50,138);c.lineTo(15,116);c.lineTo(48,95);
  c.lineTo(48,107);
  c.quadraticCurveTo(91,111,118,90);
  c.fill();

  // A walking silhouette, separated at the joints at small display sizes.
  c.beginPath();
  c.arc(135,95,10,0,Math.PI*2);
  c.fill();
  c.strokeStyle=black;
  c.lineWidth=9;
  c.beginPath();
  c.moveTo(112,133);c.lineTo(117,116);c.lineTo(134,108);
  c.lineTo(151,123);c.lineTo(166,127);c.stroke();
  c.lineWidth=12;
  c.beginPath();
  c.moveTo(134,111);c.lineTo(134,138);c.lineTo(111,170);
  c.moveTo(134,138);c.lineTo(151,148);c.lineTo(161,170);c.stroke();
  c.restore();
}

// The lens is upstream of the raised sidewalk and aimed over the exit.
// Its physical position also drives clearcoat highlights and wet asphalt.
export function drivewayLight(city:City,x:number,z:number,side:number) {
  const {part,box,solids,shade}=city;
  const metal="#8c989e",dark="#35414b";
  // Leave a through lane on the outside of each island. The arm
  // reaches over it from a footing beyond the outer wheel path.
  const pole=z+side*10.62,lens=pole-side*5.05;
  part("column","#b9b8ac",x,.136,pole,.414,.26,.414,true);
  part("column",dark,x,.318,pole,.226,.104,.226,true);
  part("column",metal,x,2.55,pole,.119,4.56,.119);
  part("column",dark,x,4.834,pole,.153,.086,.153,true);
  solids.add(x,pole,.41,.41,.27);
  solids.add(x,pole,.12,.12,4.88);
  for(const y of [2.31,2.92]) {
    part("column",dark,x,y,pole,.159,.066,.159,true);
    box(metal,x-side*.082,y,pole,.051,.056,.73,true);
  }
  box("#9da3a0",x-side*.119,2.615,pole,.025,.932,.932);

  box(dark,x,4.764,(pole+lens)/2,.107,.116,5.11);
  city.beam(metal,[x,3.59,pole],[x,4.72,pole-side*3.37],.071);
  box(dark,x,4.739,lens,.428,.142,.888);
  box(metal,x,4.672,lens,.448,.048,.908,true);
  part("light","#ffdfaa",x,4.628,lens,.375,.05,.815);
  shade.pool(x+side*3,z+side*3.45,9,false,.94);
  shade.posts.push({x,y:4.603,z:lens,facing:-side,crossing:true});
  return pole;
}
