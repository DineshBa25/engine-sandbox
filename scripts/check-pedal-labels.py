"""Check whether the bright edge of either Road pedal obscures its label."""
import argparse
from pathlib import Path
import runpy
import shutil
from playwright.sync_api import sync_playwright

road=runpy.run_path(str(Path(__file__).with_name("check-road-view.py")))
# Before rendering the world, sample the real text boxes at all 101
# pressures. Compare only the bright edge of the fill with each line.
MEASURE="""()=>{
  const pedals=[...document.querySelectorAll(".road-pedal")];
  return pedals.map(p=>{
    const fill=p.querySelector("i"), num=p.querySelector("b");
    const saved=[fill.style.height,num.textContent];
    let width=0,minEdge=Infinity;
    const collisions={b:0,span:0,em:0};
    for(let pressure=0;pressure<=100;pressure++) {
      fill.style.height=pressure+"%";
      num.textContent=pressure+"%";
      const rect=fill.getBoundingClientRect(),style=getComputedStyle(fill);
      width=rect.width;
      const edge=getComputedStyle(fill,"::before");
      const old=style.boxShadow!=="none";
      const length=old?width:parseFloat(edge.width);
      const other=getComputedStyle(fill,"::after");
      const height=old?3:parseFloat(edge.height);
      if(!old && (other.width!==edge.width || other.height!==edge.height ||
          edge.left!=="0px" || other.right!=="0px" || edge.content==="none" || other.content==="none"))
        throw Error("both edges must indicate the same pressure");
      minEdge=Math.min(minEdge,length);
      if(!(length>0 && height>0))throw Error("no visible pressure marker");
      const top=rect.top+(old?-3:parseFloat(edge.top));
      for(const key of Object.keys(collisions)){
        const range=document.createRange();
        range.selectNodeContents(p.querySelector(key));
        const box=range.getBoundingClientRect();
        if(box.bottom>top && box.top<top+height &&
           (box.left<rect.left+length || box.right>rect.right-length)) collisions[key]++;
      }
    }
    [fill.style.height,num.textContent]=saved;
    return {kind:p.ariaLabel,width,minEdge,...collisions};
  });
}"""


def check(browser,args):
    errors=[]
    page=browser.new_page(viewport={"width":400,"height":320},is_mobile=True,has_touch=True,reduced_motion="reduce")
    page.set_default_timeout(240000)
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.add_init_script(road["layout"]["DRIVER"]+
        "localStorage.setItem('sim.road-controls.v1',JSON.stringify({holdThrottle:true,holdBrake:true}));")
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    page.locator(".road-pedal.throttle").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    results=[]
    for w,h in road["SIZES"]:
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        rows=page.evaluate(MEASURE)
        assert len(rows)==2 and all(r["width"]>=39 for r in rows),rows
        results.extend(rows)
        print(w,h,rows,flush=True)
    totals=[sum(r[key] for r in results) for key in ("b","span","em")]
    print("pressure samples",len(results)*101,"text collisions",totals,flush=True)
    page.close()
    assert not errors,errors[:4]
    if not args.baseline:
        assert not any(totals),totals


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--baseline",action="store_true")
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
                                   args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser,cli.parse_args())
        finally:
            browser.close()
