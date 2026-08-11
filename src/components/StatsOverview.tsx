import React from 'react';
import { DollarSign, ShieldAlert, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import { SummaryStats } from '../types';

interface StatsOverviewProps {
  stats: SummaryStats | null;
  activeFilter: string;
  onSelectFilter: (filter: string) => void;
}

export const StatsOverview: React.FC<StatsOverviewProps> = ({ stats, activeFilter, onSelectFilter }) => {
  if (!stats) return null;

  return (
    <div id="stats-overview" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {/* Card 1: Value at Risk */}
      <button
        onClick={() => onSelectFilter('all')}
        className={`text-left p-4 rounded-xl border transition-all ${
          activeFilter === 'all'
            ? 'bg-slate-900 border-amber-500/50 ring-2 ring-amber-500/20'
            : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-slate-400">Total Money at Risk</span>
          <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
            <DollarSign className="w-4 h-4" />
          </div>
        </div>
        <div className="text-2xl font-extrabold text-white">
          ${stats.total_value_at_risk.toFixed(2)}
        </div>
        <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
          <span className="font-semibold text-slate-300">{stats.total_active_count}</span> active items tracked
        </div>
      </button>

      {/* Card 2: Due This Week / Critical */}
      <button
        onClick={() => onSelectFilter('urgent')}
        className={`text-left p-4 rounded-xl border transition-all ${
          activeFilter === 'urgent'
            ? 'bg-slate-900 border-rose-500/50 ring-2 ring-rose-500/20'
            : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-slate-400">Due Within 7 Days</span>
          <div className="p-2 rounded-lg bg-rose-500/10 text-rose-400">
            <AlertTriangle className="w-4 h-4" />
          </div>
        </div>
        <div className="text-2xl font-extrabold text-rose-400">
          {stats.due_this_week_count + stats.overdue_count}
        </div>
        <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
          {stats.overdue_count > 0 ? (
            <span className="text-rose-400 font-semibold">{stats.overdue_count} overdue!</span>
          ) : (
            <span className="text-amber-400 font-medium">Requires attention soon</span>
          )}
        </div>
      </button>

      {/* Card 3: Money Saved */}
      <button
        onClick={() => onSelectFilter('handled')}
        className={`text-left p-4 rounded-xl border transition-all ${
          activeFilter === 'handled'
            ? 'bg-slate-900 border-emerald-500/50 ring-2 ring-emerald-500/20'
            : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-slate-400">Money Successfully Saved</span>
          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>
        <div className="text-2xl font-extrabold text-emerald-400">
          ${stats.total_money_saved.toFixed(2)}
        </div>
        <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
          <span className="font-semibold text-emerald-400">{stats.handled_count}</span> deadlines handled
        </div>
      </button>

      {/* Card 4: High Value Items */}
      <button
        onClick={() => onSelectFilter('high-value')}
        className={`text-left p-4 rounded-xl border transition-all ${
          activeFilter === 'high-value'
            ? 'bg-slate-900 border-purple-500/50 ring-2 ring-purple-500/20'
            : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-slate-400">High-Value (≥ $50)</span>
          <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400">
            <ShieldAlert className="w-4 h-4" />
          </div>
        </div>
        <div className="text-2xl font-extrabold text-purple-300">
          High Impact
        </div>
        <div className="mt-1 text-xs text-slate-400">
          Prioritized to prevent large losses
        </div>
      </button>
    </div>
  );
};
