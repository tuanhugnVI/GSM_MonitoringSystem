import React, { useState } from 'react';
import { Bot, CheckCircle2, Minus, Sparkles, Send, FileText } from 'lucide-react';

export default function AgentSuggestionPanel({ lang = 'vi', surplusCount, balancedCount, deficitCount, onApproveProposal, isExecuted }) {
  const [isMinimized, setIsMinimized] = useState(false);
  const [customPrompt, setCustomPrompt] = useState('');
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [aiMessage, setAiMessage] = useState(null);

  const handleAskAi = (e) => {
    e.preventDefault();
    if (!customPrompt.trim()) return;
    setIsAiThinking(true);
    setTimeout(() => {
      setIsAiThinking(false);
      setAiMessage(
        lang === 'vi'
          ? `AI Agent đã phân tích lệnh "${customPrompt}": Dự báo chuyển thêm 5 xe từ Cầu Giấy sang Mỹ Đình sẽ tối ưu thêm 1.8% FFR.`
          : `AI Agent analyzed "${customPrompt}": Dispatching 5 EVs from Cau Giay to My Dinh will increase FFR by 1.8%.`
      );
      setCustomPrompt('');
    }, 1200);
  };

  return (
    <div
      className="draggable pointer-events-auto w-[340px] sm:w-[350px] rounded-2xl glass-panel active-glass-panel flex flex-col overflow-hidden shadow-2xl transition-all border border-white/60"
      style={{ position: 'absolute', top: '16px', left: '16px' }}
    >
      <div className="drag-handle bg-white/70 px-4 py-3 border-b border-black/5 flex items-center justify-between cursor-move select-none">
        <div className="flex items-center gap-2">
          <div className="p-1 bg-[#00BCD4]/20 rounded-lg border border-[#00FFFF]/40">
            <Bot className="w-5 h-5 text-[#006C7A]" />
          </div>
          <h3 className="font-headline-md text-base font-bold text-[#006C7A]">
            {lang === 'vi' ? 'Bảng Gợi ý Agent' : 'AI Agent Suggestion'}
          </h3>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => setIsMinimized(!isMinimized)} className="w-6 h-6 flex items-center justify-center hover:bg-black/5 rounded text-gray-500 transition-colors" title="Thu nhỏ">
            <Minus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <div className="p-4 flex flex-col gap-4">
          <div>
            <div className="font-mono text-[10px] text-[#6C7A7C] uppercase tracking-wider mb-2 font-bold">
              {lang === 'vi' ? 'Tổng quan thành phố - Hà Nội' : 'City Overview - Hanoi'}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-white/60 border border-[#BBC8CA]/30 rounded-lg p-2 text-center">
                <div className="text-[10px] text-[#6C7A7C] mb-0.5">{lang === 'vi' ? 'Dư thừa' : 'Surplus'}</div>
                <div className="font-mono text-base font-bold text-[#00BCD4]">{surplusCount}</div>
              </div>
              <div className="bg-white/60 border border-[#BBC8CA]/30 rounded-lg p-2 text-center">
                <div className="text-[10px] text-[#6C7A7C] mb-0.5">{lang === 'vi' ? 'Cân bằng' : 'Balanced'}</div>
                <div className="font-mono text-base font-bold text-[#1b1b1b]">{balancedCount}</div>
              </div>
              <div className="bg-white/60 border border-[#ba1a1a]/40 rounded-lg p-2 text-center ring-1 ring-[#ba1a1a]/30">
                <div className="text-[10px] text-[#ba1a1a] font-bold mb-0.5">{lang === 'vi' ? 'Thiếu hụt' : 'Deficit'}</div>
                <div className="font-mono text-base font-bold text-[#ba1a1a]">{deficitCount}</div>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-[#ba1a1a]/15 to-white/40 border border-[#ba1a1a]/30 rounded-xl p-3 shadow-sm">
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs font-semibold text-[#1b1b1b]">{lang === 'vi' ? 'Nguy cơ hiện tại' : 'Current Risks'}</span>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between items-center bg-white/60 px-2 py-1.5 rounded text-[11px] font-mono border border-white/80">
                <span className="text-[#6C7A7C]">{lang === 'vi' ? 'Tỷ lệ hủy chuyến:' : 'Cancel Rate:'}</span>
                <span className="text-[#ba1a1a] font-bold">12% (+4%)</span>
              </div>
              <div className="flex justify-between items-center bg-white/60 px-2 py-1.5 rounded text-[11px] font-mono border border-white/80">
                <span className="text-[#6C7A7C]">{lang === 'vi' ? 'Khách chờ > 10p:' : 'Wait > 10m:'}</span>
                <span className="text-[#ba1a1a] font-bold">45 {lang === 'vi' ? 'khách' : 'pax'}</span>
              </div>
              <div className="flex justify-between items-center bg-white/60 px-2 py-1.5 rounded text-[11px] font-mono border border-white/80">
                <span className="text-[#6C7A7C]">{lang === 'vi' ? 'Chi phí cơ hội:' : 'Lost Revenue:'}</span>
                <span className="text-[#ba1a1a] font-bold">~2.5M VNĐ</span>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-[#00BCD4]/15 to-white/40 border border-[#00BCD4]/30 rounded-xl p-3 shadow-sm">
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs font-semibold text-[#1b1b1b]">{lang === 'vi' ? 'Dự báo tác động' : 'Predicted Impact'}</span>
              <div className="flex gap-1">
                <span className="font-mono text-[11px] bg-[#006C7A]/15 text-[#006C7A] px-2 py-0.5 rounded-full font-bold">+3.6% FFR</span>
                <span className="font-mono text-[11px] bg-[#ba1a1a]/15 text-[#ba1a1a] px-2 py-0.5 rounded-full font-bold">-8 xe</span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 bg-white/60 p-2 rounded-lg border border-white/80">
              <div className="flex-1 text-center">
                <div className="text-[10px] text-[#6C7A7C] mb-0.5">ETA {lang === 'vi' ? 'hiện tại' : 'current'}</div>
                <div className="font-mono text-xs font-semibold text-[#1b1b1b]">5.2 {lang === 'vi' ? 'phút' : 'min'}</div>
              </div>
              <div className="chevron-arrow text-sm font-bold text-[#00FFFF]">&gt;&gt;</div>
              <div className="flex-1 text-center">
                <div className="text-[10px] text-[#6C7A7C] mb-0.5">{lang === 'vi' ? 'Sau hành động' : 'Post-Action'}</div>
                <div className="font-mono text-xs font-bold text-[#006C7A]">3.8 {lang === 'vi' ? 'phút' : 'min'}</div>
              </div>
            </div>
          </div>

          <div className="border-t border-[#BBC8CA]/30 pt-3">
            <div className="font-mono text-[10px] text-[#6C7A7C] font-bold mb-2 uppercase tracking-wider flex items-center justify-between">
              <span>{lang === 'vi' ? 'Tình hình hiện tại' : 'Current Situation'}</span>
              <Sparkles className="w-3.5 h-3.5 text-[#006C7A] animate-pulse" />
            </div>
            <ul className="text-xs space-y-2 text-[#3C4A4C]">
              <li className="flex items-start gap-2 bg-white/40 p-1.5 rounded border border-black/5">
                <CheckCircle2 className="w-4 h-4 text-[#006C7A] mt-0.5 shrink-0" />
                <span>{lang === 'vi' ? (<>Phát hiện nhu cầu tăng cao tại <strong className="text-[#1b1b1b]">Ba Đình</strong> do kết thúc sự kiện.</>) : (<>High demand spike detected in <strong className="text-[#1b1b1b]">Ba Dinh</strong> due to event wrap-up.</>)}</span>
              </li>
              <li className="flex items-start gap-2 bg-white/40 p-1.5 rounded border border-black/5">
                <CheckCircle2 className="w-4 h-4 text-[#006C7A] mt-0.5 shrink-0" />
                <span>{lang === 'vi' ? (<>Đội xe nhàn rỗi &gt; 15p tại <strong className="text-[#1b1b1b]">Tây Hồ</strong> tối ưu để điều phối ngay.</>) : (<>Idle fleet &gt; 15m in <strong className="text-[#1b1b1b]">Tay Ho</strong> optimal for immediate dispatch.</>)}</span>
              </li>
            </ul>
          </div>

          <button
            onClick={onApproveProposal}
            disabled={isExecuted}
            className={`btn-primary-neon w-full py-2.5 rounded-xl font-mono text-xs uppercase tracking-wider font-bold shadow-md transition-all flex items-center justify-center gap-2 ${isExecuted ? 'bg-emerald-800 opacity-80 cursor-not-allowed' : ''}`}
          >
            {isExecuted ? (<><CheckCircle2 className="w-4 h-4 text-[#00FFFF]" /><span>{lang === 'vi' ? 'Đã thực thi điều chuyển' : 'Rebalance Dispatched'}</span></>) : (<span>{lang === 'vi' ? 'Phê duyệt thực thi' : 'Approve Execution'}</span>)}
          </button>

          <button
            onClick={() => alert(lang === 'vi' ? 'Đã xuất phương án sang danh sách Đề xuất thành công!' : 'Proposal successfully exported!')}
            className="w-full py-2 rounded-xl text-xs font-bold bg-[#006C7A]/10 text-[#006C7A] hover:bg-[#006C7A]/20 transition-colors flex items-center justify-center gap-2 border border-[#006C7A]/20"
          >
            <FileText className="w-4 h-4" />
            <span>{lang === 'vi' ? 'Xem đề xuất' : 'View Proposals'}</span>
          </button>

          {aiMessage && (<div className="bg-[#00FFFF]/15 border border-[#00FFFF]/50 p-2.5 rounded-xl text-xs text-[#006C7A] font-medium animate-fadeIn">{aiMessage}</div>)}

          <form onSubmit={handleAskAi} className="flex items-center gap-1.5 pt-1">
            <input type="text" value={customPrompt} onChange={(e) => setCustomPrompt(e.target.value)} placeholder={lang === 'vi' ? 'Hỏi AI Agent phương án...' : 'Ask AI Agent for dispatch option...'} className="input-neon flex-1 h-8 pl-3 pr-2 rounded-lg text-xs font-mono" />
            <button type="submit" disabled={isAiThinking} className="h-8 px-3 bg-[#006C7A] hover:bg-[#005236] text-white rounded-lg flex items-center justify-center transition-all disabled:opacity-50">
              {isAiThinking ? (<span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />) : (<Send className="w-3.5 h-3.5" />)}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
