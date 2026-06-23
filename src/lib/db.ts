import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.resolve(process.cwd(), 'ward_reports.db');
const db = new Database(dbPath);

// Initialize DB schema
db.exec(`
  CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'reported',
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    photo TEXT,
    applicant_name TEXT NOT NULL,
    applicant_phone TEXT NOT NULL,
    created_at TEXT NOT NULL,
    resolved_at TEXT
  )
`);

// Try adding resolved_at column if it does not exist (SQLite migrations fallback)
try {
  db.exec("ALTER TABLE reports ADD COLUMN resolved_at TEXT");
} catch (e) {
  // Column already exists
}

db.exec(`
  CREATE TABLE IF NOT EXISTS rti_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    department TEXT NOT NULL,
    applicant_name TEXT NOT NULL,
    queries TEXT NOT NULL,
    filed INTEGER DEFAULT 0,
    generated_at TEXT NOT NULL,
    filed_at TEXT
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS pio_routing (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL,
    city TEXT NOT NULL,
    department TEXT NOT NULL,
    pio_title TEXT NOT NULL,
    UNIQUE(category, city)
  )
`);

// Seed PIO local routing data
const seedData = [
  // Bengaluru
  { city: 'bengaluru', category: 'roads', pio_title: 'Public Information Officer (PIO)', department: 'Bruhat Bengaluru Mahanagara Palike (BBMP) - Major Roads Division' },
  { city: 'bengaluru', category: 'garbage', pio_title: 'Public Information Officer (PIO)', department: 'Solid Waste Management (SWM) Department, BBMP Headquarters' },
  { city: 'bengaluru', category: 'water', pio_title: 'Public Information Officer (PIO)', department: 'Bangalore Water Supply and Sewerage Board (BWSSB)' },
  { city: 'bengaluru', category: 'electricity', pio_title: 'Public Information Officer (PIO)', department: 'Bangalore Electricity Supply Company Limited (BESCOM)' },
  { city: 'bengaluru', category: 'construction', pio_title: 'Public Information Officer (PIO)', department: 'Town Planning Division, BBMP Head Office' },
  { city: 'bengaluru', category: 'other', pio_title: 'Public Information Officer (PIO)', department: 'Ward Office Administrative Division, BBMP' },

  // Delhi
  { city: 'delhi', category: 'roads', pio_title: 'Public Information Officer (PIO)', department: 'Public Works Department (PWD), Government of NCT of Delhi' },
  { city: 'delhi', category: 'garbage', pio_title: 'Public Information Officer (PIO)', department: 'Municipal Corporation of Delhi (MCD) - Sanitation & SWM Dept' },
  { city: 'delhi', category: 'water', pio_title: 'Public Information Officer (PIO)', department: 'Delhi Jal Board (DJB), Government of NCT of Delhi' },
  { city: 'delhi', category: 'electricity', pio_title: 'Public Information Officer (PIO)', department: 'Delhi Electricity Regulatory Commission (DERC) / BSES' },
  { city: 'delhi', category: 'construction', pio_title: 'Public Information Officer (PIO)', department: 'Building Department, Municipal Corporation of Delhi (MCD)' },
  { city: 'delhi', category: 'other', pio_title: 'Public Information Officer (PIO)', department: 'Grievance Cell, Municipal Corporation of Delhi (MCD)' },

  // Mumbai
  { city: 'mumbai', category: 'roads', pio_title: 'Public Information Officer (PIO)', department: 'Roads & Traffic Department, Brihanmumbai Municipal Corporation (BMC)' },
  { city: 'mumbai', category: 'garbage', pio_title: 'Public Information Officer (PIO)', department: 'Solid Waste Management Division, Brihanmumbai Municipal Corporation (BMC)' },
  { city: 'mumbai', category: 'water', pio_title: 'Public Information Officer (PIO)', department: 'Hydraulic Engineer Department, Brihanmumbai Municipal Corporation (BMC)' },
  { city: 'mumbai', category: 'electricity', pio_title: 'Public Information Officer (PIO)', department: 'BEST Undertaking / Maharashtra State Electricity Distribution (MSEDCL)' },
  { city: 'mumbai', category: 'construction', pio_title: 'Public Information Officer (PIO)', department: 'Development Plan & Building Proposals Dept, BMC' },
  { city: 'mumbai', category: 'other', pio_title: 'Public Information Officer (PIO)', department: 'Ward Officer Desk, Municipal Corporation of Greater Mumbai' }
];

const checkStmt = db.prepare('SELECT COUNT(*) as count FROM pio_routing');
const countResult = checkStmt.get() as { count: number };

if (countResult.count === 0) {
  const insertStmt = db.prepare(`
    INSERT OR IGNORE INTO pio_routing (city, category, pio_title, department)
    VALUES (?, ?, ?, ?)
  `);
  for (const row of seedData) {
    insertStmt.run(row.city, row.category, row.pio_title, row.department);
  }
}

export default db;
