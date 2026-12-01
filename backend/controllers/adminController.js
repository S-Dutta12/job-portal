const { run, get, all } = require('../config/db');
const notify = require('../utils/notify');

// GET /api/admin/stats  (system report)
exports.getStats = async (req, res) => {
  try {
    const users = await all('SELECT role, COUNT(*) AS count FROM users GROUP BY role');
    const jobs = await all('SELECT status, COUNT(*) AS count FROM jobs GROUP BY status');
    const applications = await all('SELECT status, COUNT(*) AS count FROM applications GROUP BY status');
    res.json({ users, jobs, applications });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/admin/users?role=seeker
exports.getUsers = async (req, res) => {
  try {
    const { role } = req.query;
    const sql = `SELECT id, name, email, role, status, company_name, created_at FROM users
                 ${role ? 'WHERE role = ?' : ''} ORDER BY created_at DESC`;
    res.json(await all(sql, role ? [role] : []));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/admin/users/:id/status   body: { "status": "blocked" | "active" }
exports.setUserStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['active', 'blocked'].includes(status)) {
      return res.status(400).json({ message: 'Status must be active or blocked' });
    }
    const user = await get('SELECT id, role FROM users WHERE id = ?', [req.params.id]);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'admin') {
      return res.status(400).json({ message: 'Admin accounts cannot be blocked' });
    }
    await run('UPDATE users SET status = ? WHERE id = ?', [status, req.params.id]);
    await notify(user.id, 'Account update', `Your account is now ${status}`);
    res.json({ message: `User is now ${status}` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// DELETE /api/admin/users/:id
exports.deleteUser = async (req, res) => {
  try {
    const user = await get('SELECT id, role FROM users WHERE id = ?', [req.params.id]);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'admin') return res.status(400).json({ message: 'Admin accounts cannot be deleted' });
    await run('DELETE FROM users WHERE id = ?', [req.params.id]);
    res.json({ message: 'User deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/admin/jobs
exports.getAllJobs = async (req, res) => {
  try {
    res.json(await all(
      `SELECT j.*, u.company_name, u.email AS employer_email,
              (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) AS applicants
       FROM jobs j JOIN users u ON u.id = j.employer_id ORDER BY j.created_at DESC`
    ));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/admin/applications
exports.getAllApplications = async (req, res) => {
  try {
    res.json(await all(
      `SELECT a.id, a.status, a.applied_date, j.title,
              s.name AS seeker_name, e.company_name
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       JOIN users s ON s.id = a.seeker_id
       JOIN users e ON e.id = j.employer_id
       ORDER BY a.applied_date DESC`
    ));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};