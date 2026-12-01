const bcrypt = require('bcryptjs');
const { run, get, db } = require('../config/db');

(async () => {
  const email = 'admin@test.com';
  const existing = await get('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) {
    console.log('Admin already exists');
  } else {
    const hash = await bcrypt.hash('admin123', 10);
    await run(
      "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')",
      ['Admin', email, hash]
    );
    console.log('Admin created -> email: admin@test.com  password: admin123');
  }
  db.close();
})();