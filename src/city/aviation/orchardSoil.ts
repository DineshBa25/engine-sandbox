import {applePitch,driveOrchard,driveRows,gateRows} from "./farmGround";

// The road cuts across the western block. Use each actual first trunk
// for the rounded end of the bed, including the two shortest rows.
const heads=Array.from({length:driveRows.rows},(_,i)=>{
  const x=driveRows.x+i*applePitch;
  const [left,right]=driveOrchard.map(block=>
    (block.find(tree=>Math.abs(tree.x)===x)!.z-driveRows.z).toFixed(2));
  return `vec2(${left},${right})`;
});
const reach=(block:typeof driveRows)=>
  `vec2(${((block.rows-1)*applePitch).toFixed(2)},${((block.count-1)*block.step).toFixed(2)})`;

// Both the walking and airborne views see the same ground triangles.
// Use the existing grain mip chain along the grass and across the cut
// wood. Derivatives come from the continuous world position, even at
// a row boundary and on either side of the drive.
export const orchardSoil=`
  if(abs(yardPoint.x)<60. && abs(yardPoint.y+35.)<63.){
    bool inbound=yardPoint.y < -35.;
    vec2 p=inbound ? vec2(abs(yardPoint.x),yardPoint.y)-vec2(${driveRows.x},${driveRows.z}):
      yardPoint-vec2(${gateRows.x}.,${gateRows.z}.);
    vec2 span=inbound ? ${reach(driveRows)}:${reach(gateRows)};
    vec2 edge=abs(p-span*.5)-span*.5;
    if(max(edge.x,edge.y)<2.6){
      float across=mod(p.x+${applePitch/2},${applePitch})-${applePitch/2};
      float start=0.;
      if(inbound){
        const vec2 ends[${heads.length}]=vec2[${heads.length}](${heads.join(",")});
        vec2 head=ends[int(clamp(floor(p.x/${applePitch}+.5),0.,${heads.length-1}.))];
        start=yardPoint.x<0. ? head.x:head.y;
      }
      float end=max(start-p.y,p.y-span.y);
      float fuzz=.29*chips.a+.25*gravel.b+.198*flecks.g;
      float radial=length(vec2(across,max(0.,end)));
      float root=radial+fuzz+.052*sin(2.64*p.y+.45*p.x);
      float width=max(footprint.x,footprint.y);
      float aa=clamp(width*.64,.042,.68);
      float bed=1.-smoothstep(.81-aa,.86+aa,root);
      float trim=1.-smoothstep(1.16,2.31,max(edge.x,edge.y)+.47*gravel.g);
      if(inbound)trim*=smoothstep(16.6,20.,lateral);
      // The mower wheels flatten two narrow swaths in the grass.
      // Stop them on the headland and outside the last aisle.
      float lane=trim*smoothstep(.86,1.46,-edge.x)*(1.-smoothstep(.4,1.22,end));
      float track=abs(across+.091*sin(.61*p.y)+.36*fuzz);
      float rut=1.-smoothstep(.091,.23+aa,abs(track-2.286));
      float bands=sin(across*${(Math.PI*2/applePitch).toFixed(6)})*.134;
      mat2 comb=mat2(.489,.046,-.052,.137);
      vec3 straw=textureGrad(roughnessMap,comb*yardPoint,comb*dx,comb*dy).rgb-.5;
      float fibre=.41*straw.r+.59*straw.b+.43*flecks.b+.33*gravel.g;
      vec3 mow=mix(vec3(.107,.182,.037),vec3(.194,.216,.062),.41+.54*gravel.r+.38*chips.g);
      mow=mix(mow,vec3(.144,.115,.045),rut*(.61+.48*chips.r));
      mow*=max(.31,1.+fibre+bands-.19*rut-.18*moisture);
      diffuseColor.rgb=mix(diffuseColor.rgb,mow,.74*lane);
      // Ragged green edge under the standing fringe. The bark ends in a
      // half circle while the grass continues round to the next alley.
      float lip=1.-smoothstep(.92,1.41,root);
      vec3 verge=vec3(.064,.102,.019)*max(.24,1.+.93*chips.g+fibre);
      diffuseColor.rgb=mix(diffuseColor.rgb,verge,.74*lip*trim);
      if(bed>0.){
        mat2 grain=mat2(.072,.244,-.093,.193);
        vec4 bits=textureGrad(roughnessMap,grain*yardPoint,grain*dx,grain*dy)-.5;
        vec3 bark=mix(vec3(.121,.061,.026),vec3(.321,.161,.062),
          clamp(.49+.62*chips.r+.64*bits.a+.72*flecks.a,.0,1.));
        float splinter=roadChips(yardPoint*vec2(.76,1.53),footprint);
        bark*=max(.22,1.+1.44*bits.b+1.14*bits.g+.78*flecks.r+.51*gravel.g);
        bark*=splinter*(1.-.35*moisture);
        diffuseColor.rgb=mix(diffuseColor.rgb,bark,bed*trim);
      }
      // Break up the soft canopy shadow with small pools of light.
      float gap=smoothstep(.049,.372,gravel.g+.64*chips.r+.24*straw.g);
      contact.g*=1.-.77*gap*trim*(1.-smoothstep(.12,.51,width));
    }
  }
`;
