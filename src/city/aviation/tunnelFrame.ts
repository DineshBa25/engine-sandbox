import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import {model} from "../harbor/model";
import type {Lighting} from "../lighting";
import {tunnelRows} from "./farmGround";
import {station,trussHeight,trussReach} from "./tomatoRows";

const steel="#b7c3ba",green="#18574e",aluminum="#e1e8dc",zinc="#788885",base="#4d625d";
const ends=[-1,1];
const rise=(x:number)=>1.45+4.15*Math.sqrt(Math.max(0,1-(x/5.6)**2));

// Keep the ridge tangent continuous. Split each gable above the open
// header so neither entrance needs transparency or a second depth pass.
export function covering(light:Lighting){
  const positions:number[]=[],normals:number[]=[],indices:number[]=[];
  const angle=Math.asin(1.34/5.6);
  const outline=Array.from({length:25},(_,i)=>i===12 ? 0 :
    5.6*Math.sign(i-12)*Math.sin(angle+(Math.abs(i-12)-1)*(Math.PI/2-angle)/11));
  for(const x of outline){
    const y=rise(x);
    const n=new T.Vector3(x/5.6**2,(y-1.45)/4.15**2,0).normalize();
    for(const s of ends){
      positions.push(x,y,s*30.5);
      normals.push(n.x,n.y,0);
    }
    const i=positions.length/3-2;
    if(i)indices.push(i-2,i-1,i,i,i-1,i+1);
  }
  for(const s of ends){
    for(let i=1;i<outline.length;i++){
      const a=outline[i-1],b=outline[i],y=Math.abs(a+b)<2 ? 2.7:0;
      const j=positions.length/3;
      positions.push(a,y,30.5*s,b,y,30.5*s,b,rise(b),30.5*s,a,rise(a),30.5*s);
      for(let k=0;k<4;k++)normals.push(0,0,s);
      if(s>0)indices.push(j,j+1,j+2,j,j+2,j+3);
      else indices.push(j,j+2,j+1,j,j+3,j+2);
    }
  }
  const geo=new T.BufferGeometry().setIndex(indices)
    .setAttribute("position",new T.Float32BufferAttribute(positions,3))
    .setAttribute("normal",new T.Float32BufferAttribute(normals,3));
  const film=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.39});
  film.onBeforeCompile=shader=>{
    shader.uniforms.dusk=light.lamps;
    shader.vertexShader="varying vec4 sheet;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      sheet=vec4(position,abs(normal.z));`);
    shader.fragmentShader="varying vec4 sheet; uniform float dusk;\n"+shader.fragmentShader
      .replace("#include <map_fragment>",`
        vec3 p=sheet.xyz;
        // Diffusing film: the vegetation shows through at the roll-up
        // skirts and the stretched crown picks up cool skylight.
        float end=sheet.w;
        float u=mix(p.z,p.x,end);
        float pitch=mix(2.44,1.34,end);
        float arc=atan(max(.0,p.y-1.45)*.241,abs(p.x)*.17857+.0001);
        float v=mix(arc*5.,p.y,end);
        float tie=abs(fract(u/pitch+.5*end)-.5)*pitch;
        float aa=max(.007,.6*fwidth(u));
        float fade=1.-smoothstep(.17,1.6,aa);
        float rib=(1.-smoothstep(.031-aa,.031+aa,tie))*fade;
        float tension=sin(v*3.9+sin(u*.63))*.014+sin(u*9.8+.36*sin(v*4.))*.013;
        float crease=sin(u*41.+sin(v*2.11)+sin(u*4.))*(1.-smoothstep(.028,.132,aa));
        float glow=smoothstep(1.1,4.4,p.y+.12*sin(u*4.)+.24*sin(u));
        vec3 tint=mix(vec3(.123,.218,.127),vec3(.589,.731,.701),glow);
        tint=mix(tint,vec3(.751,.804,.775),smoothstep(4.3,5.6,p.y));
        float shade=1.-.22*exp(-tie*7.)-.38*rib;
        float shine=.069*sin(6.28318*tie/pitch);
        tint*=shade*(1.+shine*fade+tension*fade+.019*crease);
        diffuseColor.rgb=tint;
        totalEmissiveRadiance+=tint*(vec3(.168,.192,.231)*(1.-dusk)+
          vec3(1.,.667,.322)*dusk*(.48+.28*cos(.8240243*p.z))*(1.-.5*glow));
      `);
  };
  return {geo,film};
}

