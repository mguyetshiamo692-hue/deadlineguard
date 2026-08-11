import initSqlJs, { Database } from 'sql.js';
import fs from 'fs';
import path from 'path';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'deadlineguard.sqlite');

let dbInstance: Database | null = null;

export async function getDb(): Promise<Database> {
  if (dbInstance) return dbInstance;

  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }

  const SQL = await initSqlJs();

  if (fs.existsSync(DB_FILE)) {
    const filebuffer = fs.readFileSync(DB_FILE);
    dbInstance = new SQL.Database(filebuffer);
  } else {
    dbInstance = new SQL.Database();
  }

  initTables(dbInstance);
  saveDb();
  return dbInstance;
}

export function saveDb() {
  if (!dbInstance) return;
  const data = dbInstance.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_FILE, buffer);
}

function initTables(db: Database) {
  // Create Deadlines Table
  db.run(`
    CREATE TABLE IF NOT EXISTS deadlines (
      id TEXT PRIMARY KEY,
      vendor_name TEXT NOT NULL,
      purchase_date TEXT NOT NULL,
      deadline_type TEXT NOT NULL,
      deadline_date TEXT NOT NULL,
      value_at_risk REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  // Create Reminders Table
  db.run(`
    CREATE TABLE IF NOT EXISTS reminders (
      id TEXT PRIMARY KEY,
      deadline_id TEXT NOT NULL,
      type TEXT NOT NULL,
      due_date TEXT NOT NULL,
      sent INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY(deadline_id) REFERENCES deadlines(id) ON DELETE CASCADE
    );
  `);

  // Create Notifications Table
  db.run(`
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      deadline_id TEXT NOT NULL,
      vendor_name TEXT NOT NULL,
      deadline_type TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL,
      read INTEGER NOT NULL DEFAULT 0,
      value_at_risk REAL NOT NULL DEFAULT 0,
      deadline_date TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(deadline_id) REFERENCES deadlines(id) ON DELETE CASCADE
    );
  `);

  // Check if initial seed is needed
  const countStmt = db.prepare(`SELECT COUNT(*) as count FROM deadlines`);
  countStmt.step();
  const countObj = countStmt.getAsObject();
  countStmt.free();

  if (countObj.count === 0) {
    seedInitialData(db);
  }
}

function seedInitialData(db: Database) {
  const now = new Date();

  // Helper to format Date -> YYYY-MM-DD
  const formatDate = (d: Date) => d.toISOString().split('T')[0];

  const addDays = (d: Date, days: number) => {
    const copy = new Date(d);
    copy.setDate(copy.getDate() + days);
    return copy;
  };

  const sampleEntries = [
    {
      id: 'd1',
      vendor_name: 'Adobe Creative Cloud',
      purchase_date: formatDate(addDays(now, -11)),
      deadline_type: 'trial-end',
      deadline_date: formatDate(addDays(now, 3)), // 3 days away (Critical)
      value_at_risk: 59.99,
      status: 'active',
      notes: '7-day free trial converts to annual $59.99/mo subscription',
      created_at: now.toISOString(),
      updated_at: now.toISOString()
    },
    {
      id: 'd2',
      vendor_name: 'Amazon Electronics (Sony Headphones)',
      purchase_date: formatDate(addDays(now, -25)),
      deadline_type: 'return',
      deadline_date: formatDate(addDays(now, 5)), // 5 days away (Warning)
      value_at_risk: 298.00,
      status: 'active',
      notes: '30-day return window. Must have original packaging and accessories.',
      created_at: now.toISOString(),
      updated_at: now.toISOString()
    },
    {
      id: 'd3',
      vendor_name: 'NordicTrack Fitness Membership',
      purchase_date: formatDate(addDays(now, -28)),
      deadline_type: 'cancellation',
      deadline_date: formatDate(addDays(now, 1)), // Tomorrow (Critical)
      value_at_risk: 39.00,
      status: 'active',
      notes: 'Must cancel 48h before billing cycle to avoid next month auto-renew',
      created_at: now.toISOString(),
      updated_at: now.toISOString()
    },
    {
      id: 'd4',
      vendor_name: 'AppleCare+ MacBook Pro Warranty',
      purchase_date: formatDate(addDays(now, -350)),
      deadline_type: 'warranty',
      deadline_date: formatDate(addDays(now, 15)), // 15 days away
      value_at_risk: 1299.00,
      status: 'active',
      notes: '1-year standard warranty expiring soon. Inspect battery and display.',
      created_at: now.toISOString(),
      updated_at: now.toISOString()
    },
    {
      id: 'd5',
      vendor_name: 'Chewy Pet Food Subscription',
      purchase_date: formatDate(addDays(now, -40)),
      deadline_type: 'cancellation',
      deadline_date: formatDate(addDays(now, -5)), // Handled/Past
      value_at_risk: 68.50,
      status: 'handled',
      notes: 'Canceled auto-shipment successfully!',
      created_at: now.toISOString(),
      updated_at: now.toISOString()
    }
  ];

  for (const item of sampleEntries) {
    db.run(
      `INSERT INTO deadlines (id, vendor_name, purchase_date, deadline_type, deadline_date, value_at_risk, status, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        item.id,
        item.vendor_name,
        item.purchase_date,
        item.deadline_type,
        item.deadline_date,
        item.value_at_risk,
        item.status,
        item.notes,
        item.created_at,
        item.updated_at
      ]
    );

    // Seed reminders for active items
    if (item.status === 'active') {
      const deadlineDt = new Date(item.deadline_date);
      const r7 = formatDate(addDays(deadlineDt, -7));
      const r1 = formatDate(addDays(deadlineDt, -1));
      const r0 = item.deadline_date;

      db.run(
        `INSERT INTO reminders (id, deadline_id, type, due_date, sent, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
        [`r7_${item.id}`, item.id, '7-day', r7, 0, now.toISOString()]
      );
      db.run(
        `INSERT INTO reminders (id, deadline_id, type, due_date, sent, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
        [`r1_${item.id}`, item.id, '1-day', r1, 0, now.toISOString()]
      );
      db.run(
        `INSERT INTO reminders (id, deadline_id, type, due_date, sent, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
        [`r0_${item.id}`, item.id, 'day-of', r0, 0, now.toISOString()]
      );
    }
  }

  // Seed sample active notifications
  db.run(
    `INSERT INTO notifications (id, deadline_id, vendor_name, deadline_type, message, type, read, value_at_risk, deadline_date, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'n1',
      'd3',
      'NordicTrack Fitness Membership',
      'cancellation',
      '⚠️ 1 Day Away: NordicTrack cancellation cutoff is tomorrow ($39.00 at risk)',
      '1-day',
      0,
      39.00,
      sampleEntries[2].deadline_date,
      now.toISOString()
    ]
  );

  db.run(
    `INSERT INTO notifications (id, deadline_id, vendor_name, deadline_type, message, type, read, value_at_risk, deadline_date, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'n2',
      'd1',
      'Adobe Creative Cloud',
      'trial-end',
      '🔔 Reminder generated: Adobe free trial ends in 3 days ($59.99 at risk)',
      '7-day',
      0,
      59.99,
      sampleEntries[0].deadline_date,
      now.toISOString()
    ]
  );
}
