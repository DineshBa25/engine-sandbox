// Each direction stays active until the last physical input lets go.
// All movement modes already clear the set on entering menus or rides.
export class WalkKeys extends Set<string> {
  private held=new Map<number|string,string>();

  press(source:number|string,key:string) {
    this.release(source);
    this.held.set(source,key);
    this.add(key);
  }

  release(source:number|string) {
    const key=this.held.get(source);
    if(key===undefined)return;
    this.held.delete(source);
    for(const other of this.held.values())if(other===key)return;
    this.delete(key);
  }

  releasePad() {
    for(const source of this.held.keys())if(typeof source==="number")this.release(source);
  }

  override clear() {
    this.held.clear();
    super.clear();
  }
}
