import * as T from "three";
import {upper as y} from "../floors";
import {brass,ink,teal,oak,white,walnut,type House} from "../houseKit";
import {ring,soft,turn,volumes,type Builder} from "../interiors/decor";
import {poster} from "./hillclimb";

function cup(b:Builder,x:number,base:number,z:number,r:number,c:string){
  const profile:[number,number][]=[[1,0],[1,.54],[.86,.58],[.86,.68],[.49,.73],[.49,.84],[.19,.91],[.17,1.42],[.28,1.64],
    [.67,1.8],[.9,2.1],[1,3.12],[1.11,3.24],[1.02,3.32],[.96,3.29],[.87,2.46],[.71,2.07],[0,1.87]];
  turn(b,c,[x,base,z],profile.map(([u,v])=>[r*u,r*v]),22);
  soft(b,ink,[x,base+r*.26,z],2.1*r,.52*r,2.11*r,.013);
  b.box(brass,[x,base+r*.26,z+1.066*r],1.41*r,.359*r,.012);
  for(const s of [-1,1]){
    b.add(new T.TorusGeometry(.563*r,.083*r,6,17).scale(1,1.31,1),c,[x+s*r,base+2.43*r,z]);
    ring(b,c,[x,base+r*(2.91+s*.086),z],1.022*r,.039*r);
  }
}

function scarlet(b:Builder,x:number,base:number,z:number){
  const red="#ca3420",tire="#111619",metal="#c4bdb3";
  soft(b,red,[x,base+.156,z],1.321,.186,.469,.068);
  soft(b,red,[x+.046,base+.229,z],1.078,.12,.422,.05);
  soft(b,"#13313a",[x+.107,base+.309,z],.568,.197,.376,.081);
  soft(b,red,[x+.09,base+.406,z],.396,.035,.336,.017);
  for(const s of [-1,1]){
    for(const v of [-1,1]){
      const a=x+s*.423;
      b.add(new T.CylinderGeometry(.127,.127,.104,20).rotateX(Math.PI/2),tire,[a,base+.127,z+v*.211]);
      b.add(new T.CylinderGeometry(.088,.088,.013,20).rotateX(Math.PI/2),metal,[a,base+.127,z+v*.264]);
      b.add(new T.CylinderGeometry(.065,.065,.014,20).rotateX(Math.PI/2),ink,[a,base+.127,z+v*.273]);
      for(let i=0;i<4;i++)
        b.add(new T.BoxGeometry(.012,.14,.011).rotateZ(i*Math.PI/4),metal,[a,base+.127,z+v*.285]);
      b.add(new T.SphereGeometry(.043,9,5),s>0 ? "#fd6432":white,[x+s*.632,base+.218,z+v*.142]);
      b.span(red,[x+.099+s*.171,base+.39,z+v*.155],[x+.103+s*.302,base+.248,z+v*.186],.024);
    }
    b.add(new T.CylinderGeometry(.087,.087,.013,20).rotateX(Math.PI/2),white,[x-.048,base+.156,z+.234*s]);
    for(const t of [-1,1])b.add(new T.TorusGeometry(.026,.008,6,12),ink,[x-.048,base+.156+t*.026,z+.244*s]);
    b.box(metal,[x+.094,base+.222,z+s*.236],.074,.012,.019);
    b.box(white,[x-.391,base+.288,z+s*.046],.26,.008,.042);
    b.box(white,[x+.09,base+.424,z+s*.046],.354,.008,.042);
    b.box(metal,[x+s*.655,base+.112,z],.025,.035,.397);
  }
}

function helmet(b:Builder,x:number,base:number,z:number,c:string){
  b.add(new T.SphereGeometry(.203,16,10).scale(1,1.08,1.141),c,[x,base+.237,z]);
  soft(b,ink,[x,base+.242,z+.111],.391,.143,.243,.065);
  soft(b,c,[x,base+.116,z+.052],.412,.132,.411,.062);
  soft(b,ink,[x,base+.058,z+.048],.416,.043,.417,.021);
  b.box(brass,[x,base+.091,z+.259],.142,.034,.009);
  for(const d of [-1,1])b.add(new T.TorusGeometry(.218,.012,5,20).scale(.99,1.032,1).rotateY(Math.PI/2),
    white,[x+d*.027,base+.238,z]);
}

