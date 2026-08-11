import React from 'react';
import {
  Calendar,
  DollarSign,
  Clock,
  CheckCircle2,
  Trash2,
  Edit3,
  RotateCcw,
  ShieldCheck,
  Zap,
  AlertCircle,
  Bell,
  Tag,
} from 'lucide-react';
import { Deadline, DeadlineType } from '../types';

interface DeadlineCardProps {
  deadline: Deadline;
  onMarkHandled: (id: string) => void;
  onSnooze: (id: string, days?: number) => void;
  onDelete: (id: string) => void;
  onEdit: (deadline: Deadline) => void;
}

const TYPE_CONFIG: Record<
  DeadlineType,
  { label: string; bg: string; text: string; border: string; icon: React.ReactNode }
> = {
  return: {
    label: 'Return Window',
    bg: 'bg-blue-500/10',
    text: 'text-blue-400',
    border: 'border-blue-500/20',
    icon: <RotateCcw className="w-3.5 h-3.5" />,
  },
  'trial-end': {
    label: 'Free Trial End',
    bg: 'bg-amber-500/10',
    text: 'text-amber-400',
    border: 'border-amber-500/20',
    icon: <Zap className="w-3.5 h-3.5" />,
  },
  cancellation: {
    label: 'Cancellation Cutoff',
    bg: 'bg-rose-500/10',
    text: 'text-rose-400',
    border: 'border-rose-500/20',
    icon: <AlertCircle className="w-3.5 h-3.5" />,
  },
  warranty: {
    label: 'Warranty Claim',
    bg: 'bg-emerald-500/10',
    text: 'text-emerald-400',
    border: 'border-emerald-500/20',
    icon: <ShieldCheck className="w-3.5 h-3.5" />,
  },
};

