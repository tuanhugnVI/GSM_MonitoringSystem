import React from 'react';
import { NavView, Language, OperationalAlert } from '../types';
import { Search, Bell, Cloud, Thermometer, Globe } from 'lucide-react';

interface HeaderProps {
  currentView: NavView;
  onNavigate: (view: NavView) => void;
  lang: Language;
  onToggleLang: () => void;
  searchTerm: string;
  onSearchChange: (term: string) => void;
  alerts: OperationalAlert[];
  onOpenAlerts: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onNavigate,
  lang,
  onToggleLang,
  searchTerm,
  onSearchChange,
  alerts,
  onOpenAlerts
}) => {
  const unreadAlertsCount = alerts.filter(a => !a.read).length;

  const navItems: { id: NavView; labelVi: string; labelEn: string }[] = [
    { id: 'dashboard', labelVi: 'Bảng điều khiển', labelEn: 'Dashboard' },
    { id: 'proposals', labelVi: 'Đề xuất', labelEn: 'Proposals' },
    { id: 'analytics', labelVi: 'Phân tích', labelEn: 'Analytics' },
    { id: 'history', labelVi: 'Lịch sử', labelEn: 'History' },
    { id: 'zones', labelVi: 'Quản lý khu vực', labelEn: 'Zone Management' },
  ];

  return (
    <header className="fixed top-0 w-full z-[100] flex justify-between items-center px-6 h-16 bg-[#f9f9f9]/80 backdrop-blur-xl border-b border-black/5 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
      {/* Brand & Web Nav */}
      <div className="flex items-center gap-6">
        <div 
          onClick={() => onNavigate('dashboard')}
          className="font-headline-md text-xl md:text-2xl font-bold text-[#006c49] tracking-tight cursor-pointer flex items-center gap-2"
        >
          <span className="bg-[#10b981]/15 text-[#006c49] p-1.5 rounded-lg border border-[#006c49]/20 hidden sm:inline-flex">
            <span className="material-symbols-outlined text-[22px]">hub</span>
          </span>
          <span>{lang === 'vi' ? 'Trung tâm điều hành GSM' : 'GSM Command Center'}</span>
        </div>
        
        <div className="h-6 w-px bg-[#bbcabf]/50 hidden lg:block" />

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-6">
          {navItems.map((item) => {
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`py-1 text-sm font-medium transition-all relative ${
                  isActive
                    ? 'text-[#006c49] font-bold border-b-2 border-[#006c49]'
                    : 'text-[#3c4a42] hover:text-[#006c49]'
                }`}
              >
                {lang === 'vi' ? item.labelVi : item.labelEn}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Trailing Actions */}
      <div className="flex items-center gap-2">
        {/* Search Input */}
        <div className="relative mr-2 hidden lg:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6c7a71] w-4 h-4" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={lang === 'vi' ? 'Tìm kiếm khu vực...' : 'Search area...'}
            className="input-neon w-60 h-9 pl-9 pr-4 rounded-lg font-mono text-xs text-[#1b1b1b] placeholder:text-[#6c7a71]/70"
          />
        </div>

        {/* Weather Indicator */}
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 bg-white/60 border border-black/5 rounded-full text-xs font-mono text-[#3c4a42]">
          <span className="text-amber-500">☀️</span>
          <span className="font-semibold">32°C</span>
          <span className="text-gray-400">|</span>
          <span className="text-[#006c49] font-semibold">HN</span>
        </div>

        {/* Language Switcher */}
        <button
          onClick={onToggleLang}
          title="Toggle Language (VI / EN)"
          className="flex items-center gap-1 px-2.5 py-1 hover:bg-black/5 rounded-full text-xs font-bold text-[#006c49] border border-[#006c49]/20 transition-all active:scale-95"
        >
          <Globe className="w-3.5 h-3.5 text-[#006c49]" />
          <span>{lang.toUpperCase()}</span>
        </button>

        {/* Notifications */}
        <button
          onClick={onOpenAlerts}
          className="p-2 text-[#3c4a42] hover:bg-black/5 rounded-full transition-all relative scale-95 active:scale-90"
          title="Thông báo"
        >
          <Bell className="w-5 h-5" />
          {unreadAlertsCount > 0 && (
            <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-[#ba1a1a] rounded-full ring-2 ring-white animate-pulse" />
          )}
        </button>

        {/* Cloud Status */}
        <div className="p-2 text-[#006c49] hover:bg-black/5 rounded-full transition-all hidden sm:block" title="Hệ thống trực tuyến (Live Sync)">
          <Cloud className="w-5 h-5 text-[#10b981]" />
        </div>

        {/* Profile Avatar */}
        <div className="w-8 h-8 rounded-full overflow-hidden border border-[#bbcabf] ml-1 shadow-sm cursor-pointer hover:ring-2 hover:ring-[#26fedc] transition-all">
          <img
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuAj7w86mXGznW4VoIWxYZhcIqKJTEHmzqE9EgfqSCO4n9EzhfFuwt6ULsi0WoEYWMAss6Tb4eVyixwSSEQOdJZPIhWQwsRE8urDpVjqeVgbc21tt_zMv3KqIn2eOy4Dbz7pqmd-eGe-MtIpjBfSGAdKQWw-6ud-pJUr9Bcbm3fmckzLbJ3yKQt08L-TqKDfnJjo-bNz7ULAQxTqQZ72SpsfoNm14jHZPoanXo_xgl0FoQSAmIq9TII9"
            alt="Operator Profile"
            className="w-full h-full object-cover"
          />
        </div>
      </div>
    </header>
  );
};
