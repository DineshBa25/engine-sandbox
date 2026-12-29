import {span} from "./dimensions";
import type {V} from "../jet/shape";
import type {Actuators} from "./actuators";
import {fullFlap} from "./highLift";

export type Section=[number,number,number,number,number,number];
// The last rib sits inside the fence. Leave room for its rounded skin.
export const lastRib=span/2-.082;
// Span station, leading and trailing edge, chord datum, half-thickness,
// forward camber rise. Fit the lower contour at full extension within
// the 300 t and maximum ramp weight envelopes in AC A380 2-3-0 Fig. 004.
export const sections:Section[]=[
  [2.3,21.2,46.6,4.15,1.58,.54],[5.8,23.1,45,4.02,1.29,1.14],[11.4,26.2,43.74,4.89,1.06,.94],
  [15,28.4,43.61,5.37,.93,.69],[21.5,32.52,44.56,5.95,.66,.35],
  [26,35.72,45.71,6.26,.52,.215],[32,40.19,46.85,6.535,.36,.1215],
  [37.3,44.64,48.31,6.69,.203,.039],[lastRib,47.03,49.2,6.68,.118,0]
];

export function section(z:number,table=sections):Section{
  const i=table.findIndex(s=>s[0]>=z);
  if(i===0)return table[0];
  if(i<0)return table[table.length-1];
  const a=table[i-1],b=table[i],t=(z-a[0])/(b[0]-a[0]);
  return a.map((v,j)=>v+t*(b[j]-v)) as Section;
}

export function skin(s:Section,u:number,side:number,face=1):V{
  const [z,x,end,y,t,rise]=s;
  let thickness=t*(.026+2.56*Math.sqrt(u)*(1-u));
  let height=y+(.5-u)*t*.48;
  if(u<.54){
    // Keep the lower inboard skin intact from 31% chord through the
    // wheel wells. Elsewhere blend into the wing box at the spoilers.
    const root=Math.min(1,Math.max(0,(15.44-z)/(15.44-9.4)));
    const run=face<0 ? .4-.23*root:.4;
    const w=Math.min(1,Math.max(0,(u-.14)/run)),blend=1-w*w*(3-2*w);
    // Taper the underside only ahead of the pivot. Retain full depth
    // at the hinge so the upper seal can unwrap as the panel droops.
    const taper=face<0 ? Math.min(1,Math.max(0,(.137-u)/.088)):1;
    height+=rise*blend;
    thickness*=1-.37*root*blend*taper;
  }
  return [x+u*(end-x),height+face*thickness,z*side];
}

// Closest approach of a lip to a piecewise linear section in the
// local rib plane. Wing flex rotates the whole section together.
export function sectionDistance(profile:V[],u:number,v:number){
  let best=Infinity;
  for(let i=1;i<profile.length;i++){
    const a=profile[i-1],b=profile[i];
    const px=u-a[0],py=v-a[1],ex=b[0]-a[0],ey=b[1]-a[1];
    const t=Math.max(0,Math.min(1,(px*ex+py*ey)/(ex*ex+ey*ey)));
    best=Math.min(best,(px-t*ex)**2+(py-t*ey)**2);
  }
  return Math.sqrt(best);
}

export const travelScale=(z:number)=>1.31-.022*Math.abs(z);
export const trackDrop=.135,flapHinge=.832;
// One straight track and a constant-length rear link determine travel
// at a given flap angle. Positions are estimates in units of total run.
// Put the lower pin on the perpendicular bisector of the two end stops.
const turn=fullFlap*Math.PI/180;
const lug=1.48,depth=-.405,foot=1.148;
const dx=1+lug*(Math.cos(turn)-1)+depth*Math.sin(turn);
const dy=-trackDrop-lug*Math.sin(turn)+depth*(Math.cos(turn)-1);
const base=depth+((dx*dx+dy*dy)*.5+(lug-foot)*dx)/dy;
const length2=(lug-foot)**2+(depth-base)**2,rail2=1+trackDrop**2;
export const rearPin={lug,depth,foot,base,length:Math.sqrt(length2)};
// Derivative at the clean stop for the rolling sound.
export const initialStrokeRate=turn*(lug*(depth-base)-depth*(lug-foot))/(lug-foot-trackDrop*(depth-base));
export function fowler(f:number){
  if(f===0 || f===1)return f;
  const c=Math.cos(f*turn),s=Math.sin(f*turn);
  const x=lug*c+depth*s-foot,y=depth*c-lug*s-base;
  // Keep the same (aft) line/circle intersection on reversal.
  return (Math.sqrt(rail2*length2-(y+x*trackDrop)**2)-x+trackDrop*y)/rail2;
}
export const flapSpans=[[5.86,11.72],[11.78,18.54],[18.6,26]] as const;
export const outerFlap=flapSpans[flapSpans.length-1][1];
const edgeRib=section(outerFlap);
const [pinX,pinY]=skin(edgeRib,flapHinge,1,0);
const [aftX,aftY]=skin(edgeRib,1,1,0);

