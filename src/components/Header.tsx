import React, { useState } from 'react';
import { ShieldAlert, Bell, Plus, Mail, CheckCircle2, DollarSign, RefreshCw } from 'lucide-react';
import { NotificationItem, SummaryStats } from '../types';

interface HeaderProps {
  stats: SummaryStats | null;
  notifications: NotificationItem[];
  onOpenNewModal: () => void;
  onOpenEmailParser: () => void;
  onOpenNotifications: () => void;
  onRefresh: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  stats,
  notifications,
  onOpenNewModal,
  onOpenEmailParser,
  onOpenNotifications,
  onRefresh,
}) => {
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <header id="app-header" className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-30 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
        {/* Brand Title & Tagline */}
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-tr from-amber-500 to-rose-500 p-2.5 rounded-xl shadow-lg shadow-rose-950/40 text-slate-950">
            <ShieldAlert className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
                DeadlineGuard
              </h1>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-amber-400 border border-amber-500/20">
                MVP
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium">Never lose money to expired return windows & hidden trials</p>
          </div>
        </div>

        {/* Quick Financial Overview & Actions */}
        <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
          {/* Money Saved Counter */}
          {stats && stats.total_money_saved > 0 && (
            <div id="money-saved-badge" className="hidden md:flex items-center gap-2 bg-emerald-950/60 border border-emerald-500/30 px-3 py-1.5 rounded-lg text-emerald-400 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Saved ${stats.total_money_saved.toFixed(2)}</span>
            </div>
          )}

          {/* Value at Risk */}
          {stats && (
            <div id="value-at-risk-badge" className="hidden sm:flex items-center gap-2 bg-slate-800/80 border border-slate-700 px-3 py-1.5 rounded-lg text-slate-200 text-xs font-semibold">
              <DollarSign className="w-4 h-4 text-amber-400" />
              <span>
                At Risk: <strong className="text-amber-400">${stats.total_value_at_risk.toFixed(2)}</strong>
              </span>
            </div>
          )}

          {/* Refresh Button */}
          <button
            id="refresh-btn"
            onClick={onRefresh}
            title="Refresh deadlines and evaluate reminders"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          {/* Notifications Bell */}
          <button
            id="notifications-bell-btn"
            onClick={onOpenNotifications}
            className="relative p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
            title="In-App Notification Alerts"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full animate-pulse border-2 border-slate-900">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Import Email Receipt (Stretch Goal) */}
          <button
            id="import-email-btn"
            onClick={onOpenEmailParser}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-all hover:border-slate-600"
          >
            <Mail className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline">Parse Receipt</span>
          </button>

          {/* Add Deadline Button */}
          <button
            id="add-deadline-btn"
            onClick={onOpenNewModal}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-md shadow-amber-500/10 transition-all transform active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Add Deadline</span>
          </button>
        </div>
      </div>
    </header>
  );
};
