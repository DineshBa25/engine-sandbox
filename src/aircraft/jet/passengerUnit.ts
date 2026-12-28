import * as T from "three";
import {model,instances} from "../../city/harbor/model";
import {turn} from "../../city/highlands/interiors/decor";
import {canvasMap} from "../geometry";
import {lampBank,lampBit,lampX,letters,panel} from "./readingLights";
import {alloy,finish,seatRows,silver,steel,type V} from "./shape";

const nozzle=.108;
const {width,depth}=panel;

// Engraving and perforations stay visible at cabin distances. The same
// coordinates locate the raised parts and the actual reading switches.
function faceplate(side:number){
  return canvasMap(768,450,c=>{
    c.translate(384,225);
    c.scale(768/(width*1000),450/(depth*1000));
    const rect=(x:number,y:number,w:number,h:number,r:number,color:string)=>{
      c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);c.fillStyle=color;c.fill();
    };
    const dot=(x:number,y:number,r:number,color:string)=>{
      c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
    };
    const base=c.createLinearGradient(0,-184,0,184);
    base.addColorStop(0,"#a4acb0");base.addColorStop(.12,"#e3e6e5");
    base.addColorStop(.55,"#e9eae3");base.addColorStop(1,"#acb5b6");
    c.fillStyle=base;c.fillRect(-314,-184,628,368);
    rect(0,0,448,353,22,"#79878a");
    rect(0,0,444,349,21,"#c2cbcb");
    rect(0,5,421,86,36,"#626f7a");
    for(const i of [0,1,2]){
      const x=lampX(i)*1000;
      for(const cy of [panel.light,nozzle]){
        for(const [r,col] of [[54,"#90989d"],[51,"#f8f7ed"],[47,"#687481"],[42,"#39434d"],[30,"#d2d7d2"]] as const)
          dot(x,-cy*1000,r,col);
      }
      dot(x,-nozzle*1000,21,"#142637");
      const y=-panel.key*1000;
      rect(x,y,124,76,31,"#2d3847");rect(x,y-2,118,70,29,"#dae1de");
      rect(x,y-3,112,61,25,"#f6f8ee");
      c.textAlign="center";c.textBaseline="middle";c.fillStyle="#112a43";c.font="bold 44px Arial";
      c.fillText(letters(side)[i],x+20,y);
      c.save();c.translate(x-24,y-1);c.beginPath();c.arc(0,-7,10,0,Math.PI*2);
      c.lineWidth=3;c.strokeStyle="#18465a";c.stroke();c.fillRect(-5,3,10,4);c.fillRect(-4,10,8,3);
      for(let j=-2;j<=2;j++){
        c.save();c.rotate(j*.74);c.fillRect(-1.5,-26,3,6);c.restore();
      }
      c.restore();
    }
    // Speaker, fasteners, split lines and separate blue crew-call key.
    for(let row=-13;row<=13;row++)for(let j=-4;j<=4;j++){
      const x=j*6.6+(row%2)*3;
      if(Math.hypot(x,Math.max(0,Math.abs(row*6)-47))<31)dot(-267+x,row*6,1.95,"#475361");
    }
    for(const x of [-232,232])rect(x,0,1.5,368,0,"#727f81");
    for(const x of [-273,273])for(const y of [-141,141]){
      dot(x,y,7,"#77828a");dot(x,y,5,"#d8dacf");rect(x,y,8,1.8,.8,"#364556");
    }
    rect(268,0,60,101,26,"#82919c");rect(268,-2,55,97,24,"#283c54");
    dot(268,-17,20,"#3a88b0");dot(268,-23,5,"#ffffff");rect(268,-10,17,12,6,"#ffffff");
    c.fillStyle="#c5edff";c.font="bold 15px Arial";c.fillText("CALL",268,22);
  });
}

function fittings(){
  const b=model();
  for(let i=0;i<3;i++){
    const x=lampX(i),v=panel.light;
    turn(b,steel,[x,0,nozzle],[[.049,0],[.046,-.007],[.037,-.01],[.034,-.004]],20);
    turn(b,"#34404a",[x,0,nozzle],[[.036,-.003],[.033,-.011],[.027,-.021]],20);
    turn(b,silver,[x,0,nozzle],[[.031,-.013],[.032,-.026],[.027,-.031],[.021,-.031]],20);
    turn(b,"#101c2c",[x,0,nozzle],[[.021,-.031],[.018,-.011],[.001,-.006]],16);
    turn(b,silver,[x,0,v],[[.048,0],[.045,-.009],[.039,-.011],[.036,-.007]],22);
    turn(b,"#334255",[x,0,v],[[.037,-.007],[.035,-.012],[.031,-.009]],22);
    turn(b,"#abb5b7",[x,0,v],[[.032,-.008],[.025,-.012],[0,-.014]],22);
  }
  return b.finish();
}

