import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldAlert,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  RotateCcw,
  Zap,
  ShieldCheck,
  Tag,
  DollarSign,
  ArrowUpDown,
  Mail,
  RefreshCw,
} from 'lucide-react';

import { Deadline, NotificationItem, SummaryStats, DeadlineType } from './types';
import {
  fetchDeadlines,
  createDeadline,
  updateDeadline,
  markDeadlineHandled,
  snoozeDeadline,
  deleteDeadline,
  fetchNotifications,
  markNotificationsRead,
  triggerNotificationCheck,
  fetchStats,
} from './api/client';

import { Header } from './components/Header';
import { StatsOverview } from './components/StatsOverview';
import { DeadlineCard } from './components/DeadlineCard';
import { DeadlineFormModal } from './components/DeadlineFormModal';
import { EmailParserModal } from './components/EmailParserModal';
import { NotificationCenterModal } from './components/NotificationCenterModal';

export default function App() {
  const [deadlines, setDeadlines] = useState<Deadline[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [stats, setStats] = useState<SummaryStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Filters & Sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'active' | 'handled' | 'all'>('active');
  const [sortBy, setSortBy] = useState<'urgency' | 'value' | 'vendor'>('urgency');

  // Modals
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingDeadline, setEditingDeadline] = useState<Deadline | null>(null);
  const [isEmailParserOpen, setIsEmailParserOpen] = useState(false);
  const [isNotifCenterOpen, setIsNotifCenterOpen] = useState(false);

  // Toast Feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [dList, nList, sData] = await Promise.all([
        fetchDeadlines(),
        fetchNotifications(),
        fetchStats(),
      ]);
      setDeadlines(dList);
      setNotifications(nList);
      setStats(sData);
    } catch (err: any) {
      console.error('Failed to load app data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Handlers
  const handleCreateOrUpdate = async (data: {
    vendor_name: string;
    purchase_date: string;
    deadline_type: DeadlineType;
    deadline_date: string;
    value_at_risk: number;
    notes?: string;
  }) => {
    if (editingDeadline) {
      await updateDeadline(editingDeadline.id, {
        ...data,
        status: editingDeadline.status,
      });
      showToast(`Updated deadline for ${data.vendor_name}`);
    } else {
      await createDeadline(data);
      showToast(`Added deadline for ${data.vendor_name}! Reminders generated.`);
    }
    setEditingDeadline(null);
    await loadData();
  };

  const handleMarkHandled = async (id: string) => {
    const item = deadlines.find((d) => d.id === id);
    await markDeadlineHandled(id);
    const valText = item && item.value_at_risk > 0 ? ` Saved $${item.value_at_risk.toFixed(2)}!` : '';
    showToast(`Marked ${item?.vendor_name || 'item'} handled.${valText}`);
    await loadData();
  };

  const handleSnooze = async (id: string, days: number = 3) => {
    const item = deadlines.find((d) => d.id === id);
    const res = await snoozeDeadline(id, days);
    showToast(`Snoozed ${item?.vendor_name || 'item'} by ${days} days.`);
    await loadData();
  };

  const handleDelete = async (id: string) => {
    const item = deadlines.find((d) => d.id === id);
    if (confirm(`Are you sure you want to delete "${item?.vendor_name || 'this deadline'}"?`)) {
      await deleteDeadline(id);
      showToast('Deadline deleted.');
      await loadData();
    }
  };

  const handleMarkNotificationsRead = async () => {
    await markNotificationsRead();
    await loadData();
  };

  const handleTriggerCheck = async () => {
    const res = await triggerNotificationCheck();
    if (res.newAlertsCount > 0) {
      showToast(`Reminder Engine: ${res.newAlertsCount} new notification alert(s) generated!`);
    } else {
      showToast('Reminder Engine check completed. All reminders up to date.');
    }
    await loadData();
  };

  // Filtered & Sorted deadlines
  const filteredDeadlines = useMemo(() => {
    return deadlines
      .filter((d) => {
        // Status filter
        if (statusFilter === 'active' && d.status !== 'active') return false;
        if (statusFilter === 'handled' && d.status !== 'handled') return false;

        // Type filter
        if (selectedType !== 'all' && d.deadline_type !== selectedType) return false;

        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchVendor = d.vendor_name.toLowerCase().includes(q);
          const matchNotes = (d.notes || '').toLowerCase().includes(q);
          if (!matchVendor && !matchNotes) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'urgency') {
          // Soonest deadline first
          return (a.days_remaining ?? 999) - (b.days_remaining ?? 999);
        } else if (sortBy === 'value') {
          // Highest value first
          return b.value_at_risk - a.value_at_risk;
        } else {
          // Alphabetical
          return a.vendor_name.localeCompare(b.vendor_name);
        }
      });
  }, [deadlines, statusFilter, selectedType, searchQuery, sortBy]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased selection:bg-amber-500 selection:text-slate-950 flex flex-col">
      {/* Toast Notification Popup */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 border border-amber-500/50 text-amber-300 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-bounce">
          <Sparkles className="w-5 h-5 text-amber-400" />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <Header
        stats={stats}
        notifications={notifications}
        onOpenNewModal={() => {
          setEditingDeadline(null);
          setIsFormModalOpen(true);
        }}
        onOpenEmailParser={() => setIsEmailParserOpen(true)}
        onOpenNotifications={() => setIsNotifCenterOpen(true)}
        onRefresh={loadData}
      />

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        {/* Top Summary Metric Cards */}
        <StatsOverview
          stats={stats}
          activeFilter={selectedType}
          onSelectFilter={(filter) => {
            if (filter === 'urgent') {
              setStatusFilter('active');
              setSelectedType('all');
              setSortBy('urgency');
            } else if (filter === 'handled') {
              setStatusFilter('handled');
              setSelectedType('all');
            } else if (filter === 'high-value') {
              setStatusFilter('active');
              setSortBy('value');
            } else {
              setStatusFilter('active');
              setSelectedType('all');
            }
          }}
        />

        {/* Controls Bar: Search, Type Tabs, Status, Sort */}
        <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl mb-6 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search by vendor, product name, or notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
            />
          </div>

          {/* Status Tabs */}
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
            <button
              onClick={() => setStatusFilter('active')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                statusFilter === 'active'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Active ({stats?.total_active_count || 0})
            </button>

            <button
              onClick={() => setStatusFilter('handled')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                statusFilter === 'handled'
                  ? 'bg-emerald-500 text-slate-950 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Saved / Handled ({stats?.handled_count || 0})
            </button>

            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                statusFilter === 'all'
                  ? 'bg-slate-800 text-white font-bold shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              All Entries
            </button>
          </div>

          {/* Sort selector */}
          <div className="flex items-center gap-2">
            <ArrowUpDown className="w-4 h-4 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-slate-950 border border-slate-800 text-xs text-slate-300 font-semibold px-3 py-2 rounded-xl focus:outline-none focus:border-amber-500"
            >
              <option value="urgency">Sort by Urgency (Soonest First)</option>
              <option value="value">Sort by Value at Risk (Highest First)</option>
              <option value="vendor">Sort by Vendor (A-Z)</option>
            </select>
          </div>
        </div>

        {/* Deadline Type Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 no-scrollbar">
          <span className="text-xs text-slate-500 font-medium mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Type:
          </span>
          {[
            { id: 'all', label: 'All Types' },
            { id: 'return', label: 'Return Windows', icon: <RotateCcw className="w-3 h-3" /> },
            { id: 'trial-end', label: 'Free Trial Ends', icon: <Zap className="w-3 h-3" /> },
            { id: 'cancellation', label: 'Cancellation Cutoffs', icon: <AlertCircle className="w-3 h-3" /> },
            { id: 'warranty', label: 'Warranty Claims', icon: <ShieldCheck className="w-3 h-3" /> },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedType(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-all ${
                selectedType === tab.id
                  ? 'bg-slate-800 text-amber-400 border-amber-500/40 shadow-sm'
                  : 'bg-slate-900/50 text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Main Deadlines Grid */}
        {isLoading ? (
          <div className="text-center py-20">
            <RefreshCw className="w-8 h-8 text-amber-400 animate-spin mx-auto mb-3" />
            <p className="text-xs text-slate-400 font-medium">Loading deadlines and evaluating reminder checkpoints...</p>
          </div>
        ) : filteredDeadlines.length === 0 ? (
          <div className="text-center py-16 bg-slate-900/40 border border-slate-800/80 rounded-3xl p-8 max-w-lg mx-auto">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center mx-auto mb-4 border border-amber-500/20">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-white mb-1">No Deadlines Found</h3>
            <p className="text-xs text-slate-400 mb-6">
              {searchQuery
                ? `No items matching "${searchQuery}"`
                : statusFilter === 'handled'
                ? 'No handled deadlines yet. Mark items handled to log saved money!'
                : 'Start tracking return windows, free trials, and warranties before they quietly expire.'}
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => {
                  setEditingDeadline(null);
                  setIsFormModalOpen(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-md"
              >
                <Plus className="w-4 h-4 stroke-[3]" /> Add Manual Deadline
              </button>

              <button
                onClick={() => setIsEmailParserOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-slate-700 flex items-center gap-2"
              >
                <Mail className="w-4 h-4 text-amber-400" /> Parse Receipt Email
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredDeadlines.map((deadline) => (
              <DeadlineCard
                key={deadline.id}
                deadline={deadline}
                onMarkHandled={handleMarkHandled}
                onSnooze={handleSnooze}
                onDelete={handleDelete}
                onEdit={(d) => {
                  setEditingDeadline(d);
                  setIsFormModalOpen(true);
                }}
              />
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <span className="font-semibold text-slate-400">DeadlineGuard MVP</span>
            <span>— Automatic 7-day, 1-day & day-of reminder engine</span>
          </div>
          <div>SQLite Persistent Backend • In-App Alert Dispatcher</div>
        </div>
      </footer>

      {/* Form Modal */}
      <DeadlineFormModal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        onSubmit={handleCreateOrUpdate}
        initialData={editingDeadline}
      />

      {/* Email Parser Modal */}
      <EmailParserModal
        isOpen={isEmailParserOpen}
        onClose={() => setIsEmailParserOpen(false)}
        onImportParsed={async (data) => {
          await handleCreateOrUpdate(data);
        }}
      />

      {/* Notification Center Modal */}
      <NotificationCenterModal
        isOpen={isNotifCenterOpen}
        onClose={() => setIsNotifCenterOpen(false)}
        notifications={notifications}
        onMarkAllRead={handleMarkNotificationsRead}
        onTriggerCheck={handleTriggerCheck}
      />
    </div>
  );
}
