import { birchLane, centralAvenue, viewingPoint, viewingRoof, viewingSeats } from "../central";
import { curbHeight } from "../paving";
import type { City } from "../scenery";

const steel="#213e45",zinc="#91a4ac",cedar="#b97542",sea="#157574";
const name="Runway Overlook";

// The two bands at the bottom of the airport sign sheet are seen from
// the Central stop line and on the shelter fascia, respectively.
export function paintOverlook(c:CanvasRenderingContext2D) {
  c.save();
  c.translate(0,768);
  c.fillStyle="#075179";
  c.fillRect(0,0,512,128);
  c.lineWidth=5;
  c.strokeStyle=c.fillStyle="#fcfffa";
  c.strokeRect(7,7,498,114);
  c.textAlign="center";
  c.font="bold 49px sans-serif";
  c.fillText("RUNWAY",267,55,250);
  c.fillText("OVERLOOK",267,106,258);
  c.strokeRect(410,28,72,72);
  c.font="bold 68px sans-serif";
  c.fillText("P",446,89);
  c.beginPath();
  for(const [x,y] of [[24,64],[75,22],[75,51],[125,51],[125,77],[75,77],[75,106]])c.lineTo(x,y);
  c.fill();

  c.translate(0,128);
  c.fillStyle="#103937";
  c.fillRect(0,0,512,128);
  c.fillStyle="#ffbb5a";
  c.fillRect(0,0,7,128);
  c.fillRect(505,0,7,128);
  c.fillStyle="#fff9e9";
  c.font="bold 44px sans-serif";
  c.fillText(name.toUpperCase(),256,56,460);
  c.fillStyle="#a1e4da";
  c.font="bold 30px sans-serif";
  c.fillText("BIRCH LANE    /    PORT ALDER",256,101,457);
  c.restore();
}

type Board=(x:number,y:number,z:number,dx:number,dz:number,h:number,u:number,v:number,height:number)=>void;

export function runwayOverlook(city:City,panel:Board) {
  const {part,box,beam,solids}=city;
  const {x,z}=viewingPoint;
  // Both guide supports are behind the uninterrupted sidewalk. Leave
  // the streetlamp and the horizontal T warning clear of the sign face.
  const guide=centralAvenue-3.52,verge=birchLane-11.08;
  for(const u of [guide-1.55,guide+1.55]){
    box(zinc,u,1.634,verge,.098,3.268,.098,true);
    solids.add(u,verge,.11,.11,3.268);
  }
  box(steel,guide,2.78,verge+.088,4.84,1.23,.078,true);
  panel(guide,2.78,verge+.134,4.8,0,1.2,1,.126,.123);
  solids.add(guide,verge+.088,4.84,.078,3.395,2.165);

  // From the street the 3.8 m apron leaves a direct central route to
  // the fence. The two outer bays have a clear approach from the front.
  part("approach","#bbb9ac",x,curbHeight-.09,birchLane-12.1,12,.18,3.8);
  const roof=viewingRoof.z;
  for(const s of [-1,1]){
    const u=x+s*4.84;
    for(const v of [roof-1.21,roof+1.21]){
      box(zinc,u,.13,v,.326,.14,.326,true);
      box(steel,u,1.48,v,.153,2.56,.153,true);
      box(cedar,u,1.48,v+.083,.098,2.44,.018,true);
      solids.add(u,v,.326,.326,2.8);
      beam(steel,[u,2.08,v],[u-s*.71,2.788,v],.096);
    }
    box(steel,x,2.775,roof+s*1.21,10.58,.24,.154,true);
    box(sea,x+s*5.41,3.038,roof,.125,.29,viewingRoof.width,true);
    // Open slats across the top of each end keep the view through.
    for(let j=-4;j<=4;j++)box(cedar,u,2.5,roof+j*.237,.084,.46,.096,true);
    box(steel,u,2.224,roof,.124,.096,2.45,true);
    solids.add(u,roof,.154,2.57,3.18,2.176);
  }
  box(steel,x,2.825,roof+1.73,viewingRoof.length,.466,.132,true);
  box(cedar,x,2.636,roof+1.808,viewingRoof.length,.086,.036,true);
  box(sea,x,3.062,roof,10.7,.152,3.46,true);
  for(let j=-8;j<=8;j++){
    const u=x+j*.616;
    box(cedar,u,2.94,roof,.097,.092,3.38,true);
    box("#338580",u,3.16,roof,.044,.044,3.46,true);
  }
  box(steel,x,2.707,roof+1.877,3.59,.942,.126,true);
  panel(x,2.707,roof+1.947,3.54,0,.885,1,.001,.123);
  solids.add(x,roof,viewingRoof.length,viewingRoof.width,viewingRoof.top,2.59);
  solids.add(x,roof+1.877,3.59,.126,3.178,2.236);
  for(const seat of viewingSeats){
    const u=seat.x;
    for(const s of [-.82,.82]){
      box(steel,u+s,.28,z,.075,.44,.54,true);
      box(steel,u+s,.704,z+.27,.075,.754,.076,true);
    }
    for(let i=0;i<4;i++)box("#996746",u,.534,z+.2-i*.13,2.19,.068,.11,true);
    for(let i=0;i<3;i++)box("#9c704b",u,.68+i*.139,z+.265,2.19,.113,.058,true);
    solids.add(u,z,2.2,.62,1.081);
    box(steel,u,2.845,roof,1.36,.1,.327,true);
    part("light","#ffeac4",u,2.769,roof,1.26,.052,.251,true);
    city.shade.pool(u,roof,5,false,.68);
  }
}
