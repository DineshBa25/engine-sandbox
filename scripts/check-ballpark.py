"""Render the signs and the goal from inside the Ballpark."""
from pathlib import Path
import runpy

camera = """
import {pitch} from "./src/city/ballpark/shootout";
const x=pitch.x+16,z=pitch.z+16,height=6.5;
camera.lookAt(17,-4,-19);
"""
inspect = """
if(!city.world.getObjectByName("Alder FC")?.visible)throw Error("Missing match");
const signs=[];
city.world.traverse(obj=>{
  if(obj.isMesh && obj.geometry.parameters?.width===11.2 && obj.geometry.parameters.height===1.23)
    signs.push(obj.material.map);
});
if(signs.length!==18 || signs.some(m=>m.image.width!==1024 || m.image.height!==112))
  throw Error("Incomplete perimeter signs");
window.viewDetails={panels:signs.length,maps:new Set(signs).size};
"""

if __name__ == "__main__":
    runpy.run_path(str(Path(__file__).with_name("city_view.py")))["run"](__doc__, "pitch", camera, inspect)
