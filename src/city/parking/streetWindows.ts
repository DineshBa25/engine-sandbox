import * as T from "three";
import {depth as officeDepth} from "../offices/plan";
import {model} from "../harbor/model";
import {leaf} from "../highlands/interiors/decor";
import {shopGlass} from "../weather/shopGlass";
import type {WeatherFront} from "../weather/conditions";
import type {Palette} from "./arrival/reception";

type Part=(color:string,u:number,y:number,d:number,l:number,h:number,w:number)=>void;
type Lamp=(u:number,y:number,d:number,l:number,h:number,w:number)=>void;

// Brass feet, a rolled rim and a mix of upright and trailing leaves.
// One piece of geometry serves every sill on the street.
function windowBox() {
  const b=model();
  const bronze="#c19662",green=["#357153","#659449","#29604c","#9daa52"];
  for(const z of [-.61,.61])b.box(bronze,[0,.04,z],.47,.08,.083);
  b.box("#48504c",[0,.19,0],.468,.276,1.61);
  b.box(bronze,[0,.317,0],.503,.039,1.646);
  b.box("#372b22",[0,.338,0],.438,.009,1.58);
  for(let i=0;i<6;i++)for(let j=0;j<14;j++) {
    const a=i*1.8+j*2.4,t=j/14;
    leaf(b,[i%2 ? .092:-.092,.34,i*.272-.68],a,.44-.24*t,.67*t-.135+.057*Math.sin(a),
      .081-.021*t,green[(i+j)%4]);
  }
  return b.finish();
}

// The window seat fills the old setback between the furnished room and
// the tower edge. Both end walls meet the same sill around the corner.
export function streetWindows(front:WeatherFront) {
  const plane=new T.PlaneGeometry();
  const planter=windowBox();
  const finish=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:"#151d12"});
  const glass=shopGlass(new T.MeshPhysicalMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,roughness:.16,
    opacity:.16,color:"#a5d7e1",metalness:.16,
  }),front);
  glass.forceSinglePass=true;
  return (room:T.Group,street:string,s:-1|1,half:number,span:number,depth:number,height:number,
    {wood,wall,detail}:Palette,box:Part,glow:Lamp)=>{
    const inner=span/2-.34,reach=half-inner,mid=depth/2;
    const sill=.65,head=4.29,opening=head-sill,centre=(head+sill)/2;
    // The landscape hangs between the second and fourth piers, even
    // in a longer room. Keep those first bays on the interior grid and
    // divide the remaining wall into equal panes out to the back door.
    const run=depth-1.62;
    const step=(officeDepth-1.62)/6;
    const bays=Math.round(run/step);
    const at=(i:number)=>i<=4 ? .81+i*step:.81+4*step+(run-4*step)*(i-4)/(bays-4);
    const bronze="#b88c5e",frame="#263335";
    const panes=new T.InstancedMesh(plane,glass,3);
    panes.name=street+" glazing";
    const matrix=new T.Matrix4();
    // Two sidelights reach the entrance jambs. The outer one continues
    // to the corner. Recess the long pane behind the stone piers.
    for(const sign of [-1,1]) {
      const end=sign===s ? half-.56:span/2;
      panes.setMatrixAt(sign<0 ? 0:1,matrix.makeScale(end-2.12,3.37,1)
        .setPosition(sign*(end+2.12)/2,2.435,.12));
    }
    panes.setMatrixAt(2,matrix.makeRotationY(s*Math.PI/2)
      .scale(new T.Vector3(run,opening,1)).setPosition(s*(half-.23),centre,mid));
    room.add(panes);

    // Draw the fixed pieces in the same city tiles as the lobby shell.
    function block(col:string,inset:number,y:number,d:number,l:number,h:number,w:number) {
      box(col,s*(half-inset),y,d,l,h,w);
    }
    block(wall,reach/2,sill/2,mid,reach,sill,depth);
    block(wood,reach/2,sill-.022,mid,reach+.09,.088,depth+.05);
    block(bronze,.012,.219,mid,.083,.109,depth);
    block(wall,reach/2,(height+head-.264)/2,mid,reach,height-head-.264,depth);
    block(wood,.047,4.737,mid,.21,.858,depth+.078);
    block(detail,-.04,5.12,mid,.225,.121,depth+.175);
    block(bronze,-.045,4.375,mid,.172,.081,depth+.15);
    block(wood,reach/2,centre,depth-.38,reach,opening,.76);
    block(wood,reach/2,4.777,.117,reach,1.354,.413);
    block(detail,reach/2,5.12,-.106,reach,.121,.089);
    block(bronze,reach/2,4.375,-.103,reach,.081,.054);
    block(frame,reach/2,.716,.119,reach,.154,.326);
    block(frame,reach/2,2.412,.122,.091,3.296,.161);
    block(bronze,reach/2,2.412,.031,.047,3.296,.034);
    glow(s*(half-reach/2),3.933,-.008,reach,.094,.059);
    block(wall,.29,centre,.43,.58,opening,.86);
    block(frame,.23,3.55,mid,.166,.102,run);
    block(frame,.23,.705,mid,.166,.117,run);
    block(frame,.23,4.231,mid,.166,.128,run);

    const boxes=new T.InstancedMesh(planter,finish,Math.floor(bays/2)-(s<0 ? 1:0));
    boxes.name=street+" planters";
    room.add(boxes);
    let index=0;
    for(let i=0;i<=bays;i++) {
      const d=at(i);
      // A slender central bar leaves the middle of the print visible.
      if(i!==3 || s>0) {
        block(wall,.276,centre,d,.68,opening,.49);
        block(detail,-.062,centre,d,.079,opening,.299);
        block(bronze,-.104,centre,d,.034,opening,.087);
        if(i%2===1 && i<bays) {
          glow(s*(half+.132),2.597,d,.047,1.29,.085);
          boxes.setMatrixAt(index++,matrix.makeRotationY(i===1 ? Math.PI:0)
            .setPosition(s*(half-reach*.58),sill+.022,d));
        }
      } else block(frame,.23,centre,d,.159,opening,.084);
      if(i===bays)break;
      const width=at(i+1)-d,bay=d+width/2;
      block(frame,.23,centre,bay,.144,opening,.082);
      block(bronze,.151,centre,bay,.024,opening,.036);
      block(wood,reach*.53,head-.038,bay,.8,.086,width-.4);
      glow(s*(half-reach*.53),head-.09,bay,.283,.024,width-.61);
    }
    if(s<0) {
      // The original print hangs on the inside. Mount a second impression
      // facing the pavement on the reverse of the same backlit panel.
      const print=room.getObjectByName("Lobby landscape")!.clone();
      const d=print.position.z;
      block(wood,reach-.158,centre,d,.316,opening,8.22);
      block(bronze,reach-.353,print.position.y,d,.091,2.92,7.42);
      print.position.x=-inner-.41;
      print.rotation.y=-Math.PI/2;
      print.name=street+" print";
      room.add(print);
    }
  };
}
