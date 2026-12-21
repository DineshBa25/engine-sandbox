import * as T from "three";
import {canvasMap} from "../../../aircraft/geometry";
import {soft,turn} from "../../highlands/interiors/decor";
import type {Kit} from "../kit";
import {brass,ebony,front,petrol,sun} from "./architecture";
import type {Phrase} from "./score";

const ivory="#f6ead4",piano="#101119",mahogany="#772f21";

function keys(k:Kit) {
  const {b,root}=k;
  const x=11.771,z=-2.497;
  for(const [a,d] of [[11.23,z],[13.193,.239]]){
    turn(b,ebony,[a,.31,d],[[.24,0],[.039,.074],[.036,.366],[.239,.412],[.239,.49],[0,.49]]);
  }
  soft(b,piano,[x+.35,.919,z],.703,.318,1.696,.062);
  soft(b,piano,[x+1.009,1.041,z-.265],.912,.262,1.166,.124);
  soft(b,piano,[x+1.3,1.029,z-.492],.93,.251,.762,.124);
  for(const [a,d] of [[.114,-.725],[.114,.725],[1.439,-.462]]){
    turn(b,piano,[x+a,.329,z+d],[[.047,0],[.048,.169],[.083,.441],[.091,.511]],8);
    b.add(new T.SphereGeometry(.057,8,5),brass,[x+a,.371,z+d]);
  }
  b.box(piano,[x+.038,1.117,z],.476,.052,1.659);
  b.box(brass,[x-.207,1.117,z],.019,.025,1.642);
  for(let j=-6;j<=6;j++)b.box(brass,[x+.604,1.18,z+j*.077],.729,.016,.011);
  b.span(brass,[x+.574,1.184,z+.443],[x+.682,1.313,z+.458],.028);
  soft(b,piano,[x+.598,1.551,z],1.126,.062,1.688,.03,-.447);
  soft(b,piano,[x+1.287,1.392,z-.332],.844,.06,1.021,.028,-.447);
  b.box(mahogany,[x+.037,1.291,z],.053,.356,.614);
  for(const d of [-1,1]){
    b.box(ivory,[x+.005,1.311,z+d*.138],.013,.313,.262);
    for(let n=0;n<2;n++){
      const y=1.312+(n-.5)*.14;
      for(let j=-2;j<=2;j++)b.box(ebony,[x-.003,y+.014*j,z+d*.138],.005,.002,.201);
      for(let j=0;j<6;j++){
        const v=z+d*.138-.082+j*.031,w=y+.014*((3*j+n)%5-2);
        b.box(ebony,[x-.008,w,v],.005,.01,.013);
        b.box(ebony,[x-.008,w+.0171,v+.006],.005,.033,.003);
      }
    }
  }
  // A single instanced keyboard: only update matrices when the chord changes.
  const count=60;
  const keyboard=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),count);
  keyboard.name="Regent / Player piano";
  const pattern=[0,1,0,1,0,0,1,0,1,0,1,0];
  const rest:number[]=[],matrix=new T.Matrix4();
  let whites=0;
  for(let j=0;j<count;j++){
    const black=pattern[j%12];
    rest.push(z-.743+.0425*(whites+(black ? 0:.5)));
    if(!black)whites++;
    keyboard.setColorAt(j,new T.Color(black ? piano:ivory));
  }
  root.add(keyboard);
  let last:Phrase|undefined;
  function move(q?:Phrase){
    if(keyboard.instanceMatrix.version && q?.id===last?.id && q?.track===last?.track)return;
    for(let i=0;i<count;i++){
      const dark=pattern[i%12],down=q && (q.lead===i+36 || q.chord.includes(i+36));
      matrix.makeScale(dark ? .115:.181,.032,dark ? .024:.04);
      matrix.setPosition(x-(dark ? .065:.099),1.156+.035*dark-(down ? .029:0),rest[i]);
      keyboard.setMatrixAt(i,matrix);
    }
    keyboard.instanceMatrix.needsUpdate=true;
    last=q;
  }
  move();
  return move;
}

