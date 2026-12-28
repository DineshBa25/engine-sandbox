import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {landingGear,mainLeg} from "../src/aircraft/jet/gear";
import {shell} from "../src/aircraft/jet/body";
import {mainWells} from "../src/aircraft/jet/mainWell";
import {model} from "../src/city/harbor/model";
import {leadingEdge} from "../src/aircraft/jet/leadingEdge";
import {wingSpar} from "../src/aircraft/jet/flex";
import {wingSource} from "../src/aircraft/jet/liftSound";
import {flapNeedle,leadingLight} from "../src/aircraft/jet/flapIndicator";
import {aftTrack} from "../src/aircraft/jet/flapTracks";
import {nutSection,raceway} from "../src/aircraft/jet/nutSection";
import {tracks,trackBay,wingSide} from "../src/aircraft/jet/flapStations";
import {rootFairing} from "../src/aircraft/jet/rootTrack";
import {screwLead} from "../src/aircraft/jet/highLift";
import {between,hinge,main,section,skin,supportCentre,trailingEdge} from "../src/aircraft/jet/wing";
import {advanceJet,jetFlight,sticks,detents,type Jet} from "../src/aircraft/jet/flight";

test("the two wing boxes face outward for directional shadow sampling",()=>{
  for(const side of [-1,1]){
    const wing=skin(main.slice(0,6),side,.12,.513);
    const box=new T.Mesh(wing,new T.MeshBasicMaterial());
    for(let i=1;i<=5;i++){
      const station=between(main[i-1],main[i],.5);
      const [x,y,z]=section(station,.36,0,false,side);
      for(const d of [-1,1]){
        const ray=new T.Raycaster(new T.Vector3(x,y+d,z),new T.Vector3(0,-d,0));
        const hit=ray.intersectObject(box)[0];
        assert.ok(hit && d*(hit.point.y-y)>0);
      }
    }
  }
});

test("aft flap roller clears both slot walls through the steepest inboard travel",()=>{
  const a=between(main[1],main[2],.075),b=main[2],r=between(a,b,.14);
  const fixed=model(),moving=model(),leaf=new T.Group();
  const rotate=hinge(leaf,section(a,.904,0),section(b,.904,0));
  const slide=(t:number)=>{
    rotate(-t*Math.PI/18,.084*t,.021*t);
    return leaf.matrix;
  };
  const axle=aftTrack(fixed,moving,u=>section(r,u,-1),slide);
  const rail=fixed.finish(),idx=rail.getIndex()!,vertices=rail.getAttribute("position");
  const tri=new T.Triangle(),near=new T.Vector3();
  for(let j=0;j<=40;j++)for(const side of [-1,1]){
    const point=axle.clone().applyMatrix4(slide(j/40));
    point.z+=side*.033;
    let gap=Infinity;
    for(let i=0;i<idx.count;i+=3){
      tri.setFromAttributeAndIndices(vertices,idx.getX(i),idx.getX(i+1),idx.getX(i+2));
      gap=Math.min(gap,tri.closestPointToPoint(point,near).distanceTo(point)-.014);
    }
    assert.ok(gap>.0019 && gap<.0021,JSON.stringify({j,side,gap}));
  }
});

