import React, { useState, useEffect } from 'react';
import { initialZones, initialAlerts, initialAnalytics } from './data/mockData';
import { dataSimulator } from './services/dataSimulator';
import { supabase } from './services/supabaseClient';
import { AGENT_API_URL } from './config';
import { loadPolicy, savePolicy, DEFAULT_POLICY } from './services/policyService';
import AnomalyAlert from './components/AnomalyAlert';
import PolicyView from './components/PolicyView';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import MapArea from './components/MapArea';
import AgentSuggestionPanel from './components/AgentSuggestionPanel';
import DispatchBoardPanel from './components/DispatchBoardPanel';
import TemporalForecastBar from './components/TemporalForecastBar';
import ZoneDetailModal from './components/ZoneDetailModal';
import DeployRebalanceModal from './components/DeployRebalanceModal';
import NotificationsDrawer from './components/NotificationsDrawer';
import ProposalsView from './components/ProposalsView';
import AnalyticsView from './components/AnalyticsView';
import HistoryView from './components/HistoryView';
import { CheckCircle2 } from 'lucide-react';

export default function App({ user, onSignOut }) {
  const [currentView, setCurrentView] = useState('dashboard');
  const [lang, setLang] = useState('vi');

  const [zones, setZones] = useState(initialZones);
  const [res9Cells, setRes9Cells] = useState([]);
  // Khởi tạo RỖNG, không dùng mock. Trước đây state này nạp sẵn các đề xuất
  // cứng (PROP-102...) chỉ tồn tại trong trình duyệt; duyệt chúng sẽ làm
  // INSERT dispatch_history vi phạm khoá ngoại, và vì lỗi bị nuốt nên người
  // dùng tưởng đã lưu trong khi thực tế không có gì được ghi.
  // Dữ liệu thật đến từ Supabase qua loadProposals/loadHistory bên dưới.
  const [commands, setCommands] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [alerts, setAlerts] = useState(initialAlerts);
  const [analytics, setAnalytics] = useState(initialAnalytics);

  const [selectedZoneId, setSelectedZoneId] = useState(null);
  const [forecastTime, setForecastTime] = useState('live');
  const [searchTerm, setSearchTerm] = useState('');

  const [isDeployModalOpen, setIsDeployModalOpen] = useState(false);
  const [isAlertsOpen, setIsAlertsOpen] = useState(false);
  const [isProposalExecuted, setIsProposalExecuted] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const [layerToggles, setLayerToggles] = useState({
    hexGrid: true,
    hexGridRes9: true,
    flowArcs: true,
    chargers: true,
  });

  const [simulatedTimeStr, setSimulatedTimeStr] = useState('08:00');
  const [speedMultiplier, setSpeedMultiplier] = useState(10);
  const [isSimPaused, setIsSimPaused] = useState(false);
  const [activeAnomalies, setActiveAnomalies] = useState([]);
  
  const [agentProcessedHour, setAgentProcessedHour] = useState(-1);
  const [isAgentThinking, setIsAgentThinking] = useState(false);

  // Chính sách vận hành: một bản duy nhất áp cho toàn thành phố.
  const [policy, setPolicy] = useState(DEFAULT_POLICY);

  useEffect(() => { loadPolicy().then(setPolicy); }, []);

  const handleSavePolicy = async (next) => {
    const err = await savePolicy(next);
    if (!err) setPolicy(next);
    return err;
  };

  useEffect(() => {
    dataSimulator.start(2000);
    const unsubscribe = dataSimulator.subscribe(({ zones: updatedZones, res9Cells: updatedRes9, simulatedTimeStr: timeStr, speedMultiplier: mult, isPaused, activeAnomalies: anomalies }) => {
      setZones(updatedZones);
      setRes9Cells(updatedRes9);
      setSimulatedTimeStr(timeStr);
      setSpeedMultiplier(mult);
      setIsSimPaused(isPaused);
      setActiveAnomalies(anomalies || []);
    });

    return () => {
      unsubscribe();
      dataSimulator.stop();
    };
  }, []);

  // AI Agent Integration Loop
  useEffect(() => {
    const loadProposals = async () => {
      const { data, error } = await supabase.from('agent_proposals').select('*').order('created_at', { ascending: false });
      if (data) {
        setProposals(data.map(p => ({
          id: p.proposal_id,
          status: p.status,
          title: p.title,
          titleEn: p.title_en,
          sourceZone: p.source_zone,
          targetZone: p.target_zone,
          vehicleCount: p.quantity,
          ffrGain: p.metrics.irr_improvement,
          etaReduction: p.metrics.eta_after ? `${p.metrics.eta_before} -> ${p.metrics.eta_after}` : 'N/A',
          reasoning: p.reasoning,
          reasoningEn: p.reasoning_en,
          metrics: p.metrics
        })));
      }
    };
    
    const loadHistory = async () => {
      const { data, error } = await supabase.from('dispatch_history').select('*').order('executed_at', { ascending: false });
      if (data) {
        setCommands(data.map(d => ({
           id: d.proposal_id,
           sourceName: d.source_zone,
           targetName: d.target_zone,
           vehicleCount: d.quantity,
           status: d.status,
           eta: 'API Realtime',
           createdTime: new Date(d.executed_at).toLocaleTimeString()
        })));
      }
    };
    
    loadProposals();
    loadHistory();
  }, []);

  useEffect(() => {
    if (isSimPaused && activeAnomalies.length > 0) {
      const currentHour = activeAnomalies[0].hour;
      if (currentHour !== agentProcessedHour) {
        setAgentProcessedHour(currentHour);
        setIsAgentThinking(true);
        
        // Find zone name for context
        const anomaly = { ...activeAnomalies[0] };
        const zone = zones.find(z => z.id === anomaly.hex_id);
        anomaly.zone_name = zone ? zone.name : 'Unknown';
        
        // Backend đòi phiên đăng nhập hợp lệ, nếu không ai biết URL cũng gọi
        // được và đốt hết quota Groq.
        supabase.auth.getSession()
          .then(({ data: sessionData }) => fetch(`${AGENT_API_URL}/agent/propose`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${sessionData.session?.access_token || ''}`
            },
            body: JSON.stringify({
              anomaly_context: anomaly,
              surrounding_zones: zones,
              // Đơn giá do điều phối viên đặt trong màn hình Chính sách, để
              // ROI mà Agent tính ra phản ánh đúng bài toán kinh tế hiện hành.
              policy: {
                cost_per_km_vnd: policy.costPerKmVnd,
                revenue_per_ride_vnd: policy.revenuePerRideVnd,
              }
            })
          }))
        .then(res => res.json())
        .then(async (data) => {
          setIsAgentThinking(false);
          if (data && data.proposals) {
            const mappedProposals = data.proposals.map(p => ({
              id: p.id + '-' + Math.floor(Math.random() * 1000), // Đảm bảo Unique ID
              status: 'pending',
              title: p.title,
              titleEn: p.title,
              sourceZone: p.source_zone,
              targetZone: p.target_zone,
              vehicleCount: p.quantity,
              ffrGain: p.metrics.irr_improvement,
              etaReduction: `${p.metrics.eta_before} -> ${p.metrics.eta_after}`,
              reasoning: p.reasoning,
              reasoningEn: p.reasoning,
              metrics: p.metrics
            }));
            
            // Thêm vào State nội bộ trước để hiển thị siêu tốc
            setProposals(prev => [...mappedProposals, ...prev]);

            // Lưu xuống Supabase. Trước đây đoạn này bắn đi không chờ và không
            // kiểm tra lỗi, nên nếu hỏng thì đề xuất chỉ tồn tại trong trình
            // duyệt - duyệt nó sau đó sẽ vỡ khoá ngoại của dispatch_history.
            const { error: insertErr } = await supabase.from('agent_proposals').insert(
              mappedProposals.map(mp => ({
                proposal_id: mp.id,
                title: mp.title,
                title_en: mp.titleEn,
                type: 'rebalance',
                source_zone: mp.sourceZone,
                target_zone: mp.targetZone,
                quantity: mp.vehicleCount,
                status: 'pending',
                metrics: mp.metrics,
                reasoning: mp.reasoning,
                reasoning_en: mp.reasoningEn,
                confidence_score: 0.85
              }))
            );
            if (insertErr) {
              showToast(`Không lưu được đề xuất: ${insertErr.message}`);
            }

            // KHÔNG tự nhảy sang tab Đề xuất. Điều phối viên cần nhìn bản đồ để
            // nắm bối cảnh trước; cảnh báo đỏ trên bản đồ đã có nút chuyển sang
            // khi họ sẵn sàng.
            showToast("🤖 AI Agent đã tính xong phương án xử lý");
          }
        })
        .catch(err => {
          console.error("Agent API error:", err);
          setIsAgentThinking(false);
          showToast("Lỗi kết nối AI Agent Server");
        });
      }
    }
  }, [isSimPaused, activeAnomalies, agentProcessedHour, zones, lang]);

  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => { setToastMessage(null); }, 4000);
  };

  const toggleLanguage = () => {
    setLang(prev => (prev === 'vi' ? 'en' : 'vi'));
  };

  const handleToggleLayer = (layerKey) => {
    setLayerToggles(prev => ({ ...prev, [layerKey]: !prev[layerKey] }));
  };

  const handleApproveProposal = () => {
    if (isProposalExecuted) return;
    setZones(prevZones =>
      prevZones.map(z => {
        if (z.id === 'ba-dinh') return { ...z, status: 'balanced', surplusCount: 0, activeFleet: z.activeFleet + 8, demandIndex: 62 };
        if (z.id === 'tay-ho') return { ...z, surplusCount: 4, activeFleet: z.activeFleet - 8 };
        return z;
      })
    );
    const newCmd = {
      id: 'CMD-8925', sourceZoneId: 'tay-ho', targetZoneId: 'ba-dinh',
      sourceName: lang === 'vi' ? 'Tây Hồ' : 'Tay Ho', targetName: lang === 'vi' ? 'Ba Đình' : 'Ba Dinh',
      sourceRemainingFleet: '7/15 xe còn lại', fleetAllocation: { VF8: 10, VF5: 5 },
      subsidy: 'Trợ giá 40%', eta: '8p', status: 'active', createdTime: 'Vừa tạo'
    };
    setCommands(prev => [newCmd, ...prev]);
    setProposals(prev => prev.map(p => (p.id === 'PROP-102' ? { ...p, status: 'approved' } : p)));
    setAnalytics(prev => ({ ...prev, activeDispatches: prev.activeDispatches + 1, currentFFR: 98.2, deficitZonesCount: 0, avgETA: 3.8 }));
    setIsProposalExecuted(true);
    showToast(lang === 'vi' ? '✓ Đã phê duyệt phương án AI! 15 xe VinFast đang di chuyển từ Tây Hồ sang Ba Đình.' : '✓ Approved AI proposal! 15 VinFast EVs dispatching from Tay Ho to Ba Dinh.');
  };

  const handleDeployCommand = (newCmd) => {
    setCommands(prev => [newCmd, ...prev]);
    showToast(lang === 'vi' ? `✓ Lệnh ${newCmd.id} đã phát hành: ${newCmd.sourceName} ➔ ${newCmd.targetName}` : `✓ Command ${newCmd.id} dispatched: ${newCmd.sourceName} ➔ ${newCmd.targetName}`);
  };

  const handleToggleCommandStatus = (cmdId) => {
    setCommands(prev => prev.map(c => {
      if (c.id === cmdId) { const nextStatus = c.status === 'active' ? 'paused' : 'active'; return { ...c, status: nextStatus }; }
      return c;
    }));
  };

  const handleCancelCommand = (cmdId) => {
    setCommands(prev => prev.filter(c => c.id !== cmdId));
    showToast(lang === 'vi' ? `Lệnh ${cmdId} đã được hủy` : `Command ${cmdId} cancelled`);
  };

  const [heatmapMode, setHeatmapMode] = useState('gap');

  const searchedZones = zones.filter(z => 
    z.is_active &&
    (z.name.toLowerCase().includes(searchTerm.toLowerCase()) || z.nameEn.toLowerCase().includes(searchTerm.toLowerCase()))
  );
  const selectedZone = zones.find(z => z.id === selectedZoneId) || null;
  const surplusZones = zones.filter(z => z.status === 'surplus').length;
  const deficitZones = zones.filter(z => z.status === 'deficit').length;
  const balancedZones = zones.filter(z => z.status === 'balanced' || z.status === 'watch').length;

  return (
    <div className="h-screen w-screen overflow-hidden bg-[#f9f9f9] text-[#1b1b1b] font-sans relative">
      <Header currentView={currentView} onNavigate={setCurrentView} lang={lang} onToggleLang={toggleLanguage} searchTerm={searchTerm} onSearchChange={setSearchTerm} alerts={alerts} onOpenAlerts={() => setIsAlertsOpen(true)} user={user} onSignOut={onSignOut} />
      <Sidebar 
        currentView={currentView} 
        onNavigate={setCurrentView} 
        lang={lang} 
        onOpenDeployModal={() => setIsDeployModalOpen(true)} 
        layerToggles={layerToggles} 
        onToggleLayer={handleToggleLayer}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        heatmapMode={heatmapMode}
        onChangeHeatmapMode={setHeatmapMode}
      />

      {currentView === 'dashboard' && (
        <AnomalyAlert
          anomalies={activeAnomalies}
          zones={zones}
          isAgentThinking={isAgentThinking}
          onGoToProposals={() => setCurrentView('proposals')}
        />
      )}

      {currentView === 'dashboard' && (
        <main className={`absolute inset-0 pt-16 transition-all duration-300 ${isSidebarCollapsed ? 'md:pl-[80px]' : 'md:pl-[280px]'}`}>
          <MapArea 
            zones={searchedZones} 
            allZones={zones}
            res9Cells={res9Cells}
            selectedZoneId={selectedZoneId} 
            onSelectZone={z => setSelectedZoneId(z.id)} 
            commands={commands} 
            lang={lang} 
            layerToggles={layerToggles} 
            heatmapMode={heatmapMode}
            forecastTime={forecastTime} 
            activeAnomalies={activeAnomalies}
            onToggleZoneVisibility={(id) => dataSimulator.toggleZoneVisibility(id)}
            onRenameZone={(id, newName) => dataSimulator.renameZone(id, newName)}
            onAddZone={(newZone) => dataSimulator.addZone(newZone)} 
          />
          
          <div className="relative w-full h-full pointer-events-none">
            <AgentSuggestionPanel lang={lang} surplusCount={surplusZones} balancedCount={balancedZones} deficitCount={deficitZones} onApproveProposal={handleApproveProposal} isExecuted={isProposalExecuted} />
            <DispatchBoardPanel commands={commands} lang={lang} onOpenDeployModal={() => setIsDeployModalOpen(true)} onToggleCommandStatus={handleToggleCommandStatus} onCancelCommand={handleCancelCommand} />
            <TemporalForecastBar 
              forecastTime={forecastTime} 
              onSelectForecast={setForecastTime} 
              lang={lang} 
              simulatedTimeStr={simulatedTimeStr}
              speedMultiplier={speedMultiplier}
              isPaused={isSimPaused}
              onChangeSpeed={(m) => dataSimulator.setSpeedMultiplier(m)}
              onTogglePause={() => dataSimulator.togglePause()}
            />
          </div>
        </main>
      )}

      {currentView === 'proposals' && (
        <div className={`absolute inset-0 overflow-y-auto transition-all duration-300 ${isSidebarCollapsed ? 'md:pl-[80px]' : 'md:pl-[280px]'}`}>
          <ProposalsView 
            proposals={proposals} 
            policy={policy}
            onApprove={async (id, decision = {}) => {
              const prop = proposals.find(p => p.id === id);
              if (!prop) return;

              // dispatch_history.proposal_id có khoá ngoại trỏ tới
              // agent_proposals. Upsert trước để chắc chắn hàng đích tồn tại,
              // kể cả khi lệnh ghi lúc sinh đề xuất chưa kịp hoàn tất.
              const { error: upsertErr } = await supabase.from('agent_proposals').upsert({
                proposal_id: id,
                title: prop.title,
                title_en: prop.titleEn || prop.title,
                type: 'rebalance',
                source_zone: prop.sourceZone,
                target_zone: prop.targetZone,
                quantity: prop.vehicleCount,
                status: 'approved',
                metrics: prop.metrics || {},
                reasoning: prop.reasoning || [],
                reasoning_en: prop.reasoningEn || prop.reasoning || [],
              }, { onConflict: 'proposal_id' });

              if (upsertErr) {
                showToast(`Lưu đề xuất thất bại: ${upsertErr.message}`);
                return;
              }

              const { error: histErr } = await supabase.from('dispatch_history').insert({
                proposal_id: id,
                title: prop.title,
                source_zone: prop.sourceZone,
                target_zone: prop.targetZone,
                quantity: prop.vehicleCount,
                status: 'executed',
                approved_by: user?.email || 'admin',
                // Quyết định Human-in-the-loop: lưu lại để truy vết ai đã chốt
                // mức giá và gói huy động nào.
                surge_applied: decision.surge ?? null,
                package_name: decision.packageName ?? null,
                subsidy_percent: decision.subsidyPercent ?? null,
              });

              if (histErr) {
                showToast(`Lưu lịch sử thất bại: ${histErr.message}`);
                return;
              }

              // Chỉ cập nhật UI SAU khi đã ghi xuống DB thành công, để màn hình
              // không bao giờ hiển thị thứ chưa thực sự được lưu.
              setProposals(prev => prev.map(p => p.id === id ? { ...p, status: 'approved' } : p));
              setCommands(prev => [{
                id: id,
                sourceName: prop.sourceZone,
                targetName: prop.targetZone,
                vehicleCount: prop.vehicleCount,
                status: 'executed',
                eta: prop.etaReduction,
                createdTime: new Date().toLocaleTimeString()
              }, ...prev]);
              showToast(lang === 'vi' ? `Đã duyệt Đề xuất ${id}` : `Approved ${id}`);
            }}
            onReject={async (id) => {
              const { error } = await supabase
                .from('agent_proposals').update({ status: 'rejected' }).eq('proposal_id', id);
              if (error) {
                showToast(`Từ chối thất bại: ${error.message}`);
                return;
              }
              setProposals(prev => prev.map(p => p.id === id ? { ...p, status: 'rejected' } : p));
            }}
            lang={lang} 
          />
        </div>
      )}

      {currentView === 'analytics' && (
        <div className={`absolute inset-0 overflow-y-auto transition-all duration-300 ${isSidebarCollapsed ? 'md:pl-[80px]' : 'md:pl-[280px]'}`}>
          <AnalyticsView summary={analytics} lang={lang} />
        </div>
      )}

      {currentView === 'history' && (
        <div className={`absolute inset-0 overflow-y-auto transition-all duration-300 ${isSidebarCollapsed ? 'md:pl-[80px]' : 'md:pl-[280px]'}`}>
          <HistoryView commands={commands} lang={lang} />
        </div>
      )}

      {currentView === 'zones' && (
        <div className={`absolute inset-0 overflow-y-auto transition-all duration-300 ${isSidebarCollapsed ? 'md:pl-[80px]' : 'md:pl-[280px]'}`}>
          <PolicyView policy={policy} onSave={handleSavePolicy} lang={lang} />
        </div>
      )}

      <ZoneDetailModal zone={selectedZone} onClose={() => setSelectedZoneId(null)} lang={lang} onQuickDispatch={zone => { setIsDeployModalOpen(true); }} />
      <DeployRebalanceModal isOpen={isDeployModalOpen} onClose={() => setIsDeployModalOpen(false)} zones={zones} lang={lang} onDeploy={handleDeployCommand} />
      <NotificationsDrawer isOpen={isAlertsOpen} onClose={() => setIsAlertsOpen(false)} alerts={alerts} onMarkAllAsRead={() => { setAlerts(prev => prev.map(a => ({ ...a, read: true }))); showToast(lang === 'vi' ? 'Đã đánh dấu tất cả là đã đọc' : 'Marked all as read'); }} lang={lang} />

      {toastMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[200] bg-[#006C7A] text-white px-5 py-2.5 rounded-full shadow-2xl border border-[#00FFFF] flex items-center gap-2 text-xs font-mono font-bold animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-[#00FFFF]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
