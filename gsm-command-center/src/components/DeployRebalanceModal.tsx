import React, { useState } from 'react';
import { Zone, RebalanceCommand, Language } from '../types';
import { X, Rocket, ArrowRight, ShieldCheck, Car } from 'lucide-react';

interface DeployRebalanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  zones: Zone[];
  lang: Language;
  onDeploy: (command: RebalanceCommand) => void;
}

export const DeployRebalanceModal: React.FC<DeployRebalanceModalProps> = ({
  isOpen,
  onClose,
  zones,
  lang,
  onDeploy
}) => {
  const [sourceId, setSourceId] = useState(zones[0]?.id || 'tay-ho');
  const [targetId, setTargetId] = useState(zones[2]?.id || 'ba-dinh');
  const [vf8Count, setVf8Count] = useState(5);
  const [vf5Count, setVf5Count] = useState(5);
  const [vfe34Count, setVfe34Count] = useState(0);
  const [subsidy, setSubsidy] = useState('Trợ giá 30%');

  if (!isOpen) return null;

  const sourceZone = zones.find(z => z.id === sourceId) || zones[0];
  const targetZone = zones.find(z => z.id === targetId) || zones[1];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (sourceId === targetId) {
      alert(lang === 'vi' ? 'Khu vực nguồn và đích không được trùng nhau!' : 'Source and target zones cannot be identical!');
      return;
    }

    const totalVehicles = vf8Count + vf5Count + vfe34Count;
    if (totalVehicles <= 0) {
      alert(lang === 'vi' ? 'Vui lòng chọn ít nhất 1 xe để điều chuyển!' : 'Please select at least 1 vehicle!');
      return;
    }

    const newCmd: RebalanceCommand = {
      id: `CMD-${Math.floor(8925 + Math.random() * 50)}`,
      sourceZoneId: sourceZone.id,
      targetZoneId: targetZone.id,
      sourceName: lang === 'vi' ? sourceZone.name : sourceZone.nameEn,
      targetName: lang === 'vi' ? targetZone.name : targetZone.nameEn,
      sourceRemainingFleet: `${sourceZone.activeFleet - totalVehicles}/${sourceZone.activeFleet} xe còn lại`,
      fleetAllocation: {
        ...(vf8Count > 0 && { VF8: vf8Count }),
        ...(vf5Count > 0 && { VF5: vf5Count }),
        ...(vfe34Count > 0 && { VFe34: vfe34Count }),
      },
      subsidy: subsidy ? subsidy : undefined,
      eta: `${Math.floor(6 + Math.random() * 8)}p`,
      status: 'active',
      createdTime: 'Vừa tạo'
    };

    onDeploy(newCmd);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[160] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-white/80 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="p-3 bg-[#10b981]/20 text-[#006c49] rounded-xl border border-[#006c49]/20">
            <Rocket className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#1b1b1b]">
              {lang === 'vi' ? 'Triển khai Lệnh Điều chuyển' : 'Deploy Rebalance Command'}
            </h2>
            <p className="text-xs text-gray-500 font-mono">
              {lang === 'vi' ? 'Tạo lệnh điều phối xe điện VinFast giữa các quận Hà Nội' : 'Create VinFast EV dispatch order across Hanoi districts'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Source & Target Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                {lang === 'vi' ? 'Khu vực Nguồn (Dư thừa)' : 'Source Zone (Surplus)'}
              </label>
              <select
                value={sourceId}
                onChange={(e) => setSourceId(e.target.value)}
                className="w-full h-9 px-3 bg-white border border-gray-200 rounded-lg text-xs font-bold text-[#006c49] focus:ring-2 focus:ring-[#26fedc]"
              >
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {lang === 'vi' ? z.name : z.nameEn} ({z.surplusCount > 0 ? `+${z.surplusCount}` : z.surplusCount})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                {lang === 'vi' ? 'Khu vực Đích (Thiếu hụt)' : 'Target Zone (Deficit)'}
              </label>
              <select
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                className="w-full h-9 px-3 bg-white border border-gray-200 rounded-lg text-xs font-bold text-[#ba1a1a] focus:ring-2 focus:ring-[#26fedc]"
              >
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {lang === 'vi' ? z.name : z.nameEn} ({z.surplusCount > 0 ? `+${z.surplusCount}` : z.surplusCount})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Vehicle Selection Sliders */}
          <div>
            <div className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-2 flex justify-between">
              <span>{lang === 'vi' ? 'Phân bổ mẫu xe VinFast' : 'EV Vehicle Allocation'}</span>
              <span className="font-mono text-[#006c49]">
                {lang === 'vi' ? 'Tổng:' : 'Total:'} {vf8Count + vf5Count + vfe34Count} {lang === 'vi' ? 'xe' : 'EVs'}
              </span>
            </div>

            <div className="space-y-3 bg-gray-50 p-3 rounded-xl border border-gray-100">
              <div>
                <div className="flex justify-between text-xs mb-1 font-semibold text-gray-700">
                  <span>VinFast VF 8 (Luxury SUV)</span>
                  <span className="font-mono">{vf8Count} xe</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="20"
                  value={vf8Count}
                  onChange={(e) => setVf8Count(Number(e.target.value))}
                  className="w-full accent-[#006c49] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1 font-semibold text-gray-700">
                  <span>VinFast VF 5 (City Compact)</span>
                  <span className="font-mono">{vf5Count} xe</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="20"
                  value={vf5Count}
                  onChange={(e) => setVf5Count(Number(e.target.value))}
                  className="w-full accent-[#006c49] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1 font-semibold text-gray-700">
                  <span>VinFast VF e34 (Electric Crossover)</span>
                  <span className="font-mono">{vfe34Count} xe</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="15"
                  value={vfe34Count}
                  onChange={(e) => setVfe34Count(Number(e.target.value))}
                  className="w-full accent-[#006c49] cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Subsidy / Driver Policy Selection */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              {lang === 'vi' ? 'Chính sách trợ giá tài xế' : 'Driver Subsidy Policy'}
            </label>
            <select
              value={subsidy}
              onChange={(e) => setSubsidy(e.target.value)}
              className="w-full h-9 px-3 bg-white border border-gray-200 rounded-lg text-xs font-medium text-gray-800"
            >
              <option value="Trợ giá 40%">Trợ giá 40% (Giờ cao điểm khẩn cấp)</option>
              <option value="Trợ giá 30%">Trợ giá 30% (Tiêu chuẩn)</option>
              <option value="Trợ giá 20%">Trợ giá 20% (Chuyển vùng thông thường)</option>
              <option value="">Không áp dụng trợ giá</option>
            </select>
          </div>

          {/* Modal Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium text-xs transition-colors"
            >
              {lang === 'vi' ? 'Hủy' : 'Cancel'}
            </button>

            <button
              type="submit"
              className="flex-1 py-2.5 btn-primary-neon rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg"
            >
              <Rocket className="w-4 h-4 text-[#26fedc]" />
              <span>{lang === 'vi' ? 'Phát lệnh ngay' : 'Dispatch Now'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