// Look down through both flap leaves at each track. This exercises the
// actual triangles and nested transforms, including the change of sweep.
test("738 track housings stay below the flaps through deployment",()=>{
  const s=jetFlight("runway");
  const root=new T.Group(),fixed=model(),controls:((s:Jet)=>void)[]=[];
  for(const side of [-1,1])trailingEdge(root,fixed,side,false,controls);
  const fairings:T.Mesh[]=[];
  root.traverse(o=>{if(o instanceof T.Mesh && o.name==="Track fairing")fairings.push(o);});
  assert.equal(fairings.length,6);
  const ray=new T.Raycaster();
  ray.ray.direction.set(0,-1,0);
  for(const flap of [...detents,7.5,19,35,0]){
    s.flapAngle=flap;
    for(const pose of controls)pose(s);
    root.updateMatrixWorld(true);
    for(const housing of fairings){
      const box=new T.Box3().setFromObject(housing,true);
      const center=box.getCenter(new T.Vector3());
      const mid=housing.parent!.getObjectByName("Main flap skin")!;
      const aft=housing.parent!.getObjectByName("Aft flap skin")!;
      for(const skin of [mid,aft]){
        let samples=0;
        for(let i=0;i<44;i++){
          const x=box.min.x+(box.max.x-box.min.x)*(i+.5)/44;
          ray.ray.origin.set(x,6,center.z);
          const top=ray.intersectObject(skin,false)[0];
          if(!top)continue;
          const pod=ray.intersectObject(housing,false)[0];
          if(!pod)continue;
          assert.ok(pod.distance>top.distance,JSON.stringify({flap,x,z:center.z,part:skin.name}));
          samples++;
        }
        assert.ok(samples>=2,"missing track under "+skin.name+" at "+flap);
      }
    }
  }
});

test("Drive removes the moving access panel with its cover and Track restores it",()=>{
  const root=new T.Group();
  const inspect=trailingEdge(root,model(),-1,false,[]);
  const housing=root.getObjectByName("Track fairing") as T.Mesh;
  const {x,y,z,radius,length}=supportCentre(0,-1);
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,1,0));
  // Aim just below the belly. Stop before the mechanism inside the shell.
  ray.far=radius*.58;
  function hits(){
    return [.023,.218,length+.17].map(dx=>{
      ray.ray.origin.set(x+dx,y-radius*1.3,z);
      return ray.intersectObject(housing,false).length>0;
    });
  }
  assert.deepEqual(hits(),[true,true,true]);
  inspect("Drive");
  assert.deepEqual(hits(),[false,false,false]);
  assert.ok(housing.geometry.drawRange.start<housing.geometry.getIndex()!.count);
  inspect("Track");
  assert.deepEqual(hits(),[true,true,true]);
});

test("the root drives follow their trunnions and clear the descending aft flap",()=>{
  const jet=jetFlight("runway");
  for(const side of [-1,1]){
    const root=new T.Group(),controls:((s:Jet)=>void)[]=[];
    const inspect=trailingEdge(root,model(),side,false,controls);
    const flap=root.getObjectByName("Fowler flap")!;
    const arm=root.getObjectByName("Root drag link")!;
    const shoe=root.getObjectByName("Root carriage")!;
    const screw=root.getObjectByName("Root screw")!;
    const aft=flap.getObjectByName("Aft flap skin") as T.Mesh;
    // Measure in main-leaf coordinates. A proud tail cap first breaks
    // through the lower surface between the 30 and 40 degree stops.
    const cover=model();
    rootFairing(cover,side);
    const vertices=cover.finish().getAttribute("position");
    const ray=new T.Raycaster();
    const vertex=new T.Vector3(),up=new T.Vector3(0,1,0),pin=new T.Vector3();
    let home=0;
    for(let i=0;i<=80;i++){
      jet.flapAngle=i/2;
      for(const move of controls)move(jet);
      root.updateMatrixWorld(true);
      if(!i)home=shoe.position.x;
      const travel=shoe.position.x-home;
      assert.ok(Math.abs(travel+screw.rotation.x*screwLead/(2*Math.PI))<1e-7);
      assert.ok(shoe.position.x>=home && shoe.position.x<2.47);
      assert.equal(shoe.position.x,arm.position.x);
      assert.equal(shoe.position.y,screw.position.y);
      pin.set(2.56,2.112,arm.position.z).applyMatrix4(flap.matrixWorld);
      arm.worldToLocal(pin);
      assert.ok(Math.abs(pin.x-.544)<.002 && Math.abs(pin.y)<1e-6);
      if(jet.flapAngle<10)continue;
      ray.ray.direction.copy(up).transformDirection(flap.matrixWorld);
      let samples=0;
      for(let j=0;j<vertices.count;j++){
        vertex.fromBufferAttribute(vertices,j);
        if(vertex.x<2.8)continue;
        ray.ray.origin.copy(vertex).applyMatrix4(flap.matrixWorld);
        const hit=ray.intersectObject(aft,false)[0];
        if(!hit)continue;
        assert.ok(hit.distance>.004 && hit.face!.normal.y<0,"fairing inside aft leaf at "+jet.flapAngle);
        samples++;
      }
      assert.ok(samples>=30);
    }
    assert.ok(shoe.position.x-home>.35);
    const lid=root.getObjectByName("Root access panel")!;
    inspect("Root",2);
    assert.ok(!lid.visible && aft.geometry.drawRange.start>0);
    const ribs:T.Mesh[]=[];
    root.traverse(o=>{if(o instanceof T.Mesh && o.name==="Flap root structure")ribs.push(o);});
    assert.equal(ribs.length,2);
    for(const rib of ribs){
      const v=rib.geometry.attributes.position;
      for(let j=0;j<v.count;j++)assert.ok(v.getZ(j)*side>2.2);
    }
    inspect();
    assert.ok(lid.visible && !aft.geometry.drawRange.start && ribs.every(rib=>!rib.visible));
  }
});

