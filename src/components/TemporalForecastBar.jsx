import React from 'react';
import { Play, Pause, FastForward, Clock } from 'lucide-react';

export default function TemporalForecastBar({ 
  forecastTime = 'live', 
  onSelectForecast, 
  lang = 'vi',
  simulatedTimeStr = '08:00',
  speedMultiplier = 10,
  isPaused = false,
  onChangeSpeed,
  onTogglePause
}) {
  const times = [
    { id: 'live', labelVi: 'Trực tiếp', labelEn: 'Live' },
    { id: '+15m', labelVi: '+15p', labelEn: '+15m' },
    { id: '+30m', labelVi: '+30p', labelEn: '+30m' },
    { id: '+60m', labelVi: '+60p', labelEn: '+60m' },
  ];

  const multipliers = [1, 10, 60, 300];

  return (
    <div className="pointer-events-auto absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 z-50">
      {/* Simulation Clock & Controls Bar */}
      <div className="flex items-center gap-2 bg-[#1b1b1b]/90 text-white px-4 py-1.5 rounded-full backdrop-blur-md border border-white/20 shadow-2xl">
        <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-[#00FFFF] pr-2 border-r border-white/20">
          <Clock className="w-3.5 h-3.5 animate-pulse text-[#00FFFF]" />
          <span>{simulatedTimeStr}</span>
        </div>

        {/* Play/Pause Button */}
        <button
          onClick={onTogglePause}
          className="p-1 hover:bg-white/20 rounded-full transition-colors text-white"
          title={isPaused ? 'Tiếp tục' : 'Tạm dừng'}
        >
          {isPaused ? <Play className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400" /> : <Pause className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />}
        </button>

        <div className="w-px h-3 bg-white/20" />

        {/* Speed Multipliers */}
        <div className="flex items-center gap-1">
          <FastForward className="w-3 h-3 text-gray-400" />
          {multipliers.map((m) => (
            <button
              key={m}
              onClick={() => onChangeSpeed && onChangeSpeed(m)}
              className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-md transition-all ${
                speedMultiplier === m
                  ? 'bg-[#006C7A] text-white border border-[#00FFFF]/50'
                  : 'text-gray-300 hover:bg-white/10'
              }`}
            >
              {m}x
            </button>
          ))}
        </div>
      </div>

      {/* Projection Times Bar */}
      <div className="glass-panel rounded-full px-5 py-1.5 flex items-center gap-4 shadow-xl border border-white/80">
        {times.map((item, index) => {
          const isActive = forecastTime === item.id;
          return (
            <React.Fragment key={item.id}>
              {index > 0 && <div className="w-6 h-px bg-[#BBC8CA]/50" />}
              <button
                onClick={() => onSelectForecast(item.id)}
                className={`font-mono text-xs font-bold transition-all px-3 py-1 rounded-full ${
                  isActive
                    ? 'text-[#006C7A] bg-[#006C7A]/15 border border-[#006C7A]/40 shadow-[0_0_10px_rgba(0, 188, 212,0.25)]'
                    : 'text-[#6C7A7C] hover:text-[#1b1b1b]'
                }`}
              >
                {lang === 'vi' ? item.labelVi : item.labelEn}
              </button>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
