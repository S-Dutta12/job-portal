const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'database', 'jobportal.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON');
console.log('Connected to SQLite database');

db.exec(`CREATE TABLE IF NOT EXISTS users (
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
  resume_url    TEXT,
  created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
)`);

db.exec(`CREATE TABLE IF NOT EXISTS jobs (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  employer_id     INTEGER NOT NULL,
  title           TEXT NOT NULL,
  description     TEXT NOT NULL,
  qualifications  TEXT,
  required_skills TEXT,
  location        TEXT,
  job_type        TEXT,
  salary_range    TEXT,
  deadline        DATE,
  status          TEXT NOT NULL DEFAULT 'open',
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employer_id) REFERENCES users(id) ON DELETE CASCADE
)`);

db.exec(`CREATE TABLE IF NOT EXISTS applications (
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

db.exec(`CREATE TABLE IF NOT EXISTS notifications (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL,
  title      TEXT NOT NULL,
  message    TEXT NOT NULL,
  is_read    INTEGER NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
)`);

db.exec(`CREATE TABLE IF NOT EXISTS interviews (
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

// Same helper names as before, so no controller needs to change
const run = async (sql, params = []) => {
  const r = db.prepare(sql).run(...params);
  return { id: Number(r.lastInsertRowid), changes: Number(r.changes) };
};
const get = async (sql, params = []) => db.prepare(sql).get(...params);
const all = async (sql, params = []) => db.prepare(sql).all(...params);

module.exports = { db, run, get, all };