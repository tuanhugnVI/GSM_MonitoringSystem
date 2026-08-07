import React, { useState } from 'react';
import { Language } from '../types';
import { Bot, CheckCircle2, ChevronRight, Minus, Sparkles, Send } from 'lucide-react';

interface AgentSuggestionPanelProps {
  lang: Language;
  surplusCount: number;
  balancedCount: number;
  deficitCount: number;
  onApproveProposal: () => void;
  isExecuted: boolean;
}

export const AgentSuggestionPanel: React.FC<AgentSuggestionPanelProps> = ({
  lang,
  surplusCount,
  balancedCount,
  deficitCount,
  onApproveProposal,
  isExecuted
}) => {
  const [isMinimized, setIsMinimized] = useState(false);
  const [customPrompt, setCustomPrompt] = useState('');
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [aiMessage, setAiMessage] = useState<string | null>(null);

  const handleAskAi = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customPrompt.trim()) return;

    setIsAiThinking(true);
    setTimeout(() => {
      setIsAiThinking(false);
      setAiMessage(
        lang === 'vi'
          ? `AI Agent đã phân tích lệnh "${customPrompt}": Dự báo chuyển thêm 5 xe VF5 từ Cầu Giấy sang Mỹ Đình sẽ tối ưu thêm 1.8% FFR.`
          : `AI Agent analyzed "${customPrompt}": Dispatching 5 VF5 cars from Cau Giay to My Dinh will increase FFR by 1.8%.`
      );
      setCustomPrompt('');
    }, 1200);
  };

  return (
    <div
      className="draggable pointer-events-auto w-[340px] sm:w-[350px] rounded-2xl glass-panel active-glass-panel flex flex-col overflow-hidden shadow-2xl transition-all border border-white/60"
      style={{ top: '80px', left: '300px' }}
    >
      {/* Header / Drag Handle */}
      <div className="drag-handle bg-white/70 px-4 py-3 border-b border-black/5 flex items-center justify-between cursor-move select-none">
        <div className="flex items-center gap-2">
          <div className="p-1 bg-[#10b981]/20 rounded-lg border border-[#26fedc]/40">
            <Bot className="w-5 h-5 text-[#006c49]" />
          </div>
          <h3 className="font-headline-md text-base font-bold text-[#006c49]">
            {lang === 'vi' ? 'Bảng Gợi ý Agent' : 'AI Agent Suggestion'}
          </h3>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsMinimized(!isMinimized)}
            className="w-6 h-6 flex items-center justify-center hover:bg-black/5 rounded text-gray-500 transition-colors"
            title="Thu nhỏ"
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <div className="p-4 flex flex-col gap-4 max-h-[550px] overflow-y-auto">
          {/* City Overview */}
          <div>
            <div className="font-mono text-[10px] text-[#6c7a71] uppercase tracking-wider mb-2 font-bold">
              {lang === 'vi' ? 'Tổng quan thành phố - Hà Nội' : 'City Overview - Hanoi'}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-white/60 border border-[#bbcabf]/30 rounded-lg p-2 text-center">
                <div className="text-[10px] text-[#6c7a71] mb-0.5">{lang === 'vi' ? 'Dư thừa' : 'Surplus'}</div>
                <div className="font-mono text-base font-bold text-[#10b981]">{surplusCount}</div>
              </div>

              <div className="bg-white/60 border border-[#bbcabf]/30 rounded-lg p-2 text-center">
                <div className="text-[10px] text-[#6c7a71] mb-0.5">{lang === 'vi' ? 'Cân bằng' : 'Balanced'}</div>
                <div className="font-mono text-base font-bold text-[#1b1b1b]">{balancedCount}</div>
              </div>

              <div className="bg-white/60 border border-[#ba1a1a]/40 rounded-lg p-2 text-center ring-1 ring-[#ba1a1a]/30">
                <div className="text-[10px] text-[#ba1a1a] font-bold mb-0.5">{lang === 'vi' ? 'Thiếu hụt' : 'Deficit'}</div>
                <div className="font-mono text-base font-bold text-[#ba1a1a]">{deficitCount}</div>
              </div>
            </div>
          </div>

          {/* Impact Card */}
          <div className="bg-gradient-to-br from-[#10b981]/15 to-white/40 border border-[#10b981]/30 rounded-xl p-3 shadow-sm">
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs font-semibold text-[#1b1b1b]">
                {lang === 'vi' ? 'Dự báo tác động' : 'Predicted Impact'}
              </span>
              <div className="flex gap-1">
                <span className="font-mono text-[11px] bg-[#006c49]/15 text-[#006c49] px-2 py-0.5 rounded-full font-bold">
                  +3.6% FFR
                </span>
                <span className="font-mono text-[11px] bg-[#ba1a1a]/15 text-[#ba1a1a] px-2 py-0.5 rounded-full font-bold">
                  -8 xe
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 bg-white/60 p-2 rounded-lg border border-white/80">
              <div className="flex-1 text-center">
                <div className="text-[10px] text-[#6c7a71] mb-0.5">ETA {lang === 'vi' ? 'hiện tại' : 'current'}</div>
                <div className="font-mono text-xs font-semibold text-[#1b1b1b]">5.2 {lang === 'vi' ? 'phút' : 'min'}</div>
              </div>

              <div className="chevron-arrow text-sm font-bold text-[#26fedc]">&gt;&gt;</div>

              <div className="flex-1 text-center">
                <div className="text-[10px] text-[#6c7a71] mb-0.5">{lang === 'vi' ? 'Sau hành động' : 'Post-Action'}</div>
                <div className="font-mono text-xs font-bold text-[#006c49]">3.8 {lang === 'vi' ? 'phút' : 'min'}</div>
              </div>
            </div>
          </div>

          {/* AI Reasoning */}
          <div className="border-t border-[#bbcabf]/30 pt-3">
            <div className="font-mono text-[10px] text-[#6c7a71] font-bold mb-2 uppercase tracking-wider flex items-center justify-between">
              <span>{lang === 'vi' ? 'Động cơ suy luận Gemini AI' : 'Gemini AI Reasoning Engine'}</span>
              <Sparkles className="w-3.5 h-3.5 text-[#006c49] animate-pulse" />
            </div>

            <ul className="text-xs space-y-2 text-[#3c4a42]">
              <li className="flex items-start gap-2 bg-white/40 p-1.5 rounded border border-black/5">
                <CheckCircle2 className="w-4 h-4 text-[#006c49] mt-0.5 shrink-0" />
                <span>
                  {lang === 'vi' ? (
                    <>Phát hiện nhu cầu tăng cao tại <strong className="text-[#1b1b1b]">Ba Đình</strong> do kết thúc sự kiện.</>
                  ) : (
                    <>High demand spike detected in <strong className="text-[#1b1b1b]">Ba Dinh</strong> due to event wrap-up.</>
                  )}
                </span>
              </li>

              <li className="flex items-start gap-2 bg-white/40 p-1.5 rounded border border-black/5">
                <CheckCircle2 className="w-4 h-4 text-[#006c49] mt-0.5 shrink-0" />
                <span>
                  {lang === 'vi' ? (
                    <>Đội xe nhàn rỗi &gt; 15p tại <strong className="text-[#1b1b1b]">Tây Hồ</strong> tối ưu để điều phối ngay.</>
                  ) : (
                    <>Idle fleet &gt; 15m in <strong className="text-[#1b1b1b]">Tay Ho</strong> optimal for immediate dispatch.</>
                  )}
                </span>
              </li>
            </ul>
          </div>

          {/* Interactive Approval Button */}
          <button
            onClick={onApproveProposal}
            disabled={isExecuted}
            className={`btn-primary-neon w-full py-2.5 rounded-xl font-mono text-xs uppercase tracking-wider font-bold shadow-md transition-all flex items-center justify-center gap-2 ${
              isExecuted ? 'bg-emerald-800 opacity-80 cursor-not-allowed' : ''
            }`}
          >
            {isExecuted ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-[#26fedc]" />
                <span>{lang === 'vi' ? 'Đã thực thi điều chuyển' : 'Rebalance Dispatched'}</span>
              </>
            ) : (
              <span>{lang === 'vi' ? 'Phê duyệt thực thi' : 'Approve Execution'}</span>
            )}
          </button>

          {/* AI Response Notice */}
          {aiMessage && (
            <div className="bg-[#26fedc]/15 border border-[#26fedc]/50 p-2.5 rounded-xl text-xs text-[#006c49] font-medium animate-fadeIn">
              {aiMessage}
            </div>
          )}

          {/* Quick AI Query Input */}
          <form onSubmit={handleAskAi} className="flex items-center gap-1.5 pt-1">
            <input
              type="text"
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder={lang === 'vi' ? 'Hỏi AI Agent phương án...' : 'Ask AI Agent for dispatch option...'}
              className="input-neon flex-1 h-8 pl-3 pr-2 rounded-lg text-xs font-mono"
            />
            <button
              type="submit"
              disabled={isAiThinking}
              className="h-8 px-3 bg-[#006c49] hover:bg-[#005236] text-white rounded-lg flex items-center justify-center transition-all disabled:opacity-50"
            >
              {isAiThinking ? (
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
