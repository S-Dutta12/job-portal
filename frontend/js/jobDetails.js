const jobId = new URLSearchParams(location.search).get('id');

async function loadJob() {
  const box = document.getElementById('jobBox');
  try {
    const j = await api('/jobs/' + jobId);
    box.innerHTML = `
      <h2>${esc(j.title)}</h2>
      <p class="muted">${esc(j.company_name || 'Company')} · ${esc(j.location || 'Anywhere')}</p>
      <p style="margin:10px 0">
        <span class="tag">${esc(j.job_type || 'Not specified')}</span>
        <span class="tag">${esc(j.salary_range || 'Salary not listed')}</span>
        <span class="tag">Apply by: ${esc(j.deadline || 'Open')}</span>
      </p>
      <h3>Description</h3><p style="white-space:pre-line">${esc(j.description)}</p>
      <h3 style="margin-top:12px">Qualifications</h3><p style="white-space:pre-line">${esc(j.qualifications || 'Not specified')}</p>
      <h3 style="margin-top:12px">Required skills</h3>
      <p>${(j.required_skills || '').split(',').filter((s) => s.trim()).map((s) => `<span class="tag">${esc(s.trim())}</span>`).join('') || 'Not specified'}</p>`;
    showApplyBox(j);
    if (getUser() && getUser().role === 'seeker') loadMatch();
  } catch (err) { box.textContent = err.message; }
}

function showApplyBox(job) {
  const user = getUser();
  const box = document.getElementById('applyBox');
  if (!user) {
    box.innerHTML = '<div class="card"><a href="/login.html">Log in</a> as a job seeker to apply.</div>';
  } else if (user.role !== 'seeker') {
    box.innerHTML = '<div class="card muted">Only job seekers can apply.</div>';
  } else if (job.status !== 'open') {
    box.innerHTML = '<div class="card">This job is closed.</div>';
  } else {
    box.innerHTML = `
      <div class="card">
        <h3>Apply for this job</h3>
        <label class="lbl">Cover letter</label>
        <textarea id="a_cover" rows="4"></textarea>
        <label class="lbl">Resume (PDF, DOC or DOCX, max 2 MB). Leave empty to use your saved resume.</label>
        <input type="file" id="a_resume" accept=".pdf,.doc,.docx">
        <p style="margin-top:14px"><button onclick="applyNow()">Submit application</button></p>
        <div id="msg" class="msg"></div>
      </div>`;
  }
}

async function applyNow() {
  const msg = document.getElementById('msg');
  const form = new FormData();
  form.append('job_id', jobId);
  form.append('cover_letter', document.getElementById('a_cover').value);
  const file = document.getElementById('a_resume').files[0];
  if (file) form.append('resume', file);
  try {
    const data = await api('/applications', { method: 'POST', body: form });
    msg.className = 'msg ok';
    msg.textContent = data.message;
  } catch (err) {
    msg.className = 'msg error';
    msg.textContent = err.message;
  }
}

async function loadMatch() {
  try {
    const m = await api('/jobs/' + jobId + '/match');
    if (m.percent === null) return;
    document.getElementById('matchBox').innerHTML = `
      <div class="card" style="border-left:4px solid ${m.percent >= 60 ? '#176b2c' : '#d98a00'}">
        <h3>Your match: ${m.percent}%</h3>
        <div style="background:#e8edff;border-radius:8px;height:12px;margin:8px 0">
          <div style="background:#1f3a93;width:${m.percent}%;height:12px;border-radius:8px"></div>
        </div>
        <p><b>Skills you have:</b> ${m.matched.map((s) => `<span class="tag">${esc(s)}</span>`).join('') || 'none yet'}</p>
        <p style="margin-top:6px"><b>Skills to learn:</b> ${m.missing.map((s) => `<span class="tag">${esc(s)}</span>`).join('') || 'none, you match everything!'}</p>
      </div>`;
  } catch (err) { /* ignore: match is optional */ }
}