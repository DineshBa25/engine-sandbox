import * as T from "three";
import {forebody,skin} from "./nose";
import {canvasMap} from "../geometry";
import {finish,mint,navy,signal,teal} from "../jet/shape";
import {beaconX,floorLevel,length,mainDoor,upperDoor,windowStation} from "./dimensions";

const doors=[[mainDoor.x,19.8,33.7,46.8,58.3],[upperDoor.x,36,54.5]];
const ink="#0b263c";

const windows=doors.map((row,deck)=>{
  const points:[number,number][]=[];
  for(let i=0;i<66;i++){
    const x=windowStation(i);
    if(x>(deck ? 59.2:57.8) || row.some(a=>Math.abs(a-x)<.91))continue;
    points.push([x,floorLevel(!!deck,x)+1.08]);
  }
  return points;
});

function markings(side:number){
  return canvasMap(3072,432,c=>{
    c.scale(3072/length,43.2);
    c.translate(0,11);
    c.scale(1,-1);
    const rect=(x:number,y:number,w:number,h:number,r:number,fill:string,stroke="",line=.02)=>{
      c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);c.fillStyle=fill;c.fill();
      if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke();}
    };
    const text=(s:string,x:number,y:number,size:number,color:string)=>{
      c.save();c.translate(x,y);c.scale(side,-1);
      c.font="bold "+size+"px sans-serif";c.textAlign="center";c.fillStyle=color;c.fillText(s,0,0);
      c.restore();
    };
    c.fillStyle="#f6fafb";c.fillRect(0,1,length,10);
    for(const [height,col] of [[4.28,mint],[4.09,teal],[3.56,navy]] as const){
      c.fillStyle=col;c.beginPath();c.moveTo(0,2);
      c.bezierCurveTo(9,height+1,19,height,30,height);
      c.bezierCurveTo(58,height-.22,54,height-.5,68,height+9);
      c.lineTo(75,14);c.lineTo(75,0);c.lineTo(0,0);c.fill();
    }
    for(let i=9;i<58;i+=3.28)rect(i,6.55,.014,8.9,0,"#48566726");
    for(const x of [60.9,64.5,70])rect(x,6.5,.031,10,0,"#0c1d3960");
    // Access panels below the stabilizer and the aft service joint.
    // Paint them on the shell so they cannot fight the tapered surface.
    const seam="#91a8bc52";
    for(const x of [69.98,71.65])rect(x,8,.022,5,0,seam);
    rect(67.65,7.38,2.46,.82,.092,"#8ba0ad0d",seam,.023);
    for(const x of [66.73,67.63,68.55])rect(x,7.67,.123,.043,.012,"#afbcca98");
    rect(70.77,8.51,.81,.47,.063,"#16223033",seam,.023);
    rect(70.77,8.62,.23,.047,.01,"#a8bbca9e");
    for(const x of [70.53,71.01])rect(x,8.39,.067,.035,.01,"#a8bbca9e");
    for(let deck=0;deck<2;deck++){
      const row=doors[deck];
      for(const [i,[x,y]] of windows[deck].entries()){
        rect(x,y,.40,.53,.18,"#9caeb9","#fff",.043);
        rect(x,y,.328,.458,.158,i%19===0 ? "#697e8a":ink);
        rect(x,y+.105,.263,.17,.08,"#466078");
      }
      for(const x of row){
        const y=floorLevel(!!deck,x);
        rect(x,y+1.02,1.24,2.07,.19,"#ffffff2b","#667782",.036);
        rect(x,y+1.02,1.14,1.97,.16,"#fafbfa","#becdd5");
        rect(x,y+1.28,.232,.286,.097,ink,"#bfc9d2",.06);
        rect(x+.27,y+.94,.32,.115,.055,"#8d9eaa");
        rect(x+.28,y+.95,.241,.044,.02,"#e4e9ee");
        rect(x,y+1.73,.23,.064,0,signal);
        rect(x,y+.48,.56,.15,.02,"#d5dee5");
        for(const h of [.4,1.61])rect(x-.63,y+h,.17,.07,0,"#70869a");
      }
    }
    if(side<0)for(const x of [15.1,49.1]){
      rect(x,3.83,3.5,1.94,.18,"#ffffff09","#768695",.04);
      rect(x+1.04,3.5,.52,.25,.04,"#96a6aa");
    }
    // One sloping radome joint below the sill, clear of all six panes.
    c.beginPath();c.moveTo(2.82,2.7);c.quadraticCurveTo(1.57,4.87,2.05,6.76);
    c.strokeStyle="#4d647681";c.lineWidth=.026;c.stroke();
    for(const x of [3.58,3.81,4.16])rect(x,5.45,.14,.09,.01,"#3d5766");
    text("A L D E R   A I R",12.32,7.095,1.00,navy);
    text("A380",5.02,6.01,.281,ink);
    text("N380PA",55.1,5.13,.49,ink);
    text("G A N N E T   B A Y",12.44,4.90,.29,teal);
    for(const [x,w] of [[16.52,.24],[16.83,.16]])rect(x,7.45,w,.59,.041,signal);
  });
}

