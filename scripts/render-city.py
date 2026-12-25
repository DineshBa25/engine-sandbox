"""Render a loading screen from the shared city, without booting a simulator."""
from base64 import b64decode
from pathlib import Path
import shutil
import subprocess

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
bundle = subprocess.check_output([root/"node_modules/.bin/esbuild", "scripts/city-preview.ts",
                                  "--bundle", "--format=esm"], cwd=root, text=True)

def serve(route):
    path = route.request.url.split("/", 3)[-1]
    if path == "":
        route.fulfill(content_type="text/html", body="<!DOCTYPE html><title>Port Alder</title>")
    elif path == "preview.js":
        route.fulfill(content_type="application/javascript", body=bundle)
    elif path in ("models/traffic/integra.glb", "models/traffic/sierra.glb"):
        route.fulfill(path=root/path)
    else:
        route.abort()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                 args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
    try:
        page = browser.new_page()
        page.route("**/*", serve)
        page.on("pageerror", lambda exc: print(exc))
        page.goto("http://localhost/")
        page.evaluate("async()=>{window.render=(await import('/preview.js')).preview}")
        page.wait_for_load_state("networkidle")
        url = page.evaluate("render()")
        assert url.startswith("data:image/webp;base64,")
        data = b64decode(url.split(",")[1], validate=True)
        print("Port Alder", len(data), "B", flush=True)
        (root/"src/components/port-alder.webp").write_bytes(data)
    finally:
        browser.close()