function display(h:House,b:Builder){
  const x=8.655;
  h.solid(x,5.624,3.096,.796,y+3.52,y);
  b.box(ink,[x,y+1.806,5.334],3.096,3.468,.144);
  for(const d of [-1,1]){
    const u=x+d*1.512;
    b.box(walnut,[u,y+1.806,5.64],.078,3.462,.74);
    b.box(brass,[u,y+1.806,6.018],.023,3.409,.018);
    const centre=x+d*.744;
    b.box(oak,[centre,y+.372,5.649],1.463,.656,.71);
    for(let j=0;j<17;j++)
      b.box(walnut,[centre+.085*(j-8),y+.398,6.012],.063,.536,.038);
    b.box(brass,[x+d*.085,y+.421,6.054],.033,.223,.029);
  }
  for(let j=0;j<4;j++){
    const top=y+.729+j*.927;
    b.box(oak,[x,top-.027,5.654],3.066,.054,.737);
    b.box(brass,[x,top-.024,6.028],3.024,.017,.012);
    h.glow.box("#ffce75",[x,top-.059,5.861],2.896,.016,.057);
  }
  h.lighting.light(x,5.584,2.16,y);
  for(const s of [-1,1]){
    const u=x+s*1.034;
    helmet(b,u,y+.729,5.647,s===1 ? teal:"#b73c2b");
    cup(b,u,y+1.656,5.694,.158,"#bec9c9");
    cup(b,x+s*.714,y+2.583,5.688,.168,brass);
  }
  cup(b,x,y+2.583,5.708,.217,"#dda552");
  soft(b,ink,[x,y+1.709,5.682],1.412,.106,.64,.024);
  b.box(brass,[x,y+1.702,6.013],.516,.054,.019);
  scarlet(b,x,y+1.762,5.673);
  for(let i=0;i<11;i++){
    const height=.32+.059*(i%4);
    const u=x+.101*(i-5);
    b.box([teal,"#834929","#b79863",walnut][i%4],[u,y+.729+height/2,5.69],.093,height,.429);
    for(const t of [.083,.124,height-.06])
      b.box(brass,[u,y+.729+t,5.91],.087,.019,.012);
  }
}

function coffee(h:House,b:Builder){
  const x=4.979,z=7.836;
  const y0=y+.018;
  h.solid(x,z,2.197,.952,y+.559,y);
  for(const d of [-1,1]){
    const u=x+d*.651;
    turn(b,walnut,[u,y0,z],[[.374,0],[.367,.044],[.314,.346],[.337,.444]],22);
    ring(b,brass,[u,y0+.063,z],.366,.017);
  }
  soft(b,walnut,[x,y0+.443,z],2.209,.088,.965,.043);
  soft(b,"#47584e",[x,y0+.501,z],2.224,.045,.978,.022);
  const top=y0+.524;
  volumes(b,x-.714,top,z+.131);
  turn(b,brass,[x+.272,top,z],[[0,0],[.321,0],[.33,.043],[.311,.047],[.292,.024],[0,.024]],24);
  for(const s of [-1,1]){
    const u=x+.272+s*.14;
    turn(b,white,[u,top+.025,z],[[.059,0],[.095,.127],[.091,.134],[.078,.124],[.08,.094],[0,.093]],14);
    b.add(new T.CylinderGeometry(.08,.079,.01,16),walnut,[u,top+.133,z]);
    b.add(new T.TorusGeometry(.041,.01,6,13),white,[u+s*.087,top+.096,z]);
  }
}

export function collection(h:House,b:Builder){
  poster(h,b);display(h,b);coffee(h,b);
  for(const d of [-1,1]){
    const x=2.387+d*.403;
    b.box(oak,[x,y+2.069,5.254],.082,3.394,.053);
    b.box(brass,[x,y+2.094,5.282],.019,3.34,.019);
  }
}
