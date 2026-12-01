const { run, get, all } = require('../config/db');
const matchScore = require('../utils/matchScore');
// POST /api/jobs  (employer only)
exports.createJob = async (req, res) => {
  try {
      const { title, description, qualifications, required_skills, location, job_type, salary_range, deadline } = req.body;

    if (!title || !description) {
      return res.status(400).json({ message: 'Job title and description are required' });
    }

    const result = await run(
      `INSERT INTO jobs (employer_id, title, description, qualifications, required_skills, location, job_type, salary_range, deadline)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, title, description, qualifications || null, required_skills || null,
       location || null, job_type || null, salary_range || null, deadline || null]
    );

    res.status(201).json({ message: 'Job posted successfully', jobId: result.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/jobs?keyword=&location=&job_type=&page=1&limit=10  (public)
exports.searchJobs = async (req, res) => {
  try {
    const { keyword, location, job_type } = req.query;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);
    const offset = (page - 1) * limit;

    // Only show open jobs whose deadline has not passed
    let where = `j.status = 'open' AND (j.deadline IS NULL OR j.deadline >= date('now'))`;
    const params = [];

    if (keyword) {
      where += ' AND (j.title LIKE ? OR j.description LIKE ? OR j.qualifications LIKE ?)';
      params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }
    if (location) {
      where += ' AND j.location LIKE ?';
      params.push(`%${location}%`);
    }
    if (job_type) {
      where += ' AND j.job_type = ?';
      params.push(job_type);
    }

    const jobs = await all(
      `SELECT j.*, u.company_name
       FROM jobs j JOIN users u ON u.id = j.employer_id
       WHERE ${where}
       ORDER BY j.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const count = await get(`SELECT COUNT(*) AS total FROM jobs j WHERE ${where}`, params);

    if (jobs.length === 0) {
      return res.json({ message: 'No matching jobs found', total: 0, page, jobs: [] });
    }
    res.json({ total: count.total, page, limit, jobs });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/jobs/:id  (public)
exports.getJob = async (req, res) => {
  try {
    const job = await get(
      `SELECT j.*, u.company_name, u.location AS company_location
       FROM jobs j JOIN users u ON u.id = j.employer_id
       WHERE j.id = ?`,
      [req.params.id]
    );
    if (!job) return res.status(404).json({ message: 'Job record not found' });
    res.json(job);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/jobs/mine/list  (employer: their own jobs, with applicant counts)
exports.getMyJobs = async (req, res) => {
  try {
    const jobs = await all(
      `SELECT j.*,
              (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) AS applicants
       FROM jobs j
       WHERE j.employer_id = ?
       ORDER BY j.created_at DESC`,
      [req.user.id]
    );
    res.json(jobs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/jobs/:id  (the employer who owns the job)
exports.updateJob = async (req, res) => {
  try {
    const job = await get('SELECT * FROM jobs WHERE id = ?', [req.params.id]);
    if (!job) return res.status(404).json({ message: 'Job record not found' });
    if (job.employer_id !== req.user.id) {
      return res.status(403).json({ message: 'You can only edit your own jobs' });
    }

        const { title, description, qualifications, required_skills, location, job_type, salary_range, deadline, status } = req.body;

    if (status !== undefined && !['open', 'closed'].includes(status)) {
      return res.status(400).json({ message: 'Status must be open or closed' });
    }

    await run(
      `UPDATE jobs SET
         title          = COALESCE(?, title),
         description    = COALESCE(?, description),
         qualifications = COALESCE(?, qualifications),
         required_skills = COALESCE(?, required_skills),
         location       = COALESCE(?, location),
         job_type       = COALESCE(?, job_type),
         salary_range   = COALESCE(?, salary_range),
         deadline       = COALESCE(?, deadline),
         status         = COALESCE(?, status)
       WHERE id = ?`,
      [title ?? null, description ?? null, qualifications ?? null, required_skills ?? null, location ?? null,
       job_type ?? null, salary_range ?? null, deadline ?? null, status ?? null, req.params.id]
    );

    res.json({ message: 'Job updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// DELETE /api/jobs/:id  (owner employer, or admin)
exports.deleteJob = async (req, res) => {
  try {
    const job = await get('SELECT * FROM jobs WHERE id = ?', [req.params.id]);
    if (!job) return res.status(404).json({ message: 'Job record not found' });

    if (req.user.role !== 'admin' && job.employer_id !== req.user.id) {
      return res.status(403).json({ message: 'You can only delete your own jobs' });
    }

    await run('DELETE FROM jobs WHERE id = ?', [req.params.id]);
    res.json({ message: 'Job deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/jobs/:id/match  (seeker: how well do I fit this job?)
exports.getMatch = async (req, res) => {
  try {
    const job = await get('SELECT required_skills FROM jobs WHERE id = ?', [req.params.id]);
    if (!job) return res.status(404).json({ message: 'Job record not found' });
    const me = await get('SELECT skills FROM users WHERE id = ?', [req.user.id]);
    res.json(matchScore(me.skills, job.required_skills));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};