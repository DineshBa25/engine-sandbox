export const grill={x:28,z:13.448,axis:1.391};
export const table={x:33.528,z:12.232,top:.959};
export const stools=[-1,0,1].map(d=>({x:32.638,z:table.z+1.234*d}));
export const cookTime=7;

export function cookout(){
  let elapsed=0,spinning=false;
  let course:"empty"|"skewers"|"tart"="empty";
  return {
    get ready(){return elapsed>=cookTime;},
    get heat(){return spinning;},
    get elapsed(){return elapsed;},
    get course(){return course;},
    heatGrill(on:boolean){
      spinning=on;
      elapsed=0;
      if(on)course="empty";
    },
    tick(dt:number){
      if(spinning)elapsed=Math.min(elapsed+dt,cookTime);
    },
    plate(){
      if(elapsed<cookTime)return;
      course="skewers";
      spinning=false;
      elapsed=0;
    },
    clear(){
      course=course==="skewers" ? "tart":"empty";
    },
  };
}