test("both main flap carriages ride inside fixed guides on constant-length screws",()=>{
  const jet=jetFlight("runway"),controls:((s:Jet)=>void)[]=[];
  const root=new T.Group(),batch=model(),texture=new T.Texture();
  for(const side of [-1,1])trailingEdge(root,batch,side,false,controls,undefined,texture);
  const fixed=batch.finish(),index=fixed.getIndex()!,vertex=fixed.getAttribute("position");
  const screws=root.children.filter(o=>o.name==="Flap carriage");
  const flaps=root.children.filter(o=>o.name==="Fowler flap");
  assert.equal(screws.length,6);
  let printed=0;
  root.traverse(o=>{
    if(!(o instanceof T.Mesh) || o.material.map!==texture)return;
    const {uv,normal}=o.geometry.attributes;
    let ink=0;
    for(let i=0;i<uv.count;i++)if(uv.getX(i)>0){
      assert.ok(normal.getY(i)>0,"print only on the upper skin");
      ink++;
    }
    assert.ok(ink>=18);
    printed++;
  });
  assert.equal(printed,24);
  const surfaces=screws.map(screw=>{
    // A roller is 17 mm wide. Exclude the channel web beyond its face
    // when measuring radial clearance against the top and bottom lips.
    const lips:T.Triangle[][]=[[],[]];
    for(let k=0;k<index.count;k+=3){
      const a=index.getX(k),x=vertex.getX(a),y=vertex.getY(a);
      if(Math.abs(y-screw.position.y)>.12 || Math.abs(x-screw.position.x)>.6)continue;
      const t=new T.Triangle().setFromAttributeAndIndices(vertex,a,index.getX(k+1),index.getX(k+2));
      for(let i=0;i<2;i++){
        const z=screw.position.z+(i ? .043:-.043);
        if(Math.min(t.a.z,t.b.z,t.c.z)<z+.0085 && Math.max(t.a.z,t.b.z,t.c.z)>z-.0085)
          lips[i].push(t);
      }
    }
    return lips;
  });
  const p=new T.Vector3(),q=p.clone(),axis=p.clone();
  for(let step=0;step<=400;step++){
    jet.flapAngle=step/10;
    for(const move of controls)move(jet);
    for(const [i,screw] of screws.entries()){
      p.copy(screw.position);p.x+=.14;
      p.applyMatrix4(flaps[i].matrix);
      axis.set(1,0,0).applyQuaternion(screw.quaternion);
      const travel=p.distanceTo(screw.position);
      assert.ok(screw.scale.x===1 && travel<.522);
      assert.ok(axis.multiplyScalar(travel).add(screw.position).distanceTo(p)<1e-6);
      for(const [j,lips] of surfaces[i].entries())for(const offset of [-.0085,0,.0085]){
        p.copy(screw.position);
        p.x+=.14;
        p.z+=(j ? .043:-.043)+offset;
        p.applyMatrix4(flaps[i].matrix);
        let gap=Infinity;
        for(const t of lips)gap=Math.min(gap,t.closestPointToPoint(p,q).distanceTo(p)-.016);
        assert.ok(gap>.0014 && gap<.004,JSON.stringify({i,j,gap,offset,angle:jet.flapAngle}));
      }
    }
  }
});

