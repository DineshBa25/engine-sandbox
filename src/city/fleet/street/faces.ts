import {circle,type M,type P} from "../panels";
import {mix,offset,ribbon,sample,type Shell} from "./coachwork";

// Sections across a bumper: constant centre, wrapped corners joining the wings.
function bumper(s:Shell,sign:number,rows:number[][],material:M) {
  const x=sign<0 ? s.start:s.end;
  const w=s.width(x);
  const t=sign<0 ? 1:-1;
  const at=(z:number,h:number,d:number):P=>[x+t*(d+Math.max(0,z-w+.05)**2*4),h,z];
  s.skin.surface(material,[0,.24,.52,w-.07,w+.022,w+.082].map(z=>rows.map(([h,d])=>at(z,h,d))));
}
function license(s:Shell,x:number,h:number) {
  const sign=Math.sign(x);
  s.solo.box(s.m.black,x,h,0,.023,.169,.358);
  s.solo.box(s.m.ivory,x+sign*.013,h,0,.01,.147,.316);
  for(let i=-3;i<=3;i++) s.solo.box(s.m.lens,x+sign*.02,h,.037*i,.005,.063,.018);
}
function disc(s:Shell,m:M,x:number,y:number,z:number,r:number,depth:number,n=18) {
  const edge=(a:number)=>circle(n,(c,b)=>[a,y+c*r,z+b*r]);
  (z===0 ? s.solo:s.skin).solid(m,[edge(x),edge(x+depth)]);
}

export function avant(s:Shell) {
  const {skin,solo,start:a,end:b,m,top,waist,width}=s;
  bumper(s,-1,[[.14,.069],[.19,0],[.395,.018],[.57,.01],[.689,.034]],m.paint);
  // Octagonal single-frame surround, hexagonal grille, paired corner intakes.
  const shape=(k:number,x:number):P[]=>[[0,.681],[.438,.681],[.546,.56],[.461,.233],[0,.233]]
    .map(([z,y])=>[x,.458+k*(y-.458),k*z]);
  skin.surface(m.steel,[shape(1.053,a-.009),shape(1,a-.021)]);
  skin.face(m.dark,shape(1,a-.02));
  for(let i=0;i<8;i++) for(let j=0;j<8;j++) {
    const h=.257+i*.052,z=.038+j*.061+(i%2)*.028;
    if(z>.428) continue;
    const v=(r:number)=>circle(6,(c,d)=>[a-.023,h+c*r,z+d*r]);
    skin.surface(m.pad,[v(.031),v(.026)],true);
  }
  for(const z of [.026,.078]) skin.surface(m.chrome,[.035,.028].map(r=>
    circle(18,(c,t)=>[a-.032,.545+c*r,z+t*r])),true);
  for(const z of [.023,.069]) skin.surface(m.chrome,[.031,.024].map(r=>
    circle(16,(c,t)=>[b+.027,.751+c*r,z+t*r])),true);
  skin.face(m.dark,[[a-.018,.49,.575],[a-.008,.524,.752],[a+.041,.217,.848],[a-.014,.217,.511]]);
  for(let i=0;i<3;i++) skin.rod(m.pad,[a-.025,.267+.071*i,.573],[a-.002,.267+.071*i,.793],.01);
  const optics=(t:number,h:number):P=>[a-.026+.06*t*t+.247*t**6,.552+t*.074+h*(1-.28*t),.474+.475*t];
  skin.surface(m.lens,sample(8,t=>optics(t,0)).map((p,i)=>[p,optics(i/8,.144)]));
  skin.surface(m.led,[.093,.12].map(h=>sample(8,t=>offset(optics(t,h),-.007,0,0))));
  for(let j=0;j<6;j++) {
    const t=.144+j*.109;
    skin.surface(m.led,[t,t+.048].map(u=>[offset(optics(u,.042),-.008,0,0),offset(optics(u-.036,.09),-.008,0,0)]));
  }
  skin.surface(m.signal,[.82,.93,1].map(t=>[.014,.054].map(h=>offset(optics(t,h),-.009,0,.005))));
  const bonnet=s.points.filter(x=>x>=-2.4 && x<=s.from);
  skin.surface(m.black,[.603,.611].map(u=>bonnet.map(x=>offset(top(x,u),0,.004,0))));
  bumper(s,-1,[[.133,.027],[.143,-.023],[.173,-.022],[.185,.018]],m.black);
  // Rear light blades bend onto the quarter panel and taper into the hatch.
  bumper(s,1,[[.187,.025],[.347,.008],[.44,0],[.755,.032]],m.paint);
  const lamp=(u:number,h:number):P=>[b+.018-.042*u**4-.242*u**9,.669+.127*u+h*(.6+.4*u),.362+.584*u];
  for(const [h,k,mat,d] of [[0,.134,m.red,0],[.088,.117,m.brake,.009],[.03,.049,m.signal,.01]] as const)
    skin.surface(mat,[h,k].map(y=>sample(12,u=>offset(lamp(u,y),d,0,0))));
  for(let i=0;i<5;i++) skin.box(m.brake,b+.018,.738+i*.006,.409+.045*i,.01,.046,.019);
  solo.box(m.steel,b+.012,.688,0,.018,.014,.738);
  solo.box(m.black,b+.012,.653,0,.026,.026,.346);
  solo.box(m.brake,2.249,1.371,0,.024,.018,.589);
  solo.rod(m.black,[2.419,1.055,0],[2.394,1.087,.467],.012);
  skin.box(m.red,b+.014,.378,.604,.024,.032,.204);
  license(s,b+.021,.53);
  solo.box(m.black,b+.007,.233,0,.027,.168,1.469);
  for(const z of [.147,.284,.421]) skin.box(m.dark,b+.041,.211,z,.069,.098,.014);
  for(const r of [.079,.062]) skin.face(r>.07 ? m.alloy:m.dark,
    circle(18,(u,v)=>[b+.11-r,.237+r*u,.584+r*1.64*v]));
  skin.rod(m.alloy,[.014,1.476,.632],[1.809,1.451,.632],.017);
  for(const x of [.042,1.783]) skin.box(m.black,x,1.427,.632,.121,.081,.047);
  solo.box(m.black,2.153,1.372,0,.208,.039,1.491);
  ribbon(s,m.steel,sample(18,t=>{
    const x=mix(-1.08,1.522,t);
    return [x,waist(x)-.092,width(x)+.003];
  }),.008);
}

