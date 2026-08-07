import React, { useState } from 'react';
import { Layers, Save, Edit2 } from 'lucide-react';

export default function ZoneManagementView({ zones = [], onUpdateZoneTarget, lang = 'vi' }) {
  const [editingId, setEditingId] = useState(null);
  const [tempTarget, setTempTarget] = useState(0);
  const [tempSubsidy, setTempSubsidy] = useState(1.0);
  const [tempBudget, setTempBudget] = useState(0);

  const startEdit = (zone) => { 
    setEditingId(zone.id); 
    setTempTarget(zone.targetFleet); 
    setTempSubsidy(zone.subsidyCoefficient || 1.0);
    setTempBudget(zone.budget || 0);
  };
  
  const saveEdit = (zoneId) => { 
    // In a real app we'd pass all fields back. For now we just mock saving the target for demo, 
    // but we can pass an object back to App.jsx. Let's assume onUpdateZoneTarget takes (zoneId, {target, subsidy, budget})
    onUpdateZoneTarget(zoneId, { targetFleet: tempTarget, subsidyCoefficient: tempSubsidy, budget: tempBudget }); 
    setEditingId(null); 
  };

  const formatCurrency = (val) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);

  return (
    <div className="pt-20 pb-12 px-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/80 backdrop-blur-md p-6 rounded-2xl border border-black/5 shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-[#006c49] font-bold text-xs uppercase tracking-wider mb-1"><Layers className="w-4 h-4 text-[#10b981]" /><span>{lang === 'vi' ? 'Chính sách Khu vực' : 'District Policies'}</span></div>
          <h1 className="text-2xl font-extrabold text-[#1b1b1b]">{lang === 'vi' ? 'Quản lý Chỉ tiêu & Ngân sách' : 'Fleet Quotas & Budgeting'}</h1>
          <p className="text-xs text-gray-500 mt-1">{lang === 'vi' ? 'Thiết lập hạn mức đội xe, hệ số giá tài trợ và cấu hình ngân sách vận hành' : 'Configure fleet quotas, subsidy coefficients, and operational budgets'}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {zones.map((zone) => {
          const isEditing = editingId === zone.id;
          return (
            <div key={zone.id} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between hover:border-[#006c49]/30 transition-all">
              <div>
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-lg font-bold text-[#1b1b1b]">{lang === 'vi' ? zone.name : zone.nameEn}</h3>
                  <span className={`text-xs font-mono font-bold uppercase px-2.5 py-1 rounded-full ${zone.status === 'surplus' ? 'bg-emerald-100 text-emerald-800' : zone.status === 'deficit' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'}`}>{zone.status}</span>
                </div>
                
                <div className="space-y-3 bg-gray-50 p-4 rounded-xl border border-gray-100 mb-4 text-xs font-mono">
                  <div className="flex justify-between items-center text-gray-600">
                    <span>{lang === 'vi' ? 'Đội xe hiện tại:' : 'Active Fleet:'}</span>
                    <strong className="text-gray-900 text-sm">{zone.activeFleet} xe</strong>
                  </div>
                  
                  <div className="flex justify-between items-center text-gray-600">
                    <span>{lang === 'vi' ? 'Chỉ tiêu Quota:' : 'Target Quota:'}</span>
                    {isEditing ? (
                      <input type="number" value={tempTarget} onChange={(e) => setTempTarget(Number(e.target.value))} className="w-24 h-7 px-2 bg-white border border-[#006c49] rounded font-bold text-center text-[#006c49]" />
                    ) : (
                      <strong className="text-[#006c49] text-sm">{zone.targetFleet} xe</strong>
                    )}
                  </div>
                  
                  <div className="flex justify-between items-center text-gray-600 pt-2 border-t border-gray-200">
                    <span>{lang === 'vi' ? 'Hệ số trợ giá:' : 'Subsidy Coef:'}</span>
                    {isEditing ? (
                      <input type="number" step="0.1" value={tempSubsidy} onChange={(e) => setTempSubsidy(Number(e.target.value))} className="w-24 h-7 px-2 bg-white border border-[#006c49] rounded font-bold text-center text-[#006c49]" />
                    ) : (
                      <strong className="text-blue-700 text-sm">{zone.subsidyCoefficient || 1.0}x</strong>
                    )}
                  </div>

                  <div className="flex justify-between items-center text-gray-600 pt-2 border-t border-gray-200">
                    <span>{lang === 'vi' ? 'Ngân sách:' : 'Budget:'}</span>
                    {isEditing ? (
                      <input type="number" step="1000000" value={tempBudget} onChange={(e) => setTempBudget(Number(e.target.value))} className="w-28 h-7 px-2 bg-white border border-[#006c49] rounded font-bold text-center text-[#006c49]" />
                    ) : (
                      <strong className="text-emerald-700 text-sm">{formatCurrency(zone.budget || 0)}</strong>
                    )}
                  </div>
                </div>
              </div>
              <div className="pt-3 border-t border-gray-100">
                {isEditing ? (
                  <button onClick={() => saveEdit(zone.id)} className="w-full py-2 bg-[#006c49] text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-md"><Save className="w-4 h-4" /><span>{lang === 'vi' ? 'Lưu Cấu hình' : 'Save Config'}</span></button>
                ) : (
                  <button onClick={() => startEdit(zone)} className="w-full py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"><Edit2 className="w-3.5 h-3.5" /><span>{lang === 'vi' ? 'Chỉnh sửa' : 'Edit Config'}</span></button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
