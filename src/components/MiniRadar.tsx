import { MinimapData } from '../game/types';

interface MiniRadarProps {
  data: MinimapData;
}

export function MiniRadar({ data }: MiniRadarProps) {
  const size = 112;
  const center = size / 2;
  const scale = 1.15; // px per meter

  const toMap = (wx: number, wz: number) => ({
    x: center + (wx - data.playerX) * scale,
    y: center + (wz - data.playerZ) * scale,
  });

  // Key landmark rectangles relative to player
  const rectFor = (cx: number, cz: number, w: number, d: number) => {
    const p = toMap(cx - w / 2, cz - d / 2);
    return { x: p.x, y: p.y, width: w * scale, height: d * scale };
  };

  return (
    <div className="pointer-events-none relative h-[112px] w-[112px] overflow-hidden rounded-full border border-[#39ff14]/50 bg-[#060c09]/88">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Subtle crosshair rings */}
        <circle cx={center} cy={center} r={24} fill="none" stroke="rgba(57,255,20,0.16)" strokeWidth={1} />
        <circle cx={center} cy={center} r={44} fill="none" stroke="rgba(57,255,20,0.12)" strokeWidth={1} />

        {/* Roads */}
        <rect {...rectFor(0, 24, 80, 8)} fill="rgba(110,120,128,0.28)" />
        <rect {...rectFor(0, -45, 80, 8)} fill="rgba(110,120,128,0.28)" />
        <rect {...rectFor(-34, -10.5, 8, 77)} fill="rgba(110,120,128,0.28)" />
        <rect {...rectFor(34, -10.5, 8, 77)} fill="rgba(110,120,128,0.28)" />

        {/* Pool */}
        <rect {...rectFor(0, -19.5, 16, 9)} fill="rgba(34,211,238,0.45)" rx={2} />

        {/* Oggy's Main House */}
        <rect {...rectFor(0, 0, 24, 20)} fill="rgba(242,222,194,0.22)" stroke="rgba(242,222,194,0.5)" strokeWidth={1} />
        {/* Garage */}
        <rect {...rectFor(16, 0, 8, 12)} fill="rgba(200,200,200,0.2)" />
        {/* Neighbor Houses & Stores (all enterable) */}
        <rect {...rectFor(48, 0, 12, 11)} fill="rgba(180,140,120,0.24)" stroke="rgba(242,222,194,0.4)" strokeWidth={0.8} />
        <rect {...rectFor(-2, 41, 13, 10)} fill="rgba(218,176,198,0.24)" stroke="rgba(242,222,194,0.4)" strokeWidth={0.8} />
        <rect {...rectFor(21, 41, 11, 10)} fill="rgba(225,204,132,0.24)" stroke="rgba(242,222,194,0.4)" strokeWidth={0.8} />
        <rect {...rectFor(-47, 4, 11, 12)} fill="rgba(148,180,214,0.24)" stroke="rgba(242,222,194,0.4)" strokeWidth={0.8} />
        <rect {...rectFor(-21, 40, 11, 10)} fill="rgba(57,255,20,0.18)" stroke="rgba(57,255,20,0.55)" strokeWidth={0.9} />
        <rect {...rectFor(22, -56, 11, 9)} fill="rgba(235,165,120,0.26)" stroke="rgba(255,220,185,0.5)" strokeWidth={0.9} />
        {/* Infinite Space Wing */}
        <rect {...rectFor(-40, -4, 40, 20)} fill="rgba(57,255,20,0.14)" stroke="rgba(57,255,20,0.35)" strokeDasharray="2 2" strokeWidth={1} />
        {/* Park fountain */}
        <circle cx={toMap(0, -35.5).x} cy={toMap(0, -35.5).y} r={3.5} fill="rgba(56,189,248,0.5)" />

        {/* Traps */}
        {data.traps.map((t, i) => {
          const p = toMap(t.x, t.z);
          return <rect key={i} x={p.x - 2} y={p.y - 2} width={4} height={4} fill="#facc15" />;
        })}

        {/* Cockroaches (Joey / Dee Dee / Marky) */}
        {data.roaches.map((r) => {
          const p = toMap(r.x, r.z);
          const dx = p.x - center;
          const dy = p.y - center;
          const dist = Math.hypot(dx, dy);
          const maxR = center - 7;
          const clampedX = dist > maxR ? center + (dx / dist) * maxR : p.x;
          const clampedY = dist > maxR ? center + (dy / dist) * maxR : p.y;
          return (
            <circle
              key={r.id}
              cx={clampedX}
              cy={clampedY}
              r={r.stunned ? 4.5 : 3.8}
              fill={r.color}
              stroke="#050806"
              strokeWidth={1.2}
            />
          );
        })}

        {/* Player indicator arrow */}
        <g transform={`translate(${center}, ${center}) rotate(${(-data.playerYaw * 180) / Math.PI + 180})`}>
          <polygon points="0,-6 4.5,5 0,2.5 -4.5,5" fill="#39ff14" />
        </g>
      </svg>
    </div>
  );
}
