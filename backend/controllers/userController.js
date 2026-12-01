const { run, get } = require('../config/db');

// GET /api/users/profile
exports.getProfile = async (req, res) => {
  try {
    const user = await get(
      `SELECT id, name, email, role, status, phone, location,
              company_name, education, skills, experience, resume_url, created_at
       FROM users WHERE id = ?`,
      [req.user.id]
    );
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/users/profile
// Only the fields you send are changed; missing fields keep their old value.
exports.updateProfile = async (req, res) => {
  try {
    const { name, phone, location, company_name, education, skills, experience } = req.body;

    if (name !== undefined && String(name).trim() === '') {
      return res.status(400).json({ message: 'Name cannot be empty' });
    }

    // Company name belongs to employers only
    if (company_name !== undefined && req.user.role !== 'employer') {
      return res.status(400).json({ message: 'Only employers can set a company name' });
    }

    await run(
      `UPDATE users SET
         name         = COALESCE(?, name),
         phone        = COALESCE(?, phone),
         location     = COALESCE(?, location),
         company_name = COALESCE(?, company_name),
         education    = COALESCE(?, education),
         skills       = COALESCE(?, skills),
         experience   = COALESCE(?, experience)
       WHERE id = ?`,
      [
        name ?? null, phone ?? null, location ?? null, company_name ?? null,
        education ?? null, skills ?? null, experience ?? null, req.user.id
      ]
    );

    res.json({ message: 'Profile updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};