test("all six wing stations uncover just their own carriage and keep the nut aligned with the shaft",()=>{
  const jet=jetFlight("hangar"),stand=new T.Group(),section=nutSection(stand);
  const thread=stand.getObjectByName("Sectioned drive")!;
  const pose=new T.Matrix4(),p=new T.Vector3(),axis=p.clone(),normal=p.clone();
  for(const side of [-1,1]){
    const root=new T.Group(),controls:((s:Jet)=>void)[]=[];
    const inspect=trailingEdge(root,model(),side,false,controls);
    const nuts=root.getObjectByName("Flap ball nuts") as T.InstancedMesh;
    const covers=root.children.filter(o=>o.name==="Fowler flap").map(o=>o.getObjectByName("Track fairing") as T.Mesh);
    for(const station of tracks.filter(t=>wingSide(t)===side)){
      const i=trackBay(station);
      inspect("Drive",i);
      assert.deepEqual(covers.map(o=>o.geometry.drawRange.start>0),[0,1,2].map(k=>k===i));
      const shaft=inspect("Nut",i)!;
      assert.ok(covers.every(o=>!o.geometry.drawRange.start));
      assert.ok(Math.abs(shaft.position.z-supportCentre(i,side).z)<1e-6);
      for(const a of [0,5,17,40,30,11,0]){
        jet.flapAngle=a;
        for(const update of controls)update(jet);
        section.update(shaft);
        nuts.getMatrixAt(i,pose);
        p.setFromMatrixPosition(pose).sub(shaft.position);
        const distance=p.length();
        assert.ok(distance+.019<.536 && distance>.044);
        assert.ok(Math.abs(distance+thread.position.x)<1e-6);
        assert.equal(thread.rotation.x,shaft.rotation.x);
        axis.set(1,0,0).transformDirection(pose);
        normal.set(0,0,1).transformDirection(pose);
        assert.ok(axis.distanceTo(p.normalize())<1e-5);
        assert.equal(normal.z,1);
      }
    }
  }
});

test("balls stay in the groove, circulate through the return and retrace the path",()=>{
  const path=raceway(),p=new T.Vector3(),q=new T.Vector3();
  for(let i=0;i<512;i++){
    path(0,i,512,p);
    path(0,i+512/28,512,q);
    assert.ok(p.distanceTo(q)>.00472);
    assert.ok(Math.hypot(p.y,p.z)>.014+.00236);
  }
  const root=new T.Group(),section=nutSection(root),shaft=new T.Mesh();
  const balls=root.getObjectByName("Recirculating balls") as T.InstancedMesh;
  section.update(shaft);
  const initial=balls.instanceMatrix.array.slice();
  shaft.rotation.x=-Math.PI;
  section.update(shaft);
  assert.notDeepEqual(balls.instanceMatrix.array,initial);
  shaft.rotation.x=0;
  section.update(shaft);
  assert.deepEqual(balls.instanceMatrix.array,initial);
});

