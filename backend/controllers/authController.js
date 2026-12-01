const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { run, get } = require('../config/db');

// POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { name, email, password, role, phone, location, company_name } = req.body;

    // 1. Validate the input
    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: 'Name, email, password and role are required' });
    }
    if (!['seeker', 'employer'].includes(role)) {
      return res.status(400).json({ message: 'Role must be seeker or employer' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    // 2. Reject duplicate emails
    const existing = await get('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) {
      return res.status(409).json({ message: 'Email is already registered' });
    }

    // 3. Hash the password (never store the real password)
    const password_hash = await bcrypt.hash(password, 10);

    // 4. Save the user
    const result = await run(
      `INSERT INTO users (name, email, password_hash, role, phone, location, company_name)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name, email, password_hash, role, phone || null, location || null, company_name || null]
    );

    res.status(201).json({ message: 'Registration successful', userId: result.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await get('SELECT * FROM users WHERE email = ?', [email]);
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    if (user.status !== 'active') {
      return res.status(403).json({ message: 'Your account has been blocked' });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Create a login token that the frontend sends with later requests
    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/auth/me  (protected, used to test the token)
exports.me = async (req, res) => {
  const user = await get(
    'SELECT id, name, email, role, status, phone, location, company_name FROM users WHERE id = ?',
    [req.user.id]
  );
  res.json(user);
};