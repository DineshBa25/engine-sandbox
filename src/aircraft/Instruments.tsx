import { degrees, feet, type Flight } from "./flight";

const ticks = Array.from({ length: 61 }, (_, i) => {
  const angle = -135 + i * 4.5;
  const major = i % 10 === 0;
  const red = i >= 54;
  return (
    <g key={i} transform={`rotate(${angle})`}>
      <path d={`M0 -93v${major ? 13 : i % 2 ? 4 : 8}`} strokeWidth={major ? 2.2 : 1.25}
        stroke={red ? "#ff534c" : major ? "#fafafa" : "#7c8b9d"} />
      {major && <text transform={`translate(0 -66) rotate(${-angle})`} y="5" fontSize="14">{i / 2}</text>}
    </g>
  );
});

export function Tachometer({ rpm }: { rpm: number }) {
  return (
    <svg className="tach" viewBox="-112 -112 224 224" textAnchor="middle" fill="currentColor"
      aria-label={`Tachometer: ${Math.round(rpm)} RPM`} role="img">
      <defs>
        <linearGradient id="rim" x2="0" y2="1">
          <stop stopColor="#626b78" /><stop offset=".46" stopColor="#272c36" /><stop offset="1" stopColor="#444b56" />
        </linearGradient>
        <radialGradient id="dial">
          <stop stopColor="#222932" /><stop offset="1" stopColor="#0b0e13" />
        </radialGradient>
      </defs>
      <circle r="109" fill="#101217" stroke="url(#rim)" strokeWidth="2" />
      <circle r="102" fill="url(#dial)" stroke="#313843" />
      <path d="M86.9 -44.5 A97.6 97.6 0 0 1 95.2 21.3" fill="none" stroke="#62c79b" strokeWidth="3" />
      <path d="M92.9 30.2 A97.6 97.6 0 0 1 69 69" fill="none" stroke="#fb4b47" strokeWidth="3" />
      {ticks}
      <text y="-28" fontSize="9.5" fill="#a1adba" letterSpacing="1">RPM x 100</text>
      <g transform={`rotate(${-135 + rpm * 0.09})`}>
        <path d="M-3 15 -1 -86 1 -86 3 15Z" fill="#ff4339" />
        <circle r="9" fill="#15191f" stroke="url(#rim)" strokeWidth="2" />
        <circle r="4" fill="#596170" />
      </g>
      <rect x="-39" y="37" rx="4" width="78" height="32" fill="#080b0e" stroke="#30343f" />
      <text y="60" fontSize="21" letterSpacing="2">{Math.round(rpm).toString().padStart(4, "0")}</text>
      <text y="84" fontSize="10" fill="#a1adba" letterSpacing="2">RPM</text>
    </svg>
  );
}

function Horizon({ data }: { data: Flight }) {
  return (
    <svg className="horizon" viewBox="-56 -56 112 112" role="img" aria-label="Attitude indicator">
      <clipPath id="glass"><circle r="44" /></clipPath>
      <circle r="54" fill="#090f17" stroke="url(#rim)" />
      <g clipPath="url(#glass)" transform={`rotate(${-data.bank * degrees})`}>
        <g transform={`translate(0 ${data.pitch * degrees * 1.35})`}>
          <path fill="#447eb0" d="M-80 -110H80V0H-80Z" />
          <path fill="#955d3c" d="M-80 0H80V110H-80Z" />
          <path stroke="white" strokeWidth="1.4" d="M-80 0H80" />
          {[-30,-20,-10,10,20,30].map((p) => <g key={p} transform={`translate(0 ${-p * 1.35})`}>
            <path d="M-12 0H12 M-6 6.75H6" stroke="white" />
            <text x="15" y="2" fontSize="6" fill="white">{Math.abs(p)}</text>
          </g>)}
        </g>
        <path d="M-4 -37H4L0 -44Z" fill="white" />
      </g>
      {[-60,-45,-30,-20,-10,0,10,20,30,45,60].map(a =>
        <path key={a} transform={`rotate(${a})`} d={a%30 ? "M0 -48v3" : "M0 -51v6"} stroke="#edf3ff" />)}
      <path d="M-39 0h25v5M39 0H14v5M-2 0H2" stroke="#181b24" strokeWidth="5" fill="none" />
      <path d="M-39 0h25v5M39 0H14v5M-2 0H2" stroke="#ffbf43" strokeWidth="3" fill="none" />
      <g aria-label="Slip indicator">
        <rect x="-19" y="29" width="38" height="8" rx="4" fill="#121923" stroke="#eff5ff" strokeWidth=".7" />
        <path d="M-4 29v8M4 29v8" stroke="#eff5ff"/>
        <circle cx={-Math.max(-15,Math.min(15,data.slip*78))} cy="33" r="3" fill="#f7f6ef" />
      </g>
    </svg>
  );
}

export function Instruments({ data }: { data: Flight }) {
  const instruments = [
    ["Airspeed", Math.round(data.ias), "kt"],
    ["Altitude", Math.round(data.height * feet), "ft"],
    ["Heading", (Math.round(data.heading * degrees) % 360).toString().padStart(3, "0"), "deg"],
    ["V/S", Math.round(data.climb * feet * 60), "fpm"],
  ];
  return (
    <div className="gauges">
      <Horizon data={data} />
      <dl className="instruments" aria-label="Flight instruments">
        {instruments.map(([name, value, unit]) => (
          <div key={name}><dt>{name}</dt><dd>{value} <small>{unit}</small></dd></div>
        ))}
      </dl>
    </div>
  );
}