test("leading edge holds its first stop, opens beyond five and reverses in transit",()=>{
  const s=jetFlight("runway"),c=sticks();
  assert.equal(s.leading,1);
  assert.equal(leadingLight(s),"EXT");
  s.flaps=10;
  advanceJet(s,c,.5);
  assert.ok(s.leading>1 && s.leading<2);
  assert.equal(leadingLight(s),"TRANSIT");
  assert.ok(flapNeedle(s.flapAngle)>3 && flapNeedle(s.flapAngle)<4);
  advanceJet(s,c,3);
  assert.equal(s.leading,2);
  assert.equal(leadingLight(s),"EXT");
  s.flaps=2;
  advanceJet(s,c,2);
  assert.equal(s.leading,2);
  advanceJet(s,c,4);
  assert.equal(s.leading,1);
  s.flaps=0;
  advanceJet(s,c,2);
  const halfway=s.leading;
  assert.ok(halfway>0 && halfway<1);
  s.flaps=1;
  advanceJet(s,c,.1);
  assert.ok(s.leading>halfway && s.leading<1);
  s.flaps=0;
  advanceJet(s,c,4);
  assert.equal(leadingLight(s),"OFF");
  for(const [i,angle] of detents.entries())assert.equal(flapNeedle(angle),i);
});

test("the slats cover the cove at takeoff and open a slot for landing",()=>{
  const s=jetFlight("runway"),ray=new T.Raycaster();
  ray.ray.direction.set(0,-1,0);
  for(const lite of [false,true]){
    const root=new T.Group(),fixed=model(),controls:((s:Jet)=>void)[]=[];
    for(const side of [-1,1])leadingEdge(root,fixed,side,lite,controls);
    root.add(new T.Mesh(fixed.finish(),new T.MeshBasicMaterial({side:T.DoubleSide})));
    for(const position of [0,1,2,1,0]){
      s.leading=position;
      for(const move of controls)move(s);
      root.updateMatrixWorld(true);
      // Probe between guide tracks, one ray per slat on each wing.
      for(const z of [7.83,10.62,13.3,15.5]){
        const i=main.findIndex(r=>r[0]>z);
        const a=main[i-1],b=main[i];
        const r=between(a,b,(z-a[0])/(b[0]-a[0]));
        for(const side of [-1,1]){
          ray.ray.origin.fromArray(section(r,.047,0,false,side));
          ray.ray.origin.y=7;
          const hit=ray.intersectObject(root,true)[0];
          assert.equal(hit?.object.name,position===2 ? undefined:"Slat skins and tracks");
        }
      }
    }
  }
});

test("Krueger rams pivot on their mounts and both nose links keep their lengths through a reversal",()=>{
  const s=jetFlight("runway"),m=new T.Matrix4();
  for(const side of [-1,1]){
    const root=new T.Group(),fixed=model(),controls:((s:Jet)=>void)[]=[];
    leadingEdge(root,fixed,side,false,controls);
    const rams=root.getObjectByName("Krueger actuators") as T.InstancedMesh;
    const leaf=root.getObjectByName("Krueger flaps")!,nose=root.getObjectByName("Folding bullnoses")!;
    assert.equal(rams.count,24);
    const pins=new Map<number,T.Vector3>(),lengths=new Map<number,number>();
    function end(i:number,u:number){
      rams.getMatrixAt(i,m);
      return new T.Vector3(u,0,0).applyMatrix4(m);
    }
    function pin(i:number,point:T.Vector3){
      if(!pins.has(i))pins.set(i,point);
      assert.ok(point.distanceTo(pins.get(i)!)<1e-5);
    }
    for(const leading of [0,.01,.32,.65,1,1.85,.68,.46,.85,.02,0]){
      s.leading=leading;
      controls.forEach(pose=>pose(s));
      root.updateMatrixWorld(true);
      assert.equal(rams.visible,leading>0);
      if(!leading)continue;
      for(const i of [0,12]){
        pin(i,end(i,0));
        pin(i+5,leaf.worldToLocal(end(i+5,1)));
        // The rod stays coaxial and seated 2 mm inside the 10 mm seal.
        assert.ok(end(i+4,.8).distanceTo(end(i+5,0))<1e-5);
        assert.ok(Math.abs(end(i+4,1).distanceTo(end(i+5,0))-.002)<1e-5);
        for(const j of [i+6,i+9]){
          const slider=end(j,0),horn=end(j,1),distance=slider.distanceTo(horn);
          pin(j,nose.worldToLocal(horn));
          assert.ok(slider.distanceTo(end(j+2,.5))<1e-5);
          if(!lengths.has(j))lengths.set(j,distance);
          assert.ok(Math.abs(lengths.get(j)!-distance)<1e-5);
        }
      }
    }
  }
});

