import * as T from "three";
import {model} from "../harbor/model";
import {canvasMap,pendingCanvasMap} from "../../aircraft/geometry";
import {floorY,floorName,type Garage} from "./sites";
import {paintMural} from "./murals";

export const charcoal="#202b31",sand="#e5dcc9",gold="#c69757",cedar="#805036",ivory="#fff1d1";

type Label={title:string;line:string;tone:string;mural?:number;paint?:(c:CanvasRenderingContext2D)=>void};

// Single-sided boards face local +v. Pack each floor at once so every
// numbered bay, overhead direction and wall sign costs one draw in total.
export function signs(accent:string,above=false) {
  const labels:Label[]=[],tiles=new Map<string,number>();
  const vertices:number[]=[],coords:number[]=[],indices:number[]=[];
  let uv:T.BufferAttribute;
  function tile({title,line,tone,mural,paint}:Label){
    const key=[title,line,tone,mural,paint ? "custom":""].join("|");
    let id=tiles.get(key);
    if(id===undefined) {
      id=labels.length;
      labels.push({title,line,tone,mural,paint});
      tiles.set(key,id);
    }
    return id;
  }
  function face(u:number,y:number,v:number,w:number,h:number,angle:number,id:number) {
    const base=vertices.length/3;
    const dx=Math.cos(angle)*w/2,dz=-Math.sin(angle)*w/2;
    for(const t of [-1,1])for(const s of [-1,1]) {
      vertices.push(u+s*dx,y+t*h/2,v+s*dz);
      coords.push(id%3+.5+s*.491,Math.floor(id/3)+.5-t*.468);
    }
    indices.push(base,base+1,base+3,base+3,base+2,base);
  }
  function sign(u:number,y:number,v:number,w:number,h:number,angle:number,title:string,line="",tone=accent,mural?:number) {
    face(u,y,v,w,h,angle,tile({title,line,tone,mural}));
  }
  // Pre-paint every state. A parking event changes four UVs, not the
  // entire canvas texture or a separate material for each vacant space.
  function board(u:number,y:number,v:number,w:number,h:number,angle:number,states:Label[]){
    const base=vertices.length/3;
    const ids=states.map(tile);
    face(u,y,v,w,h,angle,ids[0]);
    let current=0;
    return (state:number)=>{
      if(state===current)return;
      current=state;
      const id=ids[state],rows=Math.ceil(labels.length/3);
      for(let j=0;j<4;j++)uv.setXY(base+j,
        (id%3+.5+(j%2 ? .491:-.491))/3,
        1-(Math.floor(id/3)+.5+(j<2 ? .468:-.468))/rows);
      uv.needsUpdate=true;
    };
  }
  let advance:((limit:number)=>void)|undefined;
  function prepareSigns() {
    if(!advance)return false;
    advance(8);
    return true;
  }
  function finish(defer=false) {
    const rows=Math.ceil(labels.length/3),width=3*384,height=rows*96;
    let drawn=0;
    function draw(c:CanvasRenderingContext2D,end=labels.length) {
      if(!drawn) {
        c.fillStyle="#142126";c.fillRect(0,0,width,height);
        c.textAlign="center";
      }
      for(;drawn<end;drawn++){
        const i=drawn,{title,line,tone,mural,paint}=labels[i];
        const x=i%3*384,y=Math.floor(i/3)*96;
        if(paint) {
          c.save();c.translate(x,y);
          c.beginPath();c.rect(0,0,384,96);c.clip();
          paint(c);c.restore();
          continue;
        }
        if(mural) {
          c.save();c.translate(x,y);paintMural(c,mural,above);c.restore();
          continue;
        }
        c.fillStyle=tone;c.fillRect(x+3,y+3,9,90);c.fillRect(x+371,y+10,4,76);
        const mark=title==="P";
        c.fillStyle="#fff6e4";c.font=mark ? "bold 89px sans-serif":"bold 37px sans-serif";
        if(mark) {
          c.save();c.translate(x+192,y+80);c.scale(4,1);c.fillText("P",0,0);c.restore();
        } else c.fillText(title,x+192,y+(line ? 49:61),335);
        c.fillStyle="#ffdfa2";c.font="bold 19px sans-serif";c.fillText(line,x+192,y+77,326);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
    uv=new T.Float32BufferAttribute(coords.map((n,i)=>i%2 ? 1-n/rows:n/3),2);
    geo.setAttribute("uv",uv);
    // Hidden levels still update their UVs when the player parks. Keep a
    // texture on the material and paint it as the player approaches.
    const map=defer ? pendingCanvasMap() : canvasMap(width,height,draw);
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map}));
    mesh.name="Deck signs";
    if(defer) {
      advance=limit=>{
        const canvas=map.image;
        if(!drawn){canvas.width=width;canvas.height=height;}
        draw(canvas.getContext("2d")!,Math.min(drawn+limit,labels.length));
        if(drawn===labels.length){
          map.needsUpdate=true;
          mesh.onBeforeRender=T.Mesh.prototype.onBeforeRender;
          advance=undefined;
        }
      };
      // Fast travel can skip the approach. Finish before the first upload.
      mesh.onBeforeRender=()=>advance?.(labels.length);
    }
    return mesh;
  }
  return {sign,board,finish,prepareSigns};
}

