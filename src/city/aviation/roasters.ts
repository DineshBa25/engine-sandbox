import * as T from "three";
import type {Passenger} from "../../aircraft/jet/arrivals";
import {bar,booths,plants,roasters,shelf,stools} from "../../aircraft/jet/pier";
import {model} from "../harbor/model";
import {seeded} from "../plan";
import type {Lighting} from "../lighting";
import {surface,type Batch} from "./bayPavement";
import {luminous,windows} from "./boardingBridge";
import {lettering} from "./causeway";
import {espresso} from "./espresso";

const ink="#183638",oak="#b77746",walnut="#673825",pearl="#fff3d7",sage="#33685b";
const brass="#cd914f",granite="#ccc1a8",tea="#bddcca",amber="#ffda94",pi=Math.PI;
const [cx,cz,w,d]=roasters;

// Leave the opening in the distant shell as well. The street-level glass
// and jambs fit the same 2.6 m opening as the pedestrian collision model.
export function cafeShell(b:Batch){
  b.box(pearl,[cx,5.884,cz],w,.18,d);
  for(const s of [-1,1]){
    b.box("#c18b65",[cx,3.797,cz+s*7.9],w,3.994,.2);
    b.box(ink,[cx+5.3*s,5.2895,cz],.2,1.009,d-.4);
    for(const k of [-1,1]){
      b.box(ink,[cx+5.3*s,2.02,cz+k*4.55],.2,.44,6.5);
      b.box(oak,[cx+5.3*s,3.33,cz+k*7.71],.27,3.06,.36);
    }
  }
  b.box(ink,[cx+5.3,2.02,cz],.2,.44,2.61);
}

function shopfront(root:T.Group,b:Batch,light:Batch,glass:Batch){
  for(const s of [-1,1]){
    const x=s*5.33;
    for(const k of [-1,1]){
      for(const z of [1.35,2.92,4.49,6.06,7.64])b.box(ink,[x,1.714,k*z],.14,2.59,.083);
      b.box(oak,[x,.466,k*4.65],.31,.093,6.68);
      glass.box(tea,[x,1.73,k*4.47],.012,2.51,6.23);
    }
    b.box(ink,[x,2.526,0],.18,.133,15.6);
    b.box(brass,[x,2.466,0],.187,.019,15.63);
    b.box(ink,[x,2.983,0],.24,.13,15.68);
    glass.box(tea,[x,2.761,0],.012,.322,2.67);
    for(let j=0;j<20;j++)b.addOwned(new T.BoxGeometry(1.76,.1,.78).rotateZ(-s*.27),
      j%2 ? pearl:sage,[x+s*.81,3.04,(j-9.5)*.78]);
    for(const k of [-1,1])light.box(amber,[x+s*.13,2.718,k*4.547],.097,.063,6.23);
  }
  glass.box(tea,[5.33,1.478,0],.012,2.03,2.68);
  b.box(oak,[5.33,.466,0],.31,.093,2.7);
  b.box(ink,[-5.51,3.78,0],.22,1.26,5.61);
  lettering(root,[-5.63,3.78,0],0,5.54,1.24,"Bay Roasters","GANNET BAY",ink);
  // Enamel on the transom identifies the entrance under the deep awning.
  b.box(ink,[-5.448,2.724,0],.084,.4,2.76);
  lettering(root,[-5.496,2.724,0],0,2.69,.398,"Bay Roasters","COFFEE   /   QUAY ST",ink);
  const doors=[-1,1].map(s=>{
    const leaf=new T.Group(),frame=model(),pane=model();
    root.add(leaf);
    for(const k of [-1,1]){
      frame.box(ink,[0,1.234,k*.626],.071,2.446,.047);
      frame.box(ink,[0,1.233+k*1.169,0],.074,.108,1.3);
      frame.box(pearl,[0,1.087+k*.046,0],.024,.018,1.27);
    }
    frame.box(brass,[0,1.083,0],.027,.049,1.29);
    pane.box(tea,[0,1.223,0],.009,2.281,1.224);
    surface(leaf,frame);windows(leaf,pane);
    return (t:number)=>leaf.position.set(-5.439,0,s*(.65+1.301*t));
  });
  return (t:number)=>{for(const open of doors)open(t);};
}

