import * as T from "three";
import {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {alloy,axis,finish,paint,shadow,steel,type V} from "../jet/shape";
import {bladesPerFan,fanHz,fanRadius as radius} from "./fan";

// The Trent 900 has a 116-inch swept fan. The twist, bow, spinner
// profile and liner stations are visual estimates in metres.
const point=(x:number,r:number,a:number):V=>[x,r*Math.sin(a),r*Math.cos(a)];
const centre:V=[0,0,0];

export function intake(b:ReturnType<typeof model>,at:V){
  // The lip shares its last two rings with the cowl and acoustic barrel.
  // Profiles below run from the case to the inner barrel. The lathe
  // needs the opposite winding so shadow bias points out of the skin
  // on the lip, and into the open duct past its leading edge.
  const band=(color:string,section:[number,number][])=>b.addOwned(axis(section.reverse(),48),color,at);
  band("#e0e6ea",[[.34,1.86],[.206,1.845],[.104,1.816],[.04,1.775],[0,1.702],
    [.009,1.648],[.06,1.606],[.157,1.572],[.261,1.555]]);
  band("#56626b",[[.261,1.555],[.305,1.548]]);
  band("#38464d",[[.305,1.548],[.795,1.495]]);
  band(steel,[[.795,1.495],[.824,1.494]]);
  band("#232e36",[[.824,1.494],[1.325,1.494],[1.4,1.436]]);
  band("#101921",[[1.4,1.436],[1.406,.01]]);
  // Narrow panel joints run along the barrel, clear of the swept tips.
  for(let i=0;i<12;i++){
    const a=(i+.5)*Math.PI/6;
    b.addOwned(loft([[.313,1.54],[.785,1.489]].map(([x,r])=>[point(x,r,a-.005),point(x,r,a+.005)])),shadow,at);
  }
}

export function rotor(){
  const b=model();
  const cone=(r:number)=>-.742+.56*r+1.58*r*r+1.53*r**4;
  const profile:[number,number][]=[[-.747,0]];
  for(let i=1;i<=12;i++){
    const r=i*.033;
    profile.push([cone(r),r]);
  }
  profile.push([-.122,.402]);
  b.addOwned(axis(profile,44),"#19212a",centre);
  b.addOwned(axis([[-.122,.402],[-.107,.404]],44),steel,centre);
  b.addOwned(axis([[-.107,.404],[-.05,.416],[.212,.42]],44),"#272f35",centre);
  // Fit a tapering painted spiral onto the spinner's curved surface.
  const curl=Array.from({length:57},(_,i)=>{
    const v=i/56,r=.027+.302*v,a=.14+v*6.84;
    const half=.021+.024*v;
    return [r-half,r,r+half].map(t=>point(cone(t)-.009,t,a));
  });
  b.addOwned(loft(curl),paint,centre);
  const start=b.vertices;
  const finishColors=["#e7eaed","#b3bec7","#576575","#27323e","#131b25"].map(c=>new T.Color(c));
  for(let i=0;i<bladesPerFan;i++){
    const a=i*2*Math.PI/bladesPerFan;
    // Each section advances aft with chord, so neighbouring wide blades
    // can overlap in front projection while remaining separate in depth.
    const rows=Array.from({length:9},(_,j)=>{
      const u=j/8,r=.401+u*(radius-.401);
      const edge=-.092+.146*u-.27*u*u;
      const angle=a-.061*Math.sin(Math.PI*u)+.279*u*u;
      return [0,.054,.29,.64,1].map(v=>{
        const twist=v*(.49-.13*u)+.046*Math.sin(Math.PI*v);
        return point(edge+v*(.205-edge),r,angle+twist);
      });
    });
    b.addOwned(loft(rows,undefined,true),"#657682",centre);
  }
  // The trailing portion sits in the shadow of the neighbouring blade.
  const g=b.finish(),color=g.attributes.color;
  for(let i=start;i<color.count;i++){
    const c=finishColors[(i-start)%finishColors.length];
    color.setXYZ(i,c.r,c.g,c.b);
  }
  return g;
}

// Model finite exposure at two frequencies. The blade-passing highlights
// merge well before the single spinner spiral does. Keep the physical
// geometry and angular position for every N1, including paused inspection.
export function exposure(n1:number){
  const hz=fanHz(n1);
  const response=(turns:number)=>1-Math.exp(-turns*turns);
  return {blade:response(hz*bladesPerFan*.0074),spinner:response(hz*.035)};
}

export function fanDrive(pivot:T.Group,geometry:T.BufferGeometry,scan=new T.Uniform(0)){
  const metal=alloy(.42,.32),blur=new T.Vector2();
  metal.onBeforeCompile=shader=>{
    shader.uniforms.fanExposure={value:blur};
    // Much less light reaches the rotor than the silver intake lip.
    shader.uniforms.inletSpill=scan;
    shader.fragmentShader="uniform float inletSpill;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
      outgoingLight+=inletSpill*diffuseColor.rgb*vec3(.25,.232,.204);
      #include <opaque_fragment>`);
    shader.vertexShader="uniform vec2 fanExposure;\n"+shader.vertexShader.replace("#include <beginnormal_vertex>",`
      #include <beginnormal_vertex>
      float r=length(position.yz);
      if(r>.4 && position.x>-.23){
        // At speed the annulus has a nearly continuous radial reflection.
        vec3 radial=vec3(-1.,position.yz*(.41-r*.32));
        float face=smoothstep(.39,.73,r)*(1.-.38*smoothstep(1.13,1.5,r));
        vColor.rgb=mix(vColor.rgb,vec3(.026,.036,.048)+face*vec3(.084,.094,.104),fanExposure.x);
        objectNormal=normalize(mix(objectNormal,normalize(radial),fanExposure.x));
      }else{
        float ring=1.-smoothstep(.02,.16,r);
        vColor.rgb=mix(vColor.rgb,vec3(.044,.05,.056)+ring*.175,fanExposure.y);
      }`);
  };
  finish(pivot,geometry,metal,"Fan");
  return (angle:number,n1:number)=>{
    pivot.rotation.x=angle;
    const {blade,spinner}=exposure(n1);
    blur.set(blade,spinner);
  };
}
