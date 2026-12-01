const bcrypt = require('bcryptjs');
const { run, get, db } = require('../config/db');

async function addUser(name, email, password, role, extra = {}) {
  const existing = await get('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) return existing.id;
  const hash = await bcrypt.hash(password, 10);
  const r = await run(
    `INSERT INTO users (name, email, password_hash, role, phone, location, company_name, skills, education)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [name, email, hash, role, extra.phone || null, extra.location || null,
     extra.company || null, extra.skills || null, extra.education || null]
  );
  return r.id;
}

async function addJob(employerId, j) {
  const exists = await get('SELECT id FROM jobs WHERE employer_id = ? AND title = ?', [employerId, j.title]);
  if (exists) {
    await run('UPDATE jobs SET required_skills = ? WHERE id = ?', [j.required_skills, exists.id]);
    return;
  }
  await run(
    `INSERT INTO jobs (employer_id, title, description, qualifications, required_skills, location, job_type, salary_range, deadline)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [employerId, j.title, j.description, j.qualifications, j.required_skills,
     j.location, j.job_type, j.salary_range, '2027-03-31']
  );
}

async function seed() {
  await addUser('Admin', 'admin@test.com', process.env.ADMIN_PASSWORD || 'admin123', 'admin');

  const e1 = await addUser('Rahul Sharma', 'hr@technova.com', 'demo123', 'employer',
    { company: 'TechNova Pvt Ltd', location: 'Kolkata', phone: '9830000001' });
  const e2 = await addUser('Priya Das', 'hr@datawave.com', 'demo123', 'employer',
    { company: 'DataWave Analytics', location: 'Bangalore', phone: '9830000002' });

  await addUser('Amit Roy', 'amit@demo.com', 'demo123', 'seeker',
    { location: 'Kolkata', skills: 'JavaScript, React, Node.js', education: 'B.Tech CSE' });
  await addUser('Sneha Paul', 'sneha@demo.com', 'demo123', 'seeker',
    { location: 'Bangalore', skills: 'Python, SQL, Machine Learning', education: 'M.Sc Data Science' });

  await addJob(e1, { title: 'Frontend Developer', description: 'Build user interfaces using JavaScript and React.', qualifications: 'B.Tech in Computer Science', required_skills: 'JavaScript, React, HTML, CSS', location: 'Kolkata', job_type: 'Full-time', salary_range: '4-6 LPA' });
  await addJob(e1, { title: 'Node.js Backend Intern', description: 'Learn to build REST APIs with Node.js and SQL.', qualifications: 'Final year B.Tech', required_skills: 'Node.js, JavaScript, SQL', location: 'Kolkata', job_type: 'Internship', salary_range: '15-20k per month' });
  await addJob(e2, { title: 'Data Analyst', description: 'Analyse data with Python and SQL, build dashboards.', qualifications: 'Any graduate', required_skills: 'Python, SQL, Excel', location: 'Bangalore', job_type: 'Full-time', salary_range: '5-8 LPA' });
  await addJob(e2, { title: 'Machine Learning Engineer', description: 'Train and deploy models using Python.', qualifications: 'M.Tech or M.Sc', required_skills: 'Python, Machine Learning, SQL', location: 'Bangalore', job_type: 'Full-time', salary_range: '8-12 LPA' });

  console.log('Demo data ready. Demo passwords: demo123 (admin: admin123)');
  }

module.exports = seed;
if (require.main === module) seed().then(() => db.close());