export type DeadlineType = 'return' | 'trial-end' | 'cancellation' | 'warranty';

export type DeadlineStatus = 'active' | 'handled' | 'snoozed';

export interface Deadline {
  id: string;
  vendor_name: string;
  purchase_date: string; // ISO string YYYY-MM-DD
  deadline_type: DeadlineType;
  deadline_date: string; // ISO string YYYY-MM-DD
  value_at_risk: number; // estimated value in USD
  status: DeadlineStatus;
  notes?: string;
  created_at: string;
  updated_at: string;
  // Computed fields
  days_remaining?: number;
  urgency?: 'overdue' | 'critical' | 'warning' | 'normal';
  reminders?: Reminder[];
}

export interface Reminder {
  id: string;
  deadline_id: string;
  type: '7-day' | '1-day' | 'day-of';
  due_date: string; // YYYY-MM-DD
  sent: boolean;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  deadline_id: string;
  vendor_name: string;
  deadline_type: DeadlineType;
  message: string;
  type: '7-day' | '1-day' | 'day-of' | 'general';
  read: boolean;
  created_at: string;
  value_at_risk: number;
  deadline_date: string;
}

export interface SummaryStats {
  total_active_count: number;
  total_value_at_risk: number;
  total_money_saved: number;
  handled_count: number;
  overdue_count: number;
  due_this_week_count: number;
}

export interface EmailParseResult {
  vendor_name: string;
  purchase_date: string;
  deadline_type: DeadlineType;
  deadline_date: string;
  value_at_risk: number;
  confidence: number;
  explanation: string;
  detected_window_days?: number;
}
