import React, { useState, useEffect } from 'react';
import { SlidersHorizontal, Save, Plus, Trash2, RotateCcw } from 'lucide-react';
import { DEFAULT_POLICY } from '../services/policyService';

/**
 * Chính sách vận hành - MỘT bản áp cho toàn bộ khu vực.
 *
 * Thay cho màn hình cũ mỗi khu vực một thẻ cấu hình riêng. Chỉ giữ những tham
 * số có tác dụng thật, mỗi ô đều ghi rõ nó ảnh hưởng tới đâu để điều phối viên
 * biết mình đang chỉnh cái gì.
 */

function Field({ label, hint, unit, children }) {
  return (
    <div className="py-4 border-b border-gray-100 last:border-0 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 sm:gap-6 items-start">
      <div>
        <div className="text-sm font-semibold text-[#1b1b1b]">{label}</div>
        <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{hint}</p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {children}
        {unit && <span className="text-xs text-gray-400 font-mono w-16">{unit}</span>}
      </div>
    </div>
  );
}

const numberInput =
  'w-32 h-9 px-3 bg-white border border-gray-200 rounded-lg font-mono text-sm text-right ' +
  'outline-none focus:border-[#006c49] focus:ring-1 focus:ring-[#006c49] transition';

export default function PolicyView({ policy, onSave, lang = 'vi' }) {
  const [draft, setDraft] = useState(policy);
  const [isSaving, setIsSaving] = useState(false);
  const [savedNote, setSavedNote] = useState(null);

  useEffect(() => { setDraft(policy); }, [policy]);

  const set = (key, value) => setDraft(prev => ({ ...prev, [key]: value }));

  const setPackage = (idx, key, value) => {
    setDraft(prev => ({
      ...prev,
      mobilizationPackages: prev.mobilizationPackages.map(
        (p, i) => (i === idx ? { ...p, [key]: value } : p)
      ),
    }));
  };

  const addPackage = () => setDraft(prev => ({
    ...prev,
    mobilizationPackages: [...prev.mobilizationPackages, { name: 'Gói mới', vehicles: 10, subsidy_percent: 0 }],
  }));

  const removePackage = (idx) => setDraft(prev => ({
    ...prev,
    mobilizationPackages: prev.mobilizationPackages.filter((_, i) => i !== idx),
  }));

  const handleSave = async () => {
    setIsSaving(true);
    setSavedNote(null);
    const err = await onSave(draft);
    setIsSaving(false);
    setSavedNote(err ? `Lưu thất bại: ${err.message}` : 'Đã lưu chính sách.');
  };

  return (
    <div className="pt-20 pb-12 px-6 max-w-4xl mx-auto space-y-6">
      <div className="bg-white/80 backdrop-blur-md p-6 rounded-2xl border border-black/5 shadow-sm">
        <div className="flex items-center gap-2 text-[#006c49] font-bold text-xs uppercase tracking-wider mb-1">
          <SlidersHorizontal className="w-4 h-4 text-[#10b981]" />
          <span>Chính sách vận hành</span>
        </div>
        <h1 className="text-2xl font-extrabold text-[#1b1b1b]">Một chính sách cho toàn thành phố</h1>
        <p className="text-xs text-gray-500 mt-1">
          Áp dụng cho tất cả khu vực. Các tham số dưới đây trực tiếp chi phối cách AI Agent
          tính hiệu quả tài chính và giới hạn quyền duyệt lệnh của điều phối viên.
        </p>
      </div>

      {/* Tham số đi vào phép tính của Agent */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h2 className="text-sm font-bold text-[#1b1b1b] mb-1">Cơ sở tính hiệu quả</h2>
        <p className="text-xs text-gray-500 mb-2">
          Hai con số này đi thẳng vào công thức ROI mà OR-Tools dùng để chọn phương án điều xe.
        </p>

        <Field
          label="Chi phí xe chạy rỗng"
          hint="Chi phí bỏ ra cho mỗi ki-lô-mét xe di chuyển mà không chở khách. Đặt cao lên thì Agent ưu tiên điều xe từ khu vực gần."
          unit="VNĐ/km"
        >
          <input type="number" step="1000" min="0" className={numberInput}
            value={draft.costPerKmVnd}
            onChange={(e) => set('costPerKmVnd', Number(e.target.value))} />
        </Field>

        <Field
          label="Doanh thu bình quân mỗi cuốc"
          hint="Doanh thu kỳ vọng thu về từ một chuyến được đáp ứng thêm. Đặt thấp xuống thì Agent dè dặt hơn khi đề xuất điều xe đường dài."
          unit="VNĐ/cuốc"
        >
          <input type="number" step="5000" min="0" className={numberInput}
            value={draft.revenuePerRideVnd}
            onChange={(e) => set('revenuePerRideVnd', Number(e.target.value))} />
        </Field>
      </div>

      {/* Giới hạn quyền duyệt */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h2 className="text-sm font-bold text-[#1b1b1b] mb-1">Giới hạn khi duyệt lệnh</h2>
        <p className="text-xs text-gray-500 mb-2">
          Chặn trần cho thao tác thủ công, tránh một quyết định vội vàng gây thiệt hại lớn.
        </p>

        <Field
          label="Trần giá động"
          hint="Hệ số nhân giá tối đa mà điều phối viên được phép áp. Giữ mức vừa phải để không mất thiện cảm của khách."
          unit="lần"
        >
          <input type="number" step="0.1" min="1" max="5" className={numberInput}
            value={draft.maxSurgeMultiplier}
            onChange={(e) => set('maxSurgeMultiplier', Number(e.target.value))} />
        </Field>

        <Field
          label="Ngưỡng ROI tối thiểu"
          hint="Đề xuất có ROI thấp hơn mức này sẽ bị cảnh báo đỏ trước khi duyệt. Đặt 0 nghĩa là chỉ cần không lỗ."
          unit="%"
        >
          <input type="number" step="1" className={numberInput}
            value={draft.minRoiPercent}
            onChange={(e) => set('minRoiPercent', Number(e.target.value))} />
        </Field>

        <Field
          label="Trần số xe mỗi lệnh"
          hint="Số xe tối đa cho một lệnh điều động, tránh rút cạn khu vực nguồn."
          unit="xe"
        >
          <input type="number" step="5" min="1" className={numberInput}
            value={draft.maxVehiclesPerDispatch}
            onChange={(e) => set('maxVehiclesPerDispatch', Number(e.target.value))} />
        </Field>
      </div>

      {/* Gói huy động */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div>
            <h2 className="text-sm font-bold text-[#1b1b1b]">Gói huy động</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Điều phối viên chọn một gói khi duyệt đề xuất. Mức trợ giá là phần thưởng thêm
              cho tài xế chấp nhận di chuyển sang khu vực thiếu xe.
            </p>
          </div>
          <button onClick={addPackage}
            className="shrink-0 flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#006c49] border border-[#006c49]/30 rounded-lg hover:bg-[#006c49]/5 transition">
            <Plus className="w-3.5 h-3.5" /> Thêm gói
          </button>
        </div>

        <div className="space-y-2">
          <div className="hidden sm:grid grid-cols-[1fr_7rem_7rem_2.5rem] gap-3 text-[11px] font-bold text-gray-400 uppercase tracking-wider px-1">
            <span>Tên gói</span><span className="text-right">Số xe</span><span className="text-right">Trợ giá</span><span />
          </div>
          {draft.mobilizationPackages.map((pkg, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-[1fr_7rem_7rem_2.5rem] gap-3 items-center bg-gray-50 rounded-xl p-2">
              <input type="text" value={pkg.name}
                onChange={(e) => setPackage(idx, 'name', e.target.value)}
                className="h-9 px-3 bg-white border border-gray-200 rounded-lg text-sm outline-none focus:border-[#006c49] transition" />
              <input type="number" min="1" value={pkg.vehicles}
                onChange={(e) => setPackage(idx, 'vehicles', Number(e.target.value))}
                className="h-9 px-3 bg-white border border-gray-200 rounded-lg font-mono text-sm text-right outline-none focus:border-[#006c49] transition" />
              <input type="number" min="0" max="100" value={pkg.subsidy_percent}
                onChange={(e) => setPackage(idx, 'subsidy_percent', Number(e.target.value))}
                className="h-9 px-3 bg-white border border-gray-200 rounded-lg font-mono text-sm text-right outline-none focus:border-[#006c49] transition" />
              <button onClick={() => removePackage(idx)} title="Xoá gói"
                className="h-9 w-9 flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 sticky bottom-4">
        <button onClick={() => setDraft(DEFAULT_POLICY)}
          className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-gray-600 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 shadow-sm transition">
          <RotateCcw className="w-3.5 h-3.5" /> Khôi phục mặc định
        </button>

        <div className="flex items-center gap-3">
          {savedNote && (
            <span className={`text-xs font-semibold ${savedNote.startsWith('Đã lưu') ? 'text-emerald-700' : 'text-red-600'}`}>
              {savedNote}
            </span>
          )}
          <button onClick={handleSave} disabled={isSaving}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#006c49] text-white rounded-xl font-bold text-sm shadow-md hover:bg-[#005a3d] disabled:opacity-60 transition">
            <Save className="w-4 h-4" />
            {isSaving ? 'Đang lưu...' : 'Lưu chính sách'}
          </button>
        </div>
      </div>
    </div>
  );
}
