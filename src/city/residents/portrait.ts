import type { Characters } from "./geometry";

const ink="#171c24",ivory="#fff3d9";
const styles=["#261e1c","#694129","#261f28","#995932","#d59d50","#c8c1af"];

export function portraits({head,ball,box,part,limb}:Characters) {
  function hair(id:number,y:number,shade:string,cap:string,uniform:boolean) {
    const style=id%7;
    const hat=uniform || style===0;
    part(ball,shade,-.042,y+.043,0,.189,.227,.232);
    part(ball,shade,.002,y+.107,0,.256,.147,.256);
    if(hat) {
      const cloth=uniform ? "#15342c":cap;
      part(ball,cloth,-.001,y+.125,0,.281,.144,.279);
      part(ball,cloth,.13,y+.091,0,.201,.024,.225,-.066);
      part(ball,cloth,0,y+.193,0,.029,.014,.029);
      part(box,ivory,.128,y+.129,0,.012,.036,.047);
    } else if(style===1 || style===4) {
      part(ball,shade,-.118,y-.029,0,.126,.277,.192);
      if(style===1) part(ball,shade,-.161,y-.119,0,.105,.269,.088,-.43);
      else part(ball,shade,-.119,y+.129,0,.137,.127,.144);
      part(ball,shade,.052,y+.099,.074,.149,.076,.117,.53);
    } else if(style===2) {
      for(let i=0;i<8;i++) {
        const a=i*Math.PI/4;
        part(ball,shade,.092*Math.cos(a),y+.101+.028*Math.cos(3*a),.091*Math.sin(a),.123,.135,.119);
      }
    } else if(style===3) {
      for(const s of [-1,1]) part(ball,shade,-.03,y-.034,s*.107,.164,.347,.083,-.13);
      part(ball,shade,.095,y+.081,0,.096,.056,.187);
    } else {
      part(ball,shade,.069,y+.135,0,.157,.108,.196,.23);
      if(style===5) {
        part(ball,shade,.052,y-.113,0,.156,.115,.167);
        for(const s of [-1,1]) limb(shade,.087,y-.098,s*.063,-.008,y-.032,s*.099,.046);
      }
    }
  }
  return function portrait(id:number,t:number,y:number,skin:string,coat:string,close:boolean,
      speaking=false,barista=false,helmet=false) {
    const shade=styles[Math.floor(id/5)%styles.length];
    part(head,skin,0,y,0,1,1,1);
    if(!close) {
      part(ball,barista ? "#15342c":shade,-.012,y+.078,0,.271,.194,.257);
      return;
    }
    if(helmet) part(ball,shade,-.043,y+.03,0,.195,.208,.221);
    else hair(id,y,shade,coat,barista);
    const blink=Math.sin(t*1.7+id)>.997;
    const glasses=id%8===2 || id%8===7;
    const smile=speaking ? .5+.5*Math.sin(t*15):0;
    for(const s of [-1,1]) {
      part(ball,skin,.004,y-.021,.105*s,.05,.071,.032);
      if(id%4===1) part(ball,"#e1ad4e",.009,y-.057,.113*s,.015,.027,.014);
      if(glasses) {
        part(ball,ink,.122,y+.006,.055*s,.044,.067,.102);
        part(ball,"#314155",.129,y+.009,.055*s,.042,.057,.091);
        limb(ink,.115,y+.021,.098*s,-.012,y+.012,.114*s,.01);
      } else {
        part(ball,ivory,.11,y+.008,.048*s,.024,blink ? .002:.025,.045);
        part(ball,ink,.118,y+.008,.048*s,.017,blink ? .004:.026,.024);
        if(!blink) part(ball,"#effaff",.126,y+.014,.046*s,.005,.006,.006);
      }
      limb(shade,.127,y+.046+.007*smile,.023*s,.099,y+.041,.075*s,.012);
      limb("#713729",.117,y-.078,.012*s,.113,y-.072-.003*smile,.032*s,.008);
    }
    if(glasses) limb(ink,.131,y+.016,-.02,.131,y+.016,.02,.008);
    part(ball,skin,.127,y-.026,0,.048,.056,.038,-.15);
    part(ball,"#632e26",.12,y-.079,0,.022,.01+smile*.024,.055);
    if(smile>.37) part(ball,ivory,.132,y-.075,0,.003,.007,.038);
  };
}
