import * as T from "three";
import {seeded} from "../../city/plan";
import {canvasMap} from "../geometry";
import {flapJoints,type Section} from "./wingPlan";

// Doors and slats, flap skins, four wing tiles, then the track fairings.
// The gutter leaves a white sample at (0,0) for unmarked parts.
const tile={upper:0,lower:1,pocket:2,cove:3};
const sheet={walk:0,service:1,tip:2,tank:3,primary:4,outer:5,underside:6};
type Face=keyof typeof tile|"slat"|"flap";
const size=768,strip=192,tilesY=strip*2,height=size+tilesY+strip,cell=size/2,border=12,run=cell-2*border;
const width=size+cell;
const head=size/3,headWidth=head-2*border,headHeight=strip-2*border;
export const wingMaterialName="380 wing skin";

// Sample the water in panel coordinates so the pattern follows the
// hardware through hinge motion and wing flex. Mipmaps average out the
// narrow streaks on the far wing. No second layer of geometry.
function wetPaint(metal:T.MeshStandardMaterial,film:T.Vector4){
  const data=new Uint8Array(64*32),random=seeded(8621);
  for(let i=0;i<data.length;i++)data[i]=Math.floor(256*random());
  const ripple=new T.DataTexture(data,64,32,T.RedFormat);
  ripple.wrapS=ripple.wrapT=T.RepeatWrapping;
  ripple.magFilter=T.LinearFilter;
  ripple.minFilter=T.LinearMipmapLinearFilter;
  ripple.generateMipmaps=true;
  ripple.needsUpdate=true;
  metal.addEventListener("dispose",()=>ripple.dispose());
  const illuminate=metal.onBeforeCompile;
  metal.onBeforeCompile=(shader,renderer)=>{
    illuminate(shader,renderer);
    shader.uniforms.wingWater={value:film};
    shader.uniforms.trails={value:ripple};
    shader.fragmentShader="uniform vec4 wingWater; uniform sampler2D trails;\n"+shader.fragmentShader
      .replace("#include <roughnessmap_fragment>",`
        #include <roughnessmap_fragment>
        float coating=0.;
        if(wingWater.x>0.){
          // Paint atlas rows in units of one strip. Exclude door
          // linings, lower panels, cove interiors and bare hardware.
          float row=(1.-vMapUv.y)*7.;
          float x=vMapUv.x*1.5;
          float mask=float(x>1. ? (row<3. || (row>=4. && row<6.)) :
            ((row<1. && x>.6667) || (row>=1. && row<2.) || (row>=2. && row<4. && x<.5)));
          vec2 uv=vec2(x*mix(4.,13.,step(2.,row)),row);
          float track=texture2D(trails,vec2(uv.x,uv.y*.18-wingWater.y)).r;
          float bead=texture2D(trails,vec2(uv.x*1.57,uv.y*2.1-wingWater.y)).r;
          float water=mix(bead,track,wingWater.z);
          coating=mask*wingWater.x*(.49+.51*water);
          roughnessFactor=mix(roughnessFactor,.145,coating);
          diffuseColor.rgb*=1.-.15*coating;
        }`)
      .replace("#include <opaque_fragment>",`
        if(coating>0.){
          vec3 eyeWater=normalize(vViewPosition);
          vec3 skyRay=inverseTransformDirection(reflect(-eyeWater,normal),viewMatrix);
          float angleWater=1.-clamp(dot(normal,eyeWater),0.,1.);
          float fresnel=.02+.98*pow(angleWater,5.);
          float above=smoothstep(-.17,.25,skyRay.y);
          vec3 skyWater=mix(vec3(.72,.845,.97),vec3(.036,.067,.125),wingWater.w);
          outgoingLight=mix(outgoingLight,skyWater*(.18+.82*above),fresnel*coating);
        }
        #include <opaque_fragment>`);
  };
  metal.customProgramCacheKey=()=>"380-wet-wing";
}

