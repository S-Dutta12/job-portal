function setMsg(id, text, ok) {
  const el = document.getElementById(id);
  el.className = 'msg ' + (ok ? 'ok' : 'error');
  el.textContent = text;
}

async function loadRecommended() {
  const box = document.getElementById('recList');
  try {
    const data = await api('/jobs/recommended');
    if (!data.jobs.length) { box.innerHTML = `<div class="card">${esc(data.message || 'No suitable jobs found')}</div>`; return; }
    box.innerHTML = data.jobs.map((j) => `
      <div class="card">
        <h3>${esc(j.title)}</h3>
        <p class="muted">${esc(j.company_name)} · ${esc(j.location || 'Anywhere')}</p>
        <p style="margin:8px 0">Matched skills: ${j.matched_skills.map((s) => `<span class="tag">${esc(s)}</span>`).join('')}</p>
        <a class="btn" href="/job-details.html?id=${j.id}">View & apply</a>
      </div>`).join('');
  } catch (err) {
    box.innerHTML = `<div class="card">${esc(err.message)}<br><br>
      <button onclick="showTab('profile'); loadProfile()">Go to profile</button></div>`;
  }
}

async function loadApplications() {
  const box = document.getElementById('appList');
  try {
    const rows = await api('/applications/mine');
    box.innerHTML = rows.length ? rows.map((a) => `
      <div class="card">
        <h3>${esc(a.title)}</h3>
        <p class="muted">${esc(a.company_name)} · ${esc(a.location || '')} · Applied ${esc(a.applied_date)}</p>
        <p style="margin-top:8px">Status: <span class="status">${esc(a.status)}</span></p>
        ${a.remarks ? `<p class="muted">Employer remarks: ${esc(a.remarks)}</p>` : ''}
      </div>`).join('') : '<div class="card">You have not applied for any jobs yet.</div>';
  } catch (err) { box.innerHTML = `<div class="card">${esc(err.message)}</div>`; }
}

async function loadProfile() {
  try {
    const p = await api('/users/profile');
    p_name.value = p.name || '';
    p_phone.value = p.phone || '';
    p_location.value = p.location || '';
    p_skills.value = p.skills || '';
    p_education.value = p.education || '';
    p_experience.value = p.experience || '';
    document.getElementById('resumeStatus').textContent =
      p.resume_url ? 'A resume is saved on your profile.' : 'No resume uploaded yet.';
  } catch (err) { setMsg('msg', err.message, false); }
}

async function saveProfile() {
  try {
    const data = await api('/users/profile', {
      method: 'PUT',
      body: {
        name: p_name.value, phone: p_phone.value, location: p_location.value,
        skills: p_skills.value, education: p_education.value, experience: p_experience.value
      }
    });
    setMsg('msg', data.message, true);
  } catch (err) { setMsg('msg', err.message, false); }
}

async function uploadResume() {
  const file = document.getElementById('r_file').files[0];
  if (!file) return setMsg('msg2', 'Please choose a file first', false);
  const form = new FormData();
  form.append('resume', file);
  try {
    const data = await api('/resume', { method: 'POST', body: form });
    setMsg('msg2', data.message, true);
    loadProfile();
  } catch (err) { setMsg('msg2', err.message, false); }
}

async function removeResume() {
  try {
    const data = await api('/resume', { method: 'DELETE' });
    setMsg('msg2', data.message, true);
    loadProfile();
  } catch (err) { setMsg('msg2', err.message, false); }
}

async function loadInterviews() {
  const box = document.getElementById('interviewList');
  try {
    const rows = await api('/interviews/mine');
    box.innerHTML = rows.length ? rows.map((i) => `
      <div class="card" style="${i.status === 'scheduled' ? 'border-left:4px solid #1f3a93' : ''}">
        <h3>${esc(i.title)}</h3>
        <p class="muted">${esc(i.company_name || '')}</p>
        <p style="margin-top:6px"><b>When:</b> ${esc(formatWhen(i.scheduled_at))} · <b>Mode:</b> ${esc(i.mode)}</p>
        <p><b>Where / link:</b> ${esc(i.venue || 'To be shared')}</p>
        ${i.notes ? `<p class="muted">Note from employer: ${esc(i.notes)}</p>` : ''}
        <p style="margin-top:8px">Status: <span class="status">${esc(i.status)}</span></p>
      </div>`).join('') : '<div class="card">No interviews yet.</div>';
  } catch (err) { box.innerHTML = `<div class="card">${esc(err.message)}</div>`; }
}