test("both ends of every slat cylinder stay on their clevis pins as the wing bends",()=>{
  const s=jetFlight("runway"),m=new T.Matrix4();
  for(const side of [-1,1]){
    const root=new T.Group(),fixed=model(),controls:((s:Jet)=>void)[]=[];
    const spar=wingSpar(root,fixed,side);
    leadingEdge(root,fixed,side,false,controls,spar.at,new T.Texture());
    controls.unshift(spar.assemble());
    const rams=root.getObjectByName("Slat actuators") as T.InstancedMesh;
    assert.equal(rams.count,20);
    // Locate the two cap centres of the actual steel pin in the batch.
    function pinned(name:string,point:T.Vector3){
      return root.getObjectsByProperty("name",name).some(o=>{
        const p=o.worldToLocal(point.clone());
        const a=(o as T.Mesh).geometry.getAttribute("position");
        let low=Infinity,high=-Infinity;
        for(let i=0;i<a.count;i++){
          if(Math.abs(a.getX(i)-p.x)>1e-5 || Math.abs(a.getY(i)-p.y)>1e-5)continue;
          low=Math.min(low,a.getZ(i));
          high=Math.max(high,a.getZ(i));
        }
        return low<p.z && high>p.z && Math.abs((low+high)/2-p.z)<1e-5;
      });
    }
    for(const leading of [.01,.54,1,1.65,2,1.52,1.83,.04,0]){
      s.leading=leading;
      for(const bend of [-.35,1.2]){
        s.leftWing.bend=bend;
        s.rightWing.bend=.85-bend;
        controls.forEach(pose=>pose(s));
        root.updateMatrixWorld(true);
        assert.equal(rams.visible,leading>0);
        if(!leading)continue;
        for(let i=0;i<4;i++){
          const end=(n:number,t:number)=>{
            rams.getMatrixAt(i*5+n,m);
            return new T.Vector3(t,0,0).applyMatrix4(m);
          };
          for(const [seal,inset] of [[1,.8],[3,.75]]){
            assert.ok(end(seal,.5).distanceTo(end(seal-1,1))<1e-5);
            assert.ok(end(seal,inset).distanceTo(end(seal+1,0))<1e-5);
            assert.ok(end(seal,1).distanceTo(end(seal+1,0))>.001);
          }
          rams.getMatrixAt(i*5,m);
          assert.ok(pinned("Wing box",new T.Vector3().setFromMatrixPosition(m)));
          rams.getMatrixAt(i*5+4,m);
          assert.ok(pinned("Slat skins and tracks",new T.Vector3(1,0,0).applyMatrix4(m)));
        }
      }
    }
  }
});

test("turning away from the wing reverses the drive pan and the cockpit attenuates it",()=>{
  const s=jetFlight("runway");
  s.heading=0;
  const eye={x:s.x+5,z:s.z+1.6,height:s.height+4,heading:1.1};
  for(const slat of [true,false]){
    const seat=wingSource(s,eye,"aft",slat);
    const away=wingSource(s,{...eye,heading:eye.heading+Math.PI},"aft",slat);
    assert.ok(Math.abs(seat.pan)>.1 && Math.abs(away.pan+seat.pan)<1e-6);
    assert.equal(away.level,seat.level);
    assert.ok(wingSource(s,{...eye,x:s.x-15},"pilot",slat).level<seat.level/2);
  }
});