function pendant(b:Batch,glow:Batch,x:number,z:number,y:number){
  b.box(ink,[x,(y+4)/2,z],.021,4-y,.021);
  b.addOwned(new T.CylinderGeometry(.06,.06,.157,10),brass,[x,y+.189,z]);
  b.addOwned(new T.CylinderGeometry(.076,.263,.21,16),ink,[x,y,z]);
  glow.addOwned(new T.CylinderGeometry(.25,.25,.04,16),amber,[x,y-.117,z]);
}

function room(b:Batch,glow:Batch){
  const rand=seeded(175);
  const boards=["#ac7652","#b8825b","#c18c63","#b17b58","#b87d56"];
  b.box(walnut,[0,.008,0],10.4,.016,15.6);
  for(let i=0;i<52;i++){
    const x=-5.1+.2*i;
    for(let j=0;j<5;j++){
      const a=j===0 ? -7.8:-7.8+j*3.12+i%3*.68,bound=j===4 ? 7.8:-7.8+(j+1)*3.12+i%3*.68;
      b.box(boards[Math.floor(rand()*5)],[x,.018,(a+bound)/2],.195,.012,bound-a-.006);
    }
  }
  b.box(ink,[-4.72,.028,0],.92,.01,2.61);
  for(let i=-3;i<=3;i++){
    b.box(walnut,[0,3.854,2.36*i],10.43,.27,.15);
    glow.box("#ffd99c",[0,3.712,2.36*i],9.24,.03,.04);
  }
  for(const s of [-1,1]){
    const z=7.772*s;
    b.box(sage,[0,1.99,z],10.4,3.98,.068);
    b.box(walnut,[0,1.11,z-s*.067],10.41,.11,.1);
    for(let i=-19;i<=19;i++)b.box(oak,[i*.26,.54,z-s*.046],.21,1.051,.05);
    for(const x of [-2.64,1.56]){
      b.box(brass,[x,2.15,z-s*.061],2.18,1.33,.069);
      b.box(pearl,[x,2.15,z-s*.11],2.09,1.24,.044);
      b.box("#5e9491",[x,2.144,z-s*.148],1.92,1.07,.041);
      b.addOwned(new T.CylinderGeometry(.244,.244,.032,18).rotateX(pi/2),"#ffce86",[x+.336*s,2.35,z-s*.181]);
      for(let j=0;j<3;j++){
        const a=x-.946+.42*j,h=z-(.204+.017*j)*s;
        b.faces(j===1 ? sage:ink,[[a,1.62,h],[a+.53,2.49-j*.139,h],[a+1.044,1.62,h]]);
      }
    }
  }
  for(const [x,z] of booths){
    const s=Math.sign(z);
    b.box(walnut,[x,.247,z+.918*s],2.82,.47,.78);
    b.box("#cc7546",[x,.488,z+.918*s],2.82,.129,.788);
    b.box("#a4452e",[x,.796,z+1.186*s],2.82,.79,.191);
    for(let j=-5;j<=5;j++)b.box("#bd5b35",[x+j*.25,.805,z+1.091*s],.222,.707,.081);
    b.box(oak,[x,.736,z-.205*s],2.361,.084,1.224);
    for(const dx of [-.789,.789]){
      b.box(ink,[x+dx,.355,z-.201*s],.112,.68,.116);
      b.box(ink,[x+dx,.055,z-.201*s],.56,.063,.65);
    }
    b.box(pearl,[x,.863,z],.234,.17,.108);
    pendant(b,glow,x,z,2.393);
  }
  const [x,z,l,m]=shelf;
  b.box(oak,[x,.835,z],l,.11,m);
  // Keep the middle bay free for a standing passenger and a landing
  // spot for the saucer. Two sugar caddies sit at the ends of the bar.
  b.box(walnut,[4.675,.894,0],.326,.008,.479);
  b.box("#e6ceac",[4.67,.9,0],.29,.004,.441);
  b.box(granite,[4.659,.903,.141],.221,.002,.13);
  b.box(pearl,[4.656,.905,.145],.219,.003,.122);
  b.box("#99a3a3",[4.633,.913,.145],.141,.008,.014);
  b.addOwned(new T.SphereGeometry(.027,12,6).scale(1,.19,.725),"#b6bdbd",[4.719,.912,.145]);
  b.box(brass,[4.483,.812,0],.027,.019,10.2);
  for(const s of [-1,1]){
    b.box(ink,[4.902,.955,s*.74],.148,.13,.294);
    b.box(brass,[4.824,.985,s*.74],.01,.013,.285);
    for(let j=-3;j<=3;j++){
      b.addOwned(new T.BoxGeometry(.105,.072,.02).rotateX(j*.096),
        j<0 ? pearl:"#ce9861",[4.9,1.038,s*.74+j*.032]);
    }
  }
  for(let j=-4;j<=4;j+=2)b.box(ink,[x,.405,j],.099,.78,.108);
  for(const [x,z] of stools){
    b.addOwned(new T.CylinderGeometry(.217,.21,.086,16),sage,[x,.565,z]);
    b.addOwned(new T.CylinderGeometry(.037,.046,.49,8),ink,[x,.277,z]);
    b.addOwned(new T.CylinderGeometry(.184,.211,.045,12),brass,[x,.051,z]);
    b.addOwned(new T.TorusGeometry(.144,.016,5,12).rotateX(pi/2),ink,[x,.197,z]);
    b.span(ink,[x-.144,.197,z],[x+.144,.197,z],.021);
  }
  for(const [x,z] of plants){
    b.addOwned(new T.CylinderGeometry(.335,.209,.558,12),"#bd5733",[x,.303,z]);
    for(let i=0;i<11;i++){
      const a=i*2.4;
      b.addOwned(new T.IcosahedronGeometry(.121,0).scale(1,3+rand()*2,1).rotateZ(.533).rotateY(a),
        i%2 ? sage:"#648840",[x-.205*Math.cos(a),.918,z+.205*Math.sin(a)]);
    }
  }
}

