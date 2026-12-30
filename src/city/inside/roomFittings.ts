import * as T from "three";
import type {Kit} from "./kit";
import type {Layout} from "./layout";
import {homeMedia} from "./homeMedia";
import {wayfinding} from "./wayfinding";
import {panelOffset,panelWidth,type Switches} from "./residence";

export function roomFittings(root:T.Group,k:Kit,l:Layout,state:Switches){
  const {wood,ink,gold,stone,rust}=l.palette;
  const {box,round}=k;
  wayfinding(root,k,l);
  for(const p of state.panels){
    k.local(p.x,p.z,p.alongZ ? -Math.PI/2:0);
    const w=panelWidth,h=2.25;
    const face=l.style===3 ? ink:l.style===2 ? stone:wood;
    const above=l.floor.height-h;
    box(stone,0,h+above/2,0,w+.02,above,.15);
    for(const s of [-1,1]){
      box(wood,s*w/2,h/2,0,.119,h,.229);
      box(gold,s*(w/2-.051),h/2,0,.019,h,.247);
    }
    box(wood,0,h+.053,0,w+.27,.142,.237);
    box(ink,p.side*w/2,h+.126,.199,w*2+.19,.084,.082);
    k.track(p.side*w,0,()=>p.travel);
    box(face,0,h/2,panelOffset,w,h-.023,.085);
    for(const s of [-1,1]){
      for(let i=0;i<4;i++){
        const y=.339+.52*i;
        box(ink,0,y,panelOffset+s*.043,w-.268,.449,.031);
        box(l.style===3 ? wood:face,0,y,panelOffset+s*.067,w-.331,.389,.033);
      }
      const u=-p.side*.54;
      box(ink,u,1.022,panelOffset+s*.078,.111,.526,.052);
      box(gold,u,1.022,panelOffset+s*.141,.052,.415,.066);
      for(const t of [-1,1])box(gold,u,1.022+t*.184,panelOffset+s*.109,.052,.05,.092);
      box(ink,s*.464,2.255,panelOffset+.093,.073,.266,.051);
      round(gold,s*.464,2.373,panelOffset+.128,.128,.058,.128,0,Math.PI/2);
    }
    k.track();
  }
  k.local();
  // Coordinate pendant shapes and trim with the facade style.
  const h=l.floor.height;
  if(l.floor.use==="house"){
    for(const s of [-1,1]){
      const x=s*3.14,y=h-.23;
      if(l.style===3){
        box(ink,x,y,2.98,1.9,.107,.147);
        k.lit("#ffe3b4",x,y-.068,2.98,1.81,.034,.116);
        for(const t of [-1,1])box(ink,x+t*.78,y+.12,2.98,.021,.235,.021);
      }else{
        round(wood,x,h-.024,3.04,.387,.058,.387);
        round(gold,x,y+.068,3.04,.029,.32,.029);
        const scale=l.style===1 ? .98:.758;
        round(ink,x,y,3.04,scale,.225,scale);
        for(const t of [-1,1])round(gold,x,y+t*.108,3.04,scale+.022,.021,scale+.022);
        k.lit("#fff2ca",x,y-.123,3.04,scale*.685,.016,scale*.685);
      }
    }
    if(!l.stair?.upper){
      // Coat hooks, a striped runner and a light switch at the front door.
      const s=l.stair?.sign??1;
      const z=l.d-.162;
      box(wood,s*1.83,1.884,z,1.318,.195,.094);
      for(const j of [-1,0,1]){
        const x=s*(1.83+j*.428);
        round(gold,x,1.868,z-.098,.063,.159,.063);
        box(gold,x,1.811,z-.037,.046,.034,.146);
        if(j!==0)k.padded(j===1 ? ink:rust,x,1.39,z-.122,.312,.911,.113,j*.047);
      }
      box(ink,-s*1.156,1.287,z,.181,.268,.056);
      box(stone,-s*1.156,1.285,z-.041,.101,.169,.038,-.012,-.095);
      box(ink,0,.017,5.245,1.958,.021,3.11);
      for(const t of [-1,1]){
        box(gold,t*.879,.032,5.245,.037,.011,3.019);
        for(let j=-4;j<=4;j++)box(stone,j*.17,.033,5.245+t*1.357,.078,.014,.105,0,0,.785);
      }
    }
  }

  const media=homeMedia(root,l,state);
  const fire=l.bays.find(b=>b.kind==="hearth");
  let flames:T.InstancedMesh|undefined;
  const pose=new T.Object3D();
  if(fire){
    flames=new T.InstancedMesh(new T.ConeGeometry(.096,1,8),new T.MeshBasicMaterial(),11);
    flames.position.set(fire.x,0,fire.z+.356);
    flames.boundingSphere=new T.Sphere(new T.Vector3(0,.5,0),1);
    for(let i=-5;i<=5;i++){
      flames.setColorAt(i+5,new T.Color(i%2 ? "#ffb438":"#fc5e21"));
    }
    root.add(flames);
  }
  let seconds=0,last:boolean|undefined;
  return (dt:number)=>{
    seconds+=dt;
    media(seconds);
    if(last!==state.lit){
      last=state.lit;
      root.userData.dimmer.value=last ? 1:.12;
      for(const node of root.children){
        if(node instanceof T.Mesh && node.name==="Interior / lit")
          node.material.color.setScalar(last ? 1:.062);
        if(node instanceof T.Mesh && node.name==="Interior / market signs")
          node.material.color.setScalar(last ? 1:.37);
        if(node instanceof T.Mesh && node.name==="Interior / flooring")
          node.material.lightMapIntensity=Math.PI*(last ? 1:.33);
      }
    }
    k.update();
    if(!flames)return;
    flames.visible=state.hearth;
    if(!state.hearth)return;
    for(let i=0;i<flames.count;i++){
      pose.scale.y=.255+.091*Math.cos(14*seconds+i*3.4)+.069*Math.sin(8*seconds+i);
      pose.position.set((i-5)*.109,.295+pose.scale.y*.5,0);
      pose.rotation.z=.21*Math.sin(8*seconds+i*.72);
      pose.updateMatrix();
      flames.setMatrixAt(i,pose.matrix);
    }
    flames.instanceMatrix.needsUpdate=true;
  };
}
