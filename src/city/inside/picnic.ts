import * as T from "three";
import {unitsPerMetre as scale} from "../../components/powertrain/layout";
import type {Seat} from "../cafe/plan";
import {model} from "../harbor/model";
import {orchardBasket} from "../retail/orchardBasket";
import {grapes} from "../retail/grapes";
import {basketLight} from "../retail/basketLight";
import {paperBag,type Purchase} from "./shopping";

const flesh:Record<string,string>={
  tomato:"#ff6945",
  apple:"#ffe8ae",pear:"#efebba",peach:"#ffbd60",plum:"#db8343",melon:"#dfef93",apricot:"#ffad44",
  lemon:"#f4e25e",lime:"#c5e675",orange:"#ff9a24",grapefruit:"#fa7161",mandarin:"#ffaf33",pomelo:"#f5d994",
};

// Press the shoulders in at the stalk and taper the blossom end. Apply
// the same outline to the cut surface and the outside of the peel.
function appleHalf(m:ReturnType<typeof model>,skin:string){
  function shape(g:T.BufferGeometry){
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const r=1+.12*y/.06;
      const dip=Math.exp(-3600*(x*x+z*z));
      p.setXYZ(i,x*r,y*(.93-(y>0 ? .21:.12)*dip),z*r);
    }
    g.computeVertexNormals();
    return g;
  }
  m.addOwned(shape(new T.SphereGeometry(.061,24,22,Math.PI,Math.PI)),skin,[0,0,0]);
  m.addOwned(shape(new T.CircleGeometry(.061,44)),skin,[0,0,0]);
  m.addOwned(shape(new T.CircleGeometry(.0585,44)),"#ffe4ad",[0,0,.00045]);
  m.addOwned(shape(new T.CircleGeometry(.055,44)),"#fff3d0",[0,0,.00081]);
  m.span("#684027",[0,.039,-.003],[.006,.068,-.004],.0047);
  m.span("#eedaac",[0,-.043,.001],[0,.041,.001],.0025);
  for(const s of [-1,1]){
    m.addOwned(new T.CircleGeometry(.009,16).scale(1,1.59,1).rotateZ(-s*.32),
      "#f2d7a3",[s*.007,0,.0025]);
    m.addOwned(new T.CircleGeometry(.006,16).scale(1,1.65,1).rotateZ(-s*.32),
      "#b6824d",[s*.008,0,.0029]);
    m.addOwned(new T.SphereGeometry(.0034,10,6).scale(1,1.93,.66).rotateZ(-s*.28),
      "#572e19",[s*.008,-.0008,.0034]);
  }
}

// A cut face with rind and segments or pips. Build one piece for the
// current snack and release it when the motion finishes or is interrupted.
function slice({item,market,picked}:Purchase){
  const crop=item[3];
  if(crop==="grapes"){
    const piece=new T.Mesh(grapes(),new T.MeshLambertMaterial({vertexColors:true,color:picked?.tint??"#ffffff"}));
    piece.scale.setScalar(scale*(picked?.size??1));
    piece.name="Alder Ridge / table grapes";
    return piece;
  }
  const m=model(),pulp=flesh[crop];
  const skin=picked ? "#"+new T.Color(item[2]).multiply(new T.Color(picked.tint)).getHexString():item[2];
  if(crop==="apple")appleHalf(m,skin);
  else{
    m.addOwned(new T.SphereGeometry(.056,28,16,Math.PI,Math.PI),skin,[0,0,0]);
    m.addOwned(new T.CircleGeometry(.056,28),"#fff0bf",[0,0,0]);
  }
  if(market==="Lemon Grove"){
    for(let i=0;i<10;i++){
      const arc=Math.PI/5;
      m.addOwned(new T.RingGeometry(.006,.05,5,1,i*arc+.016,arc-.032),pulp,[0,0,.00065]);
    }
  }else if(crop!=="apple"){
    m.addOwned(new T.CircleGeometry(.052,28),pulp,[0,0,.00065]);
    if(crop==="tomato"){
      for(let i=0;i<5;i++){
        const a=i*Math.PI*2/5;
        m.addOwned(new T.RingGeometry(.014,.044,9,1,a+.13,1),"#c83221",[0,0,.00094]);
        for(let j=0;j<4;j++){
          const u=a+.26+.24*j;
          m.addOwned(new T.CircleGeometry(.0021,7),"#ffca74",[.031*Math.cos(u),.031*Math.sin(u),.00117]);
        }
      }
    }else if(crop==="pear"){
      for(const d of [-1,1]){
        const seed=new T.SphereGeometry(.003,9,6).scale(1,1.84,.5).rotateZ(.39*d);
        m.addOwned(seed,"#63391a",[d*.007,-.003,.001]);
      }
    }else{
      m.addOwned(new T.SphereGeometry(.014,14,9).scale(1,1.36,.45),"#ab6330",[0,0,0]);
    }
  }
  const piece=new T.Mesh(m.finish(),new T.MeshLambertMaterial({vertexColors:true}));
  piece.name="Market slice";
  piece.scale.setScalar(scale*(picked?.size??(crop==="melon" || crop==="pomelo" ? 1.23:1)));
  piece.scale.y*=crop==="pear" ? 1.24:.94;
  return piece;
}