export function wingFinish(source:T.Material,film?:T.Vector4){
  if(!(source instanceof T.MeshStandardMaterial))return source;
  const metal=source.clone();
  metal.name=wingMaterialName;
  metal.onBeforeCompile=source.onBeforeCompile;
  if(film)wetPaint(metal,film);
  metal.map=canvasMap(width,height,c=>{
    c.fillStyle="#fff";c.fillRect(0,0,width,height);
    const rect=(x:number,y:number,w:number,h:number,color:string)=>{
      c.fillStyle=color;c.fillRect(x,y,w,h);
    };
    const gradient=(x:number,y:number,w:number,h:number,vertical:boolean,colors:string[])=>{
      const g=c.createLinearGradient(x,y,vertical ? x:x+w,vertical ? y+h:y);
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
      c.fillStyle=g;c.fillRect(x,y,w,h);
    };
    const hatch=(x:number,y:number,w:number,h:number,r:number,fill:string)=>{
      c.beginPath();c.roundRect(x,y,w,h,r);
      c.fillStyle=fill;c.fill();c.strokeStyle="#758088";c.lineWidth=1.4;c.stroke();
      for(const i of [x+5,x+w-5])for(const j of [y+7,y+h-7])rect(i,j,1.65,2,"#67727a");
    };
    const rivets=(x:number,y:number,n:number,vertical=false)=>{
      for(let i=0;i<n;i++){
        const a=vertical ? x:x+i*11,b=vertical ? y+i*11:y;
        rect(a,b,1.8,2.4,"#929ca0");rect(a,b+2.4,1.8,1.1,"#fff");
      }
    };
    // Seven strips beside the old atlas. Each spar bay has its own UV
    // range. The joints, inspection covers and markings bend with it.
    const random=seeded(3807);
    for(const [name,k] of Object.entries(sheet)){
      c.save();
      c.translate(size+border,k*strip+border);
      c.beginPath();c.rect(-3,-3,366,174);c.clip();
      const dark="#536271",line="#919da6";
      const joint=(y:number)=>{
        rect(0,y,360,1.4,line);rect(0,y+1.4,360,1,"#fafafa");
        rivets(9,y<90 ? y+4:y-6,32);
      };
      if(k<=sheet.tip){
        gradient(-3,-3,366,174,true,["#b6c0c8","#fff","#eff3f7","#fafbfd","#c7d0d5"]);
        if(name!=="tip"){
          // The non-slip area ends inboard of the tip fence.
          gradient(-3,24,366,119,true,["#cbd5dd","#dce3e8","#e4e8eb","#cdd6dc"]);
          for(const y of [23,142])rect(-3,y,366,2.4,dark);
          for(let i=0;i<280;i++){
            rect(360*random(),26+113*random(),2+21*random(),.55,"#4c576711");
          }
        }else rect(0,23,4,121,dark);
        for(const y of [9,155])joint(y);
        for(const x of [88,179,270]){
          gradient(x-6,25,13,117,false,["#ffffff00","#4f607515","#ffffff12","#ffffff00"]);
          rivets(x,31,10,true);
        }
        if(name==="service"){
          hatch(127,49,32,28,8,"#d7e0e7");
          hatch(135,57,16,12,5,"#9fabb6");
          for(const x of [201,228])rect(x,135,19,3,dark);
          rect(219,128,10,10,dark);rect(221,130,6,6,"#e3e9ee");
        }
      }else if(name==="tank"){
        gradient(-3,-3,366,174,true,["#a9b6c2","#f9fbfc","#ecf0f3","#edf2f3","#adbcc6"]);
        for(const y of [11,46,132,157])joint(y);
        for(const x of [87,273]){
          hatch(x-31,70,62,36,17,"#c3cdd5");
          hatch(x-25,74,50,28,14,"#e9edef");
          rect(x-6,85,12,5,"#90999f");
          for(const j of [-45,44])rivets(x+j,56,6,true);
        }
      }else{
        // Dressed ends over each hinge fork, the conductive trailing
        // strip and two flush access panels for the actuator fittings.
        const lower=name==="underside";
        gradient(-3,-3,366,174,true,["#8495a3","#dce4e9","#fff","#f3f5f7","#ccd5dc"]);
        const pins=lower ? []:name==="outer" ? [28,104,180,256,332]:[28,113,241,332];
        for(const x of pins){
          gradient(x-8,0,16,145,false,["#ffffff00","#5764721f","#ffffff00"]);
          rect(x-10,0,20,13,line);rect(x-8,0,16,11,"#d9dfe2");
          for(const dx of [-5,4])rivets(x+dx,3,2,true);
        }
        for(const y of [19,139,158])joint(y);
        for(const x of [68,292]){
          const w=lower ? 46:26,h=lower ? 55:19;
          hatch(x-w/2,31,w,h,6,lower ? "#c5cfd8":"#eaf0f4");
          rect(x-4,28+h/2,8,4,line);
        }
        if(!lower){
          c.fillStyle=dark;c.font="bold 10px sans-serif";c.textAlign="center";
          c.fillText("NO STEP",180,42);
          for(const x of [135,211])rect(x,38,14,2,dark);
        }
        rect(0,160,360,8,"#c6d0d7");
      }
      for(const x of [0,359]){
        rect(x-1,0,2,168,"#7c8994");
        rivets(x ? 352:5,9,14,true);
      }
      c.restore();
    }
    // The fastener rows on the reverse of the gear doors
    // line up with the four physical stiffeners across each leaf.
    for(const inside of [false,true]){
      c.save();
      c.translate((inside ? head:0)+border,border);
      c.scale(headWidth/run,1);
      gradient(-2,-2,364,172,true,inside ?
        ["#9ca7ac","#e0e6e7","#d3dbdd","#c4cbd1","#929fa6"]:
        ["#c1c8cd","#f8fafb","#fff","#f7f8f8","#d2d8db"]);
      for(const x of [4,354]){
        rect(x,0,1.6,168,"#899599");
        rivets(x<50 ? 10:348,12,14,true);
      }
      for(const y of [5,156]){
        rect(0,y,360,1.6,"#78848d");rivets(15,y+3,30);
      }
      if(inside){
        for(const x of [45,135,225,315]){
          gradient(x-16,6,32,150,false,["#ffffff00","#3b434d","#ffffff00"]);
          for(const dx of [-7,7])rivets(x+dx,21,12,true);
        }
        for(const x of [61,151,241]){
          hatch(x,21,58,116,12,"#a9b7be");
          for(const y of [33,89])hatch(x+10,y,38,36,15,"#7e8e98");
        }
      }else{
        // Perimeter seal, two flush service catches and a small
        // red caution placard on the hinge side.
        for(const x of [50,285]){
          hatch(x,113,19,23,5,"#f2f5f7");
          rect(x+7,119,5,11,"#78868a");
        }
        for(const x of [92,266])rivets(x,18,12,true);
        rect(30,25,29,15,"#f4f6f7");rect(30,25,29,4,"#b53325");
        for(let y=31;y<40;y+=3)rect(34,y,21,1.2,"#485665");
        rect(0,0,360,168,"#ffffff48");
      }
      c.restore();
    }
    // Polished anti-icing skin, aft doubler, two service covers over
    // the track stations and edge seals. Follow the panel on both faces.
    c.save();
    c.translate(2*head+border,border);
    gradient(-2,-2,236,172,true,["#ced2d5","#fafafa","#fff","#f6f8f9","#e4e7e8"]);
    for(const x of [1,229]){
      rect(x,0,1.8,168,"#899299");rivets(x<10 ? 6:224,56,10,true);
    }
    for(const y of [32,114,155]){
      rect(0,y,232,1.4,"#9ba3ac");rivets(11,y+4,20);
    }
    for(const x of [44,188]){
      hatch(x-12,123,24,25,6,"#e9edef");
      rect(x-4,133,8,4,"#829195");
      for(const dx of [-7,6])rivets(x+dx,79,3,true);
    }
    rect(0,0,232,168,"#ffffff48");
    rect(0,164,232,4,"#929da3");
    c.restore();
    // Continuous forward wear strip, transverse joints, attachment
    // straps and stainless trailing edge. All are on the moving skin.
    c.save();
    c.translate(border,strip+border);
    const span=size-2*border;
    gradient(-2,-2,span+4,172,true,["#b4bec9","#edf1f4","#ffffff","#eef2f5","#ced6dc"]);
    gradient(0,17,span,22,true,["#54626c","#8696a3","#697d90","#5c6f7e"]);
    for(const y of [14,40,132,159]){
      rect(0,y,span,1.5,"#81919f");
      rect(0,y+1.5,span,1,"#f5fafc");
      rivets(9,y<30 ? y-6:y+4,67);
    }
    rect(0,160,span,8,"#b6c2cb");
    for(const u of [0,...flapJoints,1]){
      const x=u*span;
      rect(x-1,0,2,168,"#8192a0");
      for(const dx of [-6,5])rivets(x+dx,53,7,true);
      if(!u || u===1)continue;
      rect(x-7,14,14,28,"#dce3e7");
      rect(x-1,14,2,28,"#8192a0");
      for(const dx of [-5,3])rivets(x+dx,20,2,true);
    }
    for(const u of [.13,.42,.69,.91]){
      const x=span*u;
      hatch(x-15,52,30,22,5,"#edf2f5");
      rect(x-5,62,10,3,"#81909b");
    }
    c.restore();
    c.translate(0,tilesY);
    for(const [face,k] of Object.entries(tile)){
      c.save();
      c.translate((k%2)*cell+border,Math.floor(k/2)*cell+border);
      c.beginPath();c.rect(-3,-3,run+6,run+6);c.clip();
      if(face==="pocket"){
        // Deep shadow at the spar and the return behind the actuator.
        gradient(0,0,360,360,true,["#667478","#c1c9ce","#f5f6f6","#e5ebed","#929da4"]);
        for(const x of [0,68,292,360]){
          gradient(x-13,0,26,360,false,["#ffffff00","#45515b9c","#ffffff00"]);
          rect(x-1,0,2,360,"#65737d");
        }
        for(const x of [89,207]){
          hatch(x,82,64,147,12,"#dfe5e7");
          hatch(x+12,94,40,18,5,"#bcc5ca");
          rect(x+21,101,22,4,"#768391");
          rivets(x+2,243,6);
        }
        for(const y of [48,279,321]){
          rect(0,y,360,3,"#869299");rect(0,y+3,360,1.5,"#e5edee");
          rivets(9,y-7,32);
        }
      }else if(face==="lower"){
        gradient(0,0,360,360,true,["#81929e","#e4e8ea","#fff","#c5cfd2"]);
        for(const x of [68,292]){
          gradient(x-17,0,34,360,false,["#ffffff00","#687984aa","#ffffff00"]);
          rivets(x-10,19,26,true);rivets(x+9,19,26,true);
        }
        // Doubler behind the pin and two lines of bonding fasteners.
        hatch(148,83,64,93,11,"#b4bdc1");
        for(const y of [17,39,317,341]){
          rect(0,y,360,2,"#81929c");rivets(9,y-6,32);
        }
        rect(0,350,360,10,"#e9ecee");
      }else if(face==="upper"){
        rect(0,0,360,360,"#f9fbfd");
        for(const x of [6,352])rivets(x,10,32,true);
        for(const y of [21,333]){
          rect(0,y,360,1.5,"#a9b4bd");
          rivets(12,y<100 ? 12:340,31);
        }
        for(const x of [68,292])hatch(x-13,37,26,38,6,"#eff1f3");
        rect(0,353,360,7,"#c5cbce");
      }else{
        // Removable access panels in the shroud above the drive slot.
        gradient(-2,0,364,360,true,["#a9b4bb","#f5f7fa","#f5f7fa","#d9dee1"]);
        for(const x of [0,359]){
          rect(x-1,0,2.6,360,"#6f777d");rivets(x<100 ? 6:352,11,31,true);
        }
        for(const x of [33,234]){
          hatch(x,92,93,141,16,"#e4eaed");
          for(const h of [x+21,x+67])hatch(h-7,183,14,27,4,"#aab2b6");
        }
        for(const y of [32,58,291,332]){
          rect(0,y,360,2.3,"#919ba2");rivets(9,y-10,32);
        }
        rect(0,344,360,16,"#afb7bd");
      }
      c.restore();
    }
    // Wrap from one lip, across the keel and back up the
    // other side. End the moving centre section at the cone joint.
    c.translate(0,size+border);
    gradient(8,-3,752,174,true,["#919da5","#fafafa","#f2f3f4","#fafafa","#919da5"]);
    for(const x of [84,192,217,264,288,542,638]){
      rect(x,0,1.4,168,"#838e96");
      rivets(x+5,8,15,true);
    }
    for(const y of [27,114]){
      hatch(113,y,45,27,7,"#ecedef");
      hatch(322,y,69,27,6,"#e5e8e9");
      hatch(343,y+8,27,9,3,"#c1c7cc");
      rect(400,y+10,127,1.2,"#a3abb0");
      rivets(404,y+15,11);
    }
    hatch(417,68,85,32,9,"#e4e7e8");
    for(const x of [225,250,640]){
      gradient(x-7,0,14,168,false,["#ffffff00","#54606d99","#ffffff00"]);
      rect(x-1,0,2,168,"#616b75");
    }
    rect(8,-3,752,174,"#ffffff50");
  });
  return metal;
}

