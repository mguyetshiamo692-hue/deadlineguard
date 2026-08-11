import React, { useState } from 'react';
import { X, Sparkles, Mail, ArrowRight, CheckCircle2, AlertCircle, FileText } from 'lucide-react';
import { EmailParseResult, DeadlineType } from '../types';
import { parseEmailReceipt } from '../api/client';

interface EmailParserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportParsed: (data: {
    vendor_name: string;
    purchase_date: string;
    deadline_type: DeadlineType;
    deadline_date: string;
    value_at_risk: number;
    notes?: string;
  }) => Promise<void>;
}

const SAMPLE_EMAILS = [
  {
    title: '📦 Amazon Electronics Order (Return Window)',
    text: `From: auto-confirm@amazon.com
Subject: Your Amazon.com order #114-8923019
Date: August 1, 2026

Thanks for your order!
Items: Sony WH-1000XM5 Wireless Headphones - $398.00
Order Total: $398.00

Return or replace items: Eligible for return through August 31, 2026 under Amazon's 30-day return policy. Items must be in original condition with box.`,
  },
  {
    title: '⚡ Adobe Creative Cloud 7-Day Trial',
    text: `From: order-confirm@adobe.com
Subject: Welcome to your Adobe Creative Cloud All Apps free trial
Date: August 10, 2026

Your 7-day free trial has started!
Trial Duration: August 10, 2026 to August 17, 2026
Plan: Annual plan paid monthly ($59.99/mo starting Aug 17, 2026)

Note: Cancel anytime before August 17, 2026 in your Adobe Account Settings to avoid being charged $59.99/month.`,
  },
  {
    title: '🍎 Apple Subscription Renewal Notice',
    text: `From: no_reply@email.apple.com
Subject: Your receipt from Apple for Fitness+
Date: August 5, 2026

Subscription: Apple Fitness+ Annual Plan
Price: $79.99/year
Next Billing Date: September 4, 2026

To avoid auto-renewing for another year, cancel at least 24 hours prior to your billing date (September 3, 2026) in Settings > Apple ID > Subscriptions.`,
  },
  {
    title: '🛡️ Best Buy 1-Year Geek Squad Protection',
    text: `From: geeksquad@bestbuy.com
Subject: Geek Squad Protection Plan Receipt - Order #BBY01-881203
Date: January 15, 2026

Purchased: Samsung 65" OLED TV (Serial: #TV-90123)
Total Price: $1,499.99

Geek Squad 1-Year Standard Protection Coverage
Coverage Period: January 15, 2026 to January 15, 2027.
Eligible for full hardware warranty claims and replacement within the 1-year coverage window.`,
  },
];

export const EmailParserModal: React.FC<EmailParserModalProps> = ({
  isOpen,
  onClose,
  onImportParsed,
}) => {
  const [emailText, setEmailText] = useState(SAMPLE_EMAILS[0].text);
  const [isParsing, setIsParsing] = useState(false);
  const [parseResult, setParseResult] = useState<EmailParseResult | null>(null);
  const [error, setError] = useState('');
  const [isImporting, setIsImporting] = useState(false);

  if (!isOpen) return null;

  const handleParse = async () => {
    if (!emailText.trim()) {
      setError('Please paste a sample receipt or order confirmation email.');
      return;
    }

    try {
      setIsParsing(true);
      setError('');
      setParseResult(null);
      const res = await parseEmailReceipt(emailText);
      setParseResult(res);
    } catch (err: any) {
      setError(err.message || 'Failed to parse email text');
    } finally {
      setIsParsing(false);
    }
  };

  const handleImport = async () => {
    if (!parseResult) return;
    try {
      setIsImporting(true);
      await onImportParsed({
        vendor_name: parseResult.vendor_name,
        purchase_date: parseResult.purchase_date,
        deadline_type: parseResult.deadline_type,
        deadline_date: parseResult.deadline_date,
        value_at_risk: parseResult.value_at_risk,
        notes: `Extracted via Email Parser: ${parseResult.explanation}`,
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to import deadline');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Email & Receipt Parser (POC)</h2>
              <p className="text-xs text-slate-400">Extract deadlines automatically using pattern matching & Gemini AI</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-medium">
              {error}
            </div>
          )}

          {/* Sample selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Click a sample receipt email to test:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SAMPLE_EMAILS.map((sample, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setEmailText(sample.text);
                    setParseResult(null);
                  }}
                  className="text-left p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-amber-500/50 text-slate-300 text-xs font-medium transition-all"
                >
                  {sample.title}
                </button>
              ))}
            </div>
          </div>

          {/* Textarea */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Paste Email or Receipt Text:
            </label>
            <textarea
              rows={5}
              value={emailText}
              onChange={(e) => {
                setEmailText(e.target.value);
                setParseResult(null);
              }}
              placeholder="Paste email order confirmation, invoice, or trial email text here..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Parse Button */}
          <div>
            <button
              onClick={handleParse}
              disabled={isParsing || !emailText.trim()}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-rose-950/20 disabled:opacity-50 transition-all"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isParsing ? 'Analyzing Email Text...' : 'Parse Email & Extract Deadline'}</span>
            </button>
          </div>

          {/* Parsed Result Card */}
          {parseResult && (
            <div className="p-4 rounded-xl bg-slate-950 border border-amber-500/30 space-y-3 animate-fade-in">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Extracted Deadline Details
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-semibold border border-slate-700">
                  Confidence: {Math.round(parseResult.confidence * 100)}%
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-900 p-3 rounded-lg border border-slate-800">
                <div>
                  <span className="text-slate-400 block text-[10px]">Vendor Name</span>
                  <strong className="text-white text-sm">{parseResult.vendor_name}</strong>
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px]">Deadline Type</span>
                  <span className="inline-block px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold text-[11px] uppercase">
                    {parseResult.deadline_type}
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px]">Purchase Date</span>
                  <span className="text-slate-200 font-medium">{parseResult.purchase_date}</span>
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px]">Extracted Deadline Date</span>
                  <strong className="text-amber-300 font-bold text-sm">{parseResult.deadline_date}</strong>
                </div>

                <div className="col-span-2 border-t border-slate-800 pt-2 flex items-center justify-between">
                  <span className="text-slate-400">Estimated Value at Risk:</span>
                  <strong className="text-emerald-400 font-extrabold text-base">
                    ${parseResult.value_at_risk.toFixed(2)}
                  </strong>
                </div>
              </div>

              <div className="text-[11px] text-slate-400 italic">
                "{parseResult.explanation}"
              </div>

              {/* Import Button */}
              <button
                onClick={handleImport}
                disabled={isImporting}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-emerald-950/30 transition-all"
              >
                <span>{isImporting ? 'Adding...' : 'Import Directly as Active Deadline'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
