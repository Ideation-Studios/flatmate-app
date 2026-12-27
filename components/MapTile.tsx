// A stylised street map drawn per listing, used until real listing photos and
// a maps provider are added. Deterministic per seed so it renders the same on
// server and client.

const W = 400;
const H = 176;

function rng(seed: number) {
  let s = (seed * 9301 + 49297) % 2147483647;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function MapTile({ seed, label, pin = true }: { seed: number; label?: string; pin?: boolean }) {
  const r = rng(seed);
  const blocks = Array.from({ length: 26 }, () => ({
    x: Math.round(r() * W),
    y: Math.round(r() * H),
    w: Math.round(18 + r() * 40),
    h: Math.round(12 + r() * 26),
  }));
  const park = { x: Math.round(r() * 250), y: Math.round(r() * 90) };
  const waterX = W - 70 - r() * 40;
  const roadsV = [60 + r() * 60, 190 + r() * 40, 310 + r() * 50].map((x) => `M${x.toFixed(0)} 0 L${(x + r() * 30 - 15).toFixed(0)} ${H}`);
  const roadsH = [40 + r() * 30, 110 + r() * 40].map((y) => `M0 ${y.toFixed(0)} L${W} ${(y + r() * 24 - 12).toFixed(0)}`);
  const main = `M0 ${H - 30} C 140 ${H - 46}, 260 ${H - 10}, ${W} ${H - 40}`;

  const road = (d: string, w: number, k: number) => (
    <g key={k}>
      <path d={d} className="c" strokeWidth={w + 2} />
      <path d={d} className="r" strokeWidth={w} />
    </g>
  );

  return (
    <svg className="map" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" role="img" aria-label={label ? `Map of ${label}` : "Map"}>
      <rect className="g" width={W} height={H} />
      <rect className="p" x={park.x} y={park.y} width={90} height={60} rx={6} />
      {blocks.map((b, i) => (
        <rect key={i} className="b" x={b.x} y={b.y} width={b.w} height={b.h} rx={2} />
      ))}
      <path className="w" strokeWidth={22} d={`M${waterX} -10 C ${W - 40} 60, ${W - 110} 120, ${W - 60} ${H + 10}`} />
      {[...roadsV, ...roadsH].map((d, i) => road(d, 5, i))}
      {road(main, 9, 99)}
      {pin && (
        <>
          <circle className="pin" cx={W / 2} cy={H / 2} r={44} opacity={0.1} />
          <g transform={`translate(${W / 2 - 14} ${H / 2 - 38})`}>
            <path className="pin" d="M14 0a14 14 0 0 1 14 14c0 10-14 24-14 24S0 24 0 14A14 14 0 0 1 14 0z" />
            <circle cx={14} cy={14} r={5} fill="#fff" />
          </g>
        </>
      )}
      {label && pin && (
        <text className="lbl" x={44} y={H - 12} fontSize={12} fontWeight={600}>
          {label}
        </text>
      )}
    </svg>
  );
}
