import * as T from "three";
import { unitsPerMetre } from "./layout";

// Stations follow each console in its native coordinates. Both inserts
// accept the 66 mm can and the tapered paper cups sold around town.
type Deck={
  unit:number; top:number; centers:[number,number][];
  outer:[number,number,number,number]; inner:[number,number,number,number];
};
export const consoles:Record<"integra"|"sierra",Deck>={
  integra:{unit:1,top:.666,centers:[[-.041,0],[.057,0]],
    outer:[-.14,.496,.218,.016],inner:[-.14,.492,.201,.012]},
  sierra:{unit:unitsPerMetre,top:1.526,centers:[[-.496,.265],[-.496,-.265]],
    outer:[-.872,1.91,1.248,.047],inner:[-.867,1.825,1.162,.033]},
};

export const cupDepth=.052;
export function cupSeat({top,centers,unit}:Deck,index=0) {
  const [x,z]=centers[index];
  return new T.Vector3(x,top-cupDepth*unit,z);
}

export function consoleWells(group:T.Group,deck:Deck,edge:T.Material,trim:T.Material,rubber:T.Material) {
  const {unit:u,top,centers}=deck;
  const floor=top-cupDepth*u;
  const opening=.044*u;
  // Cut both layers of the deck so that the can disappears below the lip.
  function plate([cx,length,width,r]:Deck["outer"],base:number,y:number,m:T.Material) {
    const left=cx-length/2,right=cx+length/2,h=width/2;
    const s=new T.Shape();
    s.moveTo(left+r,-h);
    s.lineTo(right-r,-h);
    s.quadraticCurveTo(right,-h,right,-h+r);
    s.lineTo(right,h-r);
    s.quadraticCurveTo(right,h,right-r,h);
    s.lineTo(left+r,h);
    s.quadraticCurveTo(left,h,left,h-r);
    s.lineTo(left,-h+r);
    s.quadraticCurveTo(left,-h,left+r,-h);
    for(const [x,z] of centers) {
      const hole=new T.Path();
      hole.absarc(x,-z,opening,0,2*Math.PI,true);
      s.holes.push(hole);
    }
    const geo=new T.ExtrudeGeometry(s,{depth:y-base,bevelEnabled:false,curveSegments:12});
    if(m===trim){
      // The upper insert sits flush on the metal deck. Its underside would
      // duplicate the deck face, even through a cutaway with double-sided trim.
      const p=geo.attributes.position,indices:number[]=[];
      for(let i=0;i<p.count;i+=3){
        if(p.getZ(i) || p.getZ(i+1) || p.getZ(i+2))indices.push(i,i+1,i+2);
      }
      geo.clearGroups();
      geo.setIndex(indices);
    }
    const panel=new T.Mesh(geo,m);
    panel.rotation.x=-Math.PI/2;
    panel.position.y=base;
    group.add(panel);
  }
  plate(deck.outer,floor-.004*u,top-.005*u,edge);
  plate(deck.inner,top-.005*u,top,trim);
  for(const [x,z] of centers) {
    const liner=new T.Mesh(new T.CylinderGeometry(.0436*u,.040*u,cupDepth*u,32,1,true),rubber);
    liner.position.set(x,(top+floor)/2,z);
    const pad=new T.Mesh(new T.CylinderGeometry(.0405*u,.0405*u,.003*u,32),rubber);
    pad.position.set(x,floor-.0015*u,z);
    group.add(liner,pad);
    const lip=new T.Mesh(new T.TorusGeometry(.044*u,.0021*u,6,32),edge);
    lip.position.set(x,top+.0007*u,z);
    lip.rotation.x=Math.PI/2;
    group.add(lip);
    // Rubber fins sit below the sleeve and leave the passage open above.
    for(let i=0;i<4;i++) {
      const a=Math.PI*(i+.5)/2;
      const fin=new T.Mesh(new T.SphereGeometry(1,8,6),rubber);
      fin.scale.set(.01*u,.012*u,.006*u);
      fin.position.set(x+.041*u*Math.sin(a),floor+.013*u,z+.041*u*Math.cos(a));
      fin.rotation.y=a;
      group.add(fin);
    }
  }
}
