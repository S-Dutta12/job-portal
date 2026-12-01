const { get, all } = require('../config/db');

// GET /api/jobs/recommended?job_type=Full-time   (seeker only)
exports.getRecommendations = async (req, res) => {
  try {
    const me = await get('SELECT skills, location FROM users WHERE id = ?', [req.user.id]);
    const skills = (me.skills || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);

    if (skills.length === 0) {
      return res.status(400).json({ message: 'Add your skills to your profile to get recommendations' });
    }

    const jobs = await all(
      `SELECT j.*, u.company_name
       FROM jobs j JOIN users u ON u.id = j.employer_id
       WHERE j.status = 'open'
         AND (j.deadline IS NULL OR j.deadline >= date('now'))
         AND j.id NOT IN (SELECT job_id FROM applications WHERE seeker_id = ?)`,
      [req.user.id]
    );

    const { job_type } = req.query;

    const ranked = jobs
      .map((job) => {
        const title = (job.title || '').toLowerCase();
        const text = `${job.description || ''} ${job.qualifications || ''}`.toLowerCase();
        let score = 0;
        const matched = [];

        for (const skill of skills) {
          if (title.includes(skill)) { score += 3; matched.push(skill); }
          else if (text.includes(skill)) { score += 2; matched.push(skill); }
        }
        if (matched.length > 0) {
          if (me.location && job.location && job.location.toLowerCase().includes(me.location.toLowerCase())) score += 2;
          if (job_type && job.job_type === job_type) score += 1;
        }
        return { ...job, score, matched_skills: matched };
      })
      .filter((job) => job.matched_skills.length > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);

    if (ranked.length === 0) {
      return res.json({ message: 'No suitable jobs found', jobs: [] });
    }
    res.json({ jobs: ranked });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};