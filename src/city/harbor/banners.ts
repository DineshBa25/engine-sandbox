import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import {harbor,pier} from "../plan";
import type {City} from "../scenery";

// Two faces of the same sign. Keep the lettering upright and the arrow
// pointing down the quay even when seen from the boat or a bench.
function artwork(){
  return canvasMap(512,512,c=>{
    const ivory="#fff4d2",gold="#ffbf56",navy="#10394a";
    c.textAlign="center";
    for(const d of [-1,1]){
      c.save();
      c.translate(d<0 ? 128:384,0);
      c.fillStyle=navy;
      c.fillRect(-128,0,256,512);
      c.fillStyle="#21858a";
      c.fillRect(-118,12,236,268);
      c.fillStyle=gold;
      c.beginPath();c.arc(-36,124,73,0,2*Math.PI);c.fill();
      function shape(paint:string,...points:number[][]){
        c.fillStyle=paint;
        c.beginPath();
        for(const [x,y] of points)c.lineTo(x,y);
        c.closePath();c.fill();
      }
      shape("#256475",[-118,117],[-47,179],[67,101],[118,142],[118,231],[-118,231]);
      shape("#164958",[-118,166],[-42,137],[34,190],[118,157],[118,231],[-118,231]);
      shape(ivory,[10,50],[10,210],[-91,210]);
      shape("#f5814c",[19,86],[19,210],[74,210]);
      shape(navy,[-92,217],[87,217],[63,241],[-67,241]);
      for(let i=0;i<3;i++){
        c.lineWidth=6;
        c.strokeStyle=i===1 ? "#79d7c7":ivory;
        c.beginPath();
        for(let j=-114;j<=114;j+=3)c.lineTo(j,247+i*13+5*Math.sin(j/16+i));
        c.stroke();
      }
      c.fillStyle=ivory;
      c.font="bold 49px sans-serif";c.fillText("HARBOR",0,336,220);
      c.font="bold 89px Georgia,serif";c.fillText("PIER",0,417,216);
      c.fillStyle=gold;c.fillRect(-118,436,236,64);
      c.scale(d,1);
      shape(navy,[-64,460],[33,460],[33,444],[75,468],[33,492],[33,476],[-64,476]);
      c.restore();
    }
  });
}

export function pierBanners(city:City,posts:readonly number[]){
  const pos:number[]=[],uv:number[]=[],indices:number[]=[];
  for(const [i,x] of posts.entries()){
    // Hang one at each approach and then every other pole. Both ends
    // attach to bronze brackets, with a shallow belly between the rods.
    const toward=Math.sign(pier.x-x);
    if(i%2 && Math.abs(pier.x-x)>70)continue;
    const z=harbor+1.54,dx=toward*.81,dz=.51;
    const bottom=2.17,top=3.98;
    for(const y of [bottom,top]){
      city.beam("#c09658",[x,y,z],[x+dx*1.11,y,z+dz*1.11],.052);
      city.part("column","#af7948",x,y,z,.19,.092,.19,true);
    }
    for(const face of [-1,1]){
      const k=pos.length/3;
      for(let row=0;row<=6;row++){
        const t=row/6;
        for(let j=0;j<2;j++){
          const f=j===0 ? .136:1.049;
          const bow=Math.sin(t*Math.PI)*(.046+.018*Math.cos(row*2.47+j+x));
          pos.push(x+dx*f+dz*bow,bottom+(top-bottom)*t,z+dz*f-dx*bow);
          // The increasing j direction points toward the pier.
          uv.push(face===1 ? .515+j*.47:.485-j*.47,t);
        }
        if(row===0)continue;
        const a=k+2*row-2;
        if(face===1)indices.push(a,a+1,a+2,a+2,a+1,a+3);
        else indices.push(a,a+2,a+1,a+2,a+3,a+1);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  const paint=new T.MeshLambertMaterial({map:artwork()});
  city.shade.receive(paint,.18);
  const base=paint.onBeforeCompile;
  paint.customProgramCacheKey=()=>"harbor-drive-banner";
  paint.onBeforeCompile=(s,r)=>{
    base.call(paint,s,r);
    s.fragmentShader=s.fragmentShader.replace("#include <emissivemap_fragment>",`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*lamps*(.16+.58*vMapUv.y*vMapUv.y);
    `);
  };
  const flags=new T.Mesh(geo,paint);
  flags.name="Harbor Drive / pier directions";
  city.world.add(flags);
}
