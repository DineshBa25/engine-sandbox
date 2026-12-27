"""Measure PAPI colors and check paired identifier flashes at both runway ends in Chromium."""
import argparse
from pathlib import Path
import shutil
import subprocess
from playwright.sync_api import sync_playwright

cli=argparse.ArgumentParser(description=__doc__)
cli.add_argument("--baseline",action="store_true")
cli.add_argument("--jet",action="store_true",help="Use the 738 final approach distance")
args=cli.parse_args()
root=Path(__file__).resolve().parents[1]
bundle=subprocess.check_output([root/"node_modules/.bin/esbuild","scripts/glide-lights.ts",
                                "--bundle","--global-name=lights"],cwd=root,text=True)
expected={2:"RRRR",3:"WWRR",4:"WWWW"}
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
                               args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
    try:
        page=browser.new_page()
        page.on("pageerror",lambda error:errors.append(str(error)))
        page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
        page.add_script_tag(content=bundle)
        for night in [0,1]:
            count=0
            for w,h,dpr in [(400,320,1),(320,480,1),(568,320,2),(390,844,2),(768,1024,1),(1366,768,1)]:
                rows=page.evaluate("lights.measure",[w,h,dpr,night,2660 if args.jet else 763])
                assert len(rows)==6
                for row in rows:
                    assert row["draws"]==2
                    if row["colors"]==expected[row["degrees"]]:
                        count+=1
                    elif not args.baseline:
                        errors.append((w,h,dpr,night,row))
                print(w,h,dpr,"night" if night else "day",*[row["colors"] for row in rows],flush=True)
            print("correct groups",count,"of 36",flush=True)
        if not args.baseline:
            for end in page.evaluate("lights.identifiers()"):
                print("REIL",end["number"],end["samples"],flush=True)
                for i,pair in enumerate(end["samples"]):
                    assert len(pair)==2
                    assert (max(pair)<80 if i%2 else min(pair)>180),end
        assert not errors,errors[:4]
    finally:
        browser.close()
