import * as T from "three";
import {model} from "../harbor/model";
import {seeded} from "../plan";
import {canvasMap} from "../../aircraft/geometry";
import {ink,slate,linen,white,oak,walnut,brass,type House} from "./houseKit";
import {leaf,ring,turn,type Builder} from "./interiors/decor";

// The drive stays flush with the road. The compass and fan paving are one
// material, so hundreds of stones don't require their own scene objects.
function paving(h:House) {
  const map=canvasMap(1536,960,c=>{
    const random=seeded(98);
    c.fillStyle="#665d51";c.fillRect(0,0,1536,960);
    for(let j=0;j<32;j++) for(let i=-1;i<26;i++) {
      c.fillStyle=["#b0a89a","#aca494","#bcb4a4","#c4bba6"][Math.floor(random()*4)];
      c.fillRect(i*60+(j%2)*30,j*30,59,29);
    }
    for(const v of [8,24,936,952]) {
      c.fillStyle="#635643";c.fillRect(0,v,1536,5);
    }
    c.translate(711,480);
    for(const [i,col] of [ink,linen,walnut,white,ink,brass,slate].entries()) {
      c.fillStyle=col;c.beginPath();c.arc(0,0,[238,232,218,214,209,182,175][i],0,Math.PI*2);c.fill();
    }
    for(let i=0;i<48;i++) {
      c.rotate(Math.PI/24);
      c.fillStyle=i%3 ? linen:brass;c.fillRect(-2,187,4,15);
      if(i%3)continue;
      for(const s of [-1,1]) {
        c.fillStyle=s<0 ? brass:white;
        c.beginPath();c.moveTo(0,0);c.lineTo(29*s,67);c.lineTo(0,i%6 ? 114:175);c.closePath();c.fill();
      }
    }
  });
  const drive=new T.Mesh(new T.PlaneGeometry(17.27,10.799).rotateX(-Math.PI/2),
    new T.MeshStandardMaterial({map,roughness:.86}));
  drive.position.set(-17.364,.038,0);drive.receiveShadow=true;
  h.root.add(drive);
}

function urn(b:Builder,x:number,z:number) {
  turn(b,slate,[x,.061,z],[[.269,0],[.312,.057],[.264,.117],[.414,.782],[.447,.936],[.411,.979],[0,.979]]);
  ring(b,brass,[x,1.01,z],.439,.02);
  for(let i=0;i<45;i++) {
    const a=2.399*i,t=i/45;
    leaf(b,[x,1.01,z],a,(.99-.64*t),.041+1.78*t,.122,i%3===0 ? "#628541":i%2 ? "#274b32":"#3a6648");
  }
}

function entry(h:House) {
  const b=model();
  for(const s of [-1,1]) {
    // Stone-clad piers with a recessed bronze light at each side of the gate.
    for(let i=0;i<11;i++) {
      b.box(i%3 ? "#a29380":"#b2a38a",[-19.54,.139+i*.282,5.24*s],.89,.27,.911);
    }
    b.box(ink,[-19.54,.202,5.24*s],1.05,.371,1.06);
    b.box(brass,[-19.54,3.096,5.24*s],.992,.048,.997);
    for(const d of [-1,1]) b.box(brass,[-20.072,1.62,5.24*s+d*.19],.057,.936,.042);
    b.box(slate,[-19.043,1.615,s*5.24],.064,1.13,.291);
    h.glow.box("#ffe3a7",[-18.996,1.615,s*5.24],.041,.897,.174);
    for(const x of [-22.6,-17.61,-11.94]) {
      const z=6.586*s;
      b.box("#887663",[x,.193,z],1.25,.386,1.312);
      b.box(linen,[x,.417,z],1.324,.095,1.384);
      turn(b,ink,[x,.464,z],[[.264,0],[.376,.084],[.424,.584],[.363,.656],[0,.656]]);
      b.add(new T.CylinderGeometry(.064,.096,1.201,9),walnut,[x,1.606,z]);
      for(let i=0;i<3;i++) b.add(new T.DodecahedronGeometry(.787-i*.142,1).scale(1,.754,1),
        ["#375435","#436838","#638647"][i],[x,1.839+i*.756,z]);
      h.solid(x,z,1.327,1.386,3.821);
    }
    urn(b,-1.613,2.693*s);h.solid(-1.613,2.693*s,.886,.886,1.133);
    for(const x of [-3.194,-2.73]) {
      b.box(brass,[x,1.58,s*3.81],.104,2.659,.29);
      h.glow.box("#ffe3a7",[x-.061,1.58,s*3.81],.023,2.418,.139);
    }
    for(const y of [.21,3.654]) b.box(ink,[-2.96,y,s*3.81],.53,.359,.536);
    b.box(ink,[-.411,3.51,s*2.81],.199,.09,1.769);
    h.glow.box("#ffe8b2",[-.444,3.45,s*2.81],.128,.036,1.687);
    for(let i=0;i<65;i++) {
      const x=-8.664+i*.13;
      b.box(i%2 ? oak:walnut,[x,.05,s*1.742],.11,.037,.084);
    }
    h.lighting.light(-1.631,s*2.84,2.381);
    b.box(brass,[-4.213,3.929,s*2.103],.032,.052,4.16);
  }
  for(let i=0;i<30;i++) b.box(oak,[-2.13,3.806,-3.743+.258*i],4.12,.048,.211);
  for(const x of [-3.4,-1.18]) for(const z of [-2.199,0,2.199])
    h.glow.add(new T.CylinderGeometry(.093,.093,.042,14),"#fff1b2",[x,3.768,z]);
  h.decor(b,"Forecourt / pilasters, canopy and topiary");
}

