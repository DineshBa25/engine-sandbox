import * as T from "three";
import {sign} from "./concourse";
import {farmhouse} from "./farmhouse";
import {yards,fieldRise,footway,roads} from "./farmGround";
import {seeded,type obstacles} from "../plan";
import type {Batch} from "./bayPavement";
import type {Lamp} from "./bayLights";

type V=[number,number,number];

const leaf=["#3c592e","#344d32","#415934","#536834","#536d42","#355642"];
const roof=["#813e2b","#555957","#aa5036","#768688","#9d8872"];
export function steadings(b:Batch,c:CanvasRenderingContext2D,solids:ReturnType<typeof obstacles>,
  lamp:Lamp){
  const rng=seeded(111357);
  const trees:{x:number;z:number;y:number;r:number;h:number;tint:string;turn:number}[]=[];
  function clear(x:number,z:number){
    return yards.every(y=>Math.abs(x-y.x)>86 || Math.abs(z-y.z)>70 &&
      (Math.abs(x-y.x)>14 || (z-y.z)*(z-y.z+y.d)>0));
  }
  function tree(x:number,z:number,h:number){
    const r=h*(.224+rng()*.238);
    c.fillStyle="#1a2b2386";
    c.beginPath();c.ellipse(x+h*.27,z-h*.19,r*1.62,r*1.16,-.62,0,Math.PI*2);c.fill();
    const tint=leaf[Math.floor(rng()*leaf.length)];
    const y=fieldRise(x,z);
    const turn=rng()*Math.PI*2;
    if(x<998 && Math.abs(z-footway(x))<9 || roads.some(road=>Math.abs(z-road(x))<7))return;
    trees.push({x,z,y,r,h,tint,turn});
    solids.add(x,z,.22*r,.22*r,y+h);
    solids.add(x,z,1.45*r,1.45*r,y+h,y+h*.36);
  }
  // Write the crown only once. All windbreaks share the same normals
  // and vary in diameter, height, colour and orientation.
  function windbreaks(root:T.Group){
    const top:V=[.16,1,-.12],bottom:V=[0,.23,0],vertices:number[]=[],colors:number[]=[];
    function triangles(tone:number,points:V[]){
      for(const [x,y,z] of points){
        vertices.push(x,y,z);
        if(tone===0)colors.push(.8,.42,.22);
        else colors.push(tone,tone,tone);
      }
    }
    const point=(i:number,radius:number,y:number):V=>{
      const angle=i*2*Math.PI/5;
      return [Math.cos(angle)*radius,y,-Math.sin(angle)*radius];
    };
    for(let i=0;i<5;i++){
      const a=point(i,.79,.82),d=point(i+1,.79,.82),p=point(i,1,.48),q=point(i+1,1,.48);
      triangles(1.32,[top,a,d]);
      triangles(1,[p,q,d,p,d,a]);
      triangles(.58,[p,bottom,q]);
      const l=point(i,.094,-.022),r=point(i+1,.094,-.022);
      triangles(0,[l,r,point(i,.054,.42),r,point(i+1,.054,.42),point(i,.054,.42)]);
    }
    const geometry=new T.BufferGeometry().setAttribute("position",new T.Float32BufferAttribute(vertices,3));
    geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    geometry.computeVertexNormals();
    const grove=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({roughness:1,vertexColors:true}),trees.length);
    const matrix=new T.Matrix4(),scale=new T.Vector3(),paint=new T.Color();
    trees.forEach(({x,z,y,r,h,tint,turn},i)=>{
      grove.setMatrixAt(i,matrix.makeRotationY(turn).scale(scale.set(r,h,r)).setPosition(x,y-.08,z));
      grove.setColorAt(i,paint.set(tint));
    });
    grove.name="Canal trees and windbreaks";
    grove.receiveShadow=true;
    root.add(grove);
  }
  function barn(x:number,z:number,l:number,w:number,h:number,tin:string,wall:string,y=0){
    const peak=y+h+Math.min(5,w*.19);
    const a:V=[x-l/2,y+h,z-w/2],d:V=[x+l/2,y+h,z-w/2];
    const u:V=[x-l/2,y+h,z+w/2],v:V=[x+l/2,y+h,z+w/2];
    const g:V=[x-l/2,peak,z],k:V=[x+l/2,peak,z];
    c.fillStyle="#27301b85";c.fillRect(x-l/2+3,z-w/2-4,l,w);
    b.box(wall,[x,y+h/2-.05,z],l,h+.1,w);
    b.faces(tin,[a,g,d,g,k,d,u,v,g,g,v,k]);
    b.faces(wall,[a,u,g,d,k,v]);
    b.box("#505a53",[x,peak,z],l+.26,.26,.32);
    // Vented ridge boxes on the long hay and dairy barns.
    if(l>28)for(const off of [-.22,.22]){
      const u=x+off*l;
      b.box("#d9d6bb",[u,peak+.37,z],1.86,1.77,1.79);
      for(let k=0;k<3;k++)b.box("#49524e",[u,peak+.42+.22*k,z],1.91,.11,1.84);
      b.addOwned(new T.ConeGeometry(1.73,.98,4).rotateY(Math.PI/4),tin,[u,peak+1.73,z]);
    }
    for(const sign of [-1,1]){
      const side=x+sign*(l/2+.05);
      b.box("#363935",[side,y+h*.32,z],.24,h*.64,w*.43);
      b.box("#cac9b9",[side,y+h*.67,z],.46,.58,w*.46);
      b.box("#bbc4b8",[side,y+h*.32,z],.36,h*.64,.13);
      b.box("#dedac2",[x,y+h-.11,z+sign*w*.5],l,.24,.31);
      b.box("#8a8271",[x,y+.17,z+sign*w*.5],l,.52,.18);
      for(const i of [-1,0,1]){
        const bx=x+l*.28*i,bz=z+sign*(w*.5+.06);
        b.box("#ede1cb",[bx,y+h*.54,bz],l*.147,h*.31,.12);
        b.box("#384444",[bx,y+h*.54,bz+.081*sign],l*.128,h*.249,.1);
        b.box("#d3ceb8",[bx,y+h*.54,bz+.16*sign],.14,h*.26,.086);
      }
      for(const i of [-1,1]){
        b.box("#e8ddbc",[side,y+h*.32,z+i*w*.22],.44,h*.65,.26);
        b.span("#d6ceaf",[side+.077*sign,y+h*.05,z+i*w*.204],[side+.077*sign,y+h*.61,z],.15);
      }
    }
    solids.add(x,z,l,w,peak+(l>28 ? 2.22:.14));
  }
  function* build(){
    for(const {x,z,d,kind,level:y} of yards){
      const s=Math.sign(d);
      c.fillStyle="#a29477";c.fillRect(x-3,Math.min(z,z-d),6,Math.abs(d));
      c.fillStyle="#7e8551";c.fillRect(x-71,z-51,142,102);
      c.fillStyle="#b1a88c";c.fillRect(x-50,z-34,100,68);
      c.fillRect(x-4,Math.min(z,z-55*s),8,55);
      c.fillStyle="#87745c";
      for(const i of [-1,1])c.fillRect(x-1+i*1.47,Math.min(z,z-d),1.33,Math.abs(d));
      barn(x-23,z-9*s,32,16,6,roof[Math.floor(rng()*roof.length)],"#d4cdaf",y);
      barn(x-25,z+17*s,20,13,5,"#515659","#cdc8b5",y);
      const pad=kind==="dairy";
      if(pad){
        barn(x+25,z+s*12,43,22,8,"#ac503b","#cbbaa2",y);
        for(const v of [17,31]){
          b.addOwned(new T.CylinderGeometry(5,5,15,12),"#b7baba",[x+v,y+7.42,z-s*16]);
          b.addOwned(new T.ConeGeometry(5.3,3,12),"#818887",[x+v,y+16.4,z-s*16]);
          solids.add(x+v,z-s*16,10,10,y+18);
        }
      }else if(kind==="grower"){
        // Translucent-looking hoops with a long skylight at the ridge.
        for(let i=0;i<4;i++){
          const x1=x+10+i*13;
          b.addOwned(new T.CylinderGeometry(5.6,5.6,61,8,1,false,-Math.PI/2,Math.PI)
            .rotateX(-Math.PI/2),"#c5d4c7",[x1,y-.09,z]);
          b.box("#e3e4d9",[x1,y+5.54,z],2,.18,60);
          solids.add(x1,z,11.2,61,y+5.66);
        }
      }else{
        farmhouse(b,c,solids,lamp,x+23,y,z+14*s,s);
        for(let i=0;i<7;i++){
          const u=x+35+2.03*(i%4)+.11*rng(),v=z-(18+2.1*Math.floor(i/4)+.18*rng())*s;
          b.addOwned(new T.CylinderGeometry(.8,.8,1.61,10).rotateZ(Math.PI/2),"#c49c53",[u,y+.72,v]);
          for(const band of [-.52,.52])b.addOwned(new T.CylinderGeometry(.811,.811,.041,10,1,true).rotateZ(Math.PI/2),"#896f47",[u+band,y+.72,v]);
          solids.add(u,v,1.61,1.61,y+1.53);
        }
      }
      // Service apron, parked flatbed and a sheltered yard entrance.
      const truck=x-4.55;
      b.box("#334240",[truck,y+.7,z],2.08,.48,7.82);
      b.box("#bc5332",[truck,y+1.18,z-s*2.63],2.38,.89,2.52);
      b.box("#2f414a",[truck,y+2.07,z-s*2.47],2.22,.93,2.07);
      b.box("#edd9be",[truck,y+2.58,z-s*2.47],2.44,.14,2.34);
      b.box("#95816b",[truck,y+1.12,z+s*1.41],2.42,.44,5.11);
      for(const i of [-1,1]){
        b.box("#e2d2ba",[truck+i*1.12,y+1.51,z+s*1.41],.1,.35,5.11);
        for(const axle of [-2.61,1.66,2.86]){
          b.addOwned(new T.CylinderGeometry(.53,.53,.41,9).rotateZ(Math.PI/2),"#272927",
            [truck+i*1.02,y+.45,z+axle*s]);
        }
      }
      solids.add(truck,z,2.45,7.94,y+2.68);
      for(const sign of [-1,1]){
        const gx=x+sign*4.31,gz=z-d+14*s,level=fieldRise(gx,gz);
        b.box("#805b37",[gx,level+.73,gz],.28,1.72,.28);
        b.box("#dcdab9",[gx,level+1.59,gz],.32,.19,.32);
        solids.add(gx,gz,.31,.31,level+1.68);
      }
      b.box("#60594b",[x-7,y+2.16,z+6*s],.19,4.56,.19);
      b.box("#39464a",[x-6.6,y+4.4,z+6*s],1.04,.14,.34);
      lamp(-z-s*6,x-6.24,y+4.25,"#ffc581",1.24);
      solids.add(x-7,z+6*s,.19,.19,y+4.55);
      if(kind!=="house")lamp(-z-s*23,x+24,y+(pad ? 8:5),"#ffd995",1.09);
      for(let i=0;i<14;i++)tree(x-62+4*rng(),z-47+i*7,8+7*rng());
      for(let i=0;i<8;i++)tree(x+65+5*rng(),z-42+i*12,6+7*rng());
      if(kind==="house")for(let i=0;i<7;i++)tree(x-47+i*8,z+s*43,6+4*rng());
      yield;
    }
  }
  function bridge(x:number,z:number,angle:number){
    const deck=(length:number,h:number,w:number,y:number,side:number,tint:string,along=0)=>{
      const g=new T.BoxGeometry(length,h,w).translate(along,0,side).rotateY(-angle);
      b.addOwned(g,tint,[x,y,z]);
    };
    deck(62,.63,9,.2,0,"#636562");
    for(const sign of [-1,1]){
      deck(62,1.26,.6,.97,4.31*sign,"#c7c6b6");
      const slope=new T.BoxGeometry(6.05,.28,9).rotateZ(-sign*Math.atan2(.605,6))
        .translate(34*sign,.076,0).rotateY(-angle);
      b.addOwned(slope,"#858784",[x,0,z]);
      lamp(-z-sign*4,x+sign*29,1.85,"#ffc480",.87);
    }
  }
  function pump(x:number,z:number){
    c.fillStyle="#8b836d";c.fillRect(x-55,z-12,39,62);
    barn(x-36,z+9,21,16,6,"#706556","#c1b695");
    for(let j=-2;j<=2;j++)b.box("#666964",[x+j*7,1,z],1.5,3.8,15);
    b.box("#a5aaa9",[x,3,z],32,1.2,4);
    lamp(-z,x,5.3,"#ffd38c",1.3);
  }
  function path(root:T.Group){
    // Bring the first gravel lane all the way to the sidewalk, including
    // the gap between the city ground and the field texture.
    for(let x=749;x<782;x+=3){
      const a:V=[x,-.055,footway(x)-2.3],d:V=[x,-.055,footway(x)+2.3];
      const p:V=[x+3,-.055,footway(x+3)-2.3],q:V=[x+3,-.055,footway(x+3)+2.3];
      b.faces("#a08e70",[a,d,p,p,d,q]);
    }
    for(let x=756;x<990;x+=8){
      for(const side of [-1,1]){
        const z=footway(x)+side*3.72;
        b.box("#8d7048",[x,.55,z],.165,1.36,.165);
        solids.add(x,z,.18,.18,1.23);
        if(x>756)solids.add(x-4,z,8,3.4,1.02,0,
          (u,v,r)=>Math.abs(v-footway(u)-side*3.72)<r+.089);
        if(x>756)for(const h of [.5,.98])b.span("#b39261",[x-8,h,footway(x-8)+side*3.72],[x,h,z],.11);
      }
      if(x>780 && x<979 && x%24===4)tree(x,footway(x)+10,7.5);
    }
    const location:V=[756,2.21,-1146.26];
    b.box("#183f35",location,.18,1.15,3);
    b.box("#785639",[756,.8,-1146.26],.2,1.84,.2);
    sign(root,[755.898,2.21,-1146.26],2.95,1.11,"South Inlet","Orchard Walk    •    0.5 km",-Math.PI/2,"#183f35");
    // Orchard blocks follow the hillside. Leave the approaches to each
    // steading and the planted bank of the canal unobstructed.
    for(const [x,z] of [[1082,539],[1510,227],[2920,-866],[3510,-1032]]){
      for(let i=0;i<9;i++)for(let j=0;j<7;j++){
        const u=x+9*i,v=z+8*j;
        if(!clear(u,v) || roads.some(road=>Math.abs(v-road(u))<17))continue;
        tree(u,v,4.72+.65*Math.sin(i+j));
      }
    }
  }
  return {clear,tree,windbreaks,yards:build,bridge,pump,path};
}