export function steelwork(){
  const frame=model();
  for(const s of ends){
    for(let i=0;i<=25;i++){
      const v=2.44*i-30.5;
      frame.box(steel,[s*5.56,.73,v],.088,1.46,.092);
    }
    // Rolled side curtains with an open air gap below the drums.
    frame.addOwned(new T.CylinderGeometry(.105,.105,61.15,8).rotateX(Math.PI/2),
      "#c9d5c4",[s*5.61,1.47,0]);
    frame.box(green,[s*5.6,1.32,0],.127,.118,61);
    frame.box(base,[s*5.56,.115,0],.13,.23,61);
    for(const x of [0,2.93,4.75]){
      if(x===0 && s<0)continue;
      frame.box(steel,[s*x,rise(x)-.091,0],.093,.094,61);
    }
    // Open sliding leaves set outboard of a braced end wall.
    const z=s*30.5;
    frame.box(base,[0,2.77,z+s*.06],6.32,.115,.18);
    frame.box(aluminum,[0,2.82,z+s*.15],6.39,.045,.05);
    for(const side of ends){
      const x=side*2.084;
      frame.box(green,[side*3.463,.244,z],4.25,.49,.116);
      for(const a of [1.34,2.68,4.02,5.36]){
        const h=rise(a);
        frame.box(steel,[side*a,h/2,z],.111,h,.155);
      }
      frame.span(zinc,[side*3,.32,z+s*.06],[side*5.36,2.35,z+s*.06],.078);
      frame.box(steel,[side*4.19,1.39,z],2.86,.079,.159);
      frame.box(green,[x,1.385,z+s*.147],1.42,2.63,.083);
      frame.box("#325450",[x,1.88,z+s*.202],1.224,1.456,.04);
      for(const a of [-1,1]){
        frame.box(aluminum,[x+a*.659,1.37,z+s*.212],.079,2.635,.056);
        frame.box(aluminum,[x,1.88+a*.733,z+s*.212],1.32,.071,.056);
      }
      frame.box(steel,[x,1.88,z+s*.23],1.3,.04,.035);
      frame.box(steel,[x,1.87,z+s*.23],.044,1.5,.035);
      frame.box("#e0a24e",[x,.979,z+s*.203],1.235,.044,.025);
      frame.box("#d3a866",[x-side*.534,1.146,z+s*.28],.046,.32,.091);
      for(let j=-3;j<=3;j++)frame.box("#257164",[x+.156*j,.52,z+s*.196],.027,.779,.019);
      frame.box(zinc,[side*2.044,3.71,z+s*.079],1.15,1.19,.129);
      frame.box("#1b3236",[side*2.044,3.71,z+s*.151],1.05,1.06,.041);
      for(let j=-4;j<=4;j++)frame.box("#a7b2a9",[side*2.044,3.71+j*.114,z+s*.179],1.052,.048,.071);
    }
    frame.box(base,[0,3.38,z+s*.136],3.37,.83,.22);
    frame.span(base,[0,4.17,z],[0,4.17,z+s*.708],.065);
    frame.addOwned(new T.CylinderGeometry(.113,.288,.217,12),green,[0,4.077,z+s*.644]);
    frame.addOwned(new T.SphereGeometry(.117,10,6),"#fff5cd",[0,3.954,z+s*.644]);
  }
  // Galvanized ties and aisle lights are on the 7.625 m service grid.
  for(let j=-3;j<=3;j++){
    const v=j*7.625;
    frame.box(zinc,[0,3.29,v],9.77,.076,.083);
    frame.box(steel,[0,4.38,v],.038,2.19,.04);
    frame.box(base,[0,3.175,v],.24,.12,1.61);
    frame.box("#fff5cd",[0,3.086,v],.206,.064,1.55);
    for(const s of ends)frame.span(steel,[s*2.4,3.29,v],[s*4.06,4.238,v],.046);
  }
  for(const x of tunnelRows){
    frame.box("#272f27",[x,.055,0],.068,.079,54);
    frame.box(steel,[x,2.477,0],.032,.032,54);
    for(const z of [-27,-13.5,0,13.5,27]){
      frame.box(base,[x,1.238,z],.067,2.476,.068);
      frame.box(aluminum,[x,2.423,z],.115,.054,.11);
    }
  }
  for(const s of ends){
    const x=s*1.44;
    for(let i=1;i<72;i+=2){
      const z=station(i),h=trussHeight(i);
      frame.span("#678535",[x,h+.147,z],[x-trussReach*s,h+.056,z],.013);
    }
  }
  return frame.finish();
}

// One enamel fascia on each elevation. Keep the faces readable from
// either approach without using double-sided, mirrored lettering.
export function growerBoard(){
  const map=canvasMap(1024,224,c=>{
    c.fillStyle="#153f39";c.fillRect(0,0,1024,224);
    c.strokeStyle="#e5b569";c.lineWidth=6;c.strokeRect(10,10,1004,204);
    c.textAlign="center";c.fillStyle="#f6bb66";
    c.font="bold 40px sans-serif";c.fillText("A L D E R    V A L L E Y",512,67);
    c.fillStyle="#fff4cd";c.font="bold 105px Georgia,serif";c.fillText("Vine Tomatoes",512,172);
  });
  const geo=new T.PlaneGeometry(3.282,.736);
  const mat=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffdb97});
  return {geo,mat};
}

export function fittings(light:Lighting){
  const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.21,roughness:.47});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.dusk=light.lamps;
    shader.fragmentShader="uniform float dusk;\n"+shader.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      float bulb=step(.98,diffuseColor.r)*step(.86,diffuseColor.g);
      totalEmissiveRadiance+=dusk*(vec3(1.,.68,.31)*bulb*2.14+diffuseColor.rgb*vec3(.47,.35,.21));
    `);
  };
  return mat;
}