export function camaro(s:Shell) {
  const {skin,solo,m,start:a,end:b,top}=s;
  bumper(s,-1,[[.156,.065],[.259,.011],[.49,.003],[.68,.047]],m.paint);
  bumper(s,-1,[[.317,.013],[.341,-.029],[.399,-.028],[.431,.012]],m.chrome);
  solo.box(m.dark,a-.011,.555,0,.024,.274,1.608);
  for(let i=0;i<8;i++) solo.box(m.steel,a-.024,.445+i*.031,0,.008,.006,1.128);
  for(let i=0;i<10;i++) skin.box(m.steel,a-.025,.549,i*.059+.029,.007,.212,.005);
  disc(s,m.alloy,a-.023,.554,.679,.126,-.013);
  disc(s,m.lens,a-.036,.554,.679,.109,-.006);
  disc(s,m.led,a-.042,.554,.679,.094,-.008,24);
  disc(s,m.chrome,a-.012,.246,.537,.062,-.009);
  disc(s,m.signal,a-.021,.246,.537,.047,-.01);
  solo.box(m.alloy,a-.05,.552,0,.012,.047,.146);
  solo.box(m.lens,a-.058,.552,0,.006,.029,.124);
  for(const [x0,x1] of [[a+.049,s.from-.033],[s.to+.038,b-.044]]) {
    for(const [u,v] of [[.038,.339],[.362,.375]]) {
      skin.surface(m.ivory,sample(20,t=>[mix(x0,x1,t),0,0]).map(([x])=>
        [u,v].map(k=>offset(top(x,k),0,.007,0))));
    }
  }
  bumper(s,1,[[.195,.04],[.282,.002],[.493,.022],[.691,0]],m.paint);
  bumper(s,1,[[.299,.041],[.346,-.012],[.431,-.012],[.475,.022]],m.chrome);
  skin.box(m.chrome,b+.006,.625,.521,.038,.146,.47);
  skin.box(m.black,b+.028,.625,.521,.013,.128,.452);
  for(let i=0;i<3;i++) {
    skin.box(m.brake,b+.042,.627,.378+.143*i,.016,.108,.13);
    if(i===2) skin.box(m.signal,b+.053,.62,.677,.007,.029,.078);
  }
  disc(s,m.chrome,b+.009,.637,0,.071,.016);
  disc(s,m.black,b+.026,.637,0,.054,.008);
  disc(s,m.alloy,b-.081,.166,.662,.056,.11);
  disc(s,m.dark,b+.031,.166,.662,.044,.004);
  license(s,b+.016,.241);
  const spoiler=(x:number,h:number):P[]=>[[x,h,0],[x,h-.014,.679],[x-.026,h-.041,.881]];
  skin.surface(m.paint,[spoiler(2.087,.898),spoiler(2.284,.978),spoiler(2.309,.954),spoiler(2.274,.84)]);
  for(let i=0;i<3;i++) {
    const x=.702+i*.047;
    skin.rod(m.chrome,[x,.381,.929],[x-.052,.644,.92],.012);
    skin.rod(m.dark,[x+.016,.385,.929],[x-.036,.645,.92],.009);
  }
}

