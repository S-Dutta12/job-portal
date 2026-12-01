const API = '/api';

function getToken() { return localStorage.getItem('token'); }
function getUser() {
  try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
}
function logout() { localStorage.clear(); location.href = '/index.html'; }

// Talks to the backend. Adds the login token automatically.
async function api(path, options = {}) {
  const headers = options.headers || {};
  const token = getToken();
  if (token) headers.Authorization = 'Bearer ' + token;
  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(options.body);
  }
  const res = await fetch(API + path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data;
}

// Makes text safe to put inside HTML
function esc(text) {
  const div = document.createElement('div');
  div.textContent = text ?? '';
  return div.innerHTML;
}

// Builds the top navigation bar
function renderNav() {
  const user = getUser();
  let links = '<a href="/index.html">Jobs</a>';
  if (user) {
    links += `<a href="/pages/${user.role}-dashboard.html">Dashboard</a>`;
    links += `<span style="margin-left:18px">Hi, ${esc(user.name)}</span>`;
    links += '<a href="#" onclick="logout()">Logout</a>';
  } else {
    links += '<a href="/login.html">Login</a><a href="/register.html">Register</a>';
  }
  document.getElementById('nav').innerHTML = `<a class="brand" href="/index.html">JobPortal</a><div>${links}</div>`;
}

// Redirects to login unless the logged-in user has the given role
function requireRole(role) {
  const user = getUser();
  if (!user || user.role !== role) { location.href = '/login.html'; return false; }
  return true;
}

// Switches between tabs on a dashboard
function showTab(name) {
  document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
  document.querySelectorAll('.tabs button').forEach((b) => b.classList.remove('active'));
  document.getElementById('tab-' + name).classList.add('active');
  document.getElementById('btn-' + name).classList.add('active');
}

// Downloads a resume (needs the login token, so a plain link would not work)
async function downloadResume(appId) {
  const res = await fetch(API + '/applications/' + appId + '/resume', {
    headers: { Authorization: 'Bearer ' + getToken() }
  });
  if (!res.ok) { alert('Resume file not found'); return; }
  const blob = await res.blob();
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  const disposition = res.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="?([^";]+)"?/);
  link.download = match ? match[1] : 'resume';
  link.click();
}

// Notifications (same for every role)
async function loadNotifications() {
  const box = document.getElementById('notifList');
  try {
    const data = await api('/notifications');
    box.innerHTML = data.notifications.length
      ? data.notifications.map((n) => `
        <div class="card" style="${n.is_read ? '' : 'border-left:4px solid #1f3a93'}">
          <b>${esc(n.title)}</b>
          <p>${esc(n.message)}</p>
          <p class="muted">${esc(n.created_at)}
            ${n.is_read ? '' : `· <a href="#" onclick="markRead(${n.id}); return false;">Mark as read</a>`}</p>
        </div>`).join('')
      : '<div class="card">No notifications yet</div>';
  } catch (err) { box.innerHTML = `<div class="card">${esc(err.message)}</div>`; }
}
async function markRead(id) {
  await api('/notifications/' + id + '/read', { method: 'PUT' });
  loadNotifications();
}

// Turns "2026-12-10T14:30" into "10 Dec 2026, 2:30 PM"
function formatWhen(value) {
  if (!value) return '';
  const d = new Date(value);
  if (isNaN(d)) return String(value).replace('T', ' ');
  return d.toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true
  }).replace(/\bam\b/, 'AM').replace(/\bpm\b/, 'PM');
}