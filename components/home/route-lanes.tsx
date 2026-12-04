const LANES = [
  { name: 'Uber', y: 34, d: 'M28 100 C 90 100, 90 34, 160 34 S 270 100, 332 100' },
  { name: 'Ola', y: 100, d: 'M28 100 L 332 100' },
  { name: 'Rapido', y: 166, d: 'M28 100 C 90 100, 90 166, 160 166 S 270 100, 332 100' },
];

/** One route in, three providers, one destination. Decorative: shows no fares. */
export function RouteLanes({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 200"
      role="img"
      aria-label="One route from pickup to drop, compared across Uber, Ola and Rapido"
      className={className}
    >
      {LANES.map((lane, i) => (
        <g key={lane.name}>
          <path
            className="lane"
            style={{ animationDelay: `${i * 0.12}s` }}
            d={lane.d}
            pathLength={1}
            fill="none"
            stroke="#1d1703"
            strokeWidth={12}
            strokeLinecap="round"
          />
          <path
            d={lane.d}
            fill="none"
            stroke="#ffc52e"
            strokeWidth={1.5}
            strokeDasharray="6 8"
          />
          <rect x={138} y={lane.y - 15} width={84} height={30} rx={15} fill="#fff" stroke="#1d1703" strokeWidth={2.5} />
          <text x={180} y={lane.y + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill="#1d1703">
            {lane.name}
          </text>
        </g>
      ))}
      <circle cx={28} cy={100} r={15} fill="#fff" stroke="#1d1703" strokeWidth={7} />
      <rect x={317} y={85} width={30} height={30} rx={6} fill="#1d1703" stroke="#fff" strokeWidth={4} />
      <g fontSize={13} fontWeight={700} fill="#1d1703" textAnchor="middle">
        <text x={28} y={138}>Pickup</text>
        <text x={332} y={138}>Drop</text>
      </g>
    </svg>
  );
}
