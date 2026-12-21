export const menu=[
  {name:"Miso salmon",note:"Ginger, scallions and charred lemon"},
  {name:"Seared beef",note:"Black pepper, shiitake and asparagus"},
  {name:"King oyster",note:"Sesame glaze and shishito peppers"},
];

export const flip=3.2,sear=4.7,serve=6.3,ready=7.53;
export const ramp=(x:number)=>Math.max(0,Math.min(1,x));
export const slide=(t:number)=>ramp((t-serve)/(ready-serve));
export const flare=(t:number)=>ramp(t*2)*ramp(serve-t)*(.135+.865*Math.sin(Math.PI*ramp((t-sear)/1.16)));
export const raise=(t:number)=>.188*Math.sin(Math.PI*slide(t));
export function service(){
  let course=0,elapsed=-1;
  function update(dt:number){
    if(elapsed>=0)elapsed=Math.min(ready,elapsed+dt);
  }
  function use(){
    if(elapsed<0){
      elapsed=0;
      return menu[course].name+" / On the grill";
    }
    if(elapsed<ready)return "Searing over high heat";
    const line=menu[course].note;
    elapsed=-1;
    course=(course+1)%menu.length;
    return line;
  }
  function order(){
    const item=menu[course];
    const line=elapsed<0 ? item.note:elapsed<serve ? "Watch the grill":item.name;
    const action=elapsed<0 ? "Order "+item.name:elapsed<ready ? "":"Taste";
    return {line,action,use};
  }
  return {update,order,get course(){return course;},get elapsed(){return elapsed;}};
}
export type Service=ReturnType<typeof service>;
