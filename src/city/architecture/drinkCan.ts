import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { cans,flavours,type Can } from "./marketGoods";

// A 355 ml standard can. Its base uses the same local datum as the
// existing paper cup so either container rests on the table or console.
export const canBase=-.0685;
export function canLabels() {
  return canvasMap(384,192*flavours.length,c=>{
    c.textAlign="center";
    c.textBaseline="middle";
    for(const drink of flavours) {
      c.fillStyle="#c1ced4";
      c.fillRect(0,0,384,192);
      c.fillStyle=cans[drink].sleeve;
      c.fillRect(0,13,384,166);
      c.fillStyle="#fce3a2";
      c.fillRect(0,27,384,3);
      c.fillRect(0,150,384,3);
      c.font="bold 17px sans-serif";
      c.fillText("PORT",192,51);
      c.font="italic 900 37px sans-serif";
      c.fillStyle="#fff9db";
      c.fillText("ALDER",192,83,105);
      c.font="bold 18px sans-serif";
      c.fillText(cans[drink].name.toUpperCase(),192,119,96);
      c.font="12px sans-serif";
      c.fillText("355 ml",192,164);
      c.fillRect(15,78,67,62);
      c.fillStyle="#223032";
      for(let i=0;i<19;i++)c.fillRect(19+i*3,82,1+(i%3===0 ? 1:0),52);
      for(let x=0;x<384;x++) {
        const light=Math.cos((x-167)*Math.PI/116);
        c.fillStyle=light>0 ? "rgba(255,255,255,"+(.24*light**8)+")":"rgba(0,0,0,"+(-.4*light)+")";
        c.fillRect(x,0,1,192);
      }
      c.translate(0,192);
    }
  });
}

export function canBody(drink:Can,shelf=false) {
  const profile=shelf ?
    [[0,0],[33,3],[33,110],[28,119],[28,122],[0,122]]:
    [[0,3],[24,3],[25,0],[27,0],[33,6],[33,109],[32,112],[27,118],[28,119],[28,122],[26,122],[26,120],[0,120]];
  const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r/1000,canBase+h/1000)),shelf ? 10:36);
  const uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++) {
    const height=profile[i%profile.length][1];
    uv.setY(i,1-(flavours.indexOf(drink)+1-(.018+.964*height/122))/flavours.length);
  }
  return g;
}

export function carryCan() {
  const group=new T.Group();
  group.name="Alder 355 ml";
  const labels=canLabels();
  const shell=new T.MeshStandardMaterial({map:labels,roughness:.35,metalness:.25,
    emissiveMap:labels,emissive:"#606060"});
  const body=new T.Mesh(canBody("lime"),shell);
  body.rotation.y=Math.PI;
  const metal=new T.MeshStandardMaterial({color:"#b2c4ca",roughness:.29,metalness:.54});
  const rim=new T.Mesh(new T.TorusGeometry(.0269,.00122,6,36),metal);
  rim.rotation.x=Math.PI/2;
  rim.position.y=canBase+.121;
  const tab=new T.Mesh(new T.TorusGeometry(.006,.00195,6,16),metal);
  tab.scale.y=1.62;
  tab.rotation.x=Math.PI/2;
  tab.position.set(0,canBase+.122,.004);
  const score=new T.Mesh(new T.CircleGeometry(.0083,16),new T.MeshStandardMaterial({color:"#65747c"}));
  score.scale.y=.81;
  score.rotation.x=-Math.PI/2;
  score.position.set(0,canBase+.1202,-.011);
  group.add(body,rim,tab,score);
  return {group,fill(drink:Can){labels.offset.y=-flavours.indexOf(drink)/flavours.length;}};
}
