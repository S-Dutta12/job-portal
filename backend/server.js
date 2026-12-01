// Load secret settings from the .env file
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { get } = require('./config/db');   // connects to the database and creates the tables   // connects to the database and creates the tables
const app = express();
const PORT = process.env.PORT || 5000;

// Middleware: runs on every request before your routes
app.use(cors());          // lets the frontend talk to this backend
app.use(express.json());  // lets the server read JSON sent by the frontend

const path = require('path');
app.use(express.static(path.join(__dirname, '..', 'frontend')));
// A test route

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
// Start listening for requests
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/jobs', require('./routes/jobRoutes'));
app.use('/api/applications', require('./routes/applicationRoutes'));
app.use('/api/resume', require('./routes/resumeRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/interviews', require('./routes/interviewRoutes'));
app.listen(PORT, async () => {
  console.log(`Server running on http://localhost:${PORT}`);
  // Empty database (first start on a new server)? Create the admin and demo data.
  try {
    const row = await get('SELECT COUNT(*) AS c FROM users');
    if (row.c === 0) await require('./utils/seed')();
  } catch (err) {
    console.error('Seeding failed:', err.message);
  }
});