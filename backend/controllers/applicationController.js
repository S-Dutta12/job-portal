const fs = require('fs');
const path = require('path');
const { run, get, all } = require('../config/db');
const notify = require('../utils/notify');
const { UPLOAD_DIR } = require('../middleware/uploadMiddleware');
const matchScore = require('../utils/matchScore');

// POST /api/applications  (seeker) - form fields: job_id, cover_letter, resume (file, optional)
exports.applyForJob = async (req, res) => {
  // If we reject the request, also delete any file that was just uploaded
  const fail = (status, message) => {
    if (req.file) fs.unlink(req.file.path, () => {});
    return res.status(status).json({ message });
  };

  try {
    const { job_id, cover_letter } = req.body;
    if (!job_id) return fail(400, 'Incomplete application details: job_id is required');

    const job = await get('SELECT * FROM jobs WHERE id = ?', [job_id]);
    if (!job) return fail(404, 'Job record not found');

    const today = new Date().toISOString().slice(0, 10);
    if (job.status !== 'open' || (job.deadline && job.deadline < today)) {
      return fail(400, 'This job is no longer accepting applications');
    }

    const already = await get('SELECT id FROM applications WHERE job_id = ? AND seeker_id = ?', [job_id, req.user.id]);
    if (already) return fail(409, 'You have already applied for this job');

    // Use the uploaded file, or fall back to the resume saved on the profile
    const seeker = await get('SELECT name, resume_url FROM users WHERE id = ?', [req.user.id]);
    const resume = req.file ? req.file.filename : seeker.resume_url;
    if (!resume) return fail(400, 'Incomplete application details: please upload a resume');

    const result = await run(
      'INSERT INTO applications (job_id, seeker_id, resume_url, cover_letter) VALUES (?, ?, ?, ?)',
      [job_id, req.user.id, resume, cover_letter || null]
    );

    await notify(job.employer_id, 'New application', `${seeker.name} applied for "${job.title}"`);
    res.status(201).json({ message: 'Application submitted successfully', applicationId: result.id });
  } catch (err) {
    console.error(err);
    fail(500, 'Server error');
  }
};

// GET /api/applications/mine  (seeker: track own applications)
exports.getMyApplications = async (req, res) => {
  try {
    const rows = await all(
      `SELECT a.id, a.status, a.remarks, a.applied_date,
              j.id AS job_id, j.title, j.location, u.company_name
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       JOIN users u ON u.id = j.employer_id
       WHERE a.seeker_id = ?
       ORDER BY a.applied_date DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/applications/job/:jobId  (employer: candidates for one of their jobs)
exports.getApplicationsForJob = async (req, res) => {
  try {
    const job = await get('SELECT * FROM jobs WHERE id = ?', [req.params.jobId]);
    if (!job) return res.status(404).json({ message: 'Job record not found' });
    if (job.employer_id !== req.user.id) {
      return res.status(403).json({ message: 'You can only view applicants of your own jobs' });
    }

    const rows = await all(
      `SELECT a.id, a.status, a.remarks, a.cover_letter, a.applied_date,
              u.id AS candidate_id, u.name, u.email, u.phone, u.location,
              u.education, u.skills, u.experience
       FROM applications a JOIN users u ON u.id = a.seeker_id
       WHERE a.job_id = ?
       ORDER BY a.applied_date DESC`,
       [req.params.jobId]
    );
    const ranked = rows
      .map((r) => ({ ...r, match: matchScore(r.skills, job.required_skills) }))
      .sort((a, b) => (b.match.percent ?? -1) - (a.match.percent ?? -1));
    res.json(ranked);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/applications/:id/status  (employer: shortlist / accept / reject)
exports.updateStatus = async (req, res) => {
  try {
    const { status, remarks } = req.body;
    if (!['pending', 'shortlisted', 'accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be pending, shortlisted, accepted or rejected' });
    }

    const app = await get(
      `SELECT a.*, j.employer_id, j.title FROM applications a
       JOIN jobs j ON j.id = a.job_id WHERE a.id = ?`,
      [req.params.id]
    );
    if (!app) return res.status(404).json({ message: 'Application not found' });
    if (app.employer_id !== req.user.id) {
      return res.status(403).json({ message: 'You can only update applications for your own jobs' });
    }

    await run('UPDATE applications SET status = ?, remarks = COALESCE(?, remarks) WHERE id = ?',
      [status, remarks ?? null, req.params.id]);

    await notify(app.seeker_id, 'Application update', `Your application for "${app.title}" is now: ${status}`);
    res.json({ message: 'Application status updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/applications/:id/resume  (the seeker, the job's employer, or admin)
exports.downloadResume = async (req, res) => {
  try {
    const app = await get(
      `SELECT a.*, j.employer_id FROM applications a
       JOIN jobs j ON j.id = a.job_id WHERE a.id = ?`,
      [req.params.id]
    );
    if (!app) return res.status(404).json({ message: 'Application not found' });

    const allowed = req.user.role === 'admin' || app.seeker_id === req.user.id || app.employer_id === req.user.id;
    if (!allowed) return res.status(403).json({ message: 'Unauthorized access' });

    const file = path.join(UPLOAD_DIR, path.basename(app.resume_url || ''));
    if (!app.resume_url || !fs.existsSync(file)) return res.status(404).json({ message: 'Resume file not found' });

    res.download(file);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};