test("both retracted main wheels seal the belly and restore full rim detail on extension",()=>{
  for(const lite of [false,true]){
    const parent=new T.Group(),well=model(),s=jetFlight("city");
    const gear=landingGear(parent,lite);
    const mat=new T.MeshBasicMaterial({side:T.DoubleSide});
    mainWells(well,lite);
    parent.add(new T.Mesh(well.finish(),mat));
    for(const side of [-1,1]){
      parent.add(new T.Mesh(shell(side),mat),new T.Mesh(shell(side,.016),mat));
    }
    gear(s);
    parent.updateMatrixWorld(true);
    const wheels=parent.children.filter(q=>q.name==="Main bogie");
    assert.equal(wheels.length,2);
    for(const wheel of wheels){
      const tire=wheel.getObjectByName("Tire") as T.Mesh;
      const side=Math.sign(wheel.position.z);
      const fromBelow=(r:number)=>{
        const ray=new T.Raycaster(new T.Vector3(1.67+r,-1,1.35*side),new T.Vector3(0,1,0));
        return ray.intersectObject(parent,true)[0]?.object.name;
      };
      assert.ok(wheel.visible);
      assert.equal(fromBelow(0),"Outboard hubcap");
      assert.equal(fromBelow(.44),"Tire");
      assert.ok(tire.geometry.drawRange.count<tire.geometry.getIndex()!.count);
    }
    s.gear=.01;
    gear(s);
    for(const wheel of wheels){
      const tire=wheel.getObjectByName("Tire") as T.Mesh;
      assert.equal(tire.geometry.drawRange.count,tire.geometry.getIndex()!.count);
    }
  }
});

test("main gear doors stay on their links and the axle scissors fold under load",()=>{
  const leg=mainLeg(new T.MeshBasicMaterial(),false),s=jetFlight("city");
  const part=(name:string)=>leg.parent.getObjectByName(name) as T.Mesh;
  leg.update(s);
  const rods=[
    ["Inner pushrod","Door bellcrank","Inner main door"],
    ["Outer pushrod","Centre main door","Outer main door"]
  ].map(([name,drive,door])=>{
    const rod=part(name),first=part(drive),last=part(door);
    // The symmetric end eyes have equal radii. Their centres are one
    // rod length apart, independent of the folding angle.
    rod.geometry.computeBoundingBox();
    const length=rod.geometry.boundingBox!.getCenter(new T.Vector3()).y*2;
    const local=[new T.Vector3(),new T.Vector3(0,length,0)];
    const start=first.worldToLocal(rod.localToWorld(local[0].clone()));
    const end=last.worldToLocal(rod.localToWorld(local[1].clone()));
    return ()=>{
      assert.ok(rod.localToWorld(local[0].clone()).distanceTo(first.localToWorld(start.clone()))<1e-6);
      assert.ok(rod.localToWorld(local[1].clone()).distanceTo(last.localToWorld(end.clone()))<1e-6);
    };
  });
  const top=part("Upper torsion link"),bottom=part("Lower torsion link");
  const knee=(link:T.Mesh)=>link.localToWorld(new T.Vector3(0,.394,0));
  for(const gear of [0,.18,.47,.74,.31,0,.85,1]){
    s.gear=gear;
    leg.update(s);
    for(const check of rods)check();
    assert.ok(knee(top).distanceTo(knee(bottom))<1e-6);
  }
  const center=part("Centre main door").matrixWorld.clone(),unloaded=knee(top);
  s.compression=.157;
  leg.update(s);
  assert.ok(part("Centre main door").matrixWorld.equals(center));
  assert.ok(knee(top).distanceTo(unloaded)>.05);
  assert.ok(knee(top).distanceTo(knee(bottom))<1e-6);
  for(const check of rods)check();
});

test("the stowed gear closes both leg channels and wheel rotation reuses the posed buffer",()=>{
  for(const lite of [true,false]){
    const plane=new T.Group(),pose=landingGear(plane,lite),s=jetFlight("city");
    pose(s);
    plane.updateMatrixWorld();
    const legs=plane.children.filter(p=>p.name==="Main leg and doors") as T.Mesh[];
    assert.equal(legs.length,2);
    assert.equal(legs[0].geometry,legs[1].geometry);
    const p=legs[0].geometry.getAttribute("position") as T.BufferAttribute;
    const revision=p.version;
    const ray=new T.Raycaster();
    ray.ray.direction.set(0,1,0);
    for(const side of [-1,1]){
      for(const z of [2.125,2.49,2.81]){
        for(const x of [.756,1.265,1.798]){
          ray.ray.origin.set(x,.5,z*side);
          const hit=ray.intersectObjects(legs,false)[0];
          assert.ok(hit && hit.point.y<2.04);
        }
      }
    }
    s.groundRoll=10;
    pose(s);
    assert.equal(p.version,revision);
    s.gear=.68;
    pose(s);
    assert.ok(p.version>revision);
  }
});

