import React from 'react';
import { X, Bell, CheckCheck, ShieldAlert, Info, CheckCircle2 } from 'lucide-react';
import { NotificationItem } from '../types';

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  isOpen,
  onClose,
  notifications,
  onMarkAllRead
}) => {
  if (!isOpen) return null;

  const renderIcon = (type: string) => {
    switch (type) {
      case 'security':
        return <ShieldAlert className="w-5 h-5 text-amber-500" />;
      case 'success':
        return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
      default:
        return <Info className="w-5 h-5 text-blue-500" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full overflow-hidden border border-[#E0E8F0]">
        <div className="bg-[#082F53] px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-blue-200" />
            <h3 className="text-base font-bold">Notifications & Alerts</h3>
          </div>
          <button onClick={onClose} className="p-1 text-slate-300 hover:text-white rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 flex justify-between items-center border-b border-slate-100 bg-slate-50">
          <span className="text-xs font-semibold text-slate-500">
            {notifications.filter(n => !n.read).length} Unread Notifications
          </span>
          <button
            onClick={onMarkAllRead}
            className="text-xs font-semibold text-[#1769C2] hover:text-blue-800 flex items-center gap-1"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Mark all read
          </button>
        </div>

        <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
          {notifications.map((notif) => (
            <div
              key={notif.id}
              className={`p-4 flex items-start gap-3 transition-colors ${
                notif.read ? 'bg-white' : 'bg-blue-50/40'
              }`}
            >
              <div className="mt-0.5 shrink-0">{renderIcon(notif.type)}</div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-baseline">
                  <h4 className="text-xs font-bold text-[#102D4F] truncate">{notif.title}</h4>
                  <span className="text-[10px] text-slate-400 shrink-0 ml-2">{notif.date}</span>
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{notif.message}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="p-3 bg-slate-50 border-t border-slate-100 text-center">
          <button
            onClick={onClose}
            className="text-xs font-semibold text-slate-600 hover:text-slate-800"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
};
