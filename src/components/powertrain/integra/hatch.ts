import * as T from "three";
import { box } from "../bodyGeometry";
import { assemble, upholstery } from "./assembly";
import { panelMotion } from "./panelMotion";
import { end, endTop, line, mix, rear, samples, sides, sill, surface, type Body, type Point } from "./surfaces";

export const rearGlass=1.014, glassEnd=1.94;
const pin=new T.Vector3(1.012,1.303,0);
const anchor=new T.Vector3(1.283,1.117,0);
const clevis=new T.Vector3(1.698,1.082,0);
const lateral=.641;
export const lampSplit=.655;
const jamb=lampSplit, corner=.714, threshold=.634;
const glassWidth=.917;
type Panel=(t:number,u:number)=>Point;

export function openHatchClip() {
  // Both cylinders share a transverse pair of mounting points. Key their
  // direction and piston extension too, so no runtime rig is needed in glTF.
  const times=samples(0,1,40,t=>t);
  const rotation:number[]=[],aim:number[]=[],extension:number[]=[];
  for(const t of times) {
    const angle=1.055*t*t*(3-2*t);
    const v=clevis.clone().sub(pin).applyAxisAngle(new T.Vector3(0,0,1),angle).add(pin).sub(anchor);
    const half=Math.atan2(v.y,v.x)/2;
    rotation.push(0,0,Math.sin(angle/2),Math.cos(angle/2));
    aim.push(0,0,Math.sin(half),Math.cos(half));
    extension.push(v.length(),1,1);
  }
  return new T.AnimationClip("OpenHatch",1,[
    new T.QuaternionKeyframeTrack("Hatch.quaternion",times,rotation),
    new T.QuaternionKeyframeTrack("LiftSupports.quaternion",times,aim),
    new T.VectorKeyframeTrack("LiftRods.scale",times,extension),
  ]);
}

export function hatchMotion(body:T.Object3D,clip=openHatchClip()) {
  if(body.getObjectByName("Hatch")) return panelMotion(body,clip);
}

export function frameHatch(camera:T.PerspectiveCamera,target:T.Vector3,scale=1,ground=0) {
  target.set(1.874*scale,ground+1.14*scale,0);
  const distance=Math.max(5.43,5.86/camera.aspect)*scale;
  camera.position.set(1,.187,.215).setLength(distance).add(target);
}

function liftSupports({detail,m}:Body,lid:T.Group) {
  const pair=new T.Group(),rods=new T.Group();
  pair.name="LiftSupports";
  rods.name="LiftRods";
  pair.position.copy(anchor);
  pair.rotation.z=Math.atan2(clevis.y-anchor.y,clevis.x-anchor.x);
  rods.scale.x=clevis.distanceTo(anchor);
  pair.add(rods);
  detail.add(pair);
  for(const s of sides) {
    const z=s*lateral;
    for(const [parent,position] of [[detail,anchor],[lid,clevis]] as const) {
      box(parent,m.satin,[position.x,position.y,z],[.03,.029,.033],.013);
      box(parent,m.trim,[position.x,position.y,z+s*.035],[.031,.018,.062],.007);
    }
    for(const [part,len,r,material] of [[pair,.345,.012,m.trim],[rods,1,.005,m.chrome]] as const) {
      const tube=new T.Mesh(new T.CylinderGeometry(r,r,len,14),material);
      tube.rotation.z=-Math.PI/2;
      tube.position.set(len*.5,0,z);
      part.add(tube);
    }
  }
  assemble(rods);
  assemble(pair);
}

