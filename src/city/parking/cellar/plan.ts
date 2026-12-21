import {cellar} from "../sites";

export const table={x:5.35,length:4.481,width:1.57};
export const alcoves=[1.465,4.172,6.879,9.586];
export const cabinet=10.492;
export const collectionName="Cellar / reserve";
export const grilleName="Cellar / pocket door";

export function cellarBlocked(u:number,v:number,r:number){
  const {centre,door,entry,half,end}=cellar;
  const x=u-entry,z=Math.abs(v-centre);
  if(x<.42+r && z>door-r-.102)return true;
  if(z>half-.936-r || u>end-r-.931)return true;
  if(Math.abs(x-table.x)<table.length/2+r+.081 && z<table.width/2+r)return true;
  if(Math.abs(x-table.x)<1.912+r && Math.abs(z-1.151)<.416+r)return true;
  if(Math.abs(x-1.129)<.451+r && Math.abs(z-3.798)<.51+r)return true;
  if(x>9.3-r && z<1.31+r)return true;
  return false;
}
