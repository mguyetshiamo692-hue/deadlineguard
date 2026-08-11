import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { getDb, saveDb } from './server/db';
import { generateRemindersForDeadline, evaluateDueReminders, calculateRemindersForDeadline } from './server/reminderEngine';
import { parseReceiptEmail } from './server/emailParser';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // ----------------------------------------------------
  // API ROUTES
  // ----------------------------------------------------

  // GET /api/deadlines - List all deadlines sorted by urgency
  app.get('/api/deadlines', async (req, res) => {
    try {
      const db = await getDb();
      // First evaluate any due reminders
      await evaluateDueReminders();

      const stmt = db.prepare(`SELECT * FROM deadlines ORDER BY status ASC, deadline_date ASC`);
      const deadlines: any[] = [];
      while (stmt.step()) {
        deadlines.push(stmt.getAsObject());
      }
      stmt.free();

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const enriched = deadlines.map((d) => {
        const deadlineDt = new Date(d.deadline_date);
        deadlineDt.setHours(0, 0, 0, 0);

        const diffTime = deadlineDt.getTime() - today.getTime();
        const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        let urgency: 'overdue' | 'critical' | 'warning' | 'normal' = 'normal';
        if (d.status === 'active') {
          if (daysRemaining < 0) urgency = 'overdue';
          else if (daysRemaining <= 2) urgency = 'critical';
          else if (daysRemaining <= 7) urgency = 'warning';
        }

        // Fetch reminders
        const remStmt = db.prepare(`SELECT * FROM reminders WHERE deadline_id = ? ORDER BY due_date ASC`, [d.id]);
        const reminders: any[] = [];
        while (remStmt.step()) {
          reminders.push(remStmt.getAsObject());
        }
        remStmt.free();

        return {
          ...d,
          value_at_risk: Number(d.value_at_risk),
          days_remaining: daysRemaining,
          urgency,
          reminders,
        };
      });

      res.json(enriched);
    } catch (err: any) {
      console.error('Error fetching deadlines:', err);
      res.status(500).json({ error: err.message || 'Internal server error' });
    }
  });

  // POST /api/deadlines - Create a new deadline entry
  app.post('/api/deadlines', async (req, res) => {
    try {
      const { vendor_name, purchase_date, deadline_type, deadline_date, value_at_risk, notes } = req.body;

      if (!vendor_name || !purchase_date || !deadline_type || !deadline_date) {
        return res.status(400).json({ error: 'vendor_name, purchase_date, deadline_type, and deadline_date are required.' });
      }

      const db = await getDb();
      const id = `dl_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const nowISO = new Date().toISOString();
      const valNumber = Math.max(0, Number(value_at_risk) || 0);

      db.run(
        `INSERT INTO deadlines (id, vendor_name, purchase_date, deadline_type, deadline_date, value_at_risk, status, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)`,
        [id, vendor_name, purchase_date, deadline_type, deadline_date, valNumber, notes || '', nowISO, nowISO]
      );

      // Auto-generate 7-day, 1-day, and day-of reminders
      await generateRemindersForDeadline(id, deadline_date);
      saveDb();

      // Trigger immediate evaluation check in case reminder is due today
      await evaluateDueReminders();

      res.status(201).json({ id, message: 'Deadline created successfully!' });
    } catch (err: any) {
      console.error('Error creating deadline:', err);
      res.status(500).json({ error: err.message || 'Internal server error' });
    }
  });

  // PUT /api/deadlines/:id - Edit deadline details
  app.put('/api/deadlines/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { vendor_name, purchase_date, deadline_type, deadline_date, value_at_risk, notes, status } = req.body;

      const db = await getDb();
      const nowISO = new Date().toISOString();
      const valNumber = Math.max(0, Number(value_at_risk) || 0);

      db.run(
        `UPDATE deadlines
         SET vendor_name = ?, purchase_date = ?, deadline_type = ?, deadline_date = ?, value_at_risk = ?, notes = ?, status = ?, updated_at = ?
         WHERE id = ?`,
        [vendor_name, purchase_date, deadline_type, deadline_date, valNumber, notes || '', status || 'active', nowISO, id]
      );

      if (status === 'active') {
        await generateRemindersForDeadline(id, deadline_date);
      }
      saveDb();

      res.json({ message: 'Deadline updated successfully' });
    } catch (err: any) {
      console.error('Error updating deadline:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/deadlines/:id/handled - Mark deadline as handled
  app.post('/api/deadlines/:id/handled', async (req, res) => {
    try {
      const { id } = req.params;
      const db = await getDb();
      const nowISO = new Date().toISOString();

      db.run(`UPDATE deadlines SET status = 'handled', updated_at = ? WHERE id = ?`, [nowISO, id]);
      saveDb();

      res.json({ message: 'Deadline marked as handled!' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/deadlines/:id/snooze - Snooze deadline by N days (default 3)
  app.post('/api/deadlines/:id/snooze', async (req, res) => {
    try {
      const { id } = req.params;
      const daysToSnooze = Number(req.body.days) || 3;

      const db = await getDb();
      const stmt = db.prepare(`SELECT * FROM deadlines WHERE id = ?`, [id]);
      stmt.step();
      const item = stmt.getAsObject();
      stmt.free();

      if (!item.id) {
        return res.status(404).json({ error: 'Deadline not found' });
      }

      const currentDeadlineDt = new Date(item.deadline_date);
      currentDeadlineDt.setDate(currentDeadlineDt.getDate() + daysToSnooze);
      const newDeadlineDateStr = currentDeadlineDt.toISOString().split('T')[0];

      const nowISO = new Date().toISOString();

      db.run(`UPDATE deadlines SET deadline_date = ?, status = 'active', updated_at = ? WHERE id = ?`, [
        newDeadlineDateStr,
        nowISO,
        id,
      ]);

      // Regenerate reminders for new snoozed deadline date
      await generateRemindersForDeadline(id, newDeadlineDateStr);
      saveDb();

      res.json({ message: `Snoozed deadline by ${daysToSnooze} days. New deadline: ${newDeadlineDateStr}`, newDeadlineDate: newDeadlineDateStr });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // DELETE /api/deadlines/:id - Delete a deadline
  app.delete('/api/deadlines/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const db = await getDb();

      db.run(`DELETE FROM reminders WHERE deadline_id = ?`, [id]);
      db.run(`DELETE FROM notifications WHERE deadline_id = ?`, [id]);
      db.run(`DELETE FROM deadlines WHERE id = ?`, [id]);
      saveDb();

      res.json({ message: 'Deadline deleted' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/notifications - List all notifications
  app.get('/api/notifications', async (req, res) => {
    try {
      const db = await getDb();
      await evaluateDueReminders();

      const stmt = db.prepare(`SELECT * FROM notifications ORDER BY created_at DESC LIMIT 50`);
      const list: any[] = [];
      while (stmt.step()) {
        const obj = stmt.getAsObject();
        list.push({
          ...obj,
          read: Boolean(obj.read),
          value_at_risk: Number(obj.value_at_risk),
        });
      }
      stmt.free();

      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/notifications/read-all - Mark all notifications as read
  app.post('/api/notifications/read-all', async (req, res) => {
    try {
      const db = await getDb();
      db.run(`UPDATE notifications SET read = 1`);
      saveDb();
      res.json({ message: 'All notifications marked as read' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/notifications/trigger-check - Force evaluate due reminders
  app.post('/api/notifications/trigger-check', async (req, res) => {
    try {
      const count = await evaluateDueReminders();
      res.json({ message: `Checked due reminders. ${count} new alerts generated.`, newAlertsCount: count });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/stats - High level financial & deadline stats
  app.get('/api/stats', async (req, res) => {
    try {
      const db = await getDb();

      const stmt = db.prepare(`SELECT * FROM deadlines`);
      const all: any[] = [];
      while (stmt.step()) {
        all.push(stmt.getAsObject());
      }
      stmt.free();

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      let total_active_count = 0;
      let total_value_at_risk = 0;
      let total_money_saved = 0;
      let handled_count = 0;
      let overdue_count = 0;
      let due_this_week_count = 0;

      for (const d of all) {
        const val = Number(d.value_at_risk) || 0;
        const deadlineDt = new Date(d.deadline_date);
        deadlineDt.setHours(0, 0, 0, 0);
        const diffDays = Math.ceil((deadlineDt.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

        if (d.status === 'handled') {
          handled_count++;
          total_money_saved += val;
        } else if (d.status === 'active') {
          total_active_count++;
          total_value_at_risk += val;

          if (diffDays < 0) {
            overdue_count++;
          } else if (diffDays <= 7) {
            due_this_week_count++;
          }
        }
      }

      res.json({
        total_active_count,
        total_value_at_risk,
        total_money_saved,
        handled_count,
        overdue_count,
        due_this_week_count,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/parse-email - Email / Receipt Text AI Parser
  app.post('/api/parse-email', async (req, res) => {
    try {
      const { emailText } = req.body;
      if (!emailText || typeof emailText !== 'string' || !emailText.trim()) {
        return res.status(400).json({ error: 'emailText string is required.' });
      }

      const result = await parseReceiptEmail(emailText);
      res.json(result);
    } catch (err: any) {
      console.error('Error parsing email receipt:', err);
      res.status(500).json({ error: err.message || 'Failed to parse receipt text' });
    }
  });

  // ----------------------------------------------------
  // VITE / STATIC MIDDLEWARE
  // ----------------------------------------------------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DeadlineGuard server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal error starting server:', err);
});
