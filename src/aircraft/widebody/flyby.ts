import type {Circuit} from "./circuit";

// Hold a point in Gannet Bay coordinates while the aircraft and the
// floating world origin move past it. The lens follows the fuselage.
export class Flyby{
  private site?:{u:number;v:number;height:number;apron:boolean};
  private prior?:{u:number;v:number;height:number;t:number};
  readonly velocity={x:0,y:0,z:0};
  readonly right={x:1,y:0,z:0};

  reset(){
    this.site=this.prior=undefined;
  }
  frame(s:Circuit,aspect:number,short=false){
    const {u,v,height,elapsed:t}=s;
    const prev=this.prior;
    if(prev && t>prev.t){
      // Differentiate the aircraft track in simulated seconds, never
      // the camera offset or the wall clock. A cut cannot shift pitch.
      const dt=t-prev.t;
      this.velocity.x=(v-prev.v)/dt;
      this.velocity.y=(height-prev.height)/dt;
      this.velocity.z=(prev.u-u)/dt;
    }else if(!prev || t<prev.t){
      this.velocity.x=-Math.cos(s.yaw)*s.speed;
      this.velocity.y=s.climbRate;
      this.velocity.z=Math.sin(s.yaw)*s.speed;
      this.site=undefined;
    }
    this.prior={u,v,height,t};
    const old=this.site;
    const distance=old ? Math.hypot(old.u-u,old.v-v,old.height-height):0;
    const apron=height<8 && v>125 && v<330 && s.speed<21;
    if(distance<69 || distance>540 || old?.apron!==apron){
      if(apron){
        // Look from the apron, away from the pier and glass corridors.
        this.site={u:u+96,v:v-66,height:12,apron};
        this.right.x=-1;this.right.z=0;
      }else{
        const lead=Math.max(196,Math.min(425,3.5*s.speed));
        const side=s.bank>.04 ? -96:96;
        const sin=Math.sin(s.yaw),cos=Math.cos(s.yaw);
        const level=height<46 ? 3.1:Math.max(12,height+19+3.5*s.climbRate);
        this.site={u:u-lead*sin-side*cos,v:v-lead*cos+side*sin,height:level,apron};
        // The lens tracks the aircraft, but the microphone pair stays
        // pointed across the track as the sound crosses the stereo field.
        this.right.x=cos*Math.sign(side);
        this.right.z=-sin*Math.sign(side);
      }
    }
    const site=this.site!;
    const x=site.v-v,y=site.height-height,z=u-site.u;
    const aim=short ? 7.8:6;
    const range=Math.hypot(x,y-aim,z);
    // Reserve enough width for a broadside pass and taller framing for
    // the fin. A modest zoom limit lets the aircraft recede naturally.
    const half=Math.max(short ? 34:28,(short ? 59:54)/aspect);
    const fov=Math.max(9,360/Math.PI*Math.atan(half/range));
    return {x,y,z,range,fov,aim};
  }
}