// The service channel runs between the entrance and the aft partition.
// Its inboard bevel carries the row placards just below the bin doors.
function channel(root:T.Group,b:ReturnType<typeof model>){
  const start=-12.684,end=11.566;
  const profile=[[4.729,.679],[4.697,.685],[4.674,.695],[4.582,.762],[4.566,.778],
    [4.556,.804],[4.553,.837],[4.553,1.237],[4.557,1.263],[4.579,1.295],[4.62,1.309]];
  const pos:number[]=[],uv:number[]=[];
  for(const side of [1,-1]){
    const profilePoint=(x:number,i:number):V=>[x,profile[i][0],side*profile[i][1]];
    for(let i=1;i<profile.length;i++){
      const a=profilePoint(start,i-1),c=profilePoint(end,i-1);
      const d=profilePoint(end,i),e=profilePoint(start,i);
      b.faces(i===7 ? "#b5b9b5":"#d7dad5",[a,c,d,d,e,a]);
      for(const x of [start,end])b.faces("#a3aaaf",[[x,4.72,side],profilePoint(x,i-1),profilePoint(x,i)]);
    }
  }
  const map=canvasMap(512,768,c=>{
    c.fillStyle="#172c43";c.fillRect(0,0,512,768);
    c.textAlign="center";c.textBaseline="middle";
    for(const side of [1,-1])seatRows.forEach((x,i)=>{
      const j=i+(side<0 ? 30:0),left=128*(j%4),top=48*Math.floor(j/4);
      c.fillStyle="#ecf7fb";c.font="bold 34px Arial";
      c.fillText(String(i+1),left+32,top+25);
      c.fillStyle="#8ce4de";c.font="bold 22px Arial";
      c.fillText(letters(side),left+91,top+25);
      for(const [u,v] of [[0,0],[1,0],[1,1],[1,1],[0,1],[0,0]]){
        pos.push(x+side*(.5-u)*.176,4.598+.056*v,side*(.746-.041*v));
        uv.push((left+2+124*u)/512,1-(top+46-44*v)/768);
      }
    });
  });
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  return finish(root,g,new T.MeshBasicMaterial({map,side:T.DoubleSide}),"Row numbers");
}

export function passengerUnits(root:T.Group,b:ReturnType<typeof model>){
  const numbers=channel(root,b);
  const plate=new T.PlaneGeometry(width,depth).rotateX(Math.PI/2);
  const banks=[1,-1].map(side=>{
    const material=new T.MeshBasicMaterial({map:faceplate(side)});
    const faces=instances(root,plate,seatRows.length,material);
    faces.name=letters(side)+" switches";
    faces.frustumCulled=false;
    const list=seatRows.map((row,i)=>{
      const x=row+panel.x,z=side*panel.z;
      b.box("#7f8b96",[x,panel.y+.009,z],width+.012,.013,depth+.012);
      b.box("#34424c",[x,panel.y+.005,z],width+.005,.009,depth+.005);
      const matrix=new T.Matrix4().makeRotationY(side>0 ? 0:Math.PI).setPosition(x,panel.y,z);
      const center=new T.Vector3(x,panel.y,z);
      const bounds=new T.Box3().setFromCenterAndSize(center,new T.Vector3(width,.08,depth));
      return {matrix,center,bounds,bank:lampBank(i+1,side)};
    });
    return {faces,list,material};
  });
  const metal=alloy(.45,.23);
  metal.emissive.set("#272936");
  const hardware=instances(root,fittings(),seatRows.length*2,metal);
  hardware.frustumCulled=false;
  hardware.name="Adjustable vents and reading lenses";
  const bulb=model();
  turn(bulb,"#fff8df",[0,0,panel.light],[[0,-.016],[.027,-.014],[.032,-.01]],24);
  turn(bulb,"#ffcf86",[0,0,panel.light],[[.031,-.012],[.035,-.013],[.037,-.008]],24);
  bulb.box("#ffbc53",[0,-.001,panel.key-.028],.063,.001,.005);
  const lights=instances(root,bulb.finish(),12,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  lights.frustumCulled=false;
  lights.name="Reading lamps";
  const local=new T.Matrix4();
  function used(mesh:T.InstancedMesh,count:number){
    mesh.count=count;mesh.visible=count>0;mesh.instanceMatrix.needsUpdate=count>0;
  }
  return (frustum:T.Frustum,eye:T.Vector3,mask:number,night:number)=>{
    numbers.material.color.setScalar(1-.4*night);
    let count=0,lit=0;
    for(const {material,faces,list} of banks){
      let n=0;
      material.color.setRGB(1-night*.65,1-night*.58,1-night*.47);
      for(const {bounds,center,matrix,bank} of list){
        if(!frustum.intersectsBox(bounds))continue;
        faces.setMatrixAt(n++,matrix);
        if(eye.distanceToSquared(center)<2.56)hardware.setMatrixAt(count++,matrix);
        if(bank<0 || !mask)continue;
        for(let i=0;i<3;i++){
          if(mask&lampBit(bank,i))lights.setMatrixAt(lit++,local.makeTranslation(lampX(i),0,0).premultiply(matrix));
        }
      }
      used(faces,n);
    }
    used(lights,lit);
    used(hardware,count);
  };
}
