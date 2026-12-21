import "./SimulatorNav.css";

export default function SimulatorNav({ active, city }: { active: "vehicle" | "aircraft" | "jet"; city: boolean }) {
  return (
    <nav className="sim-nav" aria-label="Simulator">
      <span className="sim-brand">
        <svg viewBox="0 0 31 20" width="29" height="20" fill="currentColor" aria-hidden="true">
          <path d="M0 19 8 1h6L6 19zm9 0 8-18h6l-8 18zm9 0 8-18h5l-8 18z" />
        </svg>
        <span>ENGINE SIM</span>
      </span>
      <a href={city && active !== "vehicle" ? "./?city" : "./"} aria-current={active === "vehicle" ? "page" : undefined} aria-label="Vehicle">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m4 10 2-5h12l2 5m-16 0h16l2 3v5H2v-5zM5 14h2m10 0h2M4 18v2m16-2v2" />
        </svg>
        <span>Vehicle</span>
      </a>
      <a href={city && active !== "aircraft" ? "./aircraft.html?city" : "./aircraft.html"} aria-current={active === "aircraft" ? "page" : undefined} aria-label="Aircraft">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M10 8V4a2 2 0 0 1 4 0v4l8 5v2l-8-2v5l3 2v2l-5-1-5 1v-2l3-2v-5l-8 2v-2z" />
        </svg>
        <span>Aircraft</span>
      </a>
      <a href="./jet.html" aria-current={active === "jet" ? "page" : undefined} aria-label="Jet">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 16v-6l2 1 2 3h4L8 4h3l6 10h2q3 0 3 3H5zM13 17l-2 4H9l1-4M8 10h5" />
        </svg>
        <span>Jet</span>
      </a>
    </nav>
  );
}
