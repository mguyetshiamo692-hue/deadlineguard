import React, { useState, useEffect } from 'react';
import { X, Calendar, DollarSign, Tag, FileText, Check, RotateCcw, Zap, AlertCircle, ShieldCheck } from 'lucide-react';
import { Deadline, DeadlineType } from '../types';

interface DeadlineFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    vendor_name: string;
    purchase_date: string;
    deadline_type: DeadlineType;
    deadline_date: string;
    value_at_risk: number;
    notes?: string;
  }) => Promise<void>;
  initialData?: Deadline | null;
}

export const DeadlineFormModal: React.FC<DeadlineFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
}) => {
  const [vendorName, setVendorName] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [deadlineType, setDeadlineType] = useState<DeadlineType>('return');
  const [deadlineDate, setDeadlineDate] = useState('');
  const [valueAtRisk, setValueAtRisk] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Default dates helper
  useEffect(() => {
    if (initialData) {
      setVendorName(initialData.vendor_name);
      setPurchaseDate(initialData.purchase_date);
      setDeadlineType(initialData.deadline_type);
      setDeadlineDate(initialData.deadline_date);
      setValueAtRisk(initialData.value_at_risk > 0 ? String(initialData.value_at_risk) : '');
      setNotes(initialData.notes || '');
    } else {
      const today = new Date().toISOString().split('T')[0];
      const defaultDeadline = new Date();
      defaultDeadline.setDate(defaultDeadline.getDate() + 30);
      const defaultDeadlineStr = defaultDeadline.toISOString().split('T')[0];

      setVendorName('');
      setPurchaseDate(today);
      setDeadlineType('return');
      setDeadlineDate(defaultDeadlineStr);
      setValueAtRisk('');
      setNotes('');
    }
    setError('');
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  // Quick date presets calculation
  const setQuickDeadlineDays = (days: number) => {
    const baseDate = purchaseDate ? new Date(purchaseDate) : new Date();
    baseDate.setDate(baseDate.getDate() + days);
    setDeadlineDate(baseDate.toISOString().split('T')[0]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendorName.trim()) {
      setError('Vendor/Item name is required.');
      return;
    }
    if (!purchaseDate) {
      setError('Purchase date is required.');
      return;
    }
    if (!deadlineDate) {
      setError('Deadline date is required.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
      await onSubmit({
        vendor_name: vendorName.trim(),
        purchase_date: purchaseDate,
        deadline_type: deadlineType,
        deadline_date: deadlineDate,
        value_at_risk: parseFloat(valueAtRisk) || 0,
        notes: notes.trim(),
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save deadline');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            {initialData ? 'Edit Deadline' : 'Track New Reversible Deadline'}
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-medium">
              {error}
            </div>
          )}

          {/* Vendor / Item Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Vendor or Product Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Adobe Creative Cloud, Sony Headphones, Netflix"
              value={vendorName}
              onChange={(e) => setVendorName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-amber-500 transition-colors"
            />
          </div>

          {/* Deadline Type selection tabs */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Deadline Type *</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { type: 'return' as DeadlineType, label: 'Return Window', icon: <RotateCcw className="w-3.5 h-3.5" /> },
                { type: 'trial-end' as DeadlineType, label: 'Free Trial End', icon: <Zap className="w-3.5 h-3.5" /> },
                { type: 'cancellation' as DeadlineType, label: 'Cancellation Cutoff', icon: <AlertCircle className="w-3.5 h-3.5" /> },
                { type: 'warranty' as DeadlineType, label: 'Warranty Claim', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
              ].map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => setDeadlineType(item.type)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                    deadlineType === item.type
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-sm'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Purchase Date & Deadline Date Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Purchase / Start Date *</label>
              <input
                type="date"
                required
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Deadline Date *</label>
              <input
                type="date"
                required
                value={deadlineDate}
                onChange={(e) => setDeadlineDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-amber-300 font-semibold text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Quick Date Helpers */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] text-slate-400 font-medium mr-1">Quick Add:</span>
            {[
              { label: '+7 Days', days: 7 },
              { label: '+14 Days', days: 14 },
              { label: '+30 Days', days: 30 },
              { label: '+1 Year', days: 365 },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setQuickDeadlineDays(preset.days)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-medium border border-slate-700 transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Value at risk */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Estimated Value at Risk ($ USD) <span className="text-slate-500 font-normal">(Optional)</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-slate-400 text-sm font-bold">$</span>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="e.g. 59.99"
                value={valueAtRisk}
                onChange={(e) => setValueAtRisk(e.target.value)}
                className="w-full pl-8 pr-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Notes / Special Instructions <span className="text-slate-500 font-normal">(Optional)</span>
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Must return in original packaging, or cancel in app settings before 5 PM."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-400 hover:text-white text-xs font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all shadow-md shadow-amber-500/10 disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : initialData ? 'Update Deadline' : 'Save & Generate Reminders'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
