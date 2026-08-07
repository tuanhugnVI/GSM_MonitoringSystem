import React from 'react';
import { ForecastTime, Language } from '../types';

interface TemporalForecastBarProps {
  forecastTime: ForecastTime;
  onSelectForecast: (time: ForecastTime) => void;
  lang: Language;
}

export const TemporalForecastBar: React.FC<TemporalForecastBarProps> = ({
  forecastTime,
  onSelectForecast,
  lang
}) => {
  const times: { id: ForecastTime; labelVi: string; labelEn: string }[] = [
    { id: 'live', labelVi: 'Trực tiếp', labelEn: 'Live' },
    { id: '+15m', labelVi: '+15p', labelEn: '+15m' },
    { id: '+30m', labelVi: '+30p', labelEn: '+30m' },
    { id: '+60m', labelVi: '+60p', labelEn: '+60m' },
  ];

  return (
    <div className="pointer-events-auto absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 z-50">
      <div className="font-mono text-[10px] text-[#3c4a42] bg-white/90 px-3 py-1 rounded-md backdrop-blur border border-white/60 shadow-sm uppercase tracking-widest font-bold">
        {lang === 'vi' ? 'Thanh Dự báo (Temporal Forecast)' : 'Temporal Forecast Projection'}
      </div>

      <div className="glass-panel rounded-full px-5 py-2 flex items-center gap-4 shadow-xl border border-white/80">
        {times.map((item, index) => {
          const isActive = forecastTime === item.id;
          return (
            <React.Fragment key={item.id}>
              {index > 0 && <div className="w-6 h-px bg-[#bbcabf]/50" />}
              <button
                onClick={() => onSelectForecast(item.id)}
                className={`font-mono text-xs font-bold transition-all px-3 py-1 rounded-full ${
                  isActive
                    ? 'text-[#006c49] bg-[#006c49]/15 border border-[#006c49]/40 shadow-[0_0_10px_rgba(16,185,129,0.25)]'
                    : 'text-[#6c7a71] hover:text-[#1b1b1b]'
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
};
