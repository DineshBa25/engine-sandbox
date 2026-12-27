// Replay ten minutes of Port Alder traffic. Count exits by approach and
// sample the wait experienced at a random instant in a stopped queue.
import { crossings, lanes, marketStreet, pineAvenue, signalCycle, signalTime, walkStart, walkWindow } from "../src/city/junctions";
import { cityTraffic } from "../src/city/mobility";

const flow=cityTraffic([],true);
const approaches=lanes.filter(({to})=>to.signal &&
  (to.x===-1000 || to.z===marketStreet || to.z===pineAvenue));
const incoming=new Set(approaches);
const previous=flow.cars.map(c=>c.lane);
const lengths=new Uint16Array(lanes.length);
const queue:number[]=[],wait:number[]=[];
let exits=0;

// Observe the whole interval, including a delayed start. Omit the first
// cycle and the unfinished cycle at the end of the run.
const walk=new Map<number,number>();
const indications=new Array<number>(walkWindow+1).fill(0);
const hz=20;
for(let tick=0;tick<600*hz;tick++){
  const seconds=tick*(1/hz);
  flow.step(1/hz,seconds);
  const sample=seconds>0 && tick%hz===0;
  if(sample)lengths.fill(0);
  for(const c of flow.cars){
    if(c.bus || c.bike)continue;
    if(previous[c.id]!==c.lane){
      if(incoming.has(previous[c.id]))exits++;
      previous[c.id]=c.lane;
    }
    if(sample && c.speed<.3 && incoming.has(c.lane)){
      lengths[c.lane.index]++;
      wait.push(c.wait);
    }
  }
  if(!sample)continue;
  for(const lane of approaches)queue.push(lengths[lane.index]);
  for(const node of crossings){
    const phase=signalTime(node,seconds);
    if(phase===walkStart)walk.set(node.index,0);
    if(phase>=walkStart && flow.pedestrians.phase(node,seconds)==="walk"){
      walk.set(node.index,(walk.get(node.index)??0)+1);
    }
    if(phase===walkStart+walkWindow+6 && seconds>signalCycle)indications[walk.get(node.index)!]++;
  }
}

function distribution(data:number[]){
  data.sort((a,b)=>a-b);
  return {samples:data.length,mean:+(data.reduce((a,b)=>a+b,0)/data.length).toFixed(2),
    p95:+data[Math.floor(data.length*.95)].toFixed(2),max:+data[data.length-1].toFixed(2)};
}
console.log({approaches:approaches.length,exits,stoppedVehicles:distribution(queue),
  stoppedSeconds:distribution(wait),signals:crossings.length,walkSecondsHistogram:indications});