function island(root:T.Group,b:Batch,glow:Batch,glass:Batch){
  const [x,z,l,m]=bar;
  b.box(granite,[x,.842,z],l,.096,m);
  b.box(sage,[x,.431,z],l-.15,.751,m-.18);
  b.box(ink,[x,.13,z],l-.1,.107,m-.145);
  for(let j=-24;j<=24;j++)b.box(oak,[-1.061,.435,j*.11],.042,.691,.064);
  b.box(brass,[-1.132,.818,0],.024,.018,m);
  glow.box(amber,[-1.086,.785,0],.046,.017,m-.107);
  // A suspended oak rail, task lights and an enamel board over the bar.
  for(const s of [-1,1]){
    b.box(ink,[.373,3.827,s*1.012],.031,.407,.031);
    pendant(b,glow,-.624,s*1.631,2.461);
  }
  b.box(oak,[.373,3.108,0],.115,1.061,3.057);
  lettering(root,[.31,3.108,0],0,2.992,.982,"Bay Roasters","HOUSE ESPRESSO    /    18 g",ink);
  glow.box(amber,[.363,2.576,0],.109,.033,2.963);
  // Bags of beans and a glazed pastry case.
  for(let i=0;i<4;i++){
    const z=-1.101-i*.364;
    for(const x of [.082,-.292,-.694]){
      b.box(i%2 ? "#a84a2e":"#cc9b59",[x,1.034,z],.161,.286,.227);
      b.box(walnut,[x,1.19,z],.052,.029,.216);
      b.box(i%2 ? pearl:ink,[x-.082,1.043,z],.012,.125,.16);
      for(const k of [-1,0,1])b.box(brass,[x-.089,1.045+k*.024,z],.005,.008,.103);
    }
  }
  const a=1.682;
  for(const k of [-1,1]){
    for(const s of [-1,1])b.box(brass,[-.656+.329*k,1.181,a+s*.934],.034,.582,.031);
    glass.box(tea,[-.656,1.181,a+k*.934],.659,.573,.009);
  }
  glass.box(tea,[-.986,1.181,a],.009,.578,1.87);
  for(let i=0;i<3;i++){
    const y=.919+i*.272;
    b.box(i===2 ? walnut:ink,[-.655,y,a],.694,.041,1.903);
    if(i===2)continue;
    glow.box(amber,[-.922,y+.239,a],.021,.02,1.782);
    for(let j=-3;j<=3;j++)for(const x of [-.792,-.51]){
      const z=a+j*.226;
      b.addOwned(new T.CylinderGeometry(.083,.058,.072,8),i===1 ? "#dfa65a":walnut,[x,y+.057,z]);
      b.addOwned(new T.IcosahedronGeometry(.086,1).scale(1,.73,1),i===1 ? "#be682c":"#70402e",[x,y+.099,z]);
    }
  }
}

