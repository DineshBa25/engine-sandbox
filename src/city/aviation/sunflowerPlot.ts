import {orchardEntry,orchardLane,ridge,yards} from "./farmGround";
export {ridge};

const farm=yards[0];
// Thirty inch beds, with a cross aisle and room at both ends to turn.
// A 14.1 inch seed pitch follows NDSU's low density sunflower planting table.
export const rowPitch=.762,seedPitch=.358;
export const plot={x:farm.x+51.25,z:farm.z-18.1,rows:52,plants:32};
export const gate={x:farm.x+47.55,z:farm.z-14.3,height:farm.level,span:4.2,offset:.235};
export const rowZ=(i:number)=>plot.z-i*rowPitch;
export const aisle=(row:number)=>row>=14 && row<18;

// Two strips on the wedge of ground between the roadside rail and
// the apple trees. The planter stops short of the fence at the bend.
export const verge={x:farm.x+15,z:orchardEntry.z-2.58,setback:8.35,rows:26,skip:6};
export const headlandTrack=verge.x+(verge.rows+(verge.skip-1)/2)*rowPitch;
export const vergeRows=Array.from({length:2*verge.rows},(_,i)=>{
  const x=verge.x+(i+(i<verge.rows ? 0:verge.skip))*rowPitch;
  const count=1+Math.floor((verge.z-orchardLane(x)-verge.setback)/seedPitch);
  return {x,count};
});

// Draw the actual strips on the aerial sheet so the parcel still reads
// from the aircraft when the stems are smaller than a pixel.
export function paintPlot(c:CanvasRenderingContext2D) {
  const {x,z,length,width}=ridge;
  c.fillStyle="#827b46";
  c.fillRect(x-1,z-1,length+2,width+2);
  for(let i=0;i<width/2;i++){
    c.fillStyle=i%5===2 ? "#ad9049":i%2 ? "#d5b557":"#caaa51";
    c.fillRect(x,z+2*i,length,2);
    if(i%6===2)for(const t of [-1,1]){
      c.fillStyle="#836637";
      c.fillRect(x+2,z+2*i+1+t*.86,length-4,.47);
    }
  }
  for(let row=0;row<plot.rows;row++){
    if(aisle(row))continue;
    c.fillStyle=row%2 ? "#99933b":"#b39e43";
    c.fillRect(plot.x-.4,rowZ(row)-rowPitch/2,plot.plants*seedPitch+.45,rowPitch);
  }
  for(const [i,{x,count}] of vergeRows.entries()){
    c.fillStyle=i%2 ? "#8d9238":"#b6a73c";
    c.fillRect(x-rowPitch/2,verge.z+seedPitch/2,rowPitch,-count*seedPitch);
  }
}
