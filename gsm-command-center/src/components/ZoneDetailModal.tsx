import React from 'react';
import { Zone, Language } from '../types';
import { X, BatteryCharging, Car, TrendingUp, CloudSun, ShieldAlert, ArrowUpRight } from 'lucide-react';

interface ZoneDetailModalProps {
  zone: Zone | null;
  onClose: () => void;
  lang: Language;
  onQuickDispatch: (zone: Zone) => void;
}

export const ZoneDetailModal: React.FC<ZoneDetailModalProps> = ({
  zone,
  onClose,
  lang,
  onQuickDispatch
}) => {
  if (!zone) return null;

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-white/80 relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-4">
          <div
            className={`p-3 rounded-xl ${
              zone.status === 'surplus'
                ? 'bg-emerald-100 text-emerald-800'
                : zone.status === 'deficit'
                ? 'bg-red-100 text-red-800'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            <Car className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#1b1b1b]">
              {lang === 'vi' ? zone.name : zone.nameEn}
            </h2>
            <div className="flex items-center gap-2 mt-0.5">
              <span
                className={`text-xs font-mono font-bold uppercase px-2 py-0.5 rounded ${
                  zone.status === 'surplus'
                    ? 'bg-emerald-100 text-emerald-800'
                    : zone.status === 'deficit'
                    ? 'bg-red-100 text-red-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {zone.status}
              </span>
              <span className="text-xs text-gray-500 font-mono">
                {lang === 'vi' ? 'Chỉ số nhu cầu:' : 'Demand Index:'} {zone.demandIndex}/100
              </span>
            </div>
          </div>
        </div>

        {/* Description */}
        <p className="text-xs text-gray-600 mb-5 bg-gray-50 p-3 rounded-xl border border-gray-100">
          {zone.description}
        </p>

        {/* Fleet Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
          <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 text-center">
            <div className="text-[11px] text-gray-500 mb-1">{lang === 'vi' ? 'Đội xe hiện tại' : 'Active Fleet'}</div>
            <div className="text-lg font-bold text-[#006c49] font-mono">{zone.activeFleet}</div>
          </div>

          <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 text-center">
            <div className="text-[11px] text-gray-500 mb-1">{lang === 'vi' ? 'Chỉ tiêu cần có' : 'Target Quota'}</div>
            <div className="text-lg font-bold text-[#1b1b1b] font-mono">{zone.targetFleet}</div>
          </div>

          <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 text-center col-span-2 sm:col-span-1">
            <div className="text-[11px] text-gray-500 mb-1">{lang === 'vi' ? 'Chênh lệch' : 'Balance Gap'}</div>
            <div
              className={`text-lg font-bold font-mono ${
                zone.surplusCount >= 0 ? 'text-emerald-600' : 'text-red-600'
              }`}
            >
              {zone.surplusCount > 0 ? `+${zone.surplusCount}` : zone.surplusCount}
            </div>
          </div>
        </div>

        {/* EV Model Breakdown */}
        <div className="mb-6">
          <div className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-2 flex items-center justify-between">
            <span>{lang === 'vi' ? 'Phân bổ mẫu xe VinFast' : 'VinFast EV Models'}</span>
            <span className="text-[11px] font-mono font-normal text-gray-500">
              {lang === 'vi' ? 'Thời tiết' : 'Weather'}: {zone.weather.temp}°C, {zone.weather.condition}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <div className="p-2.5 bg-emerald-50/50 border border-emerald-100 rounded-lg text-center">
              <div className="text-[10px] text-emerald-800 font-bold">VF 8</div>
              <div className="text-sm font-bold font-mono text-[#006c49]">{zone.models.VF8}</div>
            </div>

            <div className="p-2.5 bg-emerald-50/50 border border-emerald-100 rounded-lg text-center">
              <div className="text-[10px] text-emerald-800 font-bold">VF 5</div>
              <div className="text-sm font-bold font-mono text-[#006c49]">{zone.models.VF5}</div>
            </div>

            <div className="p-2.5 bg-emerald-50/50 border border-emerald-100 rounded-lg text-center">
              <div className="text-[10px] text-emerald-800 font-bold">VF e34</div>
              <div className="text-sm font-bold font-mono text-[#006c49]">{zone.models.VFe34}</div>
            </div>

            <div className="p-2.5 bg-emerald-50/50 border border-emerald-100 rounded-lg text-center">
              <div className="text-[10px] text-emerald-800 font-bold">VF 9</div>
              <div className="text-sm font-bold font-mono text-[#006c49]">{zone.models.VF9}</div>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium text-xs transition-colors"
          >
            {lang === 'vi' ? 'Đóng' : 'Close'}
          </button>
          
          <button
            onClick={() => {
              onQuickDispatch(zone);
              onClose();
            }}
            className="flex-1 py-2.5 btn-primary-neon rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg"
          >
            <span>{lang === 'vi' ? 'Tạo lệnh điều chuyển' : 'Create Dispatch'}</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