export function coffeeShop(parent:T.Group,light:Lighting){
  const root=new T.Group(),b=model(),glow=model(),glass=model();
  root.position.set(cx,0,cz);
  parent.add(root);
  const door=shopfront(root,b,glow,glass);
  room(b,glow);
  island(root,b,glow,glass);
  const machine=espresso(root,b,glow);
  const interior=surface(root,b);
  // Baked counter and pendant pools share the city lighting transition.
  // Avoid changing the world's light count as the passenger crosses the door.
  interior.material.onBeforeCompile=shader=>{
    shader.uniforms.lamps=light.lamps;
    shader.vertexShader="varying vec3 roomPos;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\nroomPos=position;");
    shader.fragmentShader="varying vec3 roomPos;uniform float lamps;\n"+shader.fragmentShader
      .replace("#include <color_fragment>",`#include <color_fragment>
        if(roomPos.y<.04){
          vec2 distanceToBar=max(abs(roomPos.xz+vec2(.28,0.))-vec2(.83,2.79),0.);
          float under=exp(-3.6*length(distanceToBar));
          vec2 booth=vec2(abs(roomPos.x+.525)-2.075,abs(roomPos.z)-6.49);
          under+=.93*exp(-1.65*dot(booth,booth));
          vec2 foot=vec2(roomPos.x-3.98,abs(abs(roomPos.z)-2.475)-.925);
          under+=exp(-10.*dot(foot,foot));
          diffuseColor.rgb*=1.-.57*min(1.,under);
        }
        if(abs(roomPos.y-.89)<.001){
          vec2 machine=max(abs(roomPos.xz+vec2(.72,0.))-vec2(.25,.33),0.);
          vec2 display=max(abs(roomPos.xz+vec2(.655,-1.682))-vec2(.34,.94),0.);
          float ao=exp(-14.*min(length(machine),length(display)));
          diffuseColor.rgb*=1.-.67*ao;
        }`)
      .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        vec2 q=roomPos.xz;
        vec2 bar=vec2(q.x+.6,abs(q.y)-1.6);
        vec2 table=vec2(abs(q.x+.525)-2.075,abs(q.y)-6.49);
        float pool=.49*exp(-.37*dot(bar,bar))+.47*exp(-.61*dot(table,table));
        float base=.12+.26*lamps+pool*(.38+.62*lamps);
        float edge=1.-smoothstep(5.1,5.42,abs(q.x));
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.78,.53)*base*edge;
      `);
  };
  luminous(root,glow);windows(root,glass);
  return (p?:Passenger)=>{
    root.visible=!!p && p.phase==="walking" && Math.hypot(p.x-cx,p.z-cz)<152;
    if(root.visible && p){
      door(p.ride ? 0:p.panels);
      machine(p);
    }
  };
}