function kitDrums({b}:Kit){
  const x=12.549,z=.239;
  function drum(a:number,h:number,d:number,r:number,depth:number,kick=false){
    const shell=(color:string,rad:number,l:number,pos:number)=>{
      const g=new T.CylinderGeometry(rad,rad,l,22);
      if(kick)g.rotateZ(front);
      b.add(g,color,[x+a+(kick ? pos:0),h+(kick ? 0:pos),z+d]);
    };
    shell(mahogany,r,depth,0);
    for(const s of [-1,1]){
      shell(brass,r+.012,.032,s*depth*.479);
      shell(ivory,r-.009,.015,s*depth*.512);
    }
    for(let i=0;i<8;i++){
      const a1=i*Math.PI/4,m=r*Math.cos(a1);
      b.box("#c7bcc6",[x+a+(kick ? 0:m),h+(kick ? m:0),z+d+r*Math.sin(a1)],
        kick ? depth:.018,kick ? .018:depth,.018);
    }
  }
  drum(0,.696,0,.379,.521,true);
  b.add(new T.CylinderGeometry(.333,.333,.021,36).rotateZ(front),petrol,[x-.282,.696,z]);
  b.add(new T.TorusGeometry(.291,.009,4,36).rotateY(front),brass,[x-.295,.696,z]);
  for(const s of [-1,1]){
    const d=z+s*.079;
    b.span(brass,[x-.308,.663,d],[x-.308,.846+s*.032,d],.027);
    b.add(new T.SphereGeometry(.057,12,5).scale(.28,.73,1),brass,[x-.308,.646,d-.048]);
    b.span("#93857d",[x+.297,.51,z+s*.156],[x-.238,.319,z+s*.414],.022);
  }
  b.span(brass,[x-.308,.814,z-.079],[x-.308,.878,z+.079],.037);
  drum(.014,1.214,-.237,.181,.233);
  drum(.022,1.211,.207,.21,.223);
  drum(.298,.958,-.617,.258,.435);
  drum(-.133,.945,.591,.22,.13);
  for(const [a,h,d,r] of [[-.251,1.642,-.871,.391],[-.13,1.555,.832,.281],[.551,1.19,.645,.241]]){
    b.box("#9c9190",[x+a,(h+.389)/2,z+d],.022,h-.215,.022);
    for(let j=0;j<3;j++){
      const t=j*Math.PI*2/3;
      b.span(ebony,[x+a,.59,z+d],[x+a+.257*Math.cos(t),.324,z+d+.257*Math.sin(t)],.025);
    }
    turn(b,brass,[x+a,h,z+d],[[0,.077],[r*.19,.074],[r*.31,.035],[r,.005],[r,-.006],[0,.016]]);
  }
  for(const s of [-1,1]){
    b.span("#aeb2b3",[x+.39,.831,z-.617+s*.174],[x+.45,.318,z-.617+s*.212],.019);
    b.span("#aeb2b3",[x-.143,.917,z+.591],[x-.148,.329,z+.591+s*.137],.021);
    b.span(ebony,[x,1.016,z+s*.217],[x,.929,z],.036);
  }
}

function bass({b}:Kit){
  const outline=new T.Shape();
  outline.moveTo(0,0);
  outline.bezierCurveTo(.481,0,.463,.392,.292,.489);
  outline.bezierCurveTo(.147,.579,.147,.674,.225,.714);
  outline.bezierCurveTo(.36,.782,.34,.981,0,1.082);
  outline.bezierCurveTo(-.34,.981,-.36,.782,-.225,.714);
  outline.bezierCurveTo(-.147,.674,-.147,.579,-.292,.489);
  outline.bezierCurveTo(-.463,.392,-.481,0,0,0);
  const x=12.38,z=2.728;
  const body=new T.ExtrudeGeometry(outline,{depth:.235,bevelThickness:.039,bevelSize:.021,bevelSegments:3,curveSegments:6});
  body.deleteAttribute("uv");body.rotateY(front);
  b.add(body,"#b86430",[x,.571,z]);
  b.box(brass,[x-.148,.468,z],.034,.308,.034);
  soft(b,mahogany,[x-.172,2.011,z],.118,1.175,.109,.048);
  soft(b,ebony,[x-.291,1.755,z],.046,1.289,.128,.015);
  b.box(ebony,[x-.298,.819,z],.063,.402,.142);
  b.box(ivory,[x-.308,1.059,z],.068,.073,.242);
  for(const s of [-1,1]){
    for(let i=0;i<2;i++){
      const y=2.462+i*.117+s*.036;
      b.box(brass,[x-.175,y,z+s*.094],.027,.022,.113);
      b.add(new T.IcosahedronGeometry(.045),brass,[x-.175,y,z+s*.155]);
      b.span(ivory,[x-.351,.882,z+s*(.021+i*.036)],[x-.318,2.457,z+s*(.012+.019*i)],.005);
    }
    b.span(ebony,[x-.278,.907,z+.241*s],[x-.278,1.257,z+.175*s],.019);
    for(const t of [0,1])b.add(new T.SphereGeometry(.027,8,6),ebony,[x-.279,.907+.35*t,z+s*(.241-.066*t)]);
    b.span(ebony,[x-.107,1.004,z],[x+.156,.328,z+s*.406],.034);
  }
}

export function bandstand(k:Kit){
  kitDrums(k);
  bass(k);
  const mic=k.b;
  turn(mic,ebony,[11.683,.317,1.79],[[0,.01],[.193,.01],[.147,.048],[.016,.074],[.016,1.604],[0,1.606]]);
  soft(mic,"#c9bca3",[11.683,1.969,1.79],.114,.223,.126,.045);
  for(let j=0;j<6;j++)mic.box(ebony,[11.625,1.921+j*.019,1.79],.012,.009,.098);
  const map=canvasMap(1024,304,c=>{
    for(const [j,col] of ["#281423",brass,"#341425","#8f5432","#1c121e"].entries()){
      const margin=[0,5,11,19,22][j];
      c.beginPath();
      c.moveTo(44+margin,6+margin);c.lineTo(980-margin,6+margin);
      c.lineTo(1021-margin,152);c.lineTo(980-margin,298-margin);
      c.lineTo(44+margin,298-margin);c.lineTo(3+margin,152);c.closePath();
      c.fillStyle=col;c.fill();
    }
    c.shadowColor="#ff766c";c.shadowBlur=26;c.textAlign="center";
    c.fillStyle=sun;c.font="italic bold 164px Georgia,serif";
    c.fillText("Blue Note",512,176,813);
    c.fillStyle="#fff1cc";c.font="bold 38px sans-serif";
    c.fillText("R E G E N T     /     B 5",512,243);
  });
  const script=new T.Mesh(new T.PlaneGeometry(4.525,1.343),new T.MeshBasicMaterial({map,alphaTest:.45}));
  script.rotation.y=front;
  script.position.set(14.072,2.977,0);k.root.add(script);
  return keys(k);
}
