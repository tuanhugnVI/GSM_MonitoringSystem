import React from 'react';
import { OperationalAlert, Language } from '../types';
import { X, AlertTriangle, Bell, Info, CheckCircle2 } from 'lucide-react';

interface NotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  alerts: OperationalAlert[];
  onMarkAllAsRead: () => void;
  lang: Language;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  isOpen,
  onClose,
  alerts,
  onMarkAllAsRead,
  lang
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[180] overflow-hidden">
      <div
        className="absolute inset-0 bg-black/30 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl border-l border-gray-100 flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-[#006c49]" />
              <h2 className="font-bold text-base text-[#1b1b1b]">
                {lang === 'vi' ? 'Thông báo vận hành GSM' : 'Operational Notifications'}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={onMarkAllAsRead}
                className="text-xs text-[#006c49] font-semibold hover:underline"
              >
                {lang === 'vi' ? 'Đánh dấu đã đọc' : 'Mark all read'}
              </button>
              <button
                onClick={onClose}
                className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Alert List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {alerts.length === 0 ? (
              <div className="text-center text-gray-400 py-12 text-sm">
                {lang === 'vi' ? 'Không có thông báo mới' : 'No new notifications'}
              </div>
            ) : (
              alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`p-3.5 rounded-xl border transition-all ${
                    alert.type === 'critical'
                      ? 'bg-red-50/70 border-red-200'
                      : alert.type === 'warning'
                      ? 'bg-amber-50/70 border-amber-200'
                      : 'bg-emerald-50/70 border-emerald-200'
                  } ${!alert.read ? 'ring-1 ring-[#006c49]/30' : 'opacity-80'}`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <div className="flex items-center gap-1.5 font-bold text-xs">
                      {alert.type === 'critical' ? (
                        <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                      ) : alert.type === 'warning' ? (
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      ) : (
                        <Info className="w-4 h-4 text-[#006c49] shrink-0" />
                      )}
                      <span className="text-gray-900">
                        {lang === 'vi' ? alert.title : alert.titleEn}
                      </span>
                    </div>

                    <span className="text-[10px] font-mono text-gray-400">
                      {alert.timestamp}
                    </span>
                  </div>

                  <p className="text-xs text-gray-600 pl-5">
                    {lang === 'vi' ? alert.message : alert.messageEn}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
