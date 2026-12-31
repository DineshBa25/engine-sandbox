import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import {instances,model} from "../harbor/model";
import type {Lighting} from "../lighting";
import type {obstacles} from "../plan";
import type {cityView} from "../visibility";
import type {Lamp} from "./bayLights";
import {bridge,bridgeEdge,bridgeRise,crossings} from "./farmGround";
import {approachSlab,datum,lantern,saddle,wearingCourse} from "./canalDeck";

const both=[-1,1],sign={x:55,z:6.62,y:2,width:2.84};
const teal="#386867",green="#214a4c",zinc="#bcc6bd",gray="#758688",slate="#39464a";
const gold="#ffba28",cream="#ffefc9";
type Batch=ReturnType<typeof model>;

function lightStandard(b:Batch,x:number,s:number){
  const pole=s*4.37,y=saddle;
  b.box(green,[x,y+.78,pole],.31,1.24,.32);
  b.box(teal,[x,y+1.38,pole],.35,.089,.364);
  b.box(teal,[x,y+3.5,pole],.153,4.24,.153);
  b.box(green,[x,5.83,pole],.275,.19,.275);
  b.box(zinc,[x,5.958,pole],.206,.09,.206);
  b.box(teal,[x,5.764,3.59*s],.119,.123,1.81);
  b.span(teal,[x,4.86,4.35*s],[x,5.765,3.41*s],.083);
  b.box(green,[x,5.673,s*lantern.z],.45,.167,.68);
  b.box(slate,[x,5.589,s*lantern.z],.55,.068,.78);
  b.box(cream,[x,lantern.h,s*lantern.z],.434,.073,.682);
}

function structure(){
  const b=model();
  // Fascias, soffit and bearings. Keep the deck clear of the channel
  // between the two seats, including at the skewed Meadow crossing.
  b.box("#89867a",[0,saddle-.179,0],62,.344,9.17);
  for(const s of both){
    b.box("#474e4e",[0,saddle-.418,3.97*s],61.9,.18,.49);
    b.box(green,[0,saddle-.65,3.97*s],61.6,.427,.137);
    b.box(teal,[0,saddle-.884,3.97*s],61.6,.083,.48);
    b.box("#857d6e",[19.3*s,-.874,0],1.1,2.016,9.53);
    b.box("#b0a799",[19.3*s,-.141,0],1.4,.269,9.73);
    // A low plinth and open twin tubes leave both banks visible at
    // passenger eye height. The upper tube sits above the posts.
    b.box("#bdb5a2",[0,saddle+.113,4.3*s],62,.256,.6);
    b.box("#8f8d84",[0,saddle+.054,4.014*s],61.98,.062,.061);
    b.box(teal,[0,saddle+.562,4.086*s],61.12,.16,.161);
    b.box("#477b79",[0,saddle+.988,4.156*s],61.21,.137,.257);
    b.box("#b9c2af",[0,saddle+1.062,4.156*s],61.21,.022,.196);
    for(let n=-10;n<=10;n++){
      const x=n*3;
      b.box(green,[x,saddle+.605,4.25*s],.149,.717,.185);
      b.box(gray,[x,saddle+.268,4.25*s],.382,.056,.371);
    }
    for(const e of both){
      lightStandard(b,e*lantern.x,s);
      // Flaring galvanized approach rail follows the eased profile.
      b.box("#b4ada0",[30.7*e,saddle+.45,4.3*s],.91,.905,.61);
      b.box("#ddd1b7",[30.7*e,saddle+.917,4.3*s],.944,.091,.672);
      for(let j=31;j<=bridge.wing;j+=2){
        const level=datum+bridgeRise(j),z=bridgeEdge(j);
        b.box(gray,[j*e,level+.293,(z+.219)*s],.17,.98,.155);
        if(j===31)continue;
        // Fold one sheet to the W profile. Overlapping box faces here
        // would fight for depth as the driver passes the terminal.
        const folds=[[.431,.177],[.51,.025],[.603,.119],[.696,.025],[.775,.177]];
        function end(k:number,offset:number):[number,number,number]{
          const t=j+offset;
          return [t*e,datum+bridgeRise(t)+folds[k][0],(bridgeEdge(t)+folds[k][1])*s];
        }
        for(let k=0;k<4;k++){
          const a=end(k,-2),c=end(k+1,-2),d=end(k+1,0),r=end(k,0);
          b.faces(k%2 ? zinc:"#a4afa9",e*s<0 ? [a,r,d,a,d,c]:[a,c,d,a,d,r]);
        }
      }
      const end=bridge.wing,edge=(bridgeEdge(end)+.124)*s;
      const level=datum+bridgeRise(end);
      b.box(slate,[end*e,level+.814,edge],.184,1.73,.112);
      b.box(zinc,[(end+.106)*e,level+.592,edge],.272,.437,.366);
      // OM3 markers. Paint the diagonal bands in local metres on
      // the face, so they always fall toward the opening.
      b.box(gold,[(end+.12)*e,level+1.71,edge],.05,.914,.305);
      b.box(gray,[(end+.087)*e,level+1.71,edge],.026,.918,.308);
    }
    // The right shoulder changes sides on the return approach.
    b.box(green,[sign.x*s,sign.y,-s*sign.z],.109,.813,sign.width+.04);
    for(const k of both){
      b.box(gray,[(sign.x-.092)*s,.997,-s*sign.z+.93*k],.084,2.208,.082);
      b.box(zinc,[(sign.x-.064)*s,sign.y+.26*k,-s*sign.z],.073,.081,2.59);
    }
  }
  return b.finish();
}