export function fuselage(parent:T.Group,cut:(skin:T.BufferGeometry)=>T.BufferGeometry,parked:boolean){
  const emissiveMap=canvasMap(2048,256,c=>{
    c.fillStyle="#000";c.fillRect(0,0,2048,256);
    c.scale(2048/length,25.6);
    for(const [i,[x,y]] of windows.flat().entries()){
      if(i%11===3 || i%19===1)continue;
      c.fillStyle=i%3===1 ? "#ffdfaf":"#fff3df";
      c.beginPath();c.roundRect(x-.147,11-y-.205,.294,.41,.116);c.fill();
    }
  });
  const skins:T.MeshStandardMaterial[]=[];
  const boarding={value:false},beacon={value:0};
  const wipers=forebody(parent,parked);
  for(const side of [-1,1]){
    const g=cut(skin(side));
    const m=new T.MeshStandardMaterial({map:markings(side),emissiveMap,emissive:0xfff4e5,emissiveIntensity:0,roughness:.35,metalness:.08});
    m.onBeforeCompile=shader=>{
      // Skin UVs carry station and height, including on the curved nose.
      // Reveal the two vestibules only while both bridges are connected
      // and a passenger is outside. Leave the roof, keel and far skin intact.
      shader.uniforms.boarding=side>0 ? boarding:{value:false};
      shader.uniforms.roofBeacon=beacon;
      shader.fragmentShader="uniform bool boarding; uniform float roofBeacon;\n"+
        shader.fragmentShader.replace("#include <map_fragment>",`
          #include <map_fragment>
          if(boarding){
            vec2 xy=vMapUv*vec2(${length},10.0)+vec2(0.,1.);
            vec2 md=abs(xy-vec2(${mainDoor.x},${mainDoor.y+1.02}));
            vec2 ud=abs(xy-vec2(${upperDoor.x},${upperDoor.y+1.02}));
            vec2 radius=vec2(.49,.94);
            if(min(length(max(md-radius,vec2(0.))),length(max(ud-radius,vec2(0.))))<.15) discard;
          }`).replace("#include <opaque_fragment>",`
          if(roofBeacon>0.){
            vec2 d=vMapUv*vec2(${length},10.)-vec2(${beaconX},9.64);
            float wash=exp(-.35*d.x*d.x-3.2*abs(d.y));
            outgoingLight+=roofBeacon*wash*vec3(.57,.008,.002);
          }
          #include <opaque_fragment>`);
    };
    skins.push(m);
    finish(parent,g,m,"Double deck · "+(side>0 ? "Port":"Starboard"));
  }
  function lightWindows(intensity:number,open=false,flash=0){
    boarding.value=open;
    beacon.value=flash;
    for(const m of skins)m.emissiveIntensity=intensity;
  }
  return {windows:lightWindows,wipers};
}