// The local chord line at the outer end of the last flap. Move the
// hinge down its track and rotate the trailing edge about that hinge.
// Apply the appropriate wing's bending frame to both points afterwards.
export function flapEdge(f:number){
  const angle=-f*fullFlap*Math.PI/180,travel=fowler(f)*travelScale(outerFlap);
  const hx=pinX+travel,hy=pinY-trackDrop*travel,c=Math.cos(angle),s=Math.sin(angle);
  return {hx,hy,x:hx+(aftX-pinX)*c-(aftY-pinY)*s,y:hy+(aftX-pinX)*s+(aftY-pinY)*c};
}

export const flapJoints=[.27,.56,.82];
// Station, projection beyond the trailing edge, deployed angle, maximum
// width and mid-fairing length (Vollrath, A380 fairings, table 1).
// Track 1 is inside the belly and lacks the external shell and cone.
export const flapTracks=[
  [6.24,0,0,0,0],[9.9,1.09,.415,.95,4.1],[13.35,1.14,.422,.85,3.8],
  [16.2,1.72,.438,.9,4],[20.75,2.24,.445,.83,3.2],[24.72,2.26,.482,.82,2.75]
] as const;
// The cutaway looks outboard along the right wing at support 4.
export const driveStation=-flapTracks[3][0];

// Leave a fixed carry-through section at the wing gear. The quadratic
// bend carries the leading edge, flaps, fences, pylons and engines together.
const rootSpan=7.7,beam=lastRib-rootSpan;
export const deflection=(z:number)=>(Math.max(0,Math.abs(z)-rootSpan)/beam)**2;
export const gradient=(z:number)=>Math.sign(z)*2*Math.sqrt(deflection(z))/beam;
const joint=flapSpans[flapSpans.length-1][1],outerSpan=lastRib-joint;
export const outerDeflection=(z:number)=>(Math.max(0,Math.abs(z)-joint)/outerSpan)**2;
// Mean span loss 1 - sqrt(1 - sin²) for a linear variation in sin
// from a to b. Integrate the expansion through sixth order about
// the segment midpoint so a straight segment also has a finite limit.
const rootLoss=(q:number)=>q*(1/6+q*(1/40+q/112));
function loss(a:number,b:number){
  const m=.25*(a+b)**2,d=.25*(b-a)**2;
  return .5*(m+d/3)+.125*(m*m+2*m*d+d*d/5)+.0625*(m*m*(m+5*d)+d*d*(3*m+d/7));
}

// Treat distance along the unloaded spar as arc length. Its vertical
// derivative is sin(theta), so bending the spar draws the tip inboard.
// Rotate the section about its datum instead of shearing vertical parts.
export class WingBend{
  private readonly rise:number;
  private readonly slope:number;
  private readonly datum:number;
  private readonly axis:number;
  private readonly arm:number;
  private readonly outer:number;
  private readonly endArm:number;
  private readonly endRise:number;
  private readonly endSlope:number;
  sin=0;
  cos=1;
  twistSin=0;
  twistCos=1;
  private chordOffset=0;
  private heightOffset=0;
  private offset=0;
  private spanwise:number;

