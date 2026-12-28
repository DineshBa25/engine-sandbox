import { box } from "../bodyGeometry";
import { positions } from "./hinges";
import { axle, archRadius, line, mix, profile, radius, samples, shoulder, sideWidth, sill,
  surface, type Body, type Point } from "./surfaces";

// The rear quarter, door shut lines and wheel opening all meet this same
// contour. In particular, don't span the rear tire with a rectangular panel.
const leading=profile([.222,-.824],[.304,-.847],[.62,-.876],[.795,-.864],[.922,-.747]);
const pillar=profile([.222,.322],[.333,.31],[.752,.317],[.957,.336]);
const trailing=profile([.222,.702],[.242,.798],[.316,.86],[.503,.971],[.735,1.115],[.894,1.183],[.995,1.101]);
const belt=radius+archRadius;
const end=axle-archRadius;

export function stampDoors(fixed:Body,doors:Body[],s:number,arch:number[][]) {
  const {detail,m}=fixed;
  const outer=(x:number,y:number):Point=>[x,y,s*sideWidth(x,y)];
  const rows=[
    ...samples(.222,radius,9,y=>[end,y]).slice(0,-1),
    ...arch,
    ...samples(belt,1,29,h=>[axle,h]).slice(1)
  ];
  const bottom=samples(-end,end,142,x=>outer(x,.222));
  surface(fixed.skin,m.paint,samples(-end,end,142,x=>samples(sill(x),.222,6,y=>outer(x,y))));
  const cuts=[
    {x:-end,at:()=>-end},
    {x:-.747,at:leading},
    {x:.336,at:pillar},
    {x:1.101,at:trailing},
    {x:axle,at:(_:number,right:number)=>right}
  ];
  for(const [i,part] of [fixed,...doors,fixed].entries()) {
    const columns=[15,84,58,21][i];
    const grid=rows.map(([right,h])=>{
      const a=cuts[i], b=cuts[i+1];
      const y=(x:number)=>h<=belt ? h:mix(belt,shoulder(x),(h-belt)/(1-belt));
      const lo=a.at(y(a.x),right),hi=b.at(y(b.x),right);
      return samples(lo,hi,columns,x=>outer(x,y(x)));
    });
    surface(part.skin,m.paint,grid);
    if(part===fixed) continue;
    const inside=grid.map(row=>row.map(([x,y,z],j):Point=>{
      const v=j/columns;
      const inset=.018+.087*Math.sin(Math.PI*v)**.36;
      const back=i===2 && x>.76;
      const taper=back ? Math.max(0,(x-.76)*.43):0;
      return [x+.044*(1-2*v)-taper,y+(.56-y)*.076,s*Math.min(Math.abs(z)-inset,.77)];
    }));
    // The card has depth on every edge, including the bottom and the
    // cut-back corner above the rear wheel. The outer skin stays paintable.
    surface(part.detail,m.black,inside);
    for(const k of [0,grid.length-1]) {
      surface(part.detail,m.black,grid[k].map((p,j)=>[p,inside[k][j]]));
    }
    for(const k of [0,columns]) {
      const lip=grid.map(row=>row[k]);
      surface(part.detail,m.trim,lip.map((p,j)=>[p,inside[j][k]]));
      if(i===1 || k===columns) line(part.detail,m.seal,lip,.0031);
      const jamb=lip.map(([x,y,z]):Point=>[
        x+(k===0 ? -.026:.026),y,s*Math.min(Math.abs(z)-.069,.757)]);
      if(i===1 || k===columns) {
        line(detail,m.lining,jamb,.017);
        surface(detail,m.black,lip.map(([x,y,z],j)=>[[x,y,z-.011*s],jamb[j],[jamb[j][0],y,s*.704]]));
      }
    }
    line(part.detail,m.seal,grid[0],.003);
    doorCard(part,s,i===1);
  }

  // Fixed rocker, door sills, hinge barrels and striker loops remain in
  // the opening when the doors swing out.
  surface(detail,m.black,bottom.map(([x,y,z])=>[
    [x,y,z],[x,.259,s*.793],[x,.281,s*.784],[x,.296,s*.745],[x,.344,s*.724]
  ]));
  for(const [x,length] of [[-.202,.82],[.548,.316]]) {
    box(detail,m.satin,[x,.299,s*.755],[length,.008,.044],.004);
    box(detail,m.trim,[x,.304,s*.755],[length*.86,.003,.01]);
  }
  for(const {x,z} of positions) for(const y of [.41,.76]) {
    box(detail,m.alloy,[x,y,s*(z-.037)],[.046,.063,.078],.007);
    box(detail,m.satin,[x,y,s*z],[.024,.085,.024],.012);
  }
  for(const x of [.314,1.107]) line(detail,m.satin,
    [[x,.731,s*.779],[x-.025,.731,s*.779],[x-.025,.765,s*.779],[x,.765,s*.779]],.005);
  surface(detail,m.lining,rows.map(([right,h])=>{
    const y=h<=belt ? h : mix(belt,shoulder(1.101),(h-belt)/(1-belt));
    return [[trailing(y)+.022,y,.735*s],[right,h<=belt ? h:mix(belt,.99,(h-belt)/(1-belt)),s*.686]];
  }));
  box(detail,m.lining,[-.901,.588,s*.728],[.163,.685,.077],.032);
  // The firewall spans both footwells. Stamp it once, not once per side.
  if(s>0)box(detail,m.lining,[-.887,.513,0],[.132,.514,1.454],.02);
}

function doorCard({detail,m}:Body,s:number,front:boolean) {
  const x=front ? -.263:.659;
  const width=front ? .866:.465;
  const block=(mat:typeof m.black,dx:number,y:number,z:number,l:number,h:number,w:number,r=.006)=>
    box(detail,mat,[x+dx,y,s*z],[l,h,w],r);
  block(m.leather,0,.755,.749,width,.223,.068,.033);
  block(m.alloy,0,.857,.712,width-.034,.011,.012,.005);
  block(m.leather,.002,.68,.701,width-.023,.054,.101,.023);
  block(m.trim,-width*.22,.789,.711,.171,.051,.016,.008);
  block(m.satin,-width*.22,.793,.698,.122,.016,.021);
  block(m.trim,0,.71,.697,.156,.016,.065);
  const switches=front && s>0 ? 4:1;
  for(let i=0;i<switches;i++) {
    block(m.black,(i%2)*.051-.028,.72,.684+.026*Math.floor(i/2),.041,.011,.021,.004);
    block(m.satin,(i%2)*.051-.046,.726,.684+.026*Math.floor(i/2),.005,.003,.016,.001);
  }
  for(const y of [.682,.69]) line(detail,m.stitch,[
    [x-width*.456,y,.65*s],[x,y,.65*s],[x+width*.456,y,.65*s]],.0015);
  const center=front ? -.272:-.118;
  for(const r of [.076,.067,.046,.022]) line(detail,r>.07 ? m.alloy:m.mesh,
    samples(0,Math.PI*2,28,t=>[x+center+r*Math.cos(t),.515+r*Math.sin(t),.712*s]),.005);
  block(m.black,center,.515,.736,.165,.162,.044,.021);
  block(m.lining,.094,.436,.719,width*.48,.105,.042,.016);
  block(m.red,width*.324,.39,.696,.064,.021,.008,.004);
}
