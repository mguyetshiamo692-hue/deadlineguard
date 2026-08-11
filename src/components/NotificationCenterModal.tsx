import React from 'react';
import { X, Bell, Check, CheckCheck, RefreshCw, Send, ShieldAlert, Sparkles } from 'lucide-react';
import { NotificationItem } from '../types';

interface NotificationCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => Promise<void>;
  onTriggerCheck: () => Promise<void>;
}

export const NotificationCenterModal: React.FC<NotificationCenterModalProps> = ({
  isOpen,
  onClose,
  notifications,
  onMarkAllRead,
  onTriggerCheck,
}) => {
  const [isChecking, setIsChecking] = React.useState(false);

  if (!isOpen) return null;

  const handleRunCheck = async () => {
    setIsChecking(true);
    await onTriggerCheck();
    setIsChecking(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">In-App Notification Alerts</h2>
              <p className="text-xs text-slate-400">Reminder Engine Log & Alert Center</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Bar */}
        <div className="px-6 py-3 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between gap-2 flex-shrink-0">
          <button
            onClick={handleRunCheck}
            disabled={isChecking}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
            <span>Run Engine Check</span>
          </button>

          {notifications.some((n) => !n.read) && (
            <button
              onClick={onMarkAllRead}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 text-xs font-semibold border border-amber-500/30 transition-colors"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Mark All Read</span>
            </button>
          )}
        </div>

        {/* List */}
        <div className="p-6 overflow-y-auto space-y-3 flex-1">
          {notifications.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-xs">
              <Bell className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              No active notification alerts yet.
            </div>
          ) : (
            notifications.map((notif) => (
              <div
                key={notif.id}
                className={`p-3.5 rounded-xl border text-xs transition-all ${
                  !notif.read
                    ? 'bg-slate-900 border-amber-500/40 shadow-sm'
                    : 'bg-slate-950/50 border-slate-800/80 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    {!notif.read && <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />}
                    {notif.vendor_name}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                <p className="text-slate-300 mb-2 font-medium">{notif.message}</p>

                <div className="flex items-center justify-between text-[10px] text-slate-500 pt-2 border-t border-slate-800/60">
                  <span>Type: <strong className="text-slate-400 uppercase">{notif.type}</strong></span>
                  {notif.value_at_risk > 0 && (
                    <span className="text-amber-400 font-bold">${notif.value_at_risk.toFixed(2)} at risk</span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Architecture Stub Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 text-[11px] text-slate-400 flex items-center gap-2 flex-shrink-0">
          <Sparkles className="w-4 h-4 text-amber-400 flex-shrink-0" />
          <span>
            <strong>Pluggable Architecture:</strong> Reminders pass through <code className="text-amber-300">NotificationService</code> (In-App, SendGrid Email, and Web Push stubs).
          </span>
        </div>
      </div>
    </div>
  );
};
