const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// The database is one file inside the "database" folder
const dbPath = path.join(__dirname, '..', 'database', 'jobportal.db');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) console.error('Database connection error:', err.message);
  else console.log('Connected to SQLite database');
});

// Create the tables if they don't exist yet
db.serialize(() => {
  db.run('PRAGMA foreign_keys = ON');

  // D1: User Database
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL CHECK (role IN ('seeker','employer','admin')),
    status        TEXT NOT NULL DEFAULT 'active',
    phone         TEXT,
    location      TEXT,
    company_name  TEXT,
    education     TEXT,
    skills        TEXT,
    experience    TEXT,
    created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
  // Added later: default resume file for job seekers (error is ignored if it already exists)
  db.run('ALTER TABLE users ADD COLUMN resume_url TEXT', () => {});
  // D2: Job Database
  db.run(`CREATE TABLE IF NOT EXISTS jobs (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    employer_id    INTEGER NOT NULL,
    title          TEXT NOT NULL,
    description    TEXT NOT NULL,
    qualifications TEXT,
    location       TEXT,
    job_type       TEXT,
    salary_range   TEXT,
    deadline       DATE,
    status         TEXT NOT NULL DEFAULT 'open',
    created_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (employer_id) REFERENCES users(id) ON DELETE CASCADE
  )`);

  db.run('ALTER TABLE jobs ADD COLUMN required_skills TEXT', () => {});

  // D3: Application Database
  db.run(`CREATE TABLE IF NOT EXISTS applications (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    job_id       INTEGER NOT NULL,
    seeker_id    INTEGER NOT NULL,
    resume_url   TEXT,
    cover_letter TEXT,
    status       TEXT NOT NULL DEFAULT 'pending',
    remarks      TEXT,
    applied_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (job_id, seeker_id),
    FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
    FOREIGN KEY (seeker_id) REFERENCES users(id) ON DELETE CASCADE
  )`);

  // Notifications
  db.run(`CREATE TABLE IF NOT EXISTS notifications (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL,
    title      TEXT NOT NULL,
    message    TEXT NOT NULL,
    is_read    INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`);

    // Interviews
  db.run(`CREATE TABLE IF NOT EXISTS interviews (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    application_id INTEGER NOT NULL,
    scheduled_at   TEXT NOT NULL,
    mode           TEXT NOT NULL,
    venue          TEXT,
    notes          TEXT,
    status         TEXT NOT NULL DEFAULT 'scheduled',
    created_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE
  )`);
});

// Helper functions so the rest of our code stays short and readable
const run = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });

const get = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row)));
  });

const all = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows)));
  });

module.exports = { db, run, get, all };