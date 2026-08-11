import { getDb, saveDb } from './db';
import { notificationService, NotificationPayload } from './notificationService';

export function calculateRemindersForDeadline(deadlineId: string, deadlineDateStr: string) {
  const deadlineDate = new Date(deadlineDateStr);
  
  const formatDate = (d: Date) => d.toISOString().split('T')[0];
  const addDays = (d: Date, days: number) => {
    const copy = new Date(d);
    copy.setDate(copy.getDate() + days);
    return copy;
  };

  const r7 = formatDate(addDays(deadlineDate, -7));
  const r1 = formatDate(addDays(deadlineDate, -1));
  const r0 = deadlineDateStr;

  return [
    { id: `r7_${deadlineId}_${Date.now()}`, deadline_id: deadlineId, type: '7-day' as const, due_date: r7 },
    { id: `r1_${deadlineId}_${Date.now()}`, deadline_id: deadlineId, type: '1-day' as const, due_date: r1 },
    { id: `r0_${deadlineId}_${Date.now()}`, deadline_id: deadlineId, type: 'day-of' as const, due_date: r0 },
  ];
}

export async function generateRemindersForDeadline(deadlineId: string, deadlineDateStr: string) {
  const db = await getDb();

  // Delete existing unsent reminders for this deadline
  db.run(`DELETE FROM reminders WHERE deadline_id = ? AND sent = 0`, [deadlineId]);

  const checkpoints = calculateRemindersForDeadline(deadlineId, deadlineDateStr);
  const nowStr = new Date().toISOString();

  for (const cp of checkpoints) {
    db.run(
      `INSERT INTO reminders (id, deadline_id, type, due_date, sent, created_at) VALUES (?, ?, ?, ?, 0, ?)`,
      [cp.id, cp.deadline_id, cp.type, cp.due_date, nowStr]
    );
  }
  saveDb();
}

export async function evaluateDueReminders(): Promise<number> {
  const db = await getDb();
  const todayStr = new Date().toISOString().split('T')[0];

  // Select unsent reminders that are due today or earlier for active deadlines
  const stmt = db.prepare(`
    SELECT r.id as reminder_id, r.type as reminder_type, r.due_date,
           d.id as deadline_id, d.vendor_name, d.deadline_type, d.deadline_date, d.value_at_risk
    FROM reminders r
    JOIN deadlines d ON r.deadline_id = d.id
    WHERE r.sent = 0 AND r.due_date <= ? AND d.status = 'active'
  `, [todayStr]);

  const dueList: any[] = [];
  while (stmt.step()) {
    dueList.push(stmt.getAsObject());
  }
  stmt.free();

  let count = 0;
  const nowISO = new Date().toISOString();

  for (const item of dueList) {
    let message = '';
    const valFormatted = item.value_at_risk > 0 ? ` ($${Number(item.value_at_risk).toFixed(2)} at risk)` : '';

    if (item.reminder_type === '7-day') {
      message = `🔔 7 Days Away: ${item.vendor_name} ${item.deadline_type} deadline is approaching on ${item.deadline_date}${valFormatted}`;
    } else if (item.reminder_type === '1-day') {
      message = `⚠️ 1 Day Away: ${item.vendor_name} ${item.deadline_type} deadline is TOMORROW (${item.deadline_date})${valFormatted}`;
    } else {
      message = `🚨 DAY OF DEADLINE: ${item.vendor_name} ${item.deadline_type} deadline is TODAY (${item.deadline_date})${valFormatted}`;
    }

    const notifId = `notif_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    // Insert into notifications
    db.run(`
      INSERT INTO notifications (id, deadline_id, vendor_name, deadline_type, message, type, read, value_at_risk, deadline_date, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)
    `, [
      notifId,
      item.deadline_id,
      item.vendor_name,
      item.deadline_type,
      message,
      item.reminder_type,
      item.value_at_risk,
      item.deadline_date,
      nowISO
    ]);

    // Mark reminder as sent
    db.run(`UPDATE reminders SET sent = 1 WHERE id = ?`, [item.reminder_id]);

    // Dispatch to Notification Service abstraction
    const payload: NotificationPayload = {
      deadlineId: item.deadline_id,
      vendorName: item.vendor_name,
      deadlineType: item.deadline_type,
      message,
      type: item.reminder_type,
      valueAtRisk: item.value_at_risk,
      deadlineDate: item.deadline_date
    };
    await notificationService.dispatch(payload);

    count++;
  }

  if (dueList.length > 0) {
    saveDb();
  }

  return count;
}