export const DeadlineCard: React.FC<DeadlineCardProps> = ({
  deadline,
  onMarkHandled,
  onSnooze,
  onDelete,
  onEdit,
}) => {
  const typeInfo = TYPE_CONFIG[deadline.deadline_type] || TYPE_CONFIG.return;
  const isHandled = deadline.status === 'handled';
  const days = deadline.days_remaining ?? 0;
  const isHighValue = deadline.value_at_risk >= 50;

  // Format date helper
  const formatDateDisplay = (dateStr: string) => {
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  };

  // Urgency styling
  let urgencyBadge = null;
  if (isHandled) {
    urgencyBadge = (
      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
        <CheckCircle2 className="w-3.5 h-3.5" /> Handled / Saved
      </span>
    );
  } else if (days < 0) {
    urgencyBadge = (
      <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-rose-950 text-rose-400 border border-rose-500/40 animate-pulse">
        <AlertCircle className="w-3.5 h-3.5" /> Overdue ({Math.abs(days)}d ago)
      </span>
    );
  } else if (days === 0) {
    urgencyBadge = (
      <span className="inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-1 rounded-full bg-rose-600 text-white shadow-lg shadow-rose-900/50 animate-bounce">
        🚨 DUE TODAY!
      </span>
    );
  } else if (days === 1) {
    urgencyBadge = (
      <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40">
        ⚠️ Tomorrow ({days}d)
      </span>
    );
  } else if (days <= 7) {
    urgencyBadge = (
      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
        <Clock className="w-3.5 h-3.5" /> {days} days left
      </span>
    );
  } else {
    urgencyBadge = (
      <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
        <Clock className="w-3.5 h-3.5" /> {days} days left
      </span>
    );
  }

  return (
    <div
      id={`deadline-card-${deadline.id}`}
      className={`group relative rounded-2xl border transition-all duration-200 p-5 ${
        isHandled
          ? 'bg-slate-900/40 border-slate-800/80 opacity-75 hover:opacity-100'
          : days <= 2
          ? 'bg-gradient-to-b from-slate-900 via-rose-950/20 to-slate-900 border-rose-500/40 shadow-lg shadow-rose-950/20 hover:border-rose-500/60'
          : 'bg-slate-900/90 border-slate-800 hover:border-slate-700 shadow-md'
      }`}
    >
      {/* High Value Accent Ribbon */}
      {isHighValue && !isHandled && (
        <div className="absolute -top-2.5 right-6 bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-[10px] font-extrabold tracking-wider px-2.5 py-0.5 rounded-full uppercase shadow-md border border-purple-400/30">
          High Value ($)
        </div>
      )}

      {/* Header Info */}
      <div className="flex items-start justify-between gap-4 mb-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold border ${typeInfo.bg} ${typeInfo.text} ${typeInfo.border}`}
            >
              {typeInfo.icon}
              {typeInfo.label}
            </span>
            {urgencyBadge}
          </div>

          <h3 className="text-lg font-bold text-white group-hover:text-amber-400 transition-colors">
            {deadline.vendor_name}
          </h3>
        </div>

        {/* Value at Risk Big Display */}
        <div className="text-right flex-shrink-0">
          <div className="text-xs text-slate-400 font-medium">Value at Risk</div>
          <div
            className={`text-xl font-extrabold ${
              isHandled
                ? 'line-through text-slate-500'
                : isHighValue
                ? 'text-amber-400'
                : 'text-white'
            }`}
          >
            ${deadline.value_at_risk.toFixed(2)}
          </div>
        </div>
      </div>

      {/* Dates & Notes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300 mb-4 bg-slate-950/40 p-2.5 rounded-xl border border-slate-800/60">
        <div className="flex items-center gap-2">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          <span>Purchased: <strong className="text-slate-200">{formatDateDisplay(deadline.purchase_date)}</strong></span>
        </div>
        <div className="flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 text-amber-400" />
          <span>Deadline: <strong className="text-amber-300">{formatDateDisplay(deadline.deadline_date)}</strong></span>
        </div>
        {deadline.notes && (
          <div className="col-span-1 sm:col-span-2 text-slate-400 italic text-[11px] pt-1 border-t border-slate-800/60">
            "{deadline.notes}"
          </div>
        )}
      </div>

      {/* Reminder Engine Checkpoints Timeline */}
      <div className="mb-4">
        <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5 font-medium">
          <span className="flex items-center gap-1">
            <Bell className="w-3 h-3 text-amber-400" /> Reminder Checkpoints:
          </span>
          <span className="text-[10px] text-slate-500">Auto-generated</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 text-[11px]">
          {['7-day', '1-day', 'day-of'].map((typeKey) => {
            const rem = deadline.reminders?.find((r) => r.type === typeKey);
            const labelMap: Record<string, string> = { '7-day': '7d Before', '1-day': '1d Before', 'day-of': 'Day Of' };
            const isSent = rem?.sent;

            return (
              <div
                key={typeKey}
                className={`p-1.5 rounded-lg border text-center transition-all ${
                  isSent
                    ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-400 font-semibold'
                    : 'bg-slate-800/50 border-slate-700/50 text-slate-400'
                }`}
              >
                <div className="font-semibold text-[10px]">{labelMap[typeKey]}</div>
                <div className="text-[10px] opacity-80">{rem ? formatDateDisplay(rem.due_date) : 'Pending'}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-800/80 flex-wrap">
        {!isHandled ? (
          <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
            <button
              id={`mark-handled-btn-${deadline.id}`}
              onClick={() => onMarkHandled(deadline.id)}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-sm shadow-emerald-900/30"
              title="Mark as canceled/returned - saves money!"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Mark Handled</span>
            </button>

            <button
              id={`snooze-btn-${deadline.id}`}
              onClick={() => onSnooze(deadline.id, 3)}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors"
              title="Push deadline out by 3 days"
            >
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>Snooze +3d</span>
            </button>
          </div>
        ) : (
          <div className="text-xs text-emerald-400 font-medium flex items-center gap-1">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Saved ${deadline.value_at_risk.toFixed(2)}
          </div>
        )}

        {/* Secondary Edit/Delete Actions */}
        <div className="flex items-center gap-1 ml-auto">
          <button
            id={`edit-btn-${deadline.id}`}
            onClick={() => onEdit(deadline)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
            title="Edit item"
          >
            <Edit3 className="w-4 h-4" />
          </button>
          <button
            id={`delete-btn-${deadline.id}`}
            onClick={() => onDelete(deadline.id)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
            title="Delete item"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
