import React from 'react';
import { Map, FileText, BarChart3, Layers, Settings, Rocket, HelpCircle, LogOut, Zap, Eye, ChevronLeft, ChevronRight } from 'lucide-react';

export default function Sidebar({
  currentView,
  onNavigate,
  lang,
  onOpenDeployModal,
  layerToggles,
  onToggleLayer,
  isCollapsed,
  onToggleCollapse,
  heatmapMode = 'gap',
  onChangeHeatmapMode
}) {
  const navItems = [
    { id: 'dashboard', labelVi: 'Bản đồ', labelEn: 'Map', icon: Map },
    { id: 'proposals', labelVi: 'Đề xuất', labelEn: 'Proposals', icon: FileText },
    { id: 'analytics', labelVi: 'Báo cáo', labelEn: 'Reports', icon: BarChart3 },
    { id: 'zones', labelVi: 'Chính sách', labelEn: 'Policy', icon: Layers },
    { id: 'history', labelVi: 'Lịch sử', labelEn: 'History', icon: Settings },
  ];

  return (
    <aside className={`hidden md:flex fixed left-0 top-16 bottom-0 z-[90] flex-col p-4 bg-[#f9f9f9]/90 backdrop-blur-xl border-r border-black/5 shadow-xl transition-all duration-300 ease-in-out ${isCollapsed ? 'w-[80px] items-center' : 'w-[280px]'}`}>
      
      {/* Collapse Toggle */}
      <button 
        onClick={onToggleCollapse}
        className="absolute -right-3 top-6 bg-white border border-gray-200 shadow-md rounded-full p-1 text-[#006C7A] hover:bg-gray-50 transition-colors z-[100]"
        title={isCollapsed ? "Mở rộng" : "Thu gọn"}
      >
        {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>

      {/* Brand area */}
      <div className={`mb-6 flex items-center gap-3 transition-all ${isCollapsed ? 'justify-center' : ''}`}>
        <div className="w-10 h-10 rounded-xl bg-[#00BCD4]/20 flex items-center justify-center border border-[#006C7A]/20 shadow-sm shrink-0">
          <span className="material-symbols-outlined text-[#006C7A] text-2xl font-bold">hub</span>
        </div>
        {!isCollapsed && (
          <div className="overflow-hidden whitespace-nowrap">
            <h2 className="font-headline-md text-xl font-black text-[#006C7A] leading-tight">Xanh SM</h2>
            <div className="font-mono text-[10px] tracking-wider text-[#3C4A4C]/70 uppercase font-semibold">
              {lang === 'vi' ? 'Trung tâm điều hành' : 'Command Center'}
            </div>
          </div>
        )}
      </div>

      {/* Navigation list */}
      <nav className="flex flex-col gap-2 mb-6 w-full">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              title={lang === 'vi' ? item.labelVi : item.labelEn}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                isActive
                  ? 'bg-[#00BCD4] text-white shadow-md shadow-[#00BCD4]/20 font-bold'
                  : 'text-[#3C4A4C] hover:bg-[#006C7A]/10'
              } ${isCollapsed ? 'justify-center px-0 w-12 h-12 mx-auto' : ''}`}
            >
              <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-white' : 'text-[#006C7A]'}`} />
              {!isCollapsed && <span className="truncate">{lang === 'vi' ? item.labelVi : item.labelEn}</span>}
            </button>
          );
        })}
      </nav>

      {/* Map Layer Controls (Visible on Dashboard) */}
      {!isCollapsed && currentView === 'dashboard' && (
        <div className="mb-6 p-3 bg-white/60 border border-black/5 rounded-xl flex flex-col gap-2 w-full animate-fadeIn">
          <div className="flex items-center justify-between text-xs font-bold text-[#6C7A7C] uppercase tracking-wider mb-1">
            <span className="flex items-center gap-1">
              <Eye className="w-3.5 h-3.5 text-[#006C7A]" />
              {lang === 'vi' ? 'Lớp hiển thị bản đồ' : 'Map Layers'}
            </span>
          </div>
          <label className="flex items-center justify-between text-xs text-[#3C4A4C] cursor-pointer hover:text-[#006C7A]">
            <span>{lang === 'vi' ? 'Lưới Hexagon H3 (Res 7)' : 'H3 Hex Grid (Res 7)'}</span>
            <input type="checkbox" checked={layerToggles.hexGrid} onChange={() => onToggleLayer('hexGrid')} className="accent-[#006C7A] rounded cursor-pointer" />
          </label>
          <label className="flex items-center justify-between text-xs text-[#3C4A4C] cursor-pointer hover:text-[#006C7A]">
            <span className="flex items-center gap-1 font-semibold text-[#006C7A]">{lang === 'vi' ? 'Lưới H3 Res 9 (Micro)' : 'H3 Res 9 (Micro)'}</span>
            <input type="checkbox" checked={layerToggles.hexGridRes9} onChange={() => onToggleLayer('hexGridRes9')} className="accent-[#006C7A] rounded cursor-pointer" />
          </label>
          <label className="flex items-center justify-between text-xs text-[#3C4A4C] cursor-pointer hover:text-[#006C7A]">
            <span>{lang === 'vi' ? 'Luồng điều chuyển' : 'Flow Arcs'}</span>
            <input type="checkbox" checked={layerToggles.flowArcs} onChange={() => onToggleLayer('flowArcs')} className="accent-[#006C7A] rounded cursor-pointer" />
          </label>
          <label className="flex items-center justify-between text-xs text-[#3C4A4C] cursor-pointer hover:text-[#006C7A]">
            <span className="flex items-center gap-1"><Zap className="w-3 h-3 text-amber-500" />{lang === 'vi' ? 'Trạm sạc VinFast' : 'EV Chargers'}</span>
            <input type="checkbox" checked={layerToggles.chargers} onChange={() => onToggleLayer('chargers')} className="accent-[#006C7A] rounded cursor-pointer" />
          </label>
          <div className="pt-2 border-t border-black/5 flex flex-col gap-1.5">
            <span className="text-[10px] font-bold text-[#6C7A7C] uppercase tracking-wider mb-0.5">
              {lang === 'vi' ? 'Chế độ bản đồ nhiệt' : 'Heatmap Mode'}
            </span>
            <div className="grid grid-cols-3 gap-1 bg-black/5 p-1 rounded-lg">
              <button
                onClick={() => onChangeHeatmapMode && onChangeHeatmapMode('gap')}
                className={`py-1 text-[10px] font-mono font-bold rounded transition-all text-center ${
                  heatmapMode === 'gap'
                    ? 'bg-[#006C7A] text-white shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
                title={lang === 'vi' ? 'Hiển thị độ chênh lệch Thiếu/Dư xe' : 'Show Supply-Demand Gap'}
              >
                {lang === 'vi' ? 'Cung-Cầu' : 'Gap'}
              </button>
              <button
                onClick={() => onChangeHeatmapMode && onChangeHeatmapMode('demand')}
                className={`py-1 text-[10px] font-mono font-bold rounded transition-all text-center ${
                  heatmapMode === 'demand'
                    ? 'bg-[#006C7A] text-white shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
                title={lang === 'vi' ? 'Chỉ hiển thị Nhu cầu' : 'Demand Only'}
              >
                {lang === 'vi' ? 'Nhu cầu' : 'Demand'}
              </button>
              <button
                onClick={() => onChangeHeatmapMode && onChangeHeatmapMode('supply')}
                className={`py-1 text-[10px] font-mono font-bold rounded transition-all text-center ${
                  heatmapMode === 'supply'
                    ? 'bg-[#006C7A] text-white shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
                title={lang === 'vi' ? 'Chỉ hiển thị Nguồn cung' : 'Supply Only'}
              >
                {lang === 'vi' ? 'Nguồn cung' : 'Supply'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CTA & Footer */}
      <div className={`mt-auto flex flex-col gap-3 pt-4 w-full ${!isCollapsed && 'border-t border-[#BBC8CA]/30'}`}>
        <button
          onClick={onOpenDeployModal}
          title={lang === 'vi' ? 'Triển khai điều chuyển' : 'Deploy Rebalance'}
          className={`btn-primary-neon py-2.5 rounded-xl font-bold flex justify-center items-center gap-2 shadow-lg shadow-[#006C7A]/20 transition-all ${isCollapsed ? 'w-12 h-12 mx-auto px-0' : 'w-full px-3'}`}
        >
          <Rocket className="w-5 h-5 text-[#00FFFF] shrink-0" />
          {!isCollapsed && <span className="text-xs uppercase tracking-wider truncate">{lang === 'vi' ? 'Triển khai' : 'Deploy'}</span>}
        </button>

        <div className={`flex flex-col gap-1 ${isCollapsed ? 'items-center' : ''}`}>
          <button
            onClick={() => alert('Support 1900 2088')}
            title={lang === 'vi' ? 'Trợ giúp & Hỗ trợ' : 'Help & Support'}
            className={`flex items-center gap-3 py-2 text-xs font-medium text-[#3C4A4C] hover:bg-[#006C7A]/10 rounded-lg transition-all ${isCollapsed ? 'w-10 h-10 justify-center px-0' : 'px-3 w-full'}`}
          >
            <HelpCircle className="w-4 h-4 text-[#6C7A7C] shrink-0" />
            {!isCollapsed && <span>{lang === 'vi' ? 'Trợ giúp' : 'Support'}</span>}
          </button>
          <button
            onClick={() => { if(confirm('Logout?')) window.location.reload(); }}
            title={lang === 'vi' ? 'Đăng xuất' : 'Logout'}
            className={`flex items-center gap-3 py-2 text-xs font-medium text-[#ba1a1a] hover:bg-[#ba1a1a]/10 rounded-lg transition-all ${isCollapsed ? 'w-10 h-10 justify-center px-0' : 'px-3 w-full'}`}
          >
            <LogOut className="w-4 h-4 text-[#ba1a1a] shrink-0" />
            {!isCollapsed && <span>{lang === 'vi' ? 'Đăng xuất' : 'Logout'}</span>}
          </button>
        </div>
      </div>
    </aside>
  );
}
