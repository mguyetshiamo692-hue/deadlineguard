import { Deadline, NotificationItem, SummaryStats, EmailParseResult } from '../types';

export async function fetchDeadlines(): Promise<Deadline[]> {
  const res = await fetch('/api/deadlines');
  if (!res.ok) throw new Error('Failed to fetch deadlines');
  return res.json();
}

export async function createDeadline(data: {
  vendor_name: string;
  purchase_date: string;
  deadline_type: string;
  deadline_date: string;
  value_at_risk?: number;
  notes?: string;
}): Promise<{ id: string; message: string }> {
  const res = await fetch('/api/deadlines', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to create deadline');
  }
  return res.json();
}

export async function updateDeadline(
  id: string,
  data: Partial<Deadline>
): Promise<{ message: string }> {
  const res = await fetch(`/api/deadlines/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update deadline');
  return res.json();
}

export async function markDeadlineHandled(id: string): Promise<{ message: string }> {
  const res = await fetch(`/api/deadlines/${id}/handled`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error('Failed to mark deadline handled');
  return res.json();
}

export async function snoozeDeadline(id: string, days: number = 3): Promise<{ message: string; newDeadlineDate: string }> {
  const res = await fetch(`/api/deadlines/${id}/snooze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ days }),
  });
  if (!res.ok) throw new Error('Failed to snooze deadline');
  return res.json();
}

export async function deleteDeadline(id: string): Promise<{ message: string }> {
  const res = await fetch(`/api/deadlines/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to delete deadline');
  return res.json();
}

export async function fetchNotifications(): Promise<NotificationItem[]> {
  const res = await fetch('/api/notifications');
  if (!res.ok) throw new Error('Failed to fetch notifications');
  return res.json();
}

export async function markNotificationsRead(): Promise<{ message: string }> {
  const res = await fetch('/api/notifications/read-all', {
    method: 'POST',
  });
  if (!res.ok) throw new Error('Failed to mark notifications read');
  return res.json();
}

export async function triggerNotificationCheck(): Promise<{ message: string; newAlertsCount: number }> {
  const res = await fetch('/api/notifications/trigger-check', {
    method: 'POST',
  });
  if (!res.ok) throw new Error('Failed to check notifications');
  return res.json();
}

export async function fetchStats(): Promise<SummaryStats> {
  const res = await fetch('/api/stats');
  if (!res.ok) throw new Error('Failed to fetch stats');
  return res.json();
}

export async function parseEmailReceipt(emailText: string): Promise<EmailParseResult> {
  const res = await fetch('/api/parse-email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ emailText }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to parse email receipt');
  }
  return res.json();
}
