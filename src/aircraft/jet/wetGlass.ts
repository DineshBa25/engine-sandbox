import {rainFilm} from "../rainFilm";
import * as T from "three";
import {flightDeckWindows} from "./livery";
import {deckPoint} from "./body";
import {type V} from "./shape";
import {span} from "./windshield";

// Triangulate the actual six window outlines. Subdivide in station/arc
// space before fitting to the nose so the film follows the curved glass.
function glazing(){
  const position:number[]=[],chart:number[]=[];
  for(const side of [1,-1])for(const [n,pane] of flightDeckWindows.entries()){
    const corners=pane.map(([x,y])=>new T.Vector2(x,y));
    const add=(a:T.Vector2,b:T.Vector2,c:T.Vector2,levels:number)=>{
      if(levels){
        const ab=a.clone().lerp(b,.5),bc=b.clone().lerp(c,.5),ca=c.clone().lerp(a,.5);
        add(a,ab,ca,levels-1);add(ab,b,bc,levels-1);
        add(ca,bc,c,levels-1);add(ab,bc,ca,levels-1);
        return;
      }
      for(const {x,y} of [a,b,c]){
        position.push(...deckPoint(x,y,side,.004));
        chart.push(x,y,side*(n+1));
      }
    };
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(corners,[]))add(corners[a],corners[b],corners[c],3);
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(position,3));
  g.setAttribute("chart",new T.Float32BufferAttribute(chart,3));
  return g;
}

export function wetGlass(plane:T.Group,axis:V){
  // Reverse the station/arc mapping and measure the physical blade
  // radius, so the swept mask ends at the same clip on the loft.
  return rainFilm(plane,glazing(),axis,`
    float u=(pane.y-.13)/1.21;
    float v=(pane.x+16.69-.41*u-.48*max(0.,u-.53))/.81;
    float a=atan(v,u)/${span};
    float r=distance(point,spindle);`,`
    // Front panes slope aft towards the crown. Side glass runs aft along X.
    float down=4.45-point.y;
    vec2 p=abs(pane.z)<1.5 ? vec2(point.z,.82*down-.57*(point.x+16.)+.24*point.z)
                         : vec2(pane.x+16.,down);`);
}
