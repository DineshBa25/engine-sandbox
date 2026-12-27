import * as T from "three";
import type { Characters } from "../residents/geometry";
import type { portraits } from "../residents/portrait";
import { stopBar, tangent, turnLead, turnSign, usesBay } from "../junctions";
import type { Pose } from "../plan";
import { bicycle, wheelRadius as r, wheelbase, pedalAngle, type Rider } from "./dispatch";
import { exchange } from "./orders";
import { bicycleFrame, headlamp, tailLamp } from "./frame";

const rubber="#161c24",steel="#b8c8ce",night="#243844",white="#fff0cd";
const jerseys=["#0b918e","#ce4852","#2a6098","#eda835","#af5391","#3a805a"];
const frames=["#f59a24","#6bcbb8","#b8c7cd","#b23726","#358fae","#efd137"];
const faces=["#c67946","#eab997","#874c36","#d99565","#f1c6a2","#683f35"];
const half=wheelbase/2;
const {smoothstep}=T.MathUtils;

export function bicycles(m:Characters,portrait:ReturnType<typeof portraits>) {
  const {box,part,limb,ball,torso,shadows,root}=m;
  const tire=m.batch("700C tires",new T.TorusGeometry(r-.022,.022,7,40),128);
  const rim=m.batch("Alloy rims",new T.TorusGeometry(r-.052,.011,5,40),128);
  const lamps=m.batch("Bicycle lights",new T.SphereGeometry(.5,8,6),128,
    new T.MeshBasicMaterial({toneMapped:false}));
  const {frame,turn,align}=bicycleFrame();
  const matrix=new T.Matrix4();
  const grip=new T.Vector3(),reach=new T.Vector3(),bend=new T.Vector3();

  function wheel(x:number,rotation:number,near:boolean) {
    part(tire,rubber,x,r,0,1,1,1);
    part(rim,steel,x,r,0,1,1,.75);
    limb(night,x,r,-.061,x,r,.061,.065);
    for(let i=0,n=near ? 12:4;i<n;i++) {
      const a=rotation+i*Math.PI/n;
      const u=.287*Math.cos(a),v=.287*Math.sin(a);
      limb(steel,x-u,r-v,0,x+u,r+v,0,.005);
      if(near && i%6===0) part(box,"#ffa224",x+u*.82,r+v*.82,0,.031,.081,.023,a);
    }
  }

  function draw(b:Rider,time:number,near:boolean,first:boolean) {
    const id=b.bike.number;
    const paint=frames[id%frames.length],coat=jerseys[(id*5)%jerseys.length],skin=faces[Math.floor(id/3)%faces.length];
    const stop=align(b);
    const spin=-b.odometer/r;
    const crank=pedalAngle(b.odometer);
    m.anchor(b.x,.004,b.z,b.heading,1);
    part(shadows,rubber,0,.016,0,1.85,1,.483);
    root.copy(frame);

    wheel(-half,spin,near);
    // Steer around the front hub independently of frame lean and wheel roll.
    root.multiply(turn);
    wheel(half,spin,near);
    for(const s of [-1,1]) {
      limb(paint,half,r,.052*s,.393,.752,.039*s,.039);
      limb(rubber,.47,1.052,0,.426,1.046,s*.279,.029);
      limb(night,.426,1.046,s*.216,.418,1.045,.33*s,.042);
      if(near) {
        limb(steel,.431,1.044,s*.182,.503,1.002,.284*s,.014);
        limb(rubber,.447,1.013,.184*s,.602,.94,.059*s,.008);
        limb(rubber,.602,.94,.059*s,.407,.718,0,.008);
      }
    }
    limb(night,.389,.75,0,.344,1.011,0,.044);
    limb(night,.344,1.011,0,.467,1.052,0,.041);
    part(box,rubber,.409,1.011,0,.092,.064,.115);
    part(lamps,"#ffffd7",headlamp.x,headlamp.y,headlamp.z,.016,.051,.088);
    if(near) {
      part(ball,steel,.44,1.088,-.142,.07,.052,.07);
      part(box,night,.42,1.069,-.168,.038,.017,.061);
      for(const s of [-1,1]) {
        part(box,steel,.441,1.059,s*.203,.06,.057,.013);
        part(box,rubber,.459,1.079,s*.168,.053,.041,.038);
      }
    }
    root.copy(frame);

    limb(paint,.343,.882,0,.402,.712,0,.059);
    limb(paint,.39,.731,0,-.104,.314,0,.066);
    limb(paint,.354,.835,0,-.202,.714,0,.044);
    limb(paint,-.104,.314,0,-.224,.819,0,.049);
    limb(steel,-.207,.741,0,-.251,.894,0,.037);
    part(ball,rubber,-.222,.916,0,.283,.088,.184);
    for(const s of [-1,1]) {
      limb(paint,-half,r,.058*s,-.11,.314,.052*s,.031);
      limb(paint,-half,r,.058*s,-.2,.711,.019*s,.027);
      if(near) {
        limb(night,-half,r+.051*s,.076,-.104,.314+s*.091,.076,.009);
        limb(steel,-half,r,.069,-.53,.687,.071*s,.019);
      }
    }
    limb(night,-.104,.314,-.076,-.104,.314,.076,.18);
    part(box,night,-.53,.701,0,.403,.029,.167);
    part(lamps,b.braking ? "#ff3929":"#b01013",tailLamp.x,tailLamp.y,tailLamp.z,.034,.045,.088);
    const order=b.bike.drop;
    const phase=order ? order.elapsed-exchange:-exchange;
    const pass=Math.max(0,Math.min(1,phase/.56));
    const px=-.539+.36*pass;
    const py=.823+pass*.383+.152*Math.sin(pass*Math.PI);
    const pz=.87*pass+.157*Math.sin(pass*Math.PI);
    if(order && order.elapsed<exchange+.56) {
      part(box,"#bc7541",px,py,pz,.304,.206,.258);
      part(box,white,px,py,pz,.05,.211,.267);
    }
    if(id%3===1 && !first) {
      for(const s of [-1,1]) {
        part(box,paint,-.524,.568,.15*s,.3,.276,.146);
        part(box,night,-.524,.697,.15*s,.318,.047,.151);
        part(box,white,-.524,.567,.224*s,.21,.042,.008);
      }
    }

    const hip=1.026+.012*Math.sin(2*crank)-.048*stop;
    const tilt=b.bike.sprint && b.speed>5 ? -.563:-.371;
    const shoulder=-.236-.43*Math.sin(tilt),sy=hip+.43*Math.cos(tilt);
    // Look over the shoulder before signalling, including before the
    // taper into a turn bay. Put both hands back on the bars to steer.
    const side=order ? 0:turnSign(b.lane,b.next);
    const remaining=b.lane.length-b.distance;
    const approach=remaining-stopBar-bicycle.length/2;
    const checkAt=usesBay(b.lane,b.next) ? b.lane.leftBay!.entry+9:stopBar+31;
    const check=smoothstep(remaining,checkAt-3,checkAt)*(1-smoothstep(remaining,checkAt,checkAt+4));
    const toBend=remaining-tangent+turnLead(b.lane,b.next,side);
    const cruising=smoothstep(toBend,2,6)*smoothstep(b.speed,1.1,2.4);
    // Show the turn again while waiting at the line or beyond the stripes.
    const waiting=(1-smoothstep(b.speed,.12,1))*(1-smoothstep(approach,0,2))*smoothstep(toBend,.1,.66);
    const signal=side*Math.max(cruising,waiting)*(1-smoothstep(remaining,checkAt-6,checkAt-2));
    if(!first) {
      part(ball,night,-.236,hip,0,.304,.217,.342);
      part(torso,coat,-.236,hip,0,.938,1,.929,tilt);
      for(const y of [.071,.12]) part(m.band,white,-.236-y*Math.sin(tilt),hip+y*Math.cos(tilt),0,.967,1,.964,tilt);
      if(id%3===0) {
        const x=shoulder-.232;
        root.multiply(matrix.makeTranslation(x,sy-.063,0)).multiply(matrix.makeRotationZ(tilt));
        part(box,"#122e38",0,0,0,.266,.361,.399);
        part(box,"#eba126",0,0,0,.274,.296,.404);
        if(near) {
          part(box,night,-.138,.096,0,.009,.026,.408);
          part(box,white,-.138,-.098,0,.009,.024,.408);
          for(const s of [-1,1]) {
            part(box,night,-.138,0,.153*s,.012,.324,.034);
            part(box,steel,-.15,.054,.153*s,.016,.043,.047);
            part(box,white,0,-.098,.204*s,.266,.024,.006);
            // Two reflective lane chevrons on the courier pack.
            for(const y of [-.05,.009])
              limb(white,-.145,y+.034,0,-.145,y,s*.077,.019);
          }
        }
        root.copy(frame);
        for(const s of [-1,1]) limb(night,x,sy+.086,.119*s,shoulder+.082,sy-.045,s*.12,.044);
      }
      const cx=shoulder+.134,cy=sy+.227;
      limb(skin,shoulder,sy,.001,cx,cy,0,.129);
      root.multiply(matrix.makeTranslation(cx,0,0));
      if(side)root.multiply(matrix.makeRotationY(-side*(1.32*check+.32*waiting)));
      portrait(id+5000,time,cy,skin,coat,near,false,false,true);
      part(ball,night,-.012,cy+.094,0,.342,.171,.302);
      part(ball,paint,-.012,cy+.117,0,.35,.172,.311);
      part(ball,night,.121,cy+.095,0,.167,.027,.242,-.114);
      if(near) {
        for(const z of [-.066,0,.066]) part(ball,rubber,-.013,cy+.198-Math.abs(z)*.177,z,.152,.015,.034);
        for(const s of [-1,1]) limb(night,-.083,cy+.085,s*.109,.062,cy-.139,s*.072,.013);
      }
      root.copy(frame);
    }
    for(const s of [-1,1]) {
      const u=-.104+s*.164*Math.cos(crank),v=.314+s*.164*Math.sin(crank),z=.126*s;
      limb(steel,-.104,.314,.09*s,u,v,.09*s,.027);
      part(box,rubber,u,v,z,.087,.025,.107);
      const foot=s===-1 ? stop:0;
      const ankle=u-.057+foot*(-.19-u),height=(v+.078)*(1-foot)+foot*.074;
      // Solve two fixed-length leg segments between saddle and pedal.
      const dx=ankle+.236,dy=height-hip;
      const offset=Math.sqrt(Math.max(0,.444**2/(dx*dx+dy*dy)-.25));
      const knee=-.236+dx*.5-dy*offset,ky=hip+dy*.5+dx*offset;
      limb(night,-.236,hip,z,knee,ky,z,.154);
      part(ball,night,knee,ky,z,.145,.147,.145);
      limb(night,knee,ky,z,ankle,height,z-foot*.139,.105);
      part(ball,white,ankle+.05,height,z-foot*.139,.258,.119,.117);
      const pointing=Math.max(0,s*signal)*Math.PI/2;
      const offer=s>0 ? Math.max(0,Math.min(1,1+phase*2.5,(1.03-phase)*2.15)):0;
      grip.set(.422,1.05,s*.26).applyMatrix4(turn);
      if(offer) {
        grip.x+=(px-grip.x)*offer;
        grip.y+=(py+.02-grip.y)*offer;
        grip.z+=(pz+.058-grip.z)*offer;
      }
      // Sweep the glove out on an arc. Solve the elbow below the
      // shoulder-to-glove line, with a slight outward bend on each side.
      const along=Math.cos(pointing),out=Math.sin(pointing);
      const hand=shoulder+(grip.x-shoulder)*along+.035*out;
      const hy=sy+(grip.y-sy)*along;
      const hz=s*.175+(grip.z-s*.175)*along+s*.647*out;
      reach.set(hand-shoulder,hy-sy,hz-s*.175);
      const length2=reach.lengthSq();
      bend.set(0,-1,s*.3);
      bend.addScaledVector(reach,-bend.dot(reach)/length2).setLength(Math.sqrt(Math.max(0,.325**2-length2/4)));
      const elbow=shoulder+reach.x*.5+bend.x,ey=sy+reach.y*.5+bend.y,ez=s*.175+reach.z*.5+bend.z;
      if(first) limb(coat,-.211,sy-.091,s*.218,elbow,ey,ez,.127);
      else limb(coat,shoulder,sy,.175*s,elbow,ey,ez,.127);
      limb(coat,elbow,ey,ez,hand,hy,hz,.087);
      part(ball,rubber,hand,hy,hz,.106,.102,.107);
    }
  }

  return (riders:Rider[],eye:Pose,time:number,firstPerson?:Rider)=>{
    for(const rider of riders) {
      const d=(rider.x-eye.x)**2+(rider.z-eye.z)**2+eye.height**2;
      if(d<130**2) draw(rider,time,d<42**2,rider===firstPerson);
    }
  };
}