function hardware(){
  const b=model();
  for(const s of both)for(let n=-10;n<=10;n++){
    const x=3*n;
    b.box(teal,[x,saddle+.59,4.34*s],.234,.633,.046);
    for(const k of both){
      b.box(zinc,[x+k*.14,saddle+.31,4.125*s],.048,.047,.048);
      b.box(slate,[x+k*.042,saddle+.57,4.004*s],.041,.046,.021);
    }
    if(n%2===0){
      b.box(slate,[x,saddle+.725,4.094*s],.122,.18,.14);
      b.box("#fff1b1",[x-.063*s,saddle+.725,4.094*s],.026,.14,.109);
    }
  }
  for(let x=-24;x<=24;x+=6){
    b.box("#8e754c",[x,saddle+.009,0],.125,.021,.097);
    b.box("#ffdc59",[x,saddle+.016,0],.131,.017,.083);
  }
  return b.finish();
}

function finishes(grit:T.Texture,light:Lighting){
  const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.16,roughness:.56,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.rust={value:grit};
    shader.uniforms.dusk=light.lamps;
    const vary="varying vec3 bridgePoint;\n";
    shader.vertexShader=vary+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      bridgePoint=position;`);
    shader.fragmentShader=vary+"uniform sampler2D rust; uniform float dusk;\n"+shader.fragmentShader
      .replace("#include <color_fragment>",`
        #include <color_fragment>
        vec3 p=bridgePoint;
        vec3 q=abs(p);
        vec3 tint=diffuseColor.rgb;
        float enamel=step(.99,tint.r);
        vec2 uv=p.xz+vec2(q.z,q.y)*vec2(.237,1.);
        vec3 dust=texture2D(rust,uv*.117).rgb-.5;
        vec3 fleck=texture2D(rust,uv*.696).rgb-.5;
        float face=smoothstep(.46,.9,tint.r);
        float streak=clamp((p.y-.43)*3.7,0.,1.);
        diffuseColor.rgb*=max(.37,.84+.16*streak+dot(dust+fleck,vec3(.19,.14,.093))*(1.+face));
        if(enamel>.5){
          if(tint.g<.6){
            float slant=(p.y-q.z)*4.05;
            float aa=clamp(.6*fwidth(slant),.001,.24);
            float band=smoothstep(.25-aa,.25+aa,abs(fract(slant)-.5));
            diffuseColor.rgb=mix(vec3(.008),tint,band);
          }
          float bulb=step(5.,p.y);
          totalEmissiveRadiance+=diffuseColor.rgb*(.036+dusk*(.43+bulb*2.55));
        }
        float pool=1.-smoothstep(.5,7.3,abs(q.x-${lantern.x}.));
        totalEmissiveRadiance+=dusk*pool*diffuseColor.rgb*vec3(.61,.348,.164);
      `);
  };
  return mat;
}

function board(){
  const map=canvasMap(768,216,c=>{
    c.fillStyle="#07543f";c.fillRect(0,0,768,216);
    c.strokeStyle=c.fillStyle="#fffbea";c.lineWidth=8;
    c.strokeRect(10,10,748,196);
    for(let i=0;i<3;i++){
      const y=73+32*i;
      c.beginPath();c.moveTo(49,y);
      for(let j=0;j<2;j++){
        const x=49+j*64;
        c.bezierCurveTo(x+26,y-26,x+38,y+26,x+64,y);
      }
      c.stroke();
    }
    c.font="bold 92px sans-serif";c.textAlign="center";
    c.fillText("Alder Canal",467,140,524);
  });
  return new T.MeshStandardMaterial({map,roughness:.58,emissiveMap:map,emissive:0xffefcc});
}

export function canalBridges(root:T.Group,light:Lighting,grit:T.Texture,lamp:Lamp,
    solids:ReturnType<typeof obstacles>,queue:(()=>void)[],view?:ReturnType<typeof cityView>){
  const poses=crossings.map(d=>new T.Matrix4().makeRotationY(-d.angle).setPosition(d.x,0,d.z));
  const signs:T.Matrix4[]=[];
  for(const pose of poses)for(const e of both){
    const p=new T.Vector3(e*(sign.x+.061),sign.y,-e*sign.z).applyMatrix4(pose);
    signs.push(pose.clone().multiply(new T.Matrix4().makeRotationY(e*Math.PI/2)).setPosition(p));
    for(const s of both){
      const post=new T.Vector3(e*(sign.x-.092),0,-e*sign.z+.93*s).applyMatrix4(pose);
      solids.add(post.x,post.z,.145,.145,2.1);
      const bulb=new T.Vector3(e*lantern.x,lantern.h-.054,s*lantern.z).applyMatrix4(pose);
      lamp(-bulb.z,bulb.x,bulb.y,"#ffd39a",1.37);
    }
  }
  const label=board();
  queue.push(()=>{label.emissiveIntensity=.047+.38*light.lamps.value;});
  function layer(name:string,geo:T.BufferGeometry,material:T.Material,reach:number,list=poses){
    const m=instances(root,geo,list.length,material);
    m.name="Alder Canal / "+name;
    m.receiveShadow=true;
    if(!view){
      list.forEach((pose,i)=>m.setMatrixAt(i,pose));
      return;
    }
    const batch=view.batch(m);
    const p=new T.Vector3(),near=(eye:T.Vector3)=>eye.distanceToSquared(p)<reach*reach;
    queue.push(()=>{
      batch.candidates.length=0;
      for(const matrix of list){
        p.setFromMatrixPosition(matrix);
        if(view.fromCamera(near))batch.candidates.push(matrix);
      }
      batch.draw(true);
    });
  }
  const steel=finishes(grit,light);
  layer("Deck",approachSlab(),wearingCourse(grit,light),5400);
  layer("Spans",structure(),steel,2100);
  layer("Road studs and reflectors",hardware(),steel,153);
  layer("Waterway signs",new T.PlaneGeometry(sign.width,.79),label,238,signs);
}
