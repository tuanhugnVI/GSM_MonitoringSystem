import React, { useState, useEffect } from 'react';
import { Zone, RebalanceCommand, Language, ForecastTime } from '../types';
import { Zap, Truck, AlertTriangle } from 'lucide-react';

interface MapAreaProps {
  zones: Zone[];
  selectedZoneId: string | null;
  onSelectZone: (zone: Zone) => void;
  commands: RebalanceCommand[];
  lang: Language;
  layerToggles: {
    hexGrid: boolean;
    flowArcs: boolean;
    chargers: boolean;
  };
  forecastTime: ForecastTime;
}

export const MapArea: React.FC<MapAreaProps> = ({
  zones,
  selectedZoneId,
  onSelectZone,
  commands,
  lang,
  layerToggles,
  forecastTime
}) => {
  const [hoveredZone, setHoveredZone] = useState<Zone | null>(null);
  const [particleProgress, setParticleProgress] = useState(0);

  // Animate flow particles
  useEffect(() => {
    const interval = setInterval(() => {
      setParticleProgress((prev) => (prev + 0.015) % 1);
    }, 40);
    return () => clearInterval(interval);
  }, []);

  // EV Chargers mock coordinates on map canvas space (svg 0-1000 x 0-800 scale)
  const evChargers = [
    { id: 'ch-1', name: 'Vincom Ba Đình (180kW)', x: 530, y: 350, status: 'busy' },
    { id: 'ch-2', name: 'Trạm sạc Tây Hồ Waterpark', x: 440, y: 210, status: 'available' },
    { id: 'ch-3', name: 'Keangnam Landmark 72', x: 330, y: 360, status: 'available' },
    { id: 'ch-4', name: 'Vincom Mega Mall Royal City', x: 430, y: 490, status: 'busy' },
    { id: 'ch-5', name: 'Times City Hai Bà Trưng', x: 670, y: 470, status: 'available' },
  ];

  // Helper to determine hex class based on zone status & forecast time
  const getHexClass = (zone: Zone) => {
    const isSelected = selectedZoneId === zone.id;
    let baseClass = 'hex ';

    // Shift visualization slightly based on forecast time
    let effectiveStatus = zone.status;
    if (forecastTime === '+30m' && zone.id === 'cau-giay') effectiveStatus = 'deficit';
    if (forecastTime === '+60m' && zone.id === 'hoan-kiem') effectiveStatus = 'watch';

    if (effectiveStatus === 'surplus') baseClass += 'hex-surplus ';
    else if (effectiveStatus === 'deficit') baseClass += 'hex-deficit ';
    else if (effectiveStatus === 'watch') baseClass += 'hex-watch ';

    if (isSelected) baseClass += 'hex-selected ';

    return baseClass;
  };

  return (
    <div className="absolute inset-0 pt-16 md:pl-[280px] overflow-hidden pointer-events-auto bg-[#e8eaed]">
      {/* Background Hanoi Map Layer */}
      <div 
        className="w-full h-full bg-cover bg-center opacity-85 transition-opacity duration-500"
        style={{
          backgroundImage: `url('https://lh3.googleusercontent.com/aida-public/AB6AXuBq79I6P__3WvbDO8LW3BcqnN5YEtrbJHohJpqu0vQxeXpLX7CRjJRXeCmjgpTOmq-ZGVSpvTPq9TZNexrDHEx2Dff-UKqFhwA8JmtO_xz7djQrWi9Q_IJ9FeFnTXeb4DPht7LwGXB90hU24kxqXcmjcHRkzGUXrd60nLzzDZj-OhWrmJwTZeRZR4i6eQpTtw1cVow3V0Ydt_-91semLNBxSQJTpm2LDPzvY8xujFNFh76HRPq0c4OQ')`
        }}
      />

      {/* SVG Overlay for H3 Hexagon Grid, Flow Arcs, and Markers */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        viewBox="0 0 1000 700"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* 1. H3 Hexagon Grid */}
        {layerToggles.hexGrid && (
          <g className="pointer-events-auto" id="hex-grid" transform="translate(0, 30)">
            {zones.map((zone) => (
              <polygon
                key={zone.id}
                points={zone.points}
                className={getHexClass(zone)}
                onClick={() => onSelectZone(zone)}
                onMouseEnter={() => setHoveredZone(zone)}
                onMouseLeave={() => setHoveredZone(null)}
              />
            ))}
          </g>
        )}

        {/* 2. Rebalance Flow Arcs & Vehicle Animations */}
        {layerToggles.flowArcs && (
          <g transform="translate(0, 30)">
            {/* Flow 1: Tay Ho (475, 228) -> Ba Dinh (550, 342) */}
            <path
              className="flow-path"
              d="M 475 228 Q 500 270 550 342"
              filter="url(#glow)"
            />

            {/* Particle Moving along Tay Ho -> Ba Dinh Curve */}
            {(() => {
              // Quadratic Bezier interpolation P0=(475,228), P1=(500,270), P2=(550,342)
              const t = particleProgress;
              const px = (1 - t) * (1 - t) * 475 + 2 * (1 - t) * t * 500 + t * t * 550;
              const py = (1 - t) * (1 - t) * 228 + 2 * (1 - t) * t * 270 + t * t * 342;
              return (
                <g transform={`translate(${px}, ${py})`}>
                  <circle r="6" fill="#26fedc" filter="url(#glow)" />
                  <circle r="3" fill="#006c49" />
                </g>
              );
            })()}

            {/* Floating Badge on Path */}
            <g transform="translate(440, 260)" className="pointer-events-auto cursor-pointer">
              <rect
                x="0"
                y="0"
                width="145"
                height="30"
                rx="15"
                fill="rgba(255,255,255,0.92)"
                stroke="#26fedc"
                strokeWidth="1.5"
                className="shadow-lg"
              />
              <text
                x="14"
                y="20"
                fill="#006c49"
                fontFamily="Inter"
                fontSize="12"
                fontWeight="700"
              >
                🚚 15 {lang === 'vi' ? 'xe' : 'EVs'} (8 min)
              </text>
            </g>

            {/* Flow 2: Cau Giay (350, 342) -> Nam Tu Liem (250, 456) */}
            <path
              className="flow-path"
              d="M 350 342 Q 310 390 250 456"
              filter="url(#glow)"
              style={{ stroke: '#10b981' }}
            />
          </g>
        )}

        {/* 3. EV Charging Stations */}
        {layerToggles.chargers && (
          <g className="pointer-events-auto">
            {evChargers.map((ch) => (
              <g
                key={ch.id}
                transform={`translate(${ch.x}, ${ch.y})`}
                className="cursor-pointer group"
              >
                <circle
                  r="12"
                  fill={ch.status === 'available' ? '#10b981' : '#c79d15'}
                  fillOpacity="0.2"
                  className="animate-ping"
                />
                <circle
                  r="8"
                  fill={ch.status === 'available' ? '#006c49' : '#c79d15'}
                  stroke="#ffffff"
                  strokeWidth="2"
                />
                <text
                  x="0"
                  y="3"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="8"
                  fontWeight="bold"
                >
                  ⚡
                </text>
              </g>
            ))}
          </g>
        )}
      </svg>

      {/* Hover Zone Tooltip */}
      {hoveredZone && (
        <div
          className="absolute z-[120] pointer-events-none glass-panel px-3 py-2 rounded-lg shadow-xl border border-white/80"
          style={{
            left: `${hoveredZone.center.x + 40}px`,
            top: `${hoveredZone.center.y - 30}px`,
          }}
        >
          <div className="font-bold text-xs text-[#006c49] flex items-center justify-between gap-2">
            <span>{lang === 'vi' ? hoveredZone.name : hoveredZone.nameEn}</span>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                hoveredZone.status === 'surplus'
                  ? 'bg-[#10b981]/20 text-[#006c49]'
                  : hoveredZone.status === 'deficit'
                  ? 'bg-[#ba1a1a]/20 text-[#ba1a1a]'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {hoveredZone.status}
            </span>
          </div>
          <div className="text-[11px] text-[#3c4a42] font-mono mt-1">
            {lang === 'vi' ? 'Đội xe hoạt động:' : 'Active Fleet:'} <strong>{hoveredZone.activeFleet}</strong> ({lang === 'vi' ? 'Chỉ tiêu' : 'Target'}: {hoveredZone.targetFleet})
          </div>
          <div className="text-[10px] text-gray-500 font-mono mt-0.5">
            VF8: {hoveredZone.models.VF8} | VF5: {hoveredZone.models.VF5} | VFe34: {hoveredZone.models.VFe34}
          </div>
        </div>
      )}
    </div>
  );
};
