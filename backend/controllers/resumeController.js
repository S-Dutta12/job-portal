const fs = require('fs');
const path = require('path');
const { run, get } = require('../config/db');
const { UPLOAD_DIR } = require('../middleware/uploadMiddleware');

const removeFile = (name) => {
  if (name) fs.unlink(path.join(UPLOAD_DIR, path.basename(name)), () => {});
};

// POST /api/resume  (seeker uploads or replaces their default resume)
exports.saveResume = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Please choose a resume file' });

    const user = await get('SELECT resume_url FROM users WHERE id = ?', [req.user.id]);
    await run('UPDATE users SET resume_url = ? WHERE id = ?', [req.file.filename, req.user.id]);

    // Delete the old file only if no application is using it
    if (user.resume_url) {
      const used = await get('SELECT id FROM applications WHERE resume_url = ?', [user.resume_url]);
      if (!used) removeFile(user.resume_url);
    }
    res.json({ message: 'Resume saved successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// DELETE /api/resume
exports.deleteResume = async (req, res) => {
  try {
    const user = await get('SELECT resume_url FROM users WHERE id = ?', [req.user.id]);
    if (!user || !user.resume_url) return res.status(404).json({ message: 'No resume found' });

    await run('UPDATE users SET resume_url = NULL WHERE id = ?', [req.user.id]);
    const used = await get('SELECT id FROM applications WHERE resume_url = ?', [user.resume_url]);
    if (!used) removeFile(user.resume_url);

    res.json({ message: 'Resume removed' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};