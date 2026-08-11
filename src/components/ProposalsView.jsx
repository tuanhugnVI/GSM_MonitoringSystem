import React, { useState } from 'react';
import { Sparkles, CheckCircle2, XCircle, ArrowRight, AlertTriangle, UserCheck } from 'lucide-react';
import { DEFAULT_POLICY } from '../services/policyService';

/** Đọc số phần trăm từ chuỗi kiểu "+8.1%" để so với ngưỡng chính sách. */
function docRoi(chuoi) {
  const so = parseFloat(String(chuoi || '').replace('%', ''));
  return Number.isFinite(so) ? so : null;
}

function ProposalCard({ prop, policy, onApprove, onReject, lang }) {
  const isPending = prop.status === 'pending';
  const isApproved = prop.status === 'approved';

  // Human-in-the-loop: điều phối viên tự chọn mức giá và gói huy động.
  const goiMacDinh = policy.mobilizationPackages[0];
  const [surge, setSurge] = useState(1.0);
  const [tenGoi, setTenGoi] = useState(goiMacDinh?.name || '');
  const [dangGui, setDangGui] = useState(false);

  const goiDangChon = policy.mobilizationPackages.find(p => p.name === tenGoi) || goiMacDinh;

  const roi = docRoi(prop.ffrGain);
  const duoiNguong = roi !== null && roi < policy.minRoiPercent;
  const vuotTranXe = prop.vehicleCount > policy.maxVehiclesPerDispatch;

  const handleApprove = async () => {
    setDangGui(true);
    await onApprove(prop.id, {
      surge,
      packageName: goiDangChon?.name || null,
      subsidyPercent: goiDangChon?.subsidy_percent ?? 0,
    });
    setDangGui(false);
  };

  return (
    <div className={`bg-white rounded-2xl p-5 shadow-md border transition-all flex flex-col justify-between ${isApproved ? 'border-emerald-300 ring-1 ring-emerald-200' : 'border-gray-100 hover:border-[#006c49]/30'}`}>
      <div>
        <div className="flex justify-between items-start mb-3">
          <span className="text-xs font-mono font-bold text-[#006c49] bg-[#006c49]/10 px-2.5 py-1 rounded-lg">{prop.id}</span>
          <span className={`text-xs font-bold font-mono px-2.5 py-1 rounded-full uppercase ${isApproved ? 'bg-emerald-100 text-emerald-800' : isPending ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'}`}>{prop.status}</span>
        </div>
        <h3 className="font-bold text-base text-[#1b1b1b] mb-3">{prop.title}</h3>

        <div className="bg-gray-50 p-3 rounded-xl border border-gray-100 mb-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-gray-600">{prop.sourceZone}</span>
            <ArrowRight className="w-4 h-4 text-[#006c49]" />
            <span className="text-[#006c49] font-bold">{prop.targetZone}</span>
          </div>
          <div className="flex justify-between items-center text-xs font-mono pt-2 border-t border-gray-200">
            <div><span className="text-gray-400">Số lượng: </span><strong className="text-gray-900">{prop.vehicleCount} xe</strong></div>
            <div><span className="text-gray-400">FFR: </span><strong className="text-emerald-600">{prop.ffrGain}</strong></div>
            <div><span className="text-gray-400">ETA: </span><strong className="text-[#006c49]">{prop.etaReduction}</strong></div>
          </div>
        </div>

        <div className="mb-4 space-y-1.5">
          <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Lý do đề xuất</div>
          <ul className="text-xs space-y-1 text-gray-600">
            {(prop.reasoning || []).map((r, i) => (
              <li key={i} className="flex items-start gap-1.5"><span className="text-[#006c49] font-bold">•</span><span>{r}</span></li>
            ))}
          </ul>
        </div>

        {isPending && (
          <div className="mb-4 rounded-xl border border-[#006c49]/20 bg-[#006c49]/[0.03] p-3 space-y-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#006c49] uppercase tracking-wider">
              <UserCheck className="w-3.5 h-3.5" />
              <span>Điều phối viên quyết định</span>
            </div>

            <div>
              <div className="flex justify-between items-baseline mb-1">
                <label className="text-xs font-semibold text-gray-700">Giá động</label>
                <span className="text-sm font-bold font-mono text-[#006c49]">{surge.toFixed(1)}x</span>
              </div>
              <input
                type="range" min="1" max={policy.maxSurgeMultiplier} step="0.1" value={surge}
                onChange={(e) => setSurge(Number(e.target.value))}
                className="w-full accent-[#006c49]"
              />
              <div className="flex justify-between text-[10px] text-gray-400 font-mono">
                <span>1.0x (giữ giá)</span>
                <span>trần {policy.maxSurgeMultiplier}x</span>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-700 block mb-1">Gói huy động</label>
              <select
                value={tenGoi} onChange={(e) => setTenGoi(e.target.value)}
                className="w-full h-9 px-2 bg-white border border-gray-200 rounded-lg text-xs outline-none focus:border-[#006c49] transition"
              >
                {policy.mobilizationPackages.map(p => (
                  <option key={p.name} value={p.name}>
                    {p.name} — {p.vehicles} xe, trợ giá {p.subsidy_percent}%
                  </option>
                ))}
              </select>
            </div>

            {(duoiNguong || vuotTranXe) && (
              <div className="flex items-start gap-1.5 text-[11px] text-red-700 bg-red-50 border border-red-100 rounded-lg p-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  {duoiNguong && `ROI ${roi}% thấp hơn ngưỡng chính sách ${policy.minRoiPercent}%. `}
                  {vuotTranXe && `Số xe (${prop.vehicleCount}) vượt trần ${policy.maxVehiclesPerDispatch} xe mỗi lệnh. `}
                  Cân nhắc kỹ trước khi duyệt.
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-gray-100 flex gap-2">
        {isPending ? (
          <>
            <button onClick={() => onReject(prop.id)} disabled={dangGui}
              className="flex-1 py-2 px-3 bg-gray-100 hover:bg-red-50 text-gray-600 hover:text-red-600 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1 disabled:opacity-50">
              <XCircle className="w-4 h-4" /><span>Từ chối</span>
            </button>
            <button onClick={handleApprove} disabled={dangGui}
              className="flex-1 py-2 px-3 btn-primary-neon rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1 shadow-md disabled:opacity-60">
              <CheckCircle2 className="w-4 h-4 text-[#26fedc]" />
              <span>{dangGui ? 'Đang lưu...' : 'Phê duyệt'}</span>
            </button>
          </>
        ) : isApproved ? (
          <div className="w-full text-center py-2 text-xs font-bold text-emerald-700 bg-emerald-50 rounded-xl">
            ✓ Đã phê duyệt và ghi vào lịch sử
          </div>
        ) : (
          <div className="w-full text-center py-2 text-xs font-bold text-red-700 bg-red-50 rounded-xl">
            Đã từ chối
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProposalsView({ proposals = [], onApprove, onReject, policy = DEFAULT_POLICY, lang = 'vi' }) {
  const chuaDuyet = proposals.filter(p => p.status === 'pending').length;

  return (
    <div className="pt-20 pb-12 px-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/80 backdrop-blur-md p-6 rounded-2xl border border-black/5 shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-[#006c49] font-bold text-xs uppercase tracking-wider mb-1">
            <Sparkles className="w-4 h-4 text-[#10b981]" /><span>Động cơ AI Agent</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#1b1b1b]">Danh sách Đề xuất Điều chuyển</h1>
          <p className="text-xs text-gray-500 mt-1">
            AI tính phương án, điều phối viên chốt mức giá và gói huy động trước khi lệnh được phát đi.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 bg-amber-50 border border-amber-200 rounded-xl text-center">
            <div className="text-[10px] text-amber-800 font-bold uppercase">Chờ duyệt</div>
            <div className="text-lg font-bold font-mono text-amber-700">{chuaDuyet}</div>
          </div>
          <div className="px-4 py-2 bg-emerald-50 border border-emerald-200 rounded-xl text-center">
            <div className="text-[10px] text-emerald-800 font-bold uppercase">Đã duyệt</div>
            <div className="text-lg font-bold font-mono text-[#006c49]">
              {proposals.filter(p => p.status === 'approved').length} / {proposals.length}
            </div>
          </div>
        </div>
      </div>

      {proposals.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
          <p className="text-sm text-gray-500">
            Chưa có đề xuất nào. Khi hệ thống phát hiện bất thường, AI Agent sẽ tự tính phương án và hiện ở đây.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {proposals.map((prop) => (
            <ProposalCard key={prop.id} prop={prop} policy={policy}
              onApprove={onApprove} onReject={onReject} lang={lang} />
          ))}
        </div>
      )}
    </div>
  );
}
