import {dayShadow} from "../lighting";

// Project the rafters, gaps and the two climbing screens onto both
// the flags and the lawn. Mirror only the depth component of sunlight.
export const roseShade=`
  float canopyShade(vec2 g,float side){
    vec2 p=g-vec2(0.,16.41)-2.88*vec2(${dayShadow.x.toFixed(5)},side*(${dayShadow.y.toFixed(5)}));
    vec2 frame=abs(p)-vec2(1.82,1.59);
    float edge=1.-smoothstep(-.1,.17,max(frame.x,frame.y));
    float rail=abs(fract(p.y/.38+.5)-.5)*.38;
    float beam=1.-smoothstep(.032,.094,rail);
    float dapple=sin(19.*p.x+6.*p.y)*sin(14.*p.y-4.8*p.x)+.46*sin(8.*p.x-7.*p.y);
    float leaves=.54+.37*dapple;
    return edge*clamp(mix(leaves,.97,beam),.04,1.);
  }
`;
