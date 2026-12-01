async function loadStats() {
  const box = document.getElementById('statsBox');
  try {
    const s = await api('/admin/stats');
    const block = (title, rows, key) => `
      <div class="card"><h3>${title}</h3>
        <div class="grid2">${rows.map((r) =>
          `<div class="stat">${r.count}<div class="muted" style="font-size:14px">${esc(r[key])}</div></div>`).join('')}
        </div></div>`;
    box.innerHTML = block('Users', s.users, 'role') + block('Jobs', s.jobs, 'status') + block('Applications', s.applications, 'status');
  } catch (err) { box.innerHTML = `<div class="card">${esc(err.message)}</div>`; }
}

async function loadUsers() {
  const box = document.getElementById('usersBox');
  try {
    const users = await api('/admin/users');
    box.innerHTML = '<table><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr>' +
      users.map((u) => `<tr>
        <td>${u.id}</td><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${esc(u.role)}</td>
        <td class="status">${esc(u.status)}</td>
        <td>${u.role === 'admin' ? '-' : `
          <button onclick="setUserStatus(${u.id}, '${u.status === 'active' ? 'blocked' : 'active'}')">${u.status === 'active' ? 'Block' : 'Unblock'}</button>
          <button class="danger" onclick="deleteUser(${u.id})">Delete</button>`}</td>
      </tr>`).join('') + '</table>';
  } catch (err) { box.textContent = err.message; }
}

async function setUserStatus(id, status) {
  try { await api(`/admin/users/${id}/status`, { method: 'PUT', body: { status } }); loadUsers(); }
  catch (err) { alert(err.message); }
}

async function deleteUser(id) {
  if (!confirm('Delete this user and all their data?')) return;
  try { await api('/admin/users/' + id, { method: 'DELETE' }); loadUsers(); }
  catch (err) { alert(err.message); }
}

async function loadJobs() {
  const box = document.getElementById('jobsBox');
  try {
    const jobs = await api('/admin/jobs');
    box.innerHTML = '<table><tr><th>ID</th><th>Title</th><th>Company</th><th>Status</th><th>Applicants</th><th></th></tr>' +
      jobs.map((j) => `<tr>
        <td>${j.id}</td><td>${esc(j.title)}</td><td>${esc(j.company_name || j.employer_email)}</td>
        <td class="status">${esc(j.status)}</td><td>${j.applicants}</td>
        <td><button class="danger" onclick="deleteJob(${j.id})">Delete</button></td>
      </tr>`).join('') + '</table>';
  } catch (err) { box.textContent = err.message; }
}

async function deleteJob(id) {
  if (!confirm('Delete this job?')) return;
  try { await api('/jobs/' + id, { method: 'DELETE' }); loadJobs(); }
  catch (err) { alert(err.message); }
}

async function loadApps() {
  const box = document.getElementById('appsBox');
  try {
    const apps = await api('/admin/applications');
    box.innerHTML = '<table><tr><th>ID</th><th>Job</th><th>Company</th><th>Candidate</th><th>Status</th><th>Applied</th></tr>' +
      apps.map((a) => `<tr>
        <td>${a.id}</td><td>${esc(a.title)}</td><td>${esc(a.company_name || '')}</td>
        <td>${esc(a.seeker_name)}</td><td class="status">${esc(a.status)}</td><td>${esc(a.applied_date)}</td>
      </tr>`).join('') + '</table>';
  } catch (err) { box.textContent = err.message; }
}