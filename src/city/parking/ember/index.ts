import type {Group} from "three";
import type {City} from "../../scenery";
import type {Pose} from "../../plan";
import type {Encounter} from "../../sidewalks";
import {kit} from "../kit";
import {ember,local,hearth} from "../sites";
import {height,seats,chair,spot,grill} from "./plan";
import {hall} from "./hall";
import {kitchens} from "./kitchen";
import {brigade} from "./chef";
import {service,flare,serve} from "./service";

// Light from the shoji and lanterns falls off over the cedar boards.
// The flare terms use the same envelopes as the flames on each grill.
const finish=`
  {
    vec3 p=deckPoint;
    float edge=abs(p.z);
    vec2 light=vec2(mod(p.x-.091,2.426)-1.213,edge-1.689);
    float pool=exp(-.84*dot(light,light));
    float lamp=exp(-.34*pow(abs(7.33-edge),2.));
    float grill=exp(-.22*pow(abs(p.x-9.72),2.));
    float lower=1.-smoothstep(1.,1.75,p.y);
    float boards=.917+.064*sin(3.6*p.z+15.*sin(p.x*5.7+.42*cos(p.z*2.))+.19*sin(197.*p.x));
    if(p.y>.87 && p.y<1.02 && p.x>8.54 && p.x<9.231) {
      float place=mod(p.z+1.08,2.16)-1.08;
      float mat=smoothstep(.289,.427,abs(place));
      diffuseColor.rgb*=boards*mix(.86,.71,mat);
      diffuseColor.rgb*=.84+.14*smoothstep(.274,.41,abs(place));
    }
    if(p.x>9.254 && p.x<10.12 && abs(p.y-.9965)<.003) {
      float streak=sin(p.z*224.)*sin(p.z*239.+1.1*cos(p.x*.53));
      diffuseColor.rgb*=.852+.132*streak+.23*sin(p.z*4.64+1.72*p.x);
    }
    if(p.y<.012) {
      float plank=floor(4.*p.z);
      vec2 joint=abs(fract(vec2(p.x*.42+plank*.324,p.z*4.))-.5);
      float seam=1.-.68*smoothstep(.47,.5,max(joint.x,joint.y));
      float grain=.97+.2*sin(186.*p.z+sin(p.x*2.4+plank)*2.3);
      vec2 stool=vec2(p.x-8.1,mod(p.z+1.08,2.16)-1.08);
      vec2 booth=vec2(p.x-5.553,edge-3.55);
      float shade=(1.-.87*exp(-4.5*dot(stool,stool)))*(1.-.92*exp(-.85*dot(booth,booth)));
      diffuseColor.rgb*=grain*shade*seam;
      totalEmissiveRadiance+=vec3(.23,.108,.054)*pool*shade*grain;
    }
    diffuseColor.rgb*=.634+.642*pool+.514*grill+.114*lamp;
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.68,.39)*(.12+.72*grill+.41*pool+.252*lamp);
    totalEmissiveRadiance+=vec3(.14,.042,.016)*lamp;
    float flame=flameA*exp(-2.6*pow(abs(p.z+2.16),2.))+flameB*exp(-2.6*p.z*p.z)+flameC*exp(-2.6*pow(abs(p.z-2.16),2.));
    totalEmissiveRadiance+=vec3(.768,.227,.027)*flame*exp(-.94*pow(abs(p.x-9.693),2.))*lower;
  }
`;

function build(city:City){
  const k=kit(ember,ember.levels);
  const flames=seats.map(()=>({value:0}));
  hall(k);
  const heat=kitchens(k.root);
  const root=k.finish(finish,{flameA:flames[0],flameB:flames[1],flameC:flames[2]});
  root.name="Ember / Teppanyaki";
  root.position.set(hearth.entry,0,hearth.centre);
  root.rotation.y=0;
  const chefs=brigade({...city,world:root});
  const orders=seats.map(()=>service());
  return {root,orders,tick(t:number,dt:number){
    for(const meal of orders)meal.update(dt);
    heat(t,orders,flames);
    chefs(t,orders);
  }};
}

export function chefCounter(city:City){
  let room:ReturnType<typeof build>|undefined;
  let sizzle=0;
  function update(floor:Group|undefined,p:Pose|undefined,t:number,dt:number){
    sizzle=0;
    if(!floor)room=undefined;
    if(!floor || !p || Math.abs(p.height-height)>.432){
      if(room)room.root.visible=false;
      return;
    }
    if(!room){
      room=build(city);
      floor.add(room.root);
    }
    room.root.visible=true;
    room.tick(t,dt);
    const {u,v}=local(ember,p.x,p.z);
    for(const [i,{elapsed}] of room.orders.entries()){
      if(elapsed<0 || elapsed>=serve)continue;
      const distance=Math.hypot(u-hearth.entry-grill,v-hearth.centre-seats[i]);
      sizzle=Math.max(sizzle,Math.max(0,1-distance/7)*(.5+.92*flare(elapsed)));
    }
  }
  function prompt(p:Pose):Encounter|undefined {
    if(!room || Math.abs(p.height-height)>.34)return;
    const {u,v}=local(ember,p.x,p.z);
    const x=u-hearth.entry,z=v-hearth.centre;
    if(x<chair-1.74 || x>grill)return;
    const i=seats.findIndex(d=>Math.abs(d-z)<1.08);
    if(i<0)return;
    const stool=spot(chair,seats[i]);
    const name="Ember / Seat 0"+(i+1);
    return {...stool,name,line:"Three courses at the chef's counter",action:"Sit at grill",reply:"",
      place:{stool,name,pitch:-.261,heading:-Math.PI/2,minHorizontalFov:52,
        cup:{...spot(8.875,seats[i]+.489),y:height+.966},service:room.orders[i].order}};
  }
  return {update,prompt,get sizzle(){return sizzle;}};
}