  constructor(readonly station:number){
    this.rise=deflection(station);
    this.slope=gradient(station);
    const [,lead,end,y]=section(Math.abs(station));
    this.datum=y;
    this.axis=lead+.38*(end-lead);
    this.arm=Math.sign(station)*Math.max(0,Math.abs(station)-rootSpan);
    // No additional twist at the engine mount or the last flap track.
    // Fade in smoothly to full control-induced twist at the fence.
    this.endArm=Math.sign(station)*Math.max(0,Math.abs(station)-joint);
    this.endRise=outerDeflection(station);
    this.endSlope=2*this.endArm/(outerSpan*outerSpan);
    const u=Math.min(1,Math.abs(this.endArm)/outerSpan);
    this.outer=u*u*(3-2*u);
    this.spanwise=station;
  }
  set(tip:number,twist=0,outerBend=0){
    const sin=this.sin=Math.max(-1,Math.min(1,this.slope*tip+this.endSlope*outerBend));
    const q=sin*sin;
    this.cos=Math.sqrt(1-q);
    this.offset=tip*this.rise+outerBend*this.endRise+this.datum*(1-this.cos);
    // The additional curvature starts at the last flap track with
    // zero displacement and slope. Keep the spar arc continuous.
    let shortening;
    if(this.endArm && outerBend){
      const inner=this.arm-this.endArm,join=2*inner*tip/(beam*beam);
      shortening=inner*rootLoss(join*join)+this.endArm*loss(join,sin);
    }else shortening=this.arm*rootLoss(q);
    this.spanwise=this.station-shortening+this.datum*sin;
    // Swept-back wings wash out as they bend upwards (NASA CP 3022).
    // Rotate each chord about the wing box *before* rolling its rib.
    // Estimated elastic axis and coupling, about 2° at 1.85 m tip rise.
    // Both sides pitch nose-down under lift, including in a steady bank.
    const bend=Math.max(-.07,Math.min(.07,Math.sign(this.station)*sin*.3));
    const t=this.twistSin=bend+twist*this.outer;
    const c=this.twistCos=Math.sqrt(1-t*t);
    this.chordOffset=this.axis*(1-c)+this.datum*t;
    this.heightOffset=this.datum*(1-c)-this.axis*t;
    return this;
  }
  // Tilt a rigid attachment in the rib's local plane. Keep its pivot
  // fixed on the bent wing, then apply the same roll about the spar.
  tilt(x:number,y:number,angle:number){
    const u=this.x(x,y),v=this.height(x,y);
    const pitch=Math.asin(this.twistSin)+angle;
    const s=this.twistSin=Math.sin(pitch),c=this.twistCos=Math.cos(pitch);
    this.chordOffset=u-c*x+s*y;
    this.heightOffset=v-s*x-c*y;
    return this;
  }
  // Use the scalar operations in the mesh loop to avoid per-vertex objects.
  x(x:number,y:number){return this.chordOffset+this.twistCos*x-this.twistSin*y;}
  height(x:number,y:number){return this.heightOffset+this.twistSin*x+this.twistCos*y;}
  y(h:number){return this.offset+this.cos*h;}
  z(h:number){return this.spanwise-this.sin*h;}
  point(x:number,y:number){
    const h=this.height(x,y);
    return {x:this.x(x,y),y:this.y(h),z:this.z(h)};
  }
}

// Each geometry batch and the lights keep their own last rendered
// pose. Twist can continue to settle with the tip at a fixed height.
export class WingPose{
  private port=NaN;
  private starboard=0;
  private left=0;
  private right=0;
  private leftBend=0;
  private rightBend=0;
  changed(s:Actuators){
    const port=s.tip(1),starboard=s.tip(-1),left=s.twist(1),right=s.twist(-1);
    const leftBend=s.outerBend(1),rightBend=s.outerBend(-1);
    if(port===this.port && starboard===this.starboard && left===this.left && right===this.right &&
      leftBend===this.leftBend && rightBend===this.rightBend)return false;
    this.port=port;this.starboard=starboard;this.left=left;this.right=right;
    this.leftBend=leftBend;this.rightBend=rightBend;
    return true;
  }
  get unloaded(){return !this.port && !this.starboard && !this.left && !this.right && !this.leftBend && !this.rightBend;}
  apply(b:WingBend){
    return b.station<0 ? b.set(this.starboard,this.right,this.rightBend):b.set(this.port,this.left,this.leftBend);
  }
}

// The model and the aeroacoustic sources use the same panel areas,
// positions and deflection limits. Stations run from the root outwards.
export const outboardSpoilerLimit=50*Math.PI/180;
export const spoilerPanels=[[5.9,9.52],[9.58,13.38],[13.44,17.11],[17.17,20.56],
  [20.62,23.92],[23.98,26.96],[27.02,29.54],[29.60,31.94]].map(([a,b],i)=>{
    const [z,lead,end,y,t]=section((a+b)/2);
    const chord=(end-lead)*(.714-.542);
    return {a,b,index:i+1,limit:i<2 ? 35*Math.PI/180:outboardSpoilerLimit,
      backup:i===4 || i===5,x:lead+.628*(end-lead),y:y+.69*t,z,chord,area:chord*(b-a)};
  });
