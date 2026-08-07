/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { NavView, Language, Zone, RebalanceCommand, Proposal, OperationalAlert, ForecastTime, AnalyticsSummary } from './types';
import { initialZones, initialCommands, initialProposals, initialAlerts, initialAnalytics } from './data/mockData';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { MapArea } from './components/MapArea';
import { AgentSuggestionPanel } from './components/AgentSuggestionPanel';
import { DispatchBoardPanel } from './components/DispatchBoardPanel';
import { TemporalForecastBar } from './components/TemporalForecastBar';
import { ZoneDetailModal } from './components/ZoneDetailModal';
import { DeployRebalanceModal } from './components/DeployRebalanceModal';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { ProposalsView } from './components/ProposalsView';
import { AnalyticsView } from './components/AnalyticsView';
import { HistoryView } from './components/HistoryView';
import { ZoneManagementView } from './components/ZoneManagementView';
import { CheckCircle2, AlertCircle } from 'lucide-react';

export default function App() {
  const [currentView, setCurrentView] = useState<NavView>('dashboard');
  const [lang, setLang] = useState<Language>('vi');

  const [zones, setZones] = useState<Zone[]>(initialZones);
  const [commands, setCommands] = useState<RebalanceCommand[]>(initialCommands);
  const [proposals, setProposals] = useState<Proposal[]>(initialProposals);
  const [alerts, setAlerts] = useState<OperationalAlert[]>(initialAlerts);
  const [analytics, setAnalytics] = useState<AnalyticsSummary>(initialAnalytics);

  const [selectedZoneId, setSelectedZoneId] = useState<string | null>('ba-dinh');
  const [forecastTime, setForecastTime] = useState<ForecastTime>('live');
  const [searchTerm, setSearchTerm] = useState('');
  
  const [isDeployModalOpen, setIsDeployModalOpen] = useState(false);
  const [isAlertsOpen, setIsAlertsOpen] = useState(false);
  const [isProposalExecuted, setIsProposalExecuted] = useState(false);

  const [layerToggles, setLayerToggles] = useState({
    hexGrid: true,
    flowArcs: true,
    chargers: true,
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const toggleLanguage = () => {
    setLang(prev => (prev === 'vi' ? 'en' : 'vi'));
  };

  const handleToggleLayer = (layerKey: 'hexGrid' | 'flowArcs' | 'chargers') => {
    setLayerToggles(prev => ({
      ...prev,
      [layerKey]: !prev[layerKey]
    }));
  };

  // 1. Approve AI Proposal Execution
  const handleApproveProposal = () => {
    if (isProposalExecuted) return;

    // Update zones: Ba Dinh deficit resolved, Tay Ho surplus adjusted
    setZones(prevZones =>
      prevZones.map(z => {
        if (z.id === 'ba-dinh') {
          return {
            ...z,
            status: 'balanced',
            surplusCount: 0,
            activeFleet: z.activeFleet + 8,
            demandIndex: 62
          };
        }
        if (z.id === 'tay-ho') {
          return {
            ...z,
            surplusCount: 4,
            activeFleet: z.activeFleet - 8
          };
        }
        return z;
      })
    );

    // Create new command CMD-8925
    const newCmd: RebalanceCommand = {
      id: 'CMD-8925',
      sourceZoneId: 'tay-ho',
      targetZoneId: 'ba-dinh',
      sourceName: lang === 'vi' ? 'Tây Hồ' : 'Tay Ho',
      targetName: lang === 'vi' ? 'Ba Đình' : 'Ba Dinh',
      sourceRemainingFleet: '7/15 xe còn lại',
      fleetAllocation: { VF8: 10, VF5: 5 },
      subsidy: 'Trợ giá 40%',
      eta: '8p',
      status: 'active',
      createdTime: 'Vừa tạo'
    };

    setCommands(prev => [newCmd, ...prev]);

    // Update proposals
    setProposals(prev =>
      prev.map(p => (p.id === 'PROP-102' ? { ...p, status: 'approved' } : p))
    );

    // Update analytics
    setAnalytics(prev => ({
      ...prev,
      activeDispatches: prev.activeDispatches + 1,
      currentFFR: 98.2,
      deficitZonesCount: 0,
      avgETA: 3.8
    }));

    setIsProposalExecuted(true);
    showToast(
      lang === 'vi'
        ? '✓ Đã phê duyệt phương án AI! 15 xe VinFast đang di chuyển từ Tây Hồ sang Ba Đình.'
        : '✓ Approved AI proposal! 15 VinFast EVs dispatching from Tay Ho to Ba Dinh.'
    );
  };

  // 2. Deploy manual rebalance command
  const handleDeployCommand = (newCmd: RebalanceCommand) => {
    setCommands(prev => [newCmd, ...prev]);
    showToast(
      lang === 'vi'
        ? `✓ Lệnh ${newCmd.id} đã phát hành: ${newCmd.sourceName} ➔ ${newCmd.targetName}`
        : `✓ Command ${newCmd.id} dispatched: ${newCmd.sourceName} ➔ ${newCmd.targetName}`
    );
  };

  // 3. Toggle command status
  const handleToggleCommandStatus = (cmdId: string) => {
    setCommands(prev =>
      prev.map(c => {
        if (c.id === cmdId) {
          const nextStatus = c.status === 'active' ? 'paused' : 'active';
          return { ...c, status: nextStatus };
        }
        return c;
      })
    );
  };

  // 4. Cancel command
  const handleCancelCommand = (cmdId: string) => {
    setCommands(prev => prev.filter(c => c.id !== cmdId));
    showToast(
      lang === 'vi' ? `Lệnh ${cmdId} đã được hủy` : `Command ${cmdId} cancelled`
    );
  };

  // 5. Update zone target quota
  const handleUpdateZoneTarget = (zoneId: string, newTarget: number) => {
    setZones(prev =>
      prev.map(z => (z.id === zoneId ? { ...z, targetFleet: newTarget } : z))
    );
    showToast(lang === 'vi' ? 'Đã cập nhật chỉ tiêu khu vực' : 'Updated zone quota');
  };

  // Filtered zones search
  const searchedZones = zones.filter(
    z =>
      z.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      z.nameEn.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectedZone = zones.find(z => z.id === selectedZoneId) || null;

  const surplusZones = zones.filter(z => z.status === 'surplus').length;
  const deficitZones = zones.filter(z => z.status === 'deficit').length;
  const balancedZones = zones.filter(z => z.status === 'balanced' || z.status === 'watch').length;

  return (
    <div className="h-screen w-screen overflow-hidden bg-[#f9f9f9] text-[#1b1b1b] font-sans relative">
      {/* Top Header */}
      <Header
        currentView={currentView}
        onNavigate={setCurrentView}
        lang={lang}
        onToggleLang={toggleLanguage}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        alerts={alerts}
        onOpenAlerts={() => setIsAlertsOpen(true)}
      />

      {/* Left Sidebar */}
      <Sidebar
        currentView={currentView}
        onNavigate={setCurrentView}
        lang={lang}
        onOpenDeployModal={() => setIsDeployModalOpen(true)}
        layerToggles={layerToggles}
        onToggleLayer={handleToggleLayer}
      />

      {/* View Router */}
      {currentView === 'dashboard' && (
        <main className="absolute inset-0 pt-16 md:pl-[280px]">
          {/* Map Layer */}
          <MapArea
            zones={searchedZones}
            selectedZoneId={selectedZoneId}
            onSelectZone={z => setSelectedZoneId(z.id)}
            commands={commands}
            lang={lang}
            layerToggles={layerToggles}
            forecastTime={forecastTime}
          />

          {/* Draggable Glass Panel 1: Agent Suggestion */}
          <AgentSuggestionPanel
            lang={lang}
            surplusCount={surplusZones}
            balancedCount={balancedZones}
            deficitCount={deficitZones}
            onApproveProposal={handleApproveProposal}
            isExecuted={isProposalExecuted}
          />

          {/* Draggable Glass Panel 2: Active Rebalance Dispatch Board */}
          <DispatchBoardPanel
            commands={commands}
            lang={lang}
            onOpenDeployModal={() => setIsDeployModalOpen(true)}
            onToggleCommandStatus={handleToggleCommandStatus}
            onCancelCommand={handleCancelCommand}
          />

          {/* Temporal Forecast Slider Bar (Bottom Center) */}
          <TemporalForecastBar
            forecastTime={forecastTime}
            onSelectForecast={setForecastTime}
            lang={lang}
          />
        </main>
      )}

      {currentView === 'proposals' && (
        <div className="md:pl-[280px]">
          <ProposalsView
            proposals={proposals}
            onApprove={id => {
              setProposals(prev => prev.map(p => p.id === id ? { ...p, status: 'approved' } : p));
              showToast(lang === 'vi' ? `Đã duyệt ${id}` : `Approved ${id}`);
            }}
            onReject={id => {
              setProposals(prev => prev.map(p => p.id === id ? { ...p, status: 'rejected' } : p));
            }}
            lang={lang}
          />
        </div>
      )}

      {currentView === 'analytics' && (
        <div className="md:pl-[280px]">
          <AnalyticsView summary={analytics} lang={lang} />
        </div>
      )}

      {currentView === 'history' && (
        <div className="md:pl-[280px]">
          <HistoryView commands={commands} lang={lang} />
        </div>
      )}

      {currentView === 'zones' && (
        <div className="md:pl-[280px]">
          <ZoneManagementView
            zones={zones}
            onUpdateZoneTarget={handleUpdateZoneTarget}
            lang={lang}
          />
        </div>
      )}

      {/* Zone Detail Modal */}
      <ZoneDetailModal
        zone={selectedZone}
        onClose={() => setSelectedZoneId(null)}
        lang={lang}
        onQuickDispatch={zone => {
          setIsDeployModalOpen(true);
        }}
      />

      {/* Deploy Rebalance Modal */}
      <DeployRebalanceModal
        isOpen={isDeployModalOpen}
        onClose={() => setIsDeployModalOpen(false)}
        zones={zones}
        lang={lang}
        onDeploy={handleDeployCommand}
      />

      {/* Notifications Drawer */}
      <NotificationsDrawer
        isOpen={isAlertsOpen}
        onClose={() => setIsAlertsOpen(false)}
        alerts={alerts}
        onMarkAllAsRead={() => {
          setAlerts(prev => prev.map(a => ({ ...a, read: true })));
          showToast(lang === 'vi' ? 'Đã đánh dấu tất cả là đã đọc' : 'Marked all as read');
        }}
        lang={lang}
      />

      {/* Toast Banner */}
      {toastMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[200] bg-[#006c49] text-white px-5 py-2.5 rounded-full shadow-2xl border border-[#26fedc] flex items-center gap-2 text-xs font-mono font-bold animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-[#26fedc]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
