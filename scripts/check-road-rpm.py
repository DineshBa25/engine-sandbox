"""Check engine RPM, gear and direction in Road view, including a held pedal."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

road = runpy.run_path(str(Path(__file__).with_name("check-road-view.py")))

tap_held = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))["tap_while_holding"]

# Check long readings in a copy of the actual instruments so that the
# simulation keeps ownership of its live readings and sampled update rate.
PROBE = """()=>{
  const hud=document.querySelector('.road-hud'), source=hud.querySelector('.road-tape');
  const tape=source.cloneNode(true), canvas=document.querySelector('.converter-stage canvas');
  source.replaceWith(tape);
  const [speed,gear,rpm]=tape.querySelectorAll('span');
  const park=tape.querySelector('button');
  const rect=e=>e.getBoundingClientRect();
  const visible=rect(rpm).width>0;
  const errors=[];
  const wasRear=canvas.classList.contains('rear-camera');
  const height=rect(tape).height;
  try {
    for(const [mph,label,cue,rear,parked,alert] of [
         [0,'M1','',false,true], [8,'R','Sliding',true,true], [0,'R','',true,true],
         [8,'R','Sliding',true,true,'Cross'], [0,'R','',true,true,'Stop'],
         [120,'R','Forward',true,false], [28,'N','Backward',false,false], [198,'M7','',false,false]]) {
      if(!parked)park?.remove();
      speed.firstChild.data=String(mph);
      gear.textContent=label;
      if(alert)gear.dataset.alert=alert;
      else delete gear.dataset.alert;
      rpm.firstChild.data='8900';
      speed.querySelector('b')?.remove();
      if(cue) {
        const marker=document.createElement('b');
        marker.className='motion-cue';
        marker.textContent=cue;
        speed.append(marker);
      }
      canvas.classList.toggle('rear-camera',rear);
      const box=rect(tape), cells=[speed,gear,rpm];
      if(hud.scrollWidth>hud.clientWidth+1 || rect(hud).height!==height ||
         rect(hud).left<0 || rect(hud).right>innerWidth+.5 || box.bottom>rect(hud).bottom+.5)
        errors.push(['toolbar',label,cue,hud.clientWidth,hud.scrollWidth]);
      for(const e of cells) {
        const b=rect(e);
        if(b.left<box.left-.5 || b.top<box.top-.5 || b.right>box.right+.5 || b.bottom>box.bottom+.5
           || e.scrollWidth>e.clientWidth+1 || e.scrollHeight>e.clientHeight+1 || !b.width)
          errors.push(['outside',e.textContent,cue,e.scrollWidth,e.clientWidth,e.scrollHeight,e.clientHeight]);
        for(const other of cells.slice(cells.indexOf(e)+1)) {
          const a=rect(other);
          if(Math.min(b.right,a.right)-Math.max(b.left,a.left)>.5 &&
             Math.min(b.bottom,a.bottom)-Math.max(b.top,a.top)>.5)
            errors.push(['overlap',e.textContent,other.textContent]);
        }
      }
      if(document.querySelector('.drive-pad[data-large=true]')) {
        const controls=document.querySelectorAll('.road-hud button,.city-map:not(.expanded) .city-toggle');
        for (const button of controls) {
          const r=rect(button);
          for (const dx of [-21,0,21]) for (const dy of [-21,0,21]) {
            const x=r.left+r.width/2+dx, y=r.top+r.height/2+dy;
            if (!button.contains(document.elementFromPoint(x,y)))
              errors.push(['miss',label,cue,button.ariaLabel,dx,dy]);
          }
        }
      }
      if(innerHeight<=420 && innerWidth>=400 && innerWidth<=900 && !cue && !rear){
        const room=Math.min(innerWidth/2-rect(speed).right,rect(gear).left-innerWidth/2);
        if(room<26 || getComputedStyle(tape).backgroundColor!=='rgba(0, 0, 0, 0)')
          errors.push(['blocked center',label,room]);
      }
      if(rear && !getComputedStyle(gear,'::after').content.includes(alert||'Rear')) errors.push(['rear',alert,getComputedStyle(gear,'::after').content]);
    }
    return {visible,height,errors};
  } finally {
    canvas.classList.toggle('rear-camera',wasRear);
    tape.replaceWith(source);
  }
}"""


def check_entrance(page,args):
    # The speed display used to cover the name and free space count.
    # Keep the same canvas frame and compare the center with and without tools.
    page.evaluate("stepFrame()")
    page.get_by_role("button",name="Parking brake",exact=True).tap()
    page.evaluate("advanceGraphics([12,60,false])")
    assert page.locator(".road-park").get_attribute("aria-pressed")=="true"
    for w,h in road["SIZES"]:
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        page.evaluate("advanceGraphics([4,60,true])")
        view=page.evaluate(road["SIGHT"],[0]*4)
        assert not view["center"] and not view["errors"],view
        if w>=400 and h<=420:
            span=60 if w==400 and args.large else 82 if w==400 else 140
            left=149 if w==400 and not args.large else (w-span)//2
            area={"x":left,"y":10,"width":span,"height":34}
            visible=page.screenshot(clip=area)
            clear=page.screenshot(clip=area,style=".road-hud { visibility:hidden !important; }")
            assert visible==clear,(w,h,"instruments cover the entrance")
        if args.capture:
            page.screenshot(path=args.capture/f"gate-{w}x{h}.png")
        print("Orchard House",w,h,view,flush=True)


def run(browser, args):
    page=browser.new_page(viewport={"width":400,"height":320},has_touch=True,
                          is_mobile=True,reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors=[]
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.add_init_script(road["layout"]["DRIVER"]+road["quality"]["PROBE"]+
                         "window.addEventListener('engine:drivetrain',e=>window.car=e.detail)")
    if args.garage:
        page.add_init_script("""localStorage.setItem('port-alder.v1.truck',JSON.stringify({
          x:-1562,z:-612,height:0,heading:-Math.PI/2,pitch:0,bank:0
        }))""")
    if args.large and (args.garage or not args.capture):
        page.add_init_script("localStorage.setItem('sim.road-controls.v1',JSON.stringify({large:true}))")
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    page.locator(".road-tape").wait_for()
    page.evaluate("document.fonts.ready")
    cdp=page.context.new_cdp_session(page)
    if args.garage:
        check_entrance(page,args)
    elif not args.capture:
        if args.large:
            assert page.locator(".drive-pad[data-large=true]").is_visible()
        # Check both sides of the inline gauges and labelled controls.
        sizes=[(380,320),(400,320),(448,420),(459,320),(460,320),(568,320),(844,390),
               (320,480),(359,640),(379,640),(380,640),(459,680),(460,680),(495,840),(520,840),
               (759,840),(760,840),(768,840),(780,840),(840,840)]+road["shifter"]["VIEWS"]+road["insets"]["VIEWS"]
        hidden=[]
        for w,h,*safe in sizes:
            page.set_viewport_size({"width":w,"height":h})
            cdp.send("Emulation.setSafeAreaInsetsOverride",{
                "insets":dict(zip(["top","right","bottom","left"],safe or [0]*4))})
            page.evaluate("settle()")
            result=page.evaluate(PROBE)
            if not result["visible"]:
                hidden.append((w,h))
            if not args.baseline and result["errors"]:
                errors.append((w,h,result["errors"][:2]))
            if w in (320,400,459,460):
                print(w,h,result["visible"],result["height"],flush=True)
        print(len(sizes),"viewports, hidden RPM",len(hidden),flush=True)
        assert bool(hidden)==args.baseline
    else:
        page.evaluate("stepFrame()")

        def tap(name):
            page.get_by_role("button",name=name,exact=True).tap()
            page.evaluate("settle()")

        def advance(n,render=False):
            page.evaluate("args=>advanceGraphics(args)",[n,70,render])
            return page.evaluate("()=>[Math.round(car.engineRpm),car.transmission,car.throttle]")

        def reading():
            cell=page.locator(".road-tape span").last
            assert cell.is_visible() and "RPM" in cell.inner_text()
            return int(cell.text_content().split()[0])

        def edge(name, offset, held=()):
            target=page.get_by_role("button",name=name,exact=True)
            tap_held(page,cdp,list(held),target,offset)

        if args.large:
            tap("Driving controls")
            page.get_by_role("checkbox",name="Larger controls",exact=True).check()
            tap("Done")
            assert page.locator(".drive-pad[data-large=true]").is_visible()
            edge("Open city map",(0,-20))
            tap("Close city map")
            edge("Vehicle tools",(-20,0))
            tap("Road view")
            for active,dx in [(True,-20),(False,20)]:
                edge("Parking brake",(dx,0))
                advance(6)
                assert page.locator(".road-park").get_attribute("aria-pressed")==str(active).lower()

        tap("Switch to manual")
        advance(4)
        tap("Downshift")
        advance(4)
        if args.large:
            edge("Start engine",(20,0))
        else:
            tap("Start engine")
        idle=advance(40)
        assert idle[1]=="N" and idle[0]>500,idle
        print("idle",idle,reading(),flush=True)
        for w,h in road["SIZES"]:
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            pedal=page.locator(".road-pedal.throttle").bounding_box()
            owner={"id":1,"x":pedal["x"]+pedal["width"]*.5,"y":pedal["y"]+pedal["height"]*.35}
            cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[owner]})
            page.evaluate("settle()")
            if args.large:
                edge("Driver",(-20,0),[owner])
                edge("Chase",(20,0),[owner])
                assert page.get_by_role("button",name="Driver",exact=True).is_visible()
            state=advance(24,True)
            shown=reading()
            view=page.evaluate(road["SIGHT"],[0]*4)
            assert not view["errors"] and not view["center"] and view["open"]>=54,view
            assert state[1]=="N" and state[2]>30 and shown>idle[0]+500 and abs(state[0]-shown)<120,(state,shown)
            page.screenshot(path=args.capture/f"rpm-{w}x{h}.png")
            print(w,h,"RPM",shown,state,"clear",view["open"],flush=True)
            cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
            page.evaluate("settle()")
            assert advance(24)[2]==0 and reading()<shown
        tap("Upshift")
        advance(5)
        assert page.locator('.road-tape [aria-label="Gear"]').text_content()=="M1"
    page.close()
    assert not errors,errors[:6]


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--large",action="store_true",help="Check the 44 px targets above the road")
    cli.add_argument("--garage",action="store_true",help="Compare the actual street with and without the gauges")
    mode=cli.add_mutually_exclusive_group()
    mode.add_argument("--baseline",action="store_true")
    mode.add_argument("--capture",type=Path)
    options=cli.parse_args()
    if options.capture:
        options.capture.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        chromium=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            run(chromium,options)
        finally:
            chromium.close()
