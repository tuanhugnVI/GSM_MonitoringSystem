import React, { useState } from 'react';
import { Zone, Language } from '../types';
import { Layers, Save, RefreshCw, Plus, Edit2 } from 'lucide-react';

interface ZoneManagementViewProps {
  zones: Zone[];
  onUpdateZoneTarget: (zoneId: string, newTarget: number) => void;
  lang: Language;
}

export const ZoneManagementView: React.FC<ZoneManagementViewProps> = ({
  zones,
  onUpdateZoneTarget,
  lang
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tempTarget, setTempTarget] = useState<number>(0);

  const startEdit = (zone: Zone) => {
    setEditingId(zone.id);
    setTempTarget(zone.targetFleet);
  };

  const saveEdit = (zoneId: string) => {
    onUpdateZoneTarget(zoneId, tempTarget);
    setEditingId(null);
  };

  return (
    <div className="pt-20 pb-12 px-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/80 backdrop-blur-md p-6 rounded-2xl border border-black/5 shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-[#006c49] font-bold text-xs uppercase tracking-wider mb-1">
            <Layers className="w-4 h-4 text-[#10b981]" />
            <span>{lang === 'vi' ? 'Chính sách Khu vực' : 'District Policies'}</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#1b1b1b]">
            {lang === 'vi' ? 'Quản lý Chỉ tiêu Đội xe Hà Nội' : 'Hanoi Fleet Target Quotas'}
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            {lang === 'vi'
              ? 'Thiết lập ngưỡng hạn mức xe điện tối thiểu, chỉ tiêu đáp ứng dịch vụ theo từng quận huyện'
              : 'Configure minimum EV quotas, service level agreements per district'}
          </p>
        </div>
      </div>

      {/* Grid of District Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {zones.map((zone) => {
          const isEditing = editingId === zone.id;
          return (
            <div
              key={zone.id}
              className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between hover:border-[#006c49]/30 transition-all"
            >
              <div>
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-lg font-bold text-[#1b1b1b]">
                    {lang === 'vi' ? zone.name : zone.nameEn}
                  </h3>
                  <span
                    className={`text-xs font-mono font-bold uppercase px-2.5 py-1 rounded-full ${
                      zone.status === 'surplus'
                        ? 'bg-emerald-100 text-emerald-800'
                        : zone.status === 'deficit'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {zone.status}
                  </span>
                </div>

                <div className="space-y-2 bg-gray-50 p-3 rounded-xl border border-gray-100 mb-4 text-xs font-mono">
                  <div className="flex justify-between items-center text-gray-600">
                    <span>{lang === 'vi' ? 'Đội xe hiện tại:' : 'Active Fleet:'}</span>
                    <strong className="text-gray-900 text-sm">{zone.activeFleet} xe</strong>
                  </div>

                  <div className="flex justify-between items-center text-gray-600">
                    <span>{lang === 'vi' ? 'Chỉ tiêu Quota:' : 'Target Quota:'}</span>
                    {isEditing ? (
                      <input
                        type="number"
                        value={tempTarget}
                        onChange={(e) => setTempTarget(Number(e.target.value))}
                        className="w-20 h-7 px-2 bg-white border border-[#006c49] rounded font-bold text-center text-[#006c49]"
                      />
                    ) : (
                      <strong className="text-[#006c49] text-sm">{zone.targetFleet} xe</strong>
                    )}
                  </div>

                  <div className="flex justify-between items-center text-gray-600 pt-1 border-t border-gray-200">
                    <span>{lang === 'vi' ? 'Nhu cầu cao điểm:' : 'Peak Demand Score:'}</span>
                    <strong className="text-amber-700">{zone.demandIndex} / 100</strong>
                  </div>
                </div>

                <div className="text-xs text-gray-500 space-y-1 mb-4">
                  <div className="font-semibold text-gray-700">{lang === 'vi' ? 'Phân bổ mẫu xe:' : 'EV Model Allocation:'}</div>
                  <div className="flex gap-2 font-mono text-[11px]">
                    <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded border border-emerald-100">VF8: {zone.models.VF8}</span>
                    <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded border border-emerald-100">VF5: {zone.models.VF5}</span>
                    <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded border border-emerald-100">VFe34: {zone.models.VFe34}</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100">
                {isEditing ? (
                  <button
                    onClick={() => saveEdit(zone.id)}
                    className="w-full py-2 bg-[#006c49] text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-md"
                  >
                    <Save className="w-4 h-4" />
                    <span>{lang === 'vi' ? 'Lưu Chỉ tiêu' : 'Save Quota'}</span>
                  </button>
                ) : (
                  <button
                    onClick={() => startEdit(zone)}
                    className="w-full py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>{lang === 'vi' ? 'Cấu hình Chỉ tiêu' : 'Edit Quota'}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
