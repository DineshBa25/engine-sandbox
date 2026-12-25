"""Regenerate the small aircraft chooser assets from the simulator models."""
from base64 import b64decode
from pathlib import Path
import shutil
import subprocess

from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
bundle=subprocess.check_output([root/"node_modules/.bin/esbuild","scripts/aircraft-preview.ts",
                                "--bundle","--global-name=preview"],cwd=root,text=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
                               args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
    try:
        page=browser.new_page()
        page.add_script_tag(content=bundle)
        for name,url in page.evaluate("preview.pictures").items():
            assert url.startswith("data:image/webp;base64,")
            data=b64decode(url.split(",")[1],validate=True)
            print(name,len(data),"B",flush=True)
            (root/"src/components"/f"{name}.webp").write_bytes(data)
    finally:
        browser.close()