export function courtyard(h:House) {
  entry(h);paving(h);
  const b=model(),random=seeded(8162);
  // Espalier, flower drifts and garden lights; leave the two paths and the
  // fountain's maintenance clearance open.
  for(const s of [-1,1]) {
    for(let i=0;i<11;i++) {
      const x=-15.391+i*5.221;
      b.box(walnut,[x,1.146,25.671*s],.153,2.277,.176);
      b.box(ink,[x,2.349,25.671*s],.247,.143,.251);
      h.glow.box("#ffdc94",[x,2.104,25.671*s],.168,.362,.17);
      for(let j=0;j<6;j++) b.box(oak,[x+2.6,.522+j*.246,25.699*s],5.213,.067,.064);
      for(let j=0;j<8;j++) {
        const u=x+.65*j;
        b.box(walnut,[u,1.21,25.673*s],.053,1.82,.053);
        const height=.48+random()*1.122;
        b.add(new T.DodecahedronGeometry(.543).scale(1,height*1.18,.781),
          j%2 ? "#426740":"#658444",[u,height*.643,25.372*s]);
        for(let k=0;k<3;k++) {
          const v=u+.25*Math.sin(k*2.1),y=height*(.75+.44*random());
          b.add(new T.IcosahedronGeometry(.096),k ? "#bb5060":"#f3ce9d",[v,y,25.093*s]);
        }
      }
    }
    for(const u of [-.39,17.564,31.811]) {
      if(s>0 && u>15) continue;
      for(let j=0;j<9;j++) b.box(white,[u-2.112+j*.528,.052,s*19.36],.482,.039,1.077);
    }
    for(let i=0;i<18;i++) {
      const x=-11.14+i*2.826,z=s*18.953;
      if(Math.abs(x-2)<1 || Math.abs(x+9)<1.08 || [-.39,17.564,31.811].some(u=>Math.abs(x-u)<2.77)) continue;
      for(let k=0;k<16;k++)leaf(b,[x,.027,z],k*2.39,.28+.314*random(),.481*random(),.079,k%2 ? "#517d43":"#95a558");
    }
    for(let j=0;j<5;j++) {
      const z=s*(5.7+1.928*j);
      b.box(walnut,[24.76,.491,z],.612,.074,1.147);
      for(let k=0;k<34;k++) {
        const a=k*2.401;
        leaf(b,[24.76,.499,z+.31*Math.sin(3.61*k)],a,.241+.389*random(),.263+.524*random(),.088,
          ["#38684a","#729244","#25664a"][k%3]);
        if(k%5===0) b.add(new T.IcosahedronGeometry(.089),k%2 ? "#f3e6c6":"#d98e5f",
          [24.76+.213*Math.cos(a),1.062+.116*random(),z+.4*Math.sin(a)]);
      }
    }
    h.decor(b,"Court / vine trellises, garden planting and terrace boxes");
  }
}