// Cut a single opening from the backlight through the horizontal deck to
// the bumper. The jamb and the moving panel use the same boundary samples.
export function stampHatch(body:Body, hatch:Body, roof:Panel, deck:Panel) {
  const {skin,m}=body, lid=hatch.skin, inner=hatch.detail;
  const liner=new T.Group();
  liner.name="Cargo";
  body.detail.add(liner);
  const skirt=(v:number,u:number)=>end(true,u,mix(threshold,endTop(true,u),v));
  const lip=(v:number)=>mix(jamb,corner,T.MathUtils.smoothstep(v,.64,1));
  const top=(v:number)=>mix(corner,glassWidth,v);
  const sheet=(point:Panel,width:(v:number)=>number,a:number,b:number,n:number,mat:T.Material)=>{
    const rows=samples(a,b,n,v=>v);
    surface(lid,mat,rows.map(v=>samples(-width(v),width(v),64,u=>point(v,u))));
    for(const s of sides) {
      surface(skin,m.paint,rows.map(v=>samples(s*width(v),s,14,u=>point(v,u))));
    }
  };
  sheet(skirt,lip,0,1,34,m.paint);
  sheet(deck,top,0,1,23,m.paint);
  for(const [a,b,mat] of [[rearGlass,1.038,m.trim],[1.038,1.795,m.glass],
      [1.795,1.823,m.trim],[1.823,glassEnd,m.paint]] as const) {
    sheet(roof,()=>glassWidth,a,b,Math.max(3,Math.ceil((b-a)*42)),mat);
  }
  surface(skin,m.paint,samples(-1,1,152,u=>samples(sill(rear),threshold,40,y=>end(true,u,y))));
  // A shallow brow follows the rear glass. Aim the emitting face aft,
  // keeping the LED cells on the moving hatch through its full travel.
  const strip=(x:number,u:number,h:number):Point=>{
    const [a,b,c]=roof(x,u);
    return [a,b+h,c];
  };
  surface(lid,m.trim,samples(-.341,.341,28,u=>[
    strip(1.016,u,.001),strip(1.056,u,.019),strip(1.069,u,.024),strip(1.081,u,.001),
  ]));
  for(let i=-8;i<8;i++) {
    const start=i*.04;
    surface(lid,m.stopLamp,[start+.001,start+.039].map(u=>[
      strip(1.071,u,.023),strip(1.083,u,.002)
    ]));
  }
  for(const s of sides) {
    const forward=samples(rearGlass,glassEnd,40,x=>roof(x,glassWidth*s));
    const rim=[...forward,...samples(1,0,23,t=>deck(t,s*top(t))).slice(1),
      ...samples(1,0,34,v=>skirt(v,s*lip(v))).slice(1)];
    line(body.detail,m.seal,rim,.0034);
    line(liner,m.black,rim.map(([x,y,z])=>[x-.029,y-.049,z-.021*s]),.013);
    surface(liner,m.trim,rim.map(([x,y,z])=>[
      [x,y,z],[x-.018,y-.039,z+.009*s],[x-.034,y-.054,z-.028*s],[x-.103,y-.115,z-.021*s]
    ]));
    surface(inner,m.black,rim.map(([x,y,z])=>[
      [x,y,z],[x-.009,y-.022,z],[x-.021,y-.032,z-.038*s],[x-.023,y-.027,z-.069*s]
    ]));
    surface(inner,m.trim,samples(rearGlass,1.823,40,x=>samples(.857,glassWidth,4,u=>{
      const [a,b,c]=roof(x,s*u);
      return [a,b+.001,c];
    })));
    box(inner,m.trim,[pin.x+.014,pin.y-.029,.548*s],[.089,.033,.075],.008);
    line(liner,m.satin,[[.943,1.289,.548*s],[.977,1.287,.548*s],[pin.x,1.281,.548*s]],.012);
    line(liner,m.trim,[[anchor.x,anchor.y,s*lateral],[1.3,1.142,s*.716],[1.351,1.143,s*.728]],.017);
  }
  // Curved spoiler returns taper inboard of the side shut lines.
  surface(inner,m.trim,samples(-1,1,64,k=>{
    const [x,y,z]=deck(.205,k*top(.205)*.962),h=.028*(1-k**6);
    return [[x-.069,y-.009,z],[x-.032,y+h+.008,z],[x+.044,y+h+.008,z],
      [x+.045,y+h,z],[x+.012,y-.007,z],[x-.069,y-.009,z]];
  }));
  const across=samples(-1,1,64,u=>u);
  surface(inner,m.black,across.map(u=>{
    const [x,y,z]=skirt(0,u*jamb),[a,b,c]=roof(1.801,u*glassWidth);
    return [[x,y,z],[x-.063,y+.011,z],[x-.123,.91,z],[x-.172,.958,z],[a,b-.034,c],[a,b,c]];
  }));
  box(inner,m.trim,[2.237,.691,-.334],[.042,.088,.17],.017);
  box(inner,m.lining,[2.213,.689,-.334],[.016,.052,.131],.008);
  box(inner,m.satin,[2.296,.641,0],[.048,.038,.092],.008);
  box(inner,m.trim,[2.296,.627,0],[.051,.019,.039],.003);
  liftSupports({...body,detail:liner},inner);
  cargoBay({...body,detail:liner});
  upholstery(liner);
}