export function ioniq(s:Shell) {
  const {skin,solo,m,start:a,end:b}=s;
  for(const sign of [-1,1]) {
    const x=sign<0 ? a:b,h=sign<0 ? .619:.85;
    bumper(s,sign,[[.17,.053],[.236,0],[.45,.012],[h,.03]],m.steel);
    const xy=(t:number,y:number,d=0):P=>[x+sign*(d-.054*t**14),y,.861*t];
    skin.surface(m.black,[h-.114,h+.112].map(y=>sample(16,t=>xy(t,y,.015))));
    skin.surface(m.black,[.015,-.089].map(d=>[xy(1,h-.114,d),xy(1,h+.112,d)]));
    const lens=(u:number,y:number,w:number,d:number,mat:M)=>
      skin.surface(mat,[u,u+w].map(t=>[xy(t,y,.027),xy(t,y+d,.027)]));
    if(sign<0) {
      for(const o of [.496,.705]) {
        lens(o,h-.063,.169,.024,m.led);
        lens(o,h+.048,.169,.021,m.led);
        for(const t of [o,o+.154]) lens(t,h-.061,.015,.116,m.led);
      }
      lens(.886,h-.057,.028,.123,m.signal);
      solo.box(m.dark,a-.012,.318,0,.01,.118,1.381);
      skin.box(m.steel,a-.022,.318,.341,.009,.085,.618);
      skin.box(m.dark,a-.031,.318,.341,.01,.009,.622);
      skin.box(m.dark,a-.031,.346,.341,.01,.009,.622);
      skin.box(m.dark,a-.031,.29,.341,.01,.009,.622);
      bumper(s,sign,[[.17,.008],[.177,-.014],[.208,-.014],[.233,.021]],m.pad);
    } else {
      for(let i=0;i<22;i++) for(let j=0;j<3;j++)
        lens(.014+.043*i,h-.062+.046*j,.037,.038,i<10 ? m.red:i>18 && !j ? m.signal:m.brake);
      license(s,b+.013,.533);
      solo.box(m.black,b+.012,.293,0,.025,.129,1.467);
    }
    for(let i=0;i<7;i++) {
      const t=.65+i*.034;
      skin.face(m.pad,[xy(t,.503,.009),xy(t+.011,.503,.009),xy(t+.066,.349,.009),xy(t+.053,.349,.009)]);
    }
  }
  const crease=(a:number,b:number,start:number,end:number)=>sample(18,t=>{
    const x=mix(a,b,t),y=mix(start,end,t);
    return offset(s.panel(x,(y-s.spec.floor)/(s.waist(x)-.024-s.spec.floor)),0,0,.011);
  });
  ribbon(s,m.steel,crease(-.977,.548,.921,.371),.012);
  ribbon(s,m.steel,crease(.548,1.058,.371,.821),.012);
  for(let j=0;j<7;j++) {
    const y=.209+j*.017;
    ribbon(s,m.black,crease(-.976,1.038,y,y),.006);
  }
  skin.surface(m.steel,[[s.window(1.326,.02),s.window(1.54,.01)],[s.window(1.57,1),s.window(1.73,.996)]]
    .map(row=>row.map(p=>offset(p,0,0,.018))));
  solo.box(m.black,1.853,1.477,0,.365,.054,1.615);
  skin.rod(m.black,[1.701,1.451,.765],[1.897,1.292,.815],.036);
  solo.box(m.brake,2.039,1.477,0,.013,.023,.655);
}
