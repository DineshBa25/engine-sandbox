import * as T from "three";
import {dark,slate,gold,cream,tile,type Kit} from "./lots";

function boundary(k:Kit){
  const {block,solid,light,stone,wood,i,front}=k;
  for(const s of [-1,1]){
    const v=s*5.49;
    for(const a of [5.49,14.5,23.5,31]){
      const h=a===5.49 ? 2.891:1.962;
      block(a===5.49 ? stone:slate,11,h/2,s*a,.9,h,.91);
      block(dark,11,h,s*a,1.067,.131,1.083);
      block(gold,11,h-.198,s*a,.939,.063,.95);
      light(10.54,h*.606,s*a,.099,h*.51,.201);
      solid(11,s*a,.92,.934,h);
    }
    block(slate,11,.516,s*18.287,.431,1.01,25.615);
    block(cream,11,1.033,s*18.287,.536,.099,25.613);
    solid(11,s*18.287,.431,25.615,1.63);
    for(let j=0;j<55;j++){
      const z=v+s*(.669+j*.445);
      block(i%2 ? wood:dark,11,1.395,z,.149,.652,i%2 ? .36:.098);
    }
    block(dark,11,1.736,s*18.273,.181,.105,25.623);
    // The leaves fold into the parcel, leaving the driveway fully open.
    for(let j=0;j<10;j++)block(i%2 ? wood:dark,11.6+j*.409,1.203,v,.267,2.069,.091);
    for(const y of [.306,2.199])block(dark,13.47,y,v,4.497,.112,.127);
    solid(13.47,v,4.49,.14,2.29);
    k.hedge((11+front+34)/2,31*s,front+23,1.159,1.293);
    k.hedge(13.14,18.55*s,1.16,24.04,.716);
    for(let j=0;j<6;j++)k.crown(j%3 ? "#547333":"#97a849",12.359,(j%3===1 ? .804:.44),s*(7.3+4.3*j),.71,.741);
    k.cypress(14.43,7.47*s,.883);
    k.cypress(14.43,28.263*s,.694);
  }
}

function parterre(k:Kit,s:number){
  const {i,d,at,b,block,solid,arc,crown,hedge,light}=k;
  const u=(d+(s>0 ? 1:-5.1))/2,z=s*12.28;
  block("#a99577",u,.031,z,11.7,.06,10.7);
  for(const t of [-1,1]){
    hedge(u+t*4.967,z,.686,9.635,.593);
    for(const q of [-1,1]){
      hedge(u+q*3.21,z+4.448*t,3.47,.681,.58);
      crown("#365c35",u+q*4.97,1.019,z+t*4.448,.739,.782);
      for(let j=-2;j<=2;j++)
        crown(["#ef9250","#ffe7c6","#be5063"][(i+2+j)%3],u+3.2*q+j*.524,.714,z+t*4.435,.324,.367);
    }
  }
  const cool=["#5bafb0","#399890","#45889a"][i%3];
  arc(slate,u,.185,z,3.306,.357,24);
  arc(cream,u,.396,z,3.411,.13,24);
  arc(cool,u,.471,z,3.175,.049,24);
  solid(u,z,5.32,5.27,1.51);
  for(const r of [3.007,2.79])b.add(new T.TorusGeometry(r,.033,3,24).rotateX(Math.PI/2),"#aadaca",at(u,.498,z));
  if(i%2){
    block(dark,u,.706,z,1.742,.577,1.773);
    block(gold,u,.982,z,1.621,.131,1.622);
    for(const j of [-1,0,1]){
      const hoop=new T.TorusGeometry(1.619,.149,6,24).rotateY(j*1.05).rotateZ(j*.43);
      b.add(hoop,j ? "#bf8046":gold,at(u,2.421,z));
    }
    crown(cream,u,2.4,z,.497,.497);
  }else{
    for(let j=0;j<3;j++){
      const h=1.315+j*.865,r=1.538-j*.471;
      arc(cream,u,h-.411,z,.228,.904);
      b.add(new T.CylinderGeometry(r,r*.53,.329,16),tile,at(u,h,z));
      arc(cool,u,h+.171,z,r*.941,.035);
      for(let n=0;n<8;n++){
        const a=n*.785;
        block("#9bd0d5",u+r*.956*Math.cos(a),h-.257,z+r*.956*Math.sin(a),.061,.844,.061);
      }
    }
  }
  for(let j=0;j<8;j++)light(u+2.421*Math.cos(j*.7854),.502,z+2.421*Math.sin(j*.7854),.133,.017,.135,"#d9fff7");
  for(let j=0;j<5;j++)block(tile,u,.078,s*(6.18+j*.416),1.767,.064,.369);
}

function drive(k:Kit){
  const {i,front,z,stone,block,hedge,light,solid,tree,cypress}=k;
  const length=front-8;
  k.paving(8+length/2,0,length,7.273,.0415);
  k.paving(front-6,0,12,20.009,.0685);
  block(i%2 ? "#ab9b89":"#ae9278",8+length/2,.016,0,length,.032,7.273);
  const n=Math.floor(length/1.74);
  for(let j=0;j<n;j++){
    const u=8+length*(j+.5)/n;
    for(let a=-2;a<=2;a++)block(["#c4b39d","#cdbca7","#cdb9a2"][(a+2+3*j+j*j)%3],u,.035,a*1.427,length/n-.026,.013,1.411);
  }
  for(const s of [-1,1]){
    const v=s*4.844;
    block(stone,8+length/2,.038,s*3.72,length,.045,.298);
    hedge((front-3)/2,v,front-23,1.178,.832);
    for(let j=0;11+5*j<front-12;j++){
      const u=11+5*j;
      block(dark,u,.57,s*4.068,.174,1.142,.174);
      light(u,1.249,s*4.068,.203,.213,.204);
      block(dark,u,1.393,s*4.068,.226,.084,.225);
    }
    block(slate,10.729,.132,s*5.468,1.47,.26,1.513);
    solid(10.729,s*5.468,1.47,1.513,1.23);
    const rich=i===1 || (s>0 ? i%3===2:i%3===0);
    if(rich)parterre(k,s);
    else {
      const n=s<0 ? 2:3;
      for(let j=0;j<n;j++){
        const u=18+(j+.5)*(front-(s<0 ? 31:26))/n;
        if(j%2 && i!==3)cypress(u,s*9.219,1.16);
        else tree(u,s*10.911,i===1 ? .863:1.05,(j+i)%3===1);
      }
    }
    for(let j=0;j<6;j++){
      const u=19+j*(front+.4)/6;
      tree(u,s*(24.89+1.257*Math.sin(u+z)),1.11+.309*Math.sin(j*1.478+i),j%3===i%3);
      for(let t=-1;t<=1;t++)k.crown(t ? "#436535":"#708447",u+1.131*t,.527,s*(24.219-.437*t),.915,.778);
    }
  }
  block("#ad9987",front-6,.039,0,12,.044,20.009);
  for(let j=-9;j<=9;j++)block(tile,front-6,.062,j*1.02,11.78,.013,.996);
  for(let j=0;j<3;j++)block(stone,front-1.427-j*.313,.131-j*.025,0,2.98+j*.626,.228-j*.05,6.5+j*.428);
}

export function forecourt(k:Kit){
  boundary(k);
  drive(k);
}