function cargoBay({detail:g,m}:Body) {
  // Form the wheelhouse linings around the axle rather than running a
  // parcel shelf across the cargo opening. Leave the rear seatbacks visible.
  box(g,m.lining,[1.577,.472,0],[1.22,.067,1.079],.02);
  for(const s of sides) {
    surface(g,m.lining,samples(1.717,2.139,16,x=>[
      [x,.467,.53*s],[x,.467,s*(.53+.091*T.MathUtils.smoothstep(x,1.721,1.83))]
    ]));
  }
  box(g,m.black,[1.617,.508,0],[.963,.012,1.015],.005);
  for(const s of sides) {
    surface(g,m.leather,samples(1.031,2.164,40,x=>{
      const f=T.MathUtils.smoothstep(x,1.737,1.886);
      const taper=T.MathUtils.smoothstep(x,1.812,2.164);
      const z=.524+f*.071;
      const h=.757-.093*f;
      return [[x,.437,s*z],[x,h-.062,s*z],[x,h,s*(z+.056)],[x,h+.027,s*(.702-.04*taper)],
        [x,.959-.052*taper,s*(.724-.07*taper)],[x,1.006-.069*taper,s*(.798-.12*taper)]];
    }));
    box(g,m.black,[1.106,.762,.325*s],[.024,.472,.642],.011).rotation.z=-.309;
    box(g,m.trim,[1.159,.928,.484*s],[.025,.072,.133],.009).rotation.z=-.309;
    box(g,m.satin,[1.171,.932,.484*s],[.005,.018,.078]).rotation.z=-.309;
    for(const x of [1.298,1.992]) line(g,m.lining,[[x,.515,s*.494],[x,.515,s*.085]],.002);
    box(g,m.trim,[1.939,.552,.583*s],[.251,.106,.04],.012);
    for(const x of [1.267,2.037]) {
      const z=.458*s;
      box(g,m.trim,[x,.518,z],[.077,.014,.072],.007);
      line(g,m.satin,[[x-.023,.521,z-.014],[x-.018,.528,z+.017],[x+.018,.528,z+.017],[x+.023,.521,z-.014]],.004);
    }
    box(g,m.trim,[1.838,.741,.69*s],[.132,.057,.026],.008);
    box(g,m.reflector,[1.838,.741,.676*s],[.105,.029,.009],.004);
    for(let i=0;i<5;i++) line(g,m.lining,[[1.823,.81+i*.016,.699*s],[1.988,.81+i*.016,.704*s]],.003);
  }
  surface(g,m.black,samples(-jamb,jamb,68,u=>{
    const [x,y,z]=end(true,u,threshold);
    return [[x,y,z],[x-.04,y-.006,z],[2.201,.628,z],[2.14,.596,z],[2.111,.49,z]];
  }));
  line(g,m.seal,samples(-jamb,jamb,60,u=>end(true,u,threshold)),.004);
  line(g,m.trim,samples(-.566,.566,48,z=>[2.186,.628,z]),.011);
  for(let i=-16;i<=16;i++) if(Math.abs(i)>1) {
    box(g,m.alloy,[2.161,.615,i*.033],[.047,.007,.009]).rotation.z=.482;
  }
  box(g,m.lining,[2.179,.624,0],[.085,.012,.095],.004);
  line(g,m.satin,[[2.171,.626,-.019],[2.171,.658,-.017],[2.171,.658,.017],[2.171,.626,.019]],.005);
}

export function finishHatch({skin,detail,m}:Body) {
  for(const item of detail.children.slice()) {
    if(item instanceof T.Mesh && [m.reverseLamp,m.tail].includes(item.material)) skin.add(item);
  }
  upholstery(detail);
  assemble(skin);
  skin.position.copy(pin);
  for(const child of skin.children) child.position.sub(pin);
}
