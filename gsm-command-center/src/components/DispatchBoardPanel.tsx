import React, { useState } from 'react';
import { RebalanceCommand, Language } from '../types';
import { ArrowLeftRight, Plus, Pause, Play, Check, X, ChevronRight } from 'lucide-react';

interface DispatchBoardPanelProps {
  commands: RebalanceCommand[];
  lang: Language;
  onOpenDeployModal: () => void;
  onToggleCommandStatus: (cmdId: string) => void;
  onCancelCommand: (cmdId: string) => void;
}

export const DispatchBoardPanel: React.FC<DispatchBoardPanelProps> = ({
  commands,
  lang,
  onOpenDeployModal,
  onToggleCommandStatus,
  onCancelCommand
}) => {
  const activeCount = commands.filter(c => c.status === 'active').length;

  return (
    <div
      className="draggable pointer-events-auto w-[350px] sm:w-[360px] rounded-2xl glass-panel flex flex-col overflow-hidden shadow-2xl transition-all border border-white/60"
      style={{ top: '80px', right: '30px' }}
    >
      {/* Header / Drag Handle */}
      <div className="drag-handle bg-white/70 px-4 py-3 border-b border-black/5 flex items-center justify-between cursor-move select-none">
        <div className="flex items-center gap-2">
          <ArrowLeftRight className="w-5 h-5 text-[#006c49]" />
          <h3 className="font-headline-md text-base font-bold text-[#1b1b1b]">
            {lang === 'vi' ? 'Bảng Điều chuyển' : 'Active Rebalance'}
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-bold text-[#6c7a71] bg-black/5 px-2 py-0.5 rounded-md">
            {activeCount} {lang === 'vi' ? 'Hoạt động' : 'Active'}
          </span>
          <button
            onClick={onOpenDeployModal}
            className="p-1 hover:bg-[#006c49]/10 text-[#006c49] rounded transition-colors"
            title="Tạo lệnh mới"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Command List */}
      <div className="p-3 flex flex-col gap-2.5 max-h-[460px] overflow-y-auto">
        {commands.map((cmd) => {
          const isActive = cmd.status === 'active';
          return (
            <div
              key={cmd.id}
              className={`rounded-xl p-3 transition-all relative ${
                isActive
                  ? 'bg-white/80 border border-[#26fedc]/60 ring-1 ring-[#26fedc]/30 shadow-[0_0_12px_rgba(38,254,220,0.15)]'
                  : 'bg-white/40 border border-[#bbcabf]/30'
              }`}
            >
              {/* Command Header */}
              <div className="flex justify-between items-center mb-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      isActive ? 'bg-[#26fedc] animate-pulse' : 'bg-[#6c7a71]'
                    }`}
                  />
                  <span className="font-mono text-xs font-bold text-[#1b1b1b]">{cmd.id}</span>
                </div>

                {cmd.subsidy && (
                  <span className="text-[11px] font-mono font-bold bg-[#c79d15]/20 text-[#755b00] px-2 py-0.5 rounded-md">
                    {cmd.subsidy}
                  </span>
                )}
              </div>

              {/* Source -> Target Route */}
              <div className="flex items-center justify-between mb-2 bg-white/70 p-2 rounded-lg border border-black/5">
                <div className="text-center flex-1">
                  <div className="text-[10px] text-[#6c7a71] mb-0.5">{lang === 'vi' ? 'Nguồn' : 'Source'}</div>
                  <div className="font-bold text-xs text-[#1b1b1b]">{cmd.sourceName}</div>
                  <div className="text-[9px] text-[#6c7a71] mt-0.5 font-mono bg-black/5 px-1 py-0.5 rounded inline-block">
                    {cmd.sourceRemainingFleet}
                  </div>
                </div>

                <div className="px-2 text-[#006c49] font-bold font-mono text-sm">&gt;&gt;&gt;</div>

                <div className="text-center flex-1">
                  <div className="text-[10px] text-[#6c7a71] mb-0.5">{lang === 'vi' ? 'Đích' : 'Target'}</div>
                  <div className="font-bold text-xs text-[#006c49]">{cmd.targetName}</div>
                </div>
              </div>

              {/* Fleet Allocations & Actions */}
              <div className="flex justify-between items-end">
                <div>
                  <div className="text-[10px] text-[#6c7a71] mb-1">{lang === 'vi' ? 'Phân bổ xe' : 'Fleet Allocation'}</div>
                  <div className="flex gap-1 flex-wrap">
                    {cmd.fleetAllocation.VF8 && (
                      <span className="bg-[#006c49]/10 text-[#006c49] border border-[#006c49]/20 text-[10px] px-2 py-0.5 rounded-full font-mono font-bold">
                        VF8: {cmd.fleetAllocation.VF8}
                      </span>
                    )}
                    {cmd.fleetAllocation.VF5 && (
                      <span className="bg-[#006c49]/10 text-[#006c49] border border-[#006c49]/20 text-[10px] px-2 py-0.5 rounded-full font-mono font-bold">
                        VF5: {cmd.fleetAllocation.VF5}
                      </span>
                    )}
                    {cmd.fleetAllocation.VFe34 && (
                      <span className="bg-[#006c49]/10 text-[#006c49] border border-[#006c49]/20 text-[10px] px-2 py-0.5 rounded-full font-mono font-bold">
                        VFe34: {cmd.fleetAllocation.VFe34}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-[#6c7a71] font-semibold">ETA: {cmd.eta}</span>

                  {/* Command action buttons */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => onToggleCommandStatus(cmd.id)}
                      className="p-1 hover:bg-black/5 rounded text-[#006c49] transition-colors"
                      title={isActive ? 'Tạm dừng' : 'Kích hoạt'}
                    >
                      {isActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      onClick={() => onCancelCommand(cmd.id)}
                      className="p-1 hover:bg-red-50 text-red-600 rounded transition-colors"
                      title="Hủy lệnh"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
