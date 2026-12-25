import { GraphicsGuard } from "../components/GraphicsGuard";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import AircraftPage from "./AircraftPage";
import "./aircraft.css";
import "./inspection.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <GraphicsGuard><AircraftPage /></GraphicsGuard>
  </StrictMode>
);