export function picnic(camera:T.PerspectiveCamera,purchases:Purchase[]){
  let goods:ReturnType<typeof paperBag>|undefined;
  let basket:ReturnType<typeof orchardBasket>|undefined;
  const lighting=basketLight(camera);
  let atTable:Seat|undefined;
  let pickedAt=-Infinity;
  function collect(item:Purchase,now:number){
    purchases.push(item);
    if(item.picked)pickedAt=now;
  }
  let eating:{started:number;piece:ReturnType<typeof slice>}|undefined;
  function finish(){
    if(!eating)return;
    const {piece}=eating;
    piece.removeFromParent();
    piece.geometry.dispose();
    piece.material.dispose();
    eating=undefined;
  }
  function hide(){
    if(goods)goods.bag.visible=false;
    if(basket)basket.crate.visible=false;
    if(eating)eating.piece.visible=false;
  }
  function offer(seat:Seat,now:number){
    if(!seat.picnic || eating || !purchases.length)return;
    const sale=purchases[0],crop=sale.item[3];
    return {...seat.stool,name:seat.name,line:sale.market+" · "+sale.item[0],action:"Eat "+crop,reply:"",
      use(){
        if(eating || purchases[0]!==sale)return "";
        purchases.shift();
        eating={started:now,piece:slice(sale)};
        if(sale.picked)lighting.illuminate(eating.piece.material);
        camera.add(eating.piece);
        return "Fresh "+crop+" from "+sale.market+".";
      }};
  }
  function show(now:number,bob:number,seat?:Seat,dusk=0,lit=true){
    const seated=!!seat;
    if(atTable!==seat || purchases.length && !purchases[0].picked)atTable=undefined;
    if(!purchases.length && !eating && !atTable)return;
    lighting.update(dusk);
    if(purchases[0]?.picked && seat?.basket)atTable=seat;
    if(!basket && purchases[0]?.picked){
      basket=orchardBasket();
      basket.crate.scale.setScalar(scale);
      lighting.illuminate(basket.crate.material);
      lighting.illuminate(basket.apples.material);
      lighting.illuminate(basket.tomatoes.material);
      camera.add(basket.crate);
    }
    // Keep the basket on the boards even while the last slice is lifted.
    if(basket && atTable){
      basket.crate.visible=true;
      basket.fill(purchases,lit,1);
      basket.place(camera,atTable.basket);
    }
    if(eating){
      const t=(now-eating.started)/1.84;
      if(t<1 && seated){
        const {piece}=eating;
        piece.visible=true;
        // Lift the slice above the bag, turn the cut side towards the
        // eye, then bring it below the camera to the walker's mouth.
        const lift=T.MathUtils.smoothstep(t,0,.38);
        const bite=T.MathUtils.smoothstep(t,.58,1);
        const x=Math.min(.24,camera.aspect*.19)*(1-.6*lift)*(1-bite);
        piece.position.set(x,-.34+.23*lift-.108*bite,-.5+.064*lift+.38*bite).multiplyScalar(scale);
        piece.rotation.set(-.83+.51*lift,-.58+.6*lift+.27*bite,.32-.49*lift);
        return;
      }
      finish();
    }
    if(!purchases.length || atTable)return;
    const sway=seated ? 0:Math.sin(bob*.5);
    const reach=seated ? .51:.6,half=reach*Math.tan(camera.fov*Math.PI/360);
    if(purchases[0].picked && basket){
      const {crate}=basket;
      crate.visible=true;
      // Let the apple clear its branch before it settles into the basket.
      basket.fill(purchases,lit,T.MathUtils.smoothstep(now-pickedAt,.47,.74));
      basket.place(camera);
      crate.position.set(Math.min(.31,.5*half*camera.aspect)+.011*sway,
        -(seated ? .72:.88)*half-.023+.009*sway,-reach).multiplyScalar(scale);
      crate.rotation.set(.08,-.21,.035+.026*sway);
      return;
    }
    goods??=paperBag(camera);
    const {bag}=goods;
    bag.visible=true;
    goods.display(purchases[0].item,lit);
    bag.scale.setScalar(scale);
    bag.position.set(Math.min(.33,.52*half*camera.aspect)+.011*sway,
      -(seated ? .72:.85)*half-.081+.009*sway,-reach).multiplyScalar(scale);
    bag.rotation.set(.13,-.23,.049+.026*sway);
  }
  function dispose(){
    finish();
    basket?.dispose();
    basket=undefined;
    if(!goods)return;
    goods.bag.removeFromParent();
    const materials=new Set<T.Material>();
    goods.bag.traverse(node=>{
      if(!(node instanceof T.Mesh))return;
      if(node instanceof T.InstancedMesh)node.dispose();
      node.geometry.dispose();
      materials.add(node.material);
    });
    materials.forEach(m=>m.dispose());
    goods=undefined;
  }
  return {show,offer,collect,hide,finish,dispose};
}
