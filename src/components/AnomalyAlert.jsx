import React from 'react';
import { AlertTriangle, ArrowRight, Loader2 } from 'lucide-react';

/**
 * Cảnh báo bất thường dành cho điều phối viên.
 *
 * Dữ liệu thô từ mô hình ML có dạng "[ML Detected] high_ttm (Score: -0.051)" -
 * đúng về kỹ thuật nhưng người trực ca đọc không ra phải làm gì. Component này
 * dịch sang câu chuyện vận hành: chuyện gì đang xảy ra, ở đâu, tệ đến mức nào,
 * và bấm vào đâu để xử lý.
 */

const SEVERITY = {
  critical: { nhan: 'Nghiêm trọng', vien: 'border-red-600',   nen: 'bg-red-600',   chu: 'text-red-700',   nhat: 'bg-red-50' },
  high:     { nhan: 'Khẩn',         vien: 'border-red-500',   nen: 'bg-red-500',   chu: 'text-red-600',   nhat: 'bg-red-50' },
  medium:   { nhan: 'Cần theo dõi', vien: 'border-amber-500', nen: 'bg-amber-500', chu: 'text-amber-700', nhat: 'bg-amber-50' },
};

/** Mỗi loại bất thường kể thành một câu người thường hiểu được. */
function moTa(anomaly) {
  const m = anomaly.metrics || {};
  const thieu = Math.max(0, (m.requests || 0) - (m.idle || 0));

  switch (anomaly.type) {
    case 'high_ttm':
      return {
        tieuDe: 'Khách phải chờ xe quá lâu',
        chiTiet: `Thời gian chờ trung bình ${m.time_to_match_mins} phút. ${m.requests} khách đang gọi nhưng chỉ còn ${m.idle} xe rảnh.`,
      };
    case 'high_cancel':
      return {
        tieuDe: 'Khách huỷ chuyến hàng loạt',
        chiTiet: `${Math.round((m.cancel_rate || 0) * 100)}% cuốc bị huỷ, phần lớn do chờ lâu (${m.time_to_match_mins} phút).`,
      };
    case 'imbalance':
      return {
        tieuDe: 'Thiếu xe nghiêm trọng',
        chiTiet: `Đang thiếu khoảng ${thieu} xe so với nhu cầu. Cung chỉ đáp ứng ${Math.round((m.supply_ratio || 0) * 100)}% mức cần thiết.`,
      };
    case 'high_burn_rate':
      return {
        tieuDe: 'Xe rảnh cạn nhanh bất thường',
        chiTiet: `Lượng xe trống tụt nhanh hơn thường lệ, còn ${m.idle} xe cho ${m.requests} yêu cầu. Nguy cơ vỡ trận trong ít phút tới.`,
      };
    case 'high_surge':
      return {
        tieuDe: 'Giá đang tự đẩy lên quá cao',
        chiTiet: `Hệ số giá chạm ${m.surge} lần do quá thiếu xe. Để lâu sẽ mất thiện cảm của khách.`,
      };
    case 'ping_loss':
      return {
        tieuDe: 'Mất tín hiệu định vị xe',
        chiTiet: 'Một cụm xe không gửi tín hiệu về hệ thống. Số liệu khu vực này có thể không phản ánh đúng thực tế.',
      };
    case 'fraud_detected':
      return {
        tieuDe: 'Nghi vấn cuốc xe ảo',
        chiTiet: 'Phát hiện cụm hành vi đặt xe bất thường. Cần rà soát trước khi điều thêm xe vào khu vực.',
      };
    default:
      return {
        tieuDe: 'Phát hiện bất thường',
        chiTiet: `${m.requests || 0} yêu cầu, ${m.idle || 0} xe rảnh.`,
      };
  }
}

export default function AnomalyAlert({ anomalies = [], zones = [], isAgentThinking, onGoToProposals }) {
  if (!anomalies.length) return null;

  const anomaly = anomalies[0];
  const kieu = SEVERITY[anomaly.severity] || SEVERITY.medium;
  const { tieuDe, chiTiet } = moTa(anomaly);
  const zone = zones.find(z => z.id === anomaly.hex_id);
  const tenKhuVuc = zone ? zone.name : 'Khu vực chưa xác định';
  const soConLai = anomalies.length - 1;

  return (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[90] w-[min(92vw,44rem)] pointer-events-auto">
      <div className={`bg-white rounded-2xl border-l-4 ${kieu.vien} border-y border-r border-black/5 shadow-lg overflow-hidden`}>
        <div className="flex items-start gap-4 p-4">
          <div className={`${kieu.nen} rounded-xl p-2 shrink-0`}>
            <AlertTriangle className="w-5 h-5 text-white" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${kieu.nhat} ${kieu.chu}`}>
                {kieu.nhan}
              </span>
              <span className="text-sm font-bold text-[#1b1b1b]">{tenKhuVuc}</span>
              {soConLai > 0 && (
                <span className="text-[11px] text-gray-500">
                  và {soConLai} khu vực khác đang có vấn đề
                </span>
              )}
            </div>

            <div className={`text-base font-extrabold ${kieu.chu} leading-snug`}>{tieuDe}</div>
            <p className="text-xs text-gray-600 mt-1 leading-relaxed">{chiTiet}</p>
          </div>

          <div className="shrink-0 self-center">
            {isAgentThinking ? (
              <div className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-gray-500">
                <Loader2 className="w-4 h-4 animate-spin text-[#006C7A]" />
                <span>AI đang tính phương án...</span>
              </div>
            ) : (
              <button
                onClick={onGoToProposals}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-[#006C7A] hover:bg-[#005A66] text-white rounded-xl text-xs font-bold shadow-md transition active:scale-95"
              >
                <span>Xem phương án xử lý</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
