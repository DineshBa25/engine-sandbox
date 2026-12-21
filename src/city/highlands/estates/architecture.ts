import * as T from "three";
import {dark,cream,slate,gold,type Kit} from "./lots";

function rearGallery(k:Kit){
  const {block,light,solid,wood,d,i,levels}=k;
  for(let j=1;j<levels;j++){
    const y=j*3.73,u=d+13.073;
    block(cream,u,y,0,2.197,.221,19.832);
    block(wood,u+1.086,y,0,.105,.16,19.852);
    block(dark,u+.981,y+1.189,0,.08,.092,19.744);
    block(slate,u+.981,y+.444,0,.066,.06,19.744);
    for(let t=-19;t<=19;t++)block(dark,u+.981,y+.624,t*.516,.052,1.128,.05);
    for(const s of [-1,1]){
      block(dark,u,y+1.189,s*9.8,2.1,.092,.072);
      for(let t=0;t<4;t++)block(dark,u+.5-t*.389,y+.624,s*9.8,.054,1.126,.054);
      block(wood,u+.59,y+.361,s*6.92,.452,.558,3.61);
      for(let t=-3;t<=3;t++)k.crown(t%2 ? "#45724c":"#689342",u+.59,y+.784,s*6.92+t*.477,.324,.411);
    }
  }
  for(const v of [-9.58,-5.689,5.689,9.58]){
    block(i%2 ? wood:cream,d+13.786,1.889,v,.28,3.758,.31);
    light(d+13.937,2.514,v,.067,.96,.148);
    solid(d+13.786,v,.293,.327,3.84);
  }
}

function winterGarden(k:Kit){
  const {d,b,at,levels,light,block,wood,i}=k;
  const y=levels*3.73+.173,c=i===5 ? gold:wood;
  for(const s of [-1,1]){
    block(c,d,y+.444,9.94*s,24,.147,.212);
    block(dark,d,y+.208,9.94*s,24,.337,.191);
    for(let j=-1;j<=1;j++){
      const q=d+s*8;
      block(slate,q,y+.204,j*3.64,4.33,.432,2.677);
      for(let t=-2;t<=2;t++)block("#254763",q+t*.814,y+.44,j*3.64,.769,.067,2.374);
    }
  }
  block("#477883",d,y+1.073,0,8.56,2.127,6.844);
  for(const s of [-1,1]){
    for(let j=-2;j<=2;j++){
      block(c,d+s*4.31,y+1.09,j*1.61,.087,2.18,.1);
      block(c,d+j*2.09,y+1.09,s*3.438,.121,2.18,.078);
    }
    light(d+s*4.299,y+.368,0,.066,.151,6.889);
    const start=at(d+s*4.769,y+2.148,-3.908),end=at(d+s*4.769,y+2.148,3.908);
    const peak=at(d,y+3.52,-3.908),far=at(d,y+3.52,3.908);
    b.faces("#3e6279",[start,end,peak,peak,end,far]);
    b.faces("#8fb5b8",[start,peak,at(d,y+2.148,-3.908),end,far,at(d,y+2.148,3.908)]);
    for(let j=-3;j<=3;j++)b.span(c,at(d,y+3.524,j*1.289),at(d+s*4.789,y+2.149,j*1.289),.116);
    block(c,d+4.749*s,y+2.146,0,.222,.21,7.924);
  }
  block(dark,d,y+3.52,0,.203,.178,8.073);
  for(let j=-4;j<=4;j++){
    const v=j*2.25;
    block(wood,d-12.73,y-.117,v,.097,.18,1.991);
    light(d-12.73,y-.221,v,.118,.023,1.694);
  }
  block(dark,d-12.4,y-.077,0,1.383,.197,20.39);
  if(i===1)for(const s of [-1,1]){
    // A canopy over the end bays, clear of the upper windows.
    for(let j=0;j<9;j++)block(wood,d-12.932,y-.021,s*(5.618+j*.508),2.32,.097,.283);
    for(const v of [5.735,9.67])block(wood,d-13.916,y*.5-.076,s*v,.203,y-.155,.225);
    block(wood,d-13.927,y-.163,s*7.585,.208,.146,4.59);
  }
}

function dormers(k:Kit){
  const {b,block,light,d,levels,at,i,stone,wood,roof}=k;
  const y=levels*3.73;
  for(const s of [-1,1]){
    for(const v of (i===4 ? [-4.91,4.91]:[-5.64,0,5.64])){
      const x=d+s*9.548;
      block(stone,x-s*1.67,y+1.422,v,3.39,1.266,2.938);
      block(cream,x+s*.047,y+1.563,v,.125,1.36,2.409);
      block("#365066",x+s*.124,y+1.565,v,.076,1.123,2.116);
      for(const t of [-1,0,1])block(cream,x+s*.167,y+1.559,v+t*.541,.052,1.12,.061);
      block(cream,x+s*.194,y+1.713,v,.078,.05,2.214);
      const a=at(x,y+2.042,v-1.468),e=at(x,y+2.042,v+1.468),p=at(x,y+3.189,v);
      b.faces(stone,[a,e,p]);
      for(const t of [-1,1]){
        const l=at(x+.313*s,y+2.01,v+t*1.722),r=at(x-4.808*s,y+2.01,v+t*1.722);
        const tip=at(x+.313*s,y+3.319,v),other=at(x-4.808*s,y+3.319,v);
        b.faces(roof,[l,r,tip,r,tip,other]);
        b.span(cream,l,tip,.181);
        b.span(wood,l,r,.125);
      }
      light(x+s*.211,y+2.403,v,.102,.223,.242);
    }
  }
}

export function architecture(k:Kit){
  rearGallery(k);
  if(k.i%2===1)winterGarden(k);
  else dormers(k);
  const {block,b,at,i,levels,front,solid,crown,wood,stone}=k;
  for(const s of [-1,1]){
    const v=s*7.558;
    if(i%2===0){
      for(let j=0;j<8;j++)block(cream,front-.129,j*.933+.462,s*9.642,.298,.582,.279);
    }
    for(let j=0;j<levels-1;j++){
      const a=3.73*(j+1);
      block(wood,front-.991,a,v,2.097,.237,4.447);
      for(let t=-3;t<=3;t++)
        block(i%2 ? dark:stone,front-1.976,a+.617,v+t*.557,.089,1.126,.079);
      block(dark,front-1.972,a+1.201,v,.14,.135,4.33);
      block(wood,front-1.692,a+.337,v,.422,.446,3.972);
      for(let t=-4;t<=4;t++){
        crown(t%2 ? "#689448":"#406531",front-1.708,a+.71,v+t*.437,.306,.294);
        crown(i%2 ? "#e18164":"#fad279",front-1.907,a+.879,v+t*.437,.132,.121);
      }
    }
    if(i%2===1)for(let j=0;j<4;j++){
      const q=s*(5.428+j*.16);
      block(wood,front-.21,levels*1.865,q,.408,levels*3.73,.096);
    }
    if(i===3 || i===5){
      block(cream,front-.292,2.029,2.294*s,.617,4.058,.531);
      for(let j=0;j<4;j++)block(wood,front-.706-j*.802,3.437,2.294*s,.566,.162,.293);
    }
    solid(front-2.62,s*7.375,.933,4.467,1.386);
    if(i===0 || i===4){
      // Arched soffit framing the opening between the portico posts.
      const arch=new T.TorusGeometry(3.734,.135,6,24,Math.PI/2).scale(1,.417,1).rotateY(Math.PI/2);
      if(s>0)arch.rotateY(Math.PI);
      b.add(arch,stone,at(front-4.15,2.036,0));
    }
  }
}
