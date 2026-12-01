const { run } = require('../config/db');

// Saves a notification for one user. Never crashes the main request if it fails.
module.exports = async (userId, title, message) => {
  try {
    await run('INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)', [userId, title, message]);
  } catch (err) {
    console.error('Notification failed:', err.message);
  }
};