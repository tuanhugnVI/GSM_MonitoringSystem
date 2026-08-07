import React from 'react';
import { NavView, Language } from '../types';
import { Map, FileText, BarChart3, Layers, Settings, Rocket, HelpCircle, LogOut, Zap, Eye } from 'lucide-react';

interface SidebarProps {
  currentView: NavView;
  onNavigate: (view: NavView) => void;
  lang: Language;
  onOpenDeployModal: () => void;
  layerToggles: {
    hexGrid: boolean;
    flowArcs: boolean;
    chargers: boolean;
  };
  onToggleLayer: (layerKey: 'hexGrid' | 'flowArcs' | 'chargers') => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onNavigate,
  lang,
  onOpenDeployModal,
  layerToggles,
  onToggleLayer
}) => {
  const navItems = [
    { id: 'dashboard' as NavView, labelVi: 'Bản đồ', labelEn: 'Map', icon: Map },
    { id: 'proposals' as NavView, labelVi: 'Đề xuất', labelEn: 'Proposals', icon: FileText },
    { id: 'analytics' as NavView, labelVi: 'Báo cáo', labelEn: 'Reports', icon: BarChart3 },
    { id: 'zones' as NavView, labelVi: 'Chính sách khu vực', labelEn: 'Zone Policy', icon: Layers },
    { id: 'history' as NavView, labelVi: 'Lịch sử & Cài đặt', labelEn: 'History & Settings', icon: Settings },
  ];

  return (
    <aside className="hidden md:flex fixed left-0 top-16 bottom-0 w-[280px] z-[90] flex-col p-6 bg-[#f9f9f9]/80 backdrop-blur-xl border-r border-black/5 shadow-xl transition-all">
      {/* Brand area */}
      <div className="mb-6 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#10b981]/20 flex items-center justify-center border border-[#006c49]/20 shadow-sm">
          <span className="material-symbols-outlined text-[#006c49] text-2xl font-bold">hub</span>
        </div>
        <div>
          <h2 className="font-headline-md text-xl font-black text-[#006c49] leading-tight">Xanh SM</h2>
          <div className="font-mono text-xs tracking-wider text-[#3c4a42]/70 uppercase font-semibold">
            {lang === 'vi' ? 'Trung tâm điều hành' : 'Operational Hub'}
          </div>
        </div>
      </div>

      {/* Navigation list */}
      <nav className="flex flex-col gap-1.5 mb-6">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                isActive
                  ? 'bg-[#10b981] text-white shadow-md shadow-[#10b981]/20 font-bold'
                  : 'text-[#3c4a42] hover:bg-[#006c49]/10'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-[#006c49]'}`} />
              <span>{lang === 'vi' ? item.labelVi : item.labelEn}</span>
            </button>
          );
        })}
      </nav>

      {/* Map Layer Controls (Visible on Dashboard) */}
      {currentView === 'dashboard' && (
        <div className="mb-6 p-3 bg-white/60 border border-black/5 rounded-xl flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-bold text-[#6c7a71] uppercase tracking-wider mb-1">
            <span className="flex items-center gap-1">
              <Eye className="w-3.5 h-3.5 text-[#006c49]" />
              {lang === 'vi' ? 'Lớp hiển thị bản đồ' : 'Map Layers'}
            </span>
          </div>

          <label className="flex items-center justify-between text-xs text-[#3c4a42] cursor-pointer hover:text-[#006c49]">
            <span>{lang === 'vi' ? 'Lưới Hexagon H3' : 'H3 Hex Grid'}</span>
            <input
              type="checkbox"
              checked={layerToggles.hexGrid}
              onChange={() => onToggleLayer('hexGrid')}
              className="accent-[#006c49] rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between text-xs text-[#3c4a42] cursor-pointer hover:text-[#006c49]">
            <span>{lang === 'vi' ? 'Luồng điều chuyển' : 'Flow Arcs'}</span>
            <input
              type="checkbox"
              checked={layerToggles.flowArcs}
              onChange={() => onToggleLayer('flowArcs')}
              className="accent-[#006c49] rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between text-xs text-[#3c4a42] cursor-pointer hover:text-[#006c49]">
            <span className="flex items-center gap-1">
              <Zap className="w-3 h-3 text-amber-500" />
              {lang === 'vi' ? 'Trạm sạc VinFast' : 'EV Chargers'}
            </span>
            <input
              type="checkbox"
              checked={layerToggles.chargers}
              onChange={() => onToggleLayer('chargers')}
              className="accent-[#006c49] rounded cursor-pointer"
            />
          </label>
        </div>
      )}

      {/* CTA & Footer */}
      <div className="mt-auto flex flex-col gap-3 border-t border-[#bbcabf]/30 pt-4">
        <button
          onClick={onOpenDeployModal}
          className="btn-primary-neon w-full py-2.5 rounded-lg font-bold text-xs uppercase tracking-wider flex justify-center items-center gap-2 shadow-lg shadow-[#006c49]/20"
        >
          <Rocket className="w-4 h-4 text-[#26fedc]" />
          <span>{lang === 'vi' ? 'Triển khai điều chuyển' : 'Deploy Rebalance'}</span>
        </button>

        <div className="flex flex-col gap-0.5">
          <button
            onClick={() => alert(lang === 'vi' ? 'Hỗ trợ kỹ thuật GSM Command Center 24/7 Hotline: 1900 2088' : 'GSM Support 24/7 Hotline: 1900 2088')}
            className="flex items-center gap-3 px-3 py-2 text-xs font-medium text-[#3c4a42] hover:bg-[#006c49]/10 rounded-lg transition-all"
          >
            <HelpCircle className="w-4 h-4 text-[#6c7a71]" />
            <span>{lang === 'vi' ? 'Trợ giúp & Hỗ trợ' : 'Help & Support'}</span>
          </button>
          
          <button
            onClick={() => {
              if (confirm(lang === 'vi' ? 'Bạn muốn đăng xuất khỏi Trung tâm điều hành?' : 'Log out of Command Center?')) {
                window.location.reload();
              }
            }}
            className="flex items-center gap-3 px-3 py-2 text-xs font-medium text-[#ba1a1a] hover:bg-[#ba1a1a]/10 rounded-lg transition-all"
          >
            <LogOut className="w-4 h-4 text-[#ba1a1a]" />
            <span>{lang === 'vi' ? 'Đăng xuất' : 'Logout'}</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
