import * as T from "three";

const bands=[
  // radius, height above basket, local slope (dr/dy)
  [1.38,3.44,.14],[1.56,4.14,.41],[2.11,5.18,.65],[2.72,6,.76],[3.59,7,.884],
  [4.53,8,.93],[5.47,9,.94],[6.37,10,.813],[7.113,11,.666],[7.696,12,.506],
  [8.128,13,.341],[8.39,14,.176],[8.478,15,0],[8.422,16,-.119],[8.234,17,-.244],
  [7.916,18,-.383],[7.455,19,-.553],[6.792,20,-.78],[5.882,21,-1.053],
  [4.654,22,-1.511],[3.049,22.78,-2.81],[1.36,23.188,-5.34],[0,23.29,-20],
];
const palettes=[
  ["#073345","#13848a","#f6c16a","#fff1cd","#df5a31"],
  ["#6b1d29","#c53130","#f59628","#ffe4a8","#dc471e"],
  ["#102c5e","#196ba3","#39a9c0","#fff2d3","#ffc660"],
  ["#613343","#ac3764","#ff865a","#fff3bd","#cb3f39"],
  ["#614421","#efa725","#ffc833","#fff4b9","#c15314"],
  ["#143448","#137665","#73b461","#fff2d4","#ffc55c"],
  ["#49253b","#884675","#dc376a","#ffdfc3","#eb7839"],
];

function panel(i:number,j:number,k:number){
  if(j===0 || j>=21)return 0;
  if(j<3 || j===20)return 2;
  const u=k%4;
  if(i===0){
    if(j<7 || j>17)return k%2;
    const a=Math.abs(j-12),b=Math.abs(u-2);
    return a===5 ? 2:a+b===4 ? 3:a+b>4 ? 1:a+b===3 ? 2:a+b===2 ? 4:0;
  }
  if(i%3===1)return j===6 || j===17 ? 0:j<6 || j>17 ? 4:(k+j)%2 ? 3:k%2 ? 1:2;
  if(i%3===2)return j===5 || j===18 ? 3:Math.abs(j-12)<3 ? (u%2 ? 3:4):u;
  return [1,2,3,4][(k+Math.floor(j/2))%4];
}

// Sew the panels directly into one indexed mesh. Split vertices along
// colour boundaries, but keep the curved normals across latitude rings.
export function canopy(i:number){
  const colors=palettes[i].map(c=>new T.Color(c));
  const points:number[]=[],normals:number[]=[],paint:number[]=[],indices:number[]=[];
  const lobes=20,steps=i===0 ? 5:2;
  for(let k=0;k<lobes;k++)for(let j=0;j<bands.length-1;j++){
    const c=colors[panel(i,j,k)],start=points.length/3;
    for(let u=0;u<=steps;u++){
      const f=u/steps,phi=2*Math.PI*(k+f)/lobes;
      const seam=i===0 ? .023:.014;
      const a=phi-.224*Math.cos(Math.PI*f);
      const shade=u===0 || u===steps ? .75:1;
      for(let v=0;v<=1;v++){
        const [r,y,dr]=bands[j+v],radius=r*(1-seam+seam*Math.sin(f*Math.PI));
        points.push(radius*Math.cos(phi),y,radius*Math.sin(phi));
        const n=1/Math.sqrt(1+dr*dr);
        normals.push(n*Math.cos(a),-dr*n,n*Math.sin(a));
        paint.push(c.r*shade,c.g*shade,c.b*shade);
      }
      if(!u)continue;
      const p=start+2*(u-1);
      indices.push(p,p+1,p+2);
      if(j<bands.length-2)indices.push(p+2,p+1,p+3);
    }
  }
  const g=new T.BufferGeometry();
  for(const [key,array] of [["position",points],["normal",normals],["color",paint]] as const)
    g.setAttribute(key,new T.Float32BufferAttribute(array,3));
  g.setIndex(indices);
  return g;
}

export function silk(lamps:{value:number},heat:{value:number}){
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.uniforms.aerostatNight=lamps;
    shader.uniforms.heat=heat;
    shader.vertexShader="varying float level;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\nlevel=position.y;");
    shader.fragmentShader="uniform float heat,aerostatNight; varying float level;\n"+shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      float flare=heat*(1.-smoothstep(4.,18.,level));
      totalEmissiveRadiance+=vColor.rgb*(.10+.38*aerostatNight)+
        (vec3(.068,.017,.004)+vColor.rgb*vec3(1.,.58,.28))*(.24+.9*aerostatNight)*flare;
      `);
  };
  return material;
}
