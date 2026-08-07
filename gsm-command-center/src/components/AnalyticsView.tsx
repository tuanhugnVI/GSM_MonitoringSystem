import React from 'react';
import { AnalyticsSummary, Language } from '../types';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, Car, Zap, Clock, Leaf, ShieldAlert } from 'lucide-react';

interface AnalyticsViewProps {
  summary: AnalyticsSummary;
  lang: Language;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ summary, lang }) => {
  // Mock data for FFR hourly trend
  const ffrData = [
    { time: '06:00', ffr: 91.2, demand: 180 },
    { time: '08:00', ffr: 94.5, demand: 310 },
    { time: '10:00', ffr: 96.4, demand: 240 },
    { time: '12:00', ffr: 95.1, demand: 280 },
    { time: '14:00', ffr: 97.2, demand: 220 },
    { time: '16:00', ffr: 93.8, demand: 340 },
    { time: '18:00', ffr: 96.8, demand: 390 },
    { time: '20:00', ffr: 98.1, demand: 210 },
  ];

  // District utilization
  const districtData = [
    { name: 'Tây Hồ', active: 48, target: 36 },
    { name: 'Ba Đình', active: 24, target: 32 },
    { name: 'Cầu Giấy', active: 42, target: 40 },
    { name: 'Đống Đa', active: 38, target: 38 },
    { name: 'Hoàn Kiếm', active: 50, target: 49 },
    { name: 'Nam Từ Liêm', active: 29, target: 32 },
  ];

  // Model pie chart
  const modelData = [
    { name: 'VinFast VF8', value: 110, color: '#006c49' },
    { name: 'VinFast VF5', value: 125, color: '#10b981' },
    { name: 'VinFast VFe34', value: 65, color: '#26fedc' },
    { name: 'VinFast VF9', value: 20, color: '#c79d15' },
  ];

  return (
    <div className="pt-20 pb-12 px-6 max-w-7xl mx-auto space-y-6">
      {/* Page Title */}
      <div className="bg-white/80 backdrop-blur-md p-6 rounded-2xl border border-black/5 shadow-sm">
        <h1 className="text-2xl font-extrabold text-[#1b1b1b]">
          {lang === 'vi' ? 'Báo cáo & Phân tích Hiệu suất' : 'Performance Analytics & Reports'}
        </h1>
        <p className="text-xs text-gray-500 mt-1">
          {lang === 'vi'
            ? 'Theo dõi thời gian thực tỷ lệ đáp ứng chuyến (FFR), phân bổ đội xe điện và chỉ số giảm thiểu phát thải CO2'
            : 'Real-time monitoring of Fulfillment Rate (FFR), EV fleet distribution, and CO2 reduction stats'}
        </p>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-[#006c49]/10 text-[#006c49] rounded-xl">
            <Car className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-gray-500 font-medium">{lang === 'vi' ? 'Tổng đội xe' : 'Total Fleet'}</div>
            <div className="text-xl font-bold font-mono text-[#1b1b1b]">{summary.totalFleet} {lang === 'vi' ? 'xe' : 'EVs'}</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-100 text-emerald-800 rounded-xl">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-gray-500 font-medium">{lang === 'vi' ? 'Tỷ lệ FFR' : 'Current FFR'}</div>
            <div className="text-xl font-bold font-mono text-[#006c49]">{summary.currentFFR}%</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-blue-100 text-blue-800 rounded-xl">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-gray-500 font-medium">{lang === 'vi' ? 'ETA Trung bình' : 'Avg Arrival ETA'}</div>
            <div className="text-xl font-bold font-mono text-blue-900">{summary.avgETA} {lang === 'vi' ? 'phút' : 'min'}</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-100 text-emerald-700 rounded-xl">
            <Leaf className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-gray-500 font-medium">{lang === 'vi' ? 'Giảm CO2' : 'CO2 Saved'}</div>
            <div className="text-xl font-bold font-mono text-emerald-700">{summary.co2SavedTons} {lang === 'vi' ? 'tấn' : 'tons'}</div>
          </div>
        </div>
      </div>

      {/* Visual Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart 1: FFR Trend over time */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <h2 className="text-base font-bold text-[#1b1b1b] mb-4 flex items-center justify-between">
            <span>{lang === 'vi' ? 'Diễn biến Tỷ lệ Phục vụ (FFR %) theo Giờ' : 'Hourly Fulfillment Rate (FFR %)'}</span>
            <span className="text-xs font-mono text-[#006c49] bg-emerald-50 px-2.5 py-1 rounded-full font-bold">+2.4% vs hôm qua</span>
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={ffrData}>
                <defs>
                  <linearGradient id="colorFfr" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#006c49" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#006c49" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="time" stroke="#6c7a71" fontSize={11} />
                <YAxis domain={[85, 100]} stroke="#6c7a71" fontSize={11} />
                <Tooltip />
                <Area type="monotone" dataKey="ffr" stroke="#006c49" strokeWidth={3} fillOpacity={1} fill="url(#colorFfr)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: EV Model Distribution */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <h2 className="text-base font-bold text-[#1b1b1b] mb-2">
            {lang === 'vi' ? 'Cơ cấu Mẫu xe VinFast' : 'VinFast EV Model Ratio'}
          </h2>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={modelData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={4}
                >
                  {modelData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-2 border-t border-gray-100">
            {modelData.map((m) => (
              <div key={m.name} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: m.color }} />
                <span className="text-gray-600 truncate">{m.name}: <strong>{m.value}</strong></span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Chart 3: District Fleet Active vs Target */}
      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
        <h2 className="text-base font-bold text-[#1b1b1b] mb-4">
          {lang === 'vi' ? 'So sánh Đội xe Hiện tại & Chỉ tiêu theo Quận' : 'Active vs Target Fleet by District'}
        </h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={districtData}>
              <XAxis dataKey="name" stroke="#6c7a71" fontSize={11} />
              <YAxis stroke="#6c7a71" fontSize={11} />
              <Tooltip />
              <Bar dataKey="active" name={lang === 'vi' ? 'Hiện tại' : 'Active'} fill="#006c49" radius={[6, 6, 0, 0]} />
              <Bar dataKey="target" name={lang === 'vi' ? 'Chỉ tiêu' : 'Target'} fill="#bbcabf" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
