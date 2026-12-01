const { run, get, all } = require('../config/db');
const notify = require('../utils/notify');

const MODES = ['Online', 'In-person'];
const pretty = (t) => {
  const d = new Date(t);
  if (isNaN(d)) return String(t).replace('T', ' ');
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}, ${h % 12 || 12}:${m} ${h >= 12 ? 'PM' : 'AM'}`;
};

// POST /api/interviews  (employer)
exports.schedule = async (req, res) => {
  try {
    const { application_id, scheduled_at, mode, venue, notes } = req.body;
    if (!application_id || !scheduled_at || !mode) {
      return res.status(400).json({ message: 'Application, date/time and mode are required' });
    }
    if (!MODES.includes(mode)) {
      return res.status(400).json({ message: 'Mode must be Online or In-person' });
    }
    const when = new Date(scheduled_at);
    if (isNaN(when) || when <= new Date()) {
      return res.status(400).json({ message: 'Interview date and time must be in the future' });
    }

    const app = await get(
      `SELECT a.*, j.employer_id, j.title FROM applications a
       JOIN jobs j ON j.id = a.job_id WHERE a.id = ?`, [application_id]);
    if (!app) return res.status(404).json({ message: 'Application not found' });
    if (app.employer_id !== req.user.id) {
      return res.status(403).json({ message: 'You can only schedule interviews for your own jobs' });
    }
    if (app.status === 'rejected') {
      return res.status(400).json({ message: 'Cannot schedule an interview for a rejected candidate' });
    }

    const active = await get(
      "SELECT id FROM interviews WHERE application_id = ? AND status = 'scheduled'", [application_id]);
    if (active) {
      return res.status(409).json({ message: 'This candidate already has a scheduled interview. Reschedule it instead.' });
    }

    const result = await run(
      'INSERT INTO interviews (application_id, scheduled_at, mode, venue, notes) VALUES (?, ?, ?, ?, ?)',
      [application_id, scheduled_at, mode, venue || null, notes || null]);

    if (app.status === 'pending') {
      await run("UPDATE applications SET status = 'shortlisted' WHERE id = ?", [application_id]);
    }

    await notify(app.seeker_id, 'Interview scheduled',
      `Interview for "${app.title}" on ${pretty(scheduled_at)} (${mode}${venue ? ': ' + venue : ''}).`);

    res.status(201).json({ message: 'Interview scheduled', interviewId: result.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/interviews/employer
exports.getEmployerInterviews = async (req, res) => {
  try {
    res.json(await all(
      `SELECT i.*, u.name AS candidate, u.email, j.title
       FROM interviews i
       JOIN applications a ON a.id = i.application_id
       JOIN jobs j ON j.id = a.job_id
       JOIN users u ON u.id = a.seeker_id
       WHERE j.employer_id = ?
       ORDER BY i.scheduled_at ASC`, [req.user.id]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/interviews/mine  (seeker)
exports.getMyInterviews = async (req, res) => {
  try {
    res.json(await all(
      `SELECT i.*, j.title, e.company_name
       FROM interviews i
       JOIN applications a ON a.id = i.application_id
       JOIN jobs j ON j.id = a.job_id
       JOIN users e ON e.id = j.employer_id
       WHERE a.seeker_id = ?
       ORDER BY i.scheduled_at ASC`, [req.user.id]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/interviews/:id  (employer: reschedule, cancel or complete)
exports.update = async (req, res) => {
  try {
    const iv = await get(
      `SELECT i.*, a.seeker_id, j.employer_id, j.title FROM interviews i
       JOIN applications a ON a.id = i.application_id
       JOIN jobs j ON j.id = a.job_id WHERE i.id = ?`, [req.params.id]);
    if (!iv) return res.status(404).json({ message: 'Interview not found' });
    if (iv.employer_id !== req.user.id) {
      return res.status(403).json({ message: 'You can only change your own interviews' });
    }
    if (iv.status !== 'scheduled') {
      return res.status(400).json({ message: 'Only scheduled interviews can be changed' });
    }

    const { scheduled_at, mode, venue, notes, status } = req.body;
    if (status !== undefined && !['scheduled', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({ message: 'Status must be scheduled, completed or cancelled' });
    }
    if (mode !== undefined && !MODES.includes(mode)) {
      return res.status(400).json({ message: 'Mode must be Online or In-person' });
    }
    if (scheduled_at !== undefined) {
      const when = new Date(scheduled_at);
      if (isNaN(when) || when <= new Date()) {
        return res.status(400).json({ message: 'Interview date and time must be in the future' });
      }
    }

    await run(
      `UPDATE interviews SET
         scheduled_at = COALESCE(?, scheduled_at),
         mode   = COALESCE(?, mode),
         venue  = COALESCE(?, venue),
         notes  = COALESCE(?, notes),
         status = COALESCE(?, status)
       WHERE id = ?`,
      [scheduled_at ?? null, mode ?? null, venue ?? null, notes ?? null, status ?? null, req.params.id]);

    if (status === 'cancelled') {
      await notify(iv.seeker_id, 'Interview cancelled', `Your interview for "${iv.title}" has been cancelled.`);
    } else if (scheduled_at && scheduled_at !== iv.scheduled_at) {
      await notify(iv.seeker_id, 'Interview rescheduled',
        `Your interview for "${iv.title}" is now on ${pretty(scheduled_at)}.`);
    }
    res.json({ message: 'Interview updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};