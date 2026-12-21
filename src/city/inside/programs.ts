import type {Address,Use} from "./addresses";
import type {Feature} from "./layout";
import {door,panelWidth,switches,type RoomKit} from "./residence";

// Build private rooms off a continuous corridor. Where the setback leaves
// too little depth on each side, put the corridor along the outside wall.
export function suites(a:Address,index:number,k:RoomKit){
  const {w,d,wall,add,seed}=k,state=switches(a,index);
  const flat=a.levels[index].use==="loft";
  const aisle=1.46,small=w<6.9;
  const rows=Math.max(1,Math.floor((2*d-(small ? 2.38:0))/(flat ? 9.65:8.23)));
  const span=(2*d-(small ? 2.38:0))/rows;
  for(const s of small ? [1]:[-1,1]){
    const start=small ? -w+2.14:aisle;
    const width=w-start;
    for(let j=0;j<rows;j++){
      const z=-d+(j+.5)*span;
      const back=z-span/2,front=z+span/2;
      const number=100*index+2*j+(s===1 ? 2:1);
      const exit=z+.23;
      const u=(x:number)=>s*(start+x);
      if(j)wall(u(width/2),back,width,.143,false);
      if(small && j===rows-1)wall(u(width/2),front,width,.143,false);
      for(const dir of [-1,1]){
        const len=span/2-dir*.23-panelWidth/2;
        wall(u(0),exit+dir*(len+panelWidth)/2,.145,len,false);
      }
      door(state,(flat ? "Apartment ":"Suite ")+number,u(0),exit,1,true);
      const bath=Math.min(3.34,width*.47);
      const inner=back+2.83;
      if(span>=7.62 && width>=5.16){
        wall(u(bath),back+1.415,.14,2.83,false);
        const offset=(bath-panelWidth)/2;
        for(const dir of [-1,1])wall(u(bath/2+dir*(panelWidth+offset)/2),inner,offset,.143,false);
        door(state,"Washroom",u(bath/2),inner,s);
        add("bath",u(bath/2),back+.86,bath-.32,1.44);
      }
      const wide=width>=8.12;
      const bedW=Math.min(3.59,width-bath-.66);
      add("bed",u(width-.38-bedW/2),back+2.28,bedW,3.37,s);
      const living=flat ? "sofa":(seed+j)%2 ? "armchair":"desk";
      add(living,u(width-1.964),front-1.998,3.32,3.21,s);
      if(wide)add(flat ? "kitchen":"wardrobe",u(2.173),front-1.087,3.48,1.716,2);
      if(width>10.7)add(flat ? "table":"sofa",u(width/2),front-1.971,2.74,2.85,2);
      if(width>13.3)add("desk",u(width/2),back+1.198,3.28,1.876);
      if(span>10.9)add(flat ? "wardrobe":"stacks",u(width-.776),z,1.22,2.27,s);
    }
  }
}

const backrooms:Partial<Record<Use,[string,Feature,Feature]>>={
  coffee:["Bakehouse","oven","kitchen"],restaurant:["Kitchen","kitchen","oven"],
  bikes:["Repair shop","tools","bike"],produce:["Stockroom","cases","market"],
  bank:["Adviser","desk","bank"],books:["Reading club","stacks","armchair"],
  library:["Reading room","stacks","desk"],studio:["Meeting room","table","map"],
  gallery:["Artist studio","atelier","art"],hotel:["Office","desk","stacks"],
  warehouse:["Dispatch","desk","cases"],terminal:["Crew room","flight","desk"],
  hall:["Concierge","desk","map"],garden:["Greenhouse","nursery","fern"],
};

const reception:Partial<Record<Use,Feature>>={
  coffee:"counter",books:"counter",produce:"counter",bank:"bank",bikes:"bike",gallery:"art",
  restaurant:"piano",library:"desk",hotel:"counter",terminal:"tickets",studio:"desk",
  hall:"counter",garden:"nursery",warehouse:"cases",
};

// Fixed service and arrival zones, with aisle widths calculated from the
// actual shell. Larger shops have multiple rows, not scaled-up furniture.
export function workspace(a:Address,index:number,k:RoomKit,items:Feature[]){
  const {w,d,wall,add,seed}=k;
  const {use}=a.levels[index],state=switches(a,index);
  const suite=backrooms[use],service=suite && w>=5 && d>=6.3;
  const aisle=1.29+seed%5*.123;
  const width=w-aisle,columns=Math.max(1,Math.floor(width/5.54)),span=width/columns;
  const depth=service ? Math.min(6.13,d*.73):0;
  const rows=Math.max(1,Math.floor((2*d-depth)/5.71));
  const bay=(2*d-depth)/rows;
  const lead=seed%2 ? 1:-1;
  if(service){
    wall(0,-d+depth/2,.14,depth,false);
    for(const side of [-1,1]){
      const part=(w-panelWidth)/2;
      const glass=use==="studio" || use==="library" || use==="gallery" || use==="bikes";
      for(const s of [-1,1])wall(side*w/2+s*(part+panelWidth)/2,-d+depth,part,.144,glass);
      door(state,side===lead ? suite[0]:"Restroom",side*w/2,-d+depth,side);
      if(side!==lead){
        add("bath",side*(w-2.21),-d+1.126,3.72,1.574);
        if(w>7.2)add("fern",side*1.447,-d+1.45,1.89,1.94);
        if(w>11)add("bench",side*w/2,-d+.733,2.61,.88);
      }else{
        const n=Math.max(1,Math.floor(w/4));
        for(let i=0;i<n;i++)
          add(suite[1+i%2] as Feature,side*(i+.5)*w/n,-d+depth*.39,Math.min(3.68,w/n-.53),2.64);
      }
    }
  }
  const program:Feature[]=use==="hotel" ? ["sofa","armchair","piano","fern","desk","art"]:
    use==="villa" ? ["piano","armchair","art","sofa","stacks","table"]:
    use==="restaurant" ? ["table","table","counter","table","fern"]:
    use==="studio" && a.levels[index].title.startsWith("Conference") ? ["table","map","desk","table","fern"]:
    use==="studio" && a.levels[index].title.startsWith("Atelier") ? ["atelier","art","desk","stacks"]:items;
  for(const side of [-1,1])for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
    const near=j===rows-1 && !i;
    const n=j*columns+i+(side===lead ? 0:2);
    const first=side===lead ? reception[use]:use==="hotel" ? "sofa":undefined;
    const kind=near && first ? first:program[(seed+n)%program.length];
    const x=side*(aisle+(i+.5)*span),z=d-(rows-j-.5)*bay;
    const turn=near && first ? 0:side;
    add(kind,x,z,Math.min(4.21,span-1.24),Math.min(3.92,bay-1.93),turn);
  }
}
