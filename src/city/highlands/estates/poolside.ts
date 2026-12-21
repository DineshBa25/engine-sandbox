import * as T from "three";
import {slate,tile,cream,dark,duramen,type Kit} from "./lots";

function poolCourt(k:Kit){
  const {block,b,at,solid,light,arc,i,d}=k;
  const blue=["#33848c","#247e87","#3b88a5"][i%3];
  // A raised plinth supports the lake-facing courts where the natural
  // bank falls away. The water stays inside the coping on all four sides.
  block(slate,d+17.734,-.728,0,11.984,1.533,23.13);
  block(tile,d+17.77,.051,0,11.938,.067,23.047);
  block(blue,d+18,.101,0,8.39,.044,14.117);
  for(let j=-6;j<=6;j++)block(j%2 ? "#51999c":"#579c9f",d+18,.127,j*1.07,8.39,.017,.049);
  for(const s of [-1,1]){
    block(cream,d+18+4.32*s,.119,0,.347,.133,14.912);
    block(cream,d+18,.119,7.274*s,8.344,.133,.438);
    for(let j=0;j<4;j++){
      const u=d+14.89+j*2.09;
      light(u,.132,s*6.724,.263,.033,.118,"#8ffbff");
      light(u,.132,6.531*s,.121,.026,.301,"#66cdfa");
      const z=8.789*s;
      block(duramen,u,.276,z,.804,.236,2.097);
      block(cream,u,.422,z-.203*s,.773,.134,1.512);
      b.add(new T.BoxGeometry(.768,.151,.766).rotateX(-.573*s),i%2 ? "#bd6643":"#345968",at(u,.599,z+.727*s));
      solid(u,z,.829,2.12,1.02);
    }
    for(const t of [-1,1]){
      const u=d+18+t*2.07,z=10.469*s;
      arc(dark,u,1.361,z,.047,2.63,8);
      solid(u,z,.152,.152,2.428);
      const colors=[cream,i%3===0 ? "#c8482a":i%3===1 ? "#156b72":"#365884"];
      for(let j=0;j<10;j++){
        const a=(j-.5)*Math.PI/5;
        const p=(angle:number):[number,number,number]=>at(u+1.783*Math.cos(angle),2.154,z+1.783*Math.sin(angle));
        b.faces(colors[j%2],[at(u,2.798,z),p(a),p(a+Math.PI/5)]);
      }
    }
  }
  solid(d+18,0,8.442,14.213,.751);
  for(let j=-4;j<=4;j++)block(dark,d+23.48,.591,j*2.776,.074,1.18,.084);
  block(slate,d+23.48,1.167,0,.078,.083,23.055);
  solid(d+23.48,0,.079,23.057,1.201);
}

function summerHouse(k:Kit){
  const {block,light,solid,wood,d,crown,tree,cypress,i}=k;
  const s=i%2===0 ? -1:1;
  const u=d+16.791,v=19.718*s;
  block(slate,u,-.317,v,10.713,.813,9.872);
  block(duramen,u,.134,v,10.629,.135,9.74);
  for(let j=0;j<17;j++){
    const z=v+(j-8)*.61*s;
    block(wood,u,3.637,z,11.387,.179,.18);
    if(j%4===0)light(u,3.537,z,9.711,.038,.05);
  }
  for(const a of [-1,1]){
    block(dark,u+4.946*a,3.436,v,.273,.29,10.191);
    block(dark,u,3.436,v+a*4.491,10.227,.29,.25);
    for(const t of [-1,1]){
      const x=u+4.946*a,z=v+t*4.491;
      block(wood,x,1.72,z,.264,3.433,.264);
      block(cream,x,.507,z,.442,1.018,.442);
      solid(x,z,.449,.449,3.624);
    }
    block(cream,u,.459,v+a*1.833,4.423,.503,1.184);
    block(cream,u,.868,v+a*2.313,4.423,.581,.252);
    for(let j=-2;j<3;j++){
      block(slate,u+.868*j,.769,v+a*1.737,.831,.146,.824);
      if(j%2)block(i%2 ? "#f27943":"#518975",u+.869*j,.951,v+a*1.97,.548,.392,.157);
    }
    solid(u,v+a*1.833,4.428,1.192,1.22);
    for(let j=0;j<5;j++){
      const x=d+1.26+j*4.321,z=a*27.743;
      if(j%2)cypress(x,z,1.22);
      else tree(x,z,1.104,j===2);
    }
  }
  block(wood,u,.539,v,3.258,.293,1.112);
  block(tile,u,.693,v,3.32,.123,1.179);
  solid(u,v,3.321,1.184,.745);
  for(let j=-1;j<=1;j++)crown("#689453",u+j*.477,.877,v,.242,.287);
  for(let j=0;j<5;j++)cypress(d+16.192,-s*(15.233+j*1.973),.953);
}

export function poolside(k:Kit){
  poolCourt(k);
  summerHouse(k);
}