export function kit(g:Garage,level:number) {
  const root=new T.Group(),b=model(),lit=model();
  root.name=g.name+" / "+(level ? floorName(g,level):"entrance");
  root.position.set(g.x,floorY(g,level),g.z);
  root.rotation.y=g.private ? 0:-Math.PI/2;
  const labels=signs(g.accent,g.above);
  let lights:T.BufferGeometry;
  // Each part keeps a contiguous color range even when faces share vertices.
  // This lets the LEDs change independently within one light batch.
  function lamp(position:[number,number,number],size:[number,number,number],initial:string) {
    const first=lit.vertices;
    lit.box(initial,position,...size);
    const end=lit.vertices;
    return (color:string)=>{
      const rgb=new T.Color(color);
      const colors=lights.getAttribute("color");
      for(let i=first;i<end;i++)colors.setXYZ(i,rgb.r,rgb.g,rgb.b);
      colors.needsUpdate=true;
    };
  }
  function finish(surface?:string,uniforms?:Record<string,T.IUniform<number>>) {
    // Open structures expose their entrances and roofs even at a distance.
    // Underground entrances use the same first-draw fallback as hidden decks.
    const defer=g.above ? level>0 && level<g.levels : level===0;
    root.add(labels.finish(defer));
    const solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.67,side:T.DoubleSide});
    // The enclosed floors never see the sun. Bake the repetitive downlight
    // pools into the finish rather than adding a light for every fitting.
    if(level && !g.above) {
      solid.customProgramCacheKey=()=>surface??"garage";
      solid.onBeforeCompile=shader=>{
        if(uniforms) {
          Object.assign(shader.uniforms,uniforms);
          shader.fragmentShader="uniform float "+Object.keys(uniforms).join(",")+";\n"+shader.fragmentShader;
        }
        shader.vertexShader="varying vec3 deckPoint;\n"+shader.vertexShader.replace("#include <begin_vertex>",
          "#include <begin_vertex>\ndeckPoint=position;");
        shader.fragmentShader="varying vec3 deckPoint;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
          ${surface??""}
          vec2 lamp=fract((deckPoint.xz-vec2(13.,0.))/vec2(7.26,8.)+.5)-.5;
          float light=exp(-dot(lamp,lamp)*7.);
          float grain=fract(456.25*sin(dot(floor(deckPoint.xz*110.),vec2(16.43,6.18))));
          float grout=min(abs(fract(deckPoint.x/1.815)-.5),abs(fract(deckPoint.z/2.)-.5));
          float floorTone=.94+.09*grain-.24*(1.-smoothstep(.001,.009,grout));
          diffuseColor.rgb*=mix(floorTone,1.,smoothstep(.04,.69,abs(deckPoint.y)));
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.86,.69)*(.32+.61*light);
        `);
      };
    }
    const shell=new T.Mesh(b.finish(),solid);
    shell.receiveShadow=true;
    lights=lit.finish();
    root.add(shell,new T.Mesh(lights,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
    return root;
  }
  return {root,g,b,lit,level,sign:labels.sign,board:labels.board,lamp,finish,prepareSigns:labels.prepareSigns};
}
export type Kit=ReturnType<typeof kit>;
