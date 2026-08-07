import React, { useState } from 'react';
import { RebalanceCommand, Language } from '../types';
import { History, Search, Download, CheckCircle2, Clock, XCircle } from 'lucide-react';

interface HistoryViewProps {
  commands: RebalanceCommand[];
  lang: Language;
}

export const HistoryView: React.FC<HistoryViewProps> = ({ commands, lang }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredCommands = commands.filter(
    cmd =>
      cmd.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cmd.sourceName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cmd.targetName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const exportCSV = () => {
    const csvContent =
      "data:text/csv;charset=utf-8," +
      ["ID,Source,Target,ETA,Subsidy,Status,Time"].join(",") +
      "\n" +
      filteredCommands
        .map(c => [c.id, c.sourceName, c.targetName, c.eta, c.subsidy || "", c.status, c.createdTime].join(","))
        .join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `GSM_Rebalance_History_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="pt-20 pb-12 px-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/80 backdrop-blur-md p-6 rounded-2xl border border-black/5 shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-[#006c49] font-bold text-xs uppercase tracking-wider mb-1">
            <History className="w-4 h-4 text-[#10b981]" />
            <span>{lang === 'vi' ? 'Nhật ký Vận hành' : 'Operational Logs'}</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#1b1b1b]">
            {lang === 'vi' ? 'Lịch sử Điều chuyển Đội xe' : 'Rebalance Dispatch History'}
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            {lang === 'vi' ? 'Tra cứu tất cả các lệnh điều phối xe VinFast đã và đang thực hiện tại Hà Nội' : 'Audit log of all past and live EV dispatch orders in Hanoi'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={exportCSV}
            className="px-4 py-2 bg-[#006c49] hover:bg-[#005236] text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-md transition-all"
          >
            <Download className="w-4 h-4" />
            <span>{lang === 'vi' ? 'Xuất File CSV' : 'Export CSV'}</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={lang === 'vi' ? 'Tìm theo Mã lệnh hoặc Tên quận...' : 'Search by CMD ID or District name...'}
            className="w-full h-10 pl-10 pr-4 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#26fedc]"
          />
        </div>
        <div className="text-xs font-mono text-gray-500">
          {filteredCommands.length} {lang === 'vi' ? 'kết quả' : 'records'}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                <th className="py-3.5 px-4 font-mono">{lang === 'vi' ? 'Mã Lệnh' : 'CMD ID'}</th>
                <th className="py-3.5 px-4">{lang === 'vi' ? 'Nguồn' : 'Source'}</th>
                <th className="py-3.5 px-4">{lang === 'vi' ? 'Đích' : 'Target'}</th>
                <th className="py-3.5 px-4">{lang === 'vi' ? 'Phân bổ Xe' : 'Vehicles'}</th>
                <th className="py-3.5 px-4">{lang === 'vi' ? 'Trợ giá' : 'Subsidy'}</th>
                <th className="py-3.5 px-4 font-mono">ETA</th>
                <th className="py-3.5 px-4">{lang === 'vi' ? 'Trạng thái' : 'Status'}</th>
                <th className="py-3.5 px-4">{lang === 'vi' ? 'Thời gian' : 'Timestamp'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs font-mono text-gray-700">
              {filteredCommands.map((cmd) => (
                <tr key={cmd.id} className="hover:bg-gray-50/80 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-[#006c49]">{cmd.id}</td>
                  <td className="py-3.5 px-4 font-semibold text-gray-900">{cmd.sourceName}</td>
                  <td className="py-3.5 px-4 font-semibold text-[#006c49]">{cmd.targetName}</td>
                  <td className="py-3.5 px-4">
                    <div className="flex gap-1">
                      {cmd.fleetAllocation.VF8 && <span className="bg-emerald-50 text-emerald-800 px-1.5 py-0.5 rounded border border-emerald-200">VF8: {cmd.fleetAllocation.VF8}</span>}
                      {cmd.fleetAllocation.VF5 && <span className="bg-emerald-50 text-emerald-800 px-1.5 py-0.5 rounded border border-emerald-200">VF5: {cmd.fleetAllocation.VF5}</span>}
                      {cmd.fleetAllocation.VFe34 && <span className="bg-emerald-50 text-emerald-800 px-1.5 py-0.5 rounded border border-emerald-200">VFe34: {cmd.fleetAllocation.VFe34}</span>}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">{cmd.subsidy || '—'}</td>
                  <td className="py-3.5 px-4">{cmd.eta}</td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        cmd.status === 'active'
                          ? 'bg-emerald-100 text-emerald-800 animate-pulse'
                          : cmd.status === 'completed'
                          ? 'bg-gray-100 text-gray-600'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {cmd.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-gray-400">{cmd.createdTime}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
