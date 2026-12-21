import {engineLabel,roadTorque,testDrives} from "../../../components/powertrain/testDrives";
import {exhibits} from "../exhibits";

type C=CanvasRenderingContext2D;
const ink="#0c242f",pale="#d2ece7",champagne="#ffc470";

export function dataCard(c:C,index:number) {
  const e=exhibits[index],car=testDrives[e.display];
  function label(text:string,x:number,y:number,px:number,color=pale,width=490){
    c.fillStyle=color;c.font="bold "+px+"px monospace";c.fillText(text,x,y,width);
  }
  function line(x:number,y:number,x2:number,y2:number,color:string,w:number){
    c.strokeStyle=color;c.lineWidth=w;
    c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();
  }
  c.fillStyle=ink;c.fillRect(0,0,1024,512);
  c.fillStyle=e.paint;c.fillRect(0,0,17,512);
  label("0"+(index+1)+"   /   GLASSHOUSE     +     ENGINE STUDY",46,49,23,champagne,612);
  label(car.name.toUpperCase(),43,116,52,pale,628);
  label(car.edition,46,156,25,pale,587);
  line(47,182,980,182,"#317071",3);

  const x=(r:number)=>64+554*r/car.redline;
  const y=(nm:number)=>414-nm*.315;
  for(let j=0;j<6;j++) {
    const v=y(100*j);
    line(64,v,618,v,"#284954",2);
    const a=x(1000*j);
    line(a,211,a,414,"#284954",2);
  }
  for(let j=0;j<96;j++) {
    const a=car.redline*j/96,b=car.redline*(j+1)/96;
    const first=y(roadTorque(car,a)),last=y(roadTorque(car,b));
    c.fillStyle="#165259";c.fillRect(x(a),first,6,414-first);
    line(x(a),first,x(b),last,champagne,7);
  }
  const peak=x(car.peak);
  line(peak,216,peak,417,pale,2);
  c.fillStyle=pale;c.beginPath();c.arc(peak,y(car.torque),9,0,Math.PI*2);c.fill();
  label("0",56,448,23);
  label(car.peak.toString(),peak-24,448,23,champagne);
  label(car.redline+" RPM",509,448,23);
  label("MODELLED TORQUE   /   FULL THROTTLE",64,488,21,"#91ceca");
  line(695,39,695,147,"#317071",3);
  label(engineLabel(car).toUpperCase()+(car.turbo ? " TURBO":" NA"),720,67,31,champagne,262);
  label(car.gears.length+" SPEED",720,117,31,pale);
  label(car.torque+" Nm",680,266,61,champagne);
  label("AT "+car.peak+" RPM",682,303,28);
  label(car.mass+" kg",680,386,46);
  label("FINAL DRIVE   "+car.final.toFixed(2),682,442,27,champagne);
  label("WHEELBASE     "+car.wheelbase.toFixed(2)+" m",682,482,24);
}