// Loft vertices are in span-major order. Bake the UVs once, before the
// wheel wells clip the skin and before any bending or actuator motion.
export class WingUV{
  private finSkins:{start:number;end:number;x:number;y:number;sweep:number;span:number;chord:number}[]=[];
  fin(start:number,end:number,x:number,y:number,sweep:number,span:number,chord:number){
    this.finSkins.push({start,end,x,y,sweep,span,chord});
  }
  private patches:{start:number;face:Face;rows:Section[];chord:number[];mirror:boolean}[]=[];
  private sheets:{start:number;face:keyof typeof sheet;span:number[];chord:number[];reverse:boolean}[]=[];
  skin(start:number,face:keyof typeof sheet,rows:Section[]|number[],chord:number[],reverse=false){
    const span=rows.map(row=>typeof row==="number" ? row:row[0]);
    this.sheets.push({start,face,span,chord,reverse});
  }
  private shells:{start:number;columns:number;rings:{x:number;lip:number}[]}[]=[];
  private doors:{start:number;rows:number;columns:number;inside:boolean;width:number}[]=[];
  door(start:number,rows:number,columns:number,inside:boolean,width:number){
    this.doors.push({start,rows,columns,inside,width});
  }
  shoulder(start:number,rows:number[][],columns:number){
    const a=rows[0][0],end=rows[rows.length-1][0];
    const rings=rows.map(([u])=>({x:12+744*(u-a)/(end-a),lip:0}));
    this.shells.push({start,columns,rings});
  }
  fairing(start:number,rows:[number,number,number,number,number][],columns:number,mid?:number,tip=-1){
    const a=rows[0][0],end=rows[rows.length-1][0];
    const rings=rows.map(([u,,,radius,gap])=>{
      const x=!mid ? 12+216*(u-a)/(end-a):
        u<=mid ? 248+392*(u-a)/(mid-a):640+116*(u-mid)/(end-mid);
      // A changing slot width must not bend a straight panel line.
      return {x,lip:84*Math.asin(gap/radius)/Math.PI};
    });
    // The two paint regions own separate vertices at the same ring.
    if(tip>0)rings.splice(tip,0,rings[tip]);
    this.shells.push({start,columns,rings});
  }
  mark(start:number,face:Face,rows:Section[],chord:number[],mirror=false){
    this.patches.push({start,face,rows,chord,mirror});
  }
  apply(g:T.BufferGeometry){
    const uv=new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2);
    // Reuse the smooth outboard skin. Each side shares the same
    // coordinates across the clipped colours of the tail emblem.
    const p=g.attributes.position;
    for(const {start,end,x,y,sweep,span,chord} of this.finSkins){
      for(let i=start;i<end;i++){
        const h=p.getY(i)-y;
        const t=(p.getX(i)-x-h*sweep)/chord;
        uv.setXY(i,(size+border+run*h/span)/width,1-(sheet.tip*strip+border+headHeight*t)/height);
      }
    }
    for(const {start,rows,columns,inside,width:doorWidth} of this.doors){
      const x=(inside ? head:0)+border;
      // Crop along the hinge on narrow leaves so the two catches do
      // not repeat on both sides of every articulated joint.
      const h=inside ? headHeight:Math.min(headHeight,doorWidth*86);
      const y=border+(doorWidth>1 ? headHeight-h:0);
      let index=start;
      for(let i=0;i<rows;i++)for(let j=0;j<columns;j++)
        uv.setXY(index++,(x+headWidth*i/(rows-1))/width,1-(y+h*j/(columns-1))/height);
    }
    for(const {start,face,rows,chord,mirror} of this.patches){
      const slat=face==="slat",flap=face==="flap";
      const k=slat || flap ? 0:tile[face];
      const x=(slat ? 2*head:(k%2)*cell)+border;
      const y=(slat ? 0:flap ? strip:tilesY+Math.floor(k/2)*cell)+border;
      const u=rows[0][0],v=chord[0];
      const w=(slat ? headWidth:flap ? size-2*border:run)/(rows[rows.length-1][0]-u);
      const h=(slat || flap ? headHeight:run)/(chord[chord.length-1]-v);
      let index=start;
      for(const [z] of rows){
        const offset=mirror ? rows[rows.length-1][0]-z:z-u;
        for(const t of chord)uv.setXY(index++,(x+w*offset)/width,1-(y+h*(t-v))/height);
      }
    }
    for(const {start,face,span,chord,reverse} of this.sheets){
      const a=span[0],b=span[span.length-1],lead=chord[0],edge=chord[chord.length-1];
      const y=sheet[face]*strip+border;
      let index=start;
      for(const z of span){
        const x=size+border+run*(reverse ? b-z:z-a)/(b-a);
        for(const t of chord)uv.setXY(index++,x/width,1-(y+headHeight*(t-lead)/(edge-lead))/height);
      }
    }
    for(const {start,columns,rings} of this.shells){
      let index=start;
      for(const {x,lip} of rings)for(let i=0;i<columns;i++){
        const y=lip+(168-2*lip)*i/(columns-1);
        uv.setXY(index++,x/width,1-(tilesY+size+border+y)/height);
      }
    }
    return g.setAttribute("uv",uv);
  }
}
