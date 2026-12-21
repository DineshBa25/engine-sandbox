import { sedan } from "./sedan";
import { suv } from "./suv";
import { coupe } from "./coupe";
import { hatch } from "./hatch";
import { van } from "./van";
import { sport } from "./sport";
import { pickup } from "./pickup";
import { mini } from "./mini";
import { carrera } from "./carrera";
import { runner } from "./runner";
import type { Model } from "./specs";
export { modelFor, type Model } from "./specs";

export const fleetModels = {
  camry:{make:sedan,id:"camry-xse",name:"2023 Toyota Camry XSE"},
  bronco:{make:suv,id:"bronco-badlands",name:"2023 Ford Bronco Badlands"},
  mustang:{make:coupe,id:"mustang-gt",name:"2020 Ford Mustang GT"},
  prius:{make:hatch,id:"prius-two-eco",name:"2017 Toyota Prius Two Eco"},
  sienna:{make:van,id:"sienna-xle",name:"2022 Toyota Sienna Hybrid XLE"},
  miata:{make:sport,id:"mx5-grand-touring",name:"2020 Mazda MX-5 Miata Grand Touring"},
  pickup:{make:pickup,id:"f150-lariat",name:"2021 Ford F-150 Lariat SuperCrew"},
  mini:{make:mini,id:"mini-cooper-s",name:"2021 MINI Cooper S Hardtop"},
  carrera:{make:carrera,id:"911-carrera-s",name:"2017 Porsche 911 Carrera S"},
  runner:{make:runner,id:"4runner-trd-pro",name:"2023 Toyota 4Runner TRD Pro"},
} satisfies Record<Model,{make:typeof sedan;id:string;name:string}>;
