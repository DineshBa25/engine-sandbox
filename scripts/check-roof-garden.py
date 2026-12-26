"""Render the roof pond in the real Port Alder scene at a fixed eye height."""
from pathlib import Path
import runpy

camera = """
import {groundAt,lodge} from "./src/city/highlands/route";
import {rooftop} from "./src/city/highlands/floors";
import {basin} from "./src/city/highlands/koi";
const x=lodge.x+basin.x,z=lodge.z+basin.z+basin.width/2+1.12;
const height=groundAt(lodge.x,lodge.z)+rooftop+1.65;
camera.lookAt(0,basin.surface-rooftop-1.65,lodge.z+basin.z-z);
"""
inspect = """
const fish=city.world.getObjectByName("Koi garden / butterfly carp");
if(!fish?.count)throw Error("No koi after loading the house");
"""

if __name__ == "__main__":
    runpy.run_path(str(Path(__file__).with_name("city_view.py")))["run"](__doc__, "pond", camera, inspect)