test("the right wing drops with up right aileron and right flight spoilers, and vice versa",()=>{
  const s=jetFlight("city");
  for(const side of [-1,1]){
    const root=new T.Group(),controls:((s:Jet)=>void)[]=[];
    trailingEdge(root,model(),side,false,controls);
    const aileron=root.getObjectByName("Aileron")!;
    const flight=root.children.filter(o=>o.name==="Flight spoiler");
    const ground=root.children.filter(o=>o.name==="Ground spoiler");
    assert.equal(ground.length,2);
    assert.equal(flight.length,3); // Two adjoining panels share the outer hinge.
    const tip=new T.Vector3(...section(main[4],.98,0,false,side));
    for(const roll of [1,-1,.1,0]){
      s.aileron=roll;
      controls.forEach(pose=>pose(s));
      const delta=tip.clone().applyMatrix4(aileron.matrix).y-tip.y;
      if(roll)assert.ok(delta*roll*side<0);
      else assert.ok(Math.abs(delta)<1e-9);
      for(const panel of flight)assert.equal(panel.matrix.elements[1]>0,-side*roll>.16);
      for(const panel of ground)assert.ok(!panel.matrix.elements[1]);
    }
    s.spoilers=.48;
    controls.forEach(pose=>pose(s));
    assert.ok(flight.every(panel=>panel.matrix.elements[1]>0));
    assert.ok(ground.every(panel=>!panel.matrix.elements[1]));
    s.spoilers=0;
  }
});

test("all twelve 738 spoiler rods follow their pins and stay below the actual moving upper skins",()=>{
  const s=jetFlight("runway"),matrix=new T.Matrix4(),ray=new T.Raycaster();
  ray.ray.direction.set(0,-1,0);
  for(const side of [-1,1]){
    const root=new T.Group(),controls:((s:Jet)=>void)[]=[];
    trailingEdge(root,model(),side,false,controls);
    const rams=root.getObjectByName("Spoiler actuators") as T.InstancedMesh;
    const panels=root.children.filter(o=>o.name.endsWith("spoiler"));
    assert.equal(rams.count,18);
    const pins:T.Vector3[]=[];
    for(const amount of [.01,.24,.48,.67,.83,1,.6,.05,0]){
      s.spoilers=amount;
      controls.forEach(pose=>pose(s));
      root.updateMatrixWorld(true);
      assert.equal(rams.visible,amount>0);
      if(!amount)continue;
      for(let i=0;i<6;i++){
        const panel=panels[[0,1,2,3,3,4][i]];
        const local=panel.matrix.clone().invert();
        rams.getMatrixAt(i*3+2,matrix);
        const pin=new T.Vector3(1,0,0).applyMatrix4(matrix).applyMatrix4(local);
        if(!pins[i])pins.push(pin);
        assert.ok(pin.distanceTo(pins[i])<1e-5);
        // From the top of the panel look through its skin down to the pin.
        const top=new T.Vector3(pin.x,6,pin.z).applyMatrix4(panel.matrix);
        ray.ray.origin.copy(top);
        ray.ray.direction.set(0,-1,0).transformDirection(panel.matrix);
        const hit=ray.intersectObject(panel,true)[0];
        assert.ok(hit && hit.point.applyMatrix4(local).y-pin.y>.045);
        const joint=new T.Vector3(0,0,0).applyMatrix4(matrix);
        rams.getMatrixAt(i*3,matrix);
        assert.ok(joint.distanceTo(new T.Vector3(1,0,0).applyMatrix4(matrix))<1e-5);
      }
    }
  }
});
