import type * as T from "three";
import type {Batch} from "./bayPavement";

type Point=[number,number,number];
type Band={first:number;end:number;y:number;height:number};

// The solid storage barns share their draw with the whole farm. Split
// only the walls at the drip line and skirt. Colour them after the paint
// lookup, so they keep their grain, joints and original material IDs.
export function barnBoards(){
  const siding=new Map<Batch,Band[]>();
  function walls(b:Batch,x:number,y:number,z:number,l:number,w:number,h:number,paint:string){
    const first=b.vertices;
    const heights=[-.1,.46,1.57,h-1.19,h-.57,h-.21,h];
    for(const side of [-1,1]){
      for(const end of [false,true]){
        const p=(a:number,t:number):Point=>end
          ? [x+l*.5*side,y+t,z-a*w*side]
          : [x+a*l*side,y+t,z+.5*w*side];
        for(let j=1;j<heights.length;j++){
          const a=heights[j-1],c=heights[j];
          b.faces(paint,[p(-.5,a),p(.5,a),p(.5,c),p(.5,c),p(-.5,c),p(-.5,a)]);
        }
      }
    }
    const records=siding.get(b)??[];
    records.push({first,end:b.vertices,y,height:h});
    siding.set(b,records);
  }
  function finish(b:Batch,g:T.BufferGeometry){
    const {color,position}=g.attributes;
    for(const {first,end,y,height} of siding.get(b)??[]){
      for(let i=first;i<end;i++){
        const t=position.getY(i)-y;
        const foot=Math.max(0,1.-t/1.57),top=Math.max(0,1.-(height-t)/1.19);
        const shade=1-.68*top*top-.64*foot*foot;
        color.setXYZ(i,color.getX(i)*shade,color.getY(i)*(shade+.034*top),color.getZ(i)*(shade+.09*top));
      }
    }
  }
  return {walls,finish};
}
