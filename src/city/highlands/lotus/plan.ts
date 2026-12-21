export const arch={x:26,z:22.214,run:5.697,rise:.981,half:1.023};
export const pond={left:21.68,right:30.32,near:19.531,far:24.753,surface:.243};
export const spill={x:26,z:24.612,y:2.378,width:2.741,end:23.895};
export const bridgeHeight=(x:number)=>arch.rise*Math.max(0,1-((x-arch.x)/arch.run)**2);
