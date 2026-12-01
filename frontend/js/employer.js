let myJobs = [];
let applicantRows = [];

function setMsg(id, text, ok) {
  const el = document.getElementById(id);
  el.className = 'msg ' + (ok ? 'ok' : 'error');
  el.textContent = text;
}

async function loadMyJobs() {
  const box = document.getElementById('jobList');
  try {
    myJobs = await api('/jobs/mine/list');
    box.innerHTML = myJobs.length ? myJobs.map((j) => `
      <div class="card">
        <h3>${esc(j.title)}</h3>
        <p class="muted">${esc(j.location || 'Anywhere')} · ${esc(j.job_type || '')} · ${esc(j.salary_range || '')} · Deadline: ${esc(j.deadline || 'none')}</p>
        <p style="margin:8px 0">Status: <span class="status">${esc(j.status)}</span> · Applicants: <b>${j.applicants}</b></p>
        <button onclick="viewApplicants(${j.id})">Applicants</button>
        <button onclick="editJob(${j.id})">Edit</button>
        <button onclick="toggleJob(${j.id}, '${j.status === 'open' ? 'closed' : 'open'}')">${j.status === 'open' ? 'Close' : 'Reopen'}</button>
        <button class="danger" onclick="deleteJob(${j.id})">Delete</button>
      </div>`).join('') : '<div class="card">You have not posted any jobs yet.</div>';
  } catch (err) { box.innerHTML = `<div class="card">${esc(err.message)}</div>`; }
}

async function postJob() {
  try {
    const data = await api('/jobs', {
      method: 'POST',
      body: {
        title: j_title.value, description: j_desc.value, qualifications: j_qual.value, required_skills: j_req.value,
        location: j_loc.value, job_type: j_type.value, salary_range: j_salary.value,
        deadline: j_deadline.value || null
      }
    });
    setMsg('msg', data.message, true);
    j_title.value = j_desc.value = j_qual.value = j_loc.value = j_salary.value = j_req.value = '';
  } catch (err) { setMsg('msg', err.message, false); }
}

function editJob(id) {
  const job = myJobs.find((j) => j.id === id);
  e_id.value = job.id;
  e_title.value = job.title || '';
  e_desc.value = job.description || '';
  e_qual.value = job.qualifications || '';
  e_req.value = job.required_skills || '';
  e_loc.value = job.location || '';
  e_type.value = job.job_type || 'Full-time';
  e_salary.value = job.salary_range || '';
  e_deadline.value = job.deadline || '';
  document.getElementById('msg3').className = 'msg';
  document.getElementById('btn-edit').style.display = 'inline-block';
  showTab('edit');
}

async function saveJob() {
  try {
    await api('/jobs/' + e_id.value, {
      method: 'PUT',
      body: {
        title: e_title.value,
        description: e_desc.value,
        qualifications: e_qual.value,
        required_skills: e_req.value,
        location: e_loc.value,
        job_type: e_type.value,
        salary_range: e_salary.value,
        deadline: e_deadline.value || null
      }
    });
    cancelEdit();
  } catch (err) { setMsg('msg3', err.message, false); }
}

function cancelEdit() {
  document.getElementById('btn-edit').style.display = 'none';
  showTab('jobs');
  loadMyJobs();
}

async function toggleJob(id, status) {
  try { await api('/jobs/' + id, { method: 'PUT', body: { status } }); loadMyJobs(); }
  catch (err) { alert(err.message); }
}

async function deleteJob(id) {
  if (!confirm('Delete this job and all its applications?')) return;
  try { await api('/jobs/' + id, { method: 'DELETE' }); loadMyJobs(); }
  catch (err) { alert(err.message); }
}

async function viewApplicants(jobId) {
  showTab('applicants');
  const box = document.getElementById('applicantList');
  try {
    const rows = await api('/applications/job/' + jobId);
    applicantRows = rows;
    box.innerHTML = rows.length ? rows.map((a) => `
      <div class="card">
        <h3>${esc(a.name)} <span class="muted">(${esc(a.email)})</span></h3>
        <p class="muted">${esc(a.phone || '')} · ${esc(a.location || '')}</p>
        <p><b>Skills:</b> ${esc(a.skills || '-')}</p>
        <p><b>Match:</b> ${a.match.percent === null ? 'No required skills set for this job'
          : `<span class="tag">${a.match.percent}%</span> Missing: ${esc(a.match.missing.join(', ') || 'none')}`}</p>
        <p><b>Education:</b> ${esc(a.education || '-')}</p>
        <p><b>Experience:</b> ${esc(a.experience || '-')}</p>
        <p><b>Cover letter:</b> ${esc(a.cover_letter || '-')}</p>
        <p style="margin:8px 0">Current status: <span class="status">${esc(a.status)}</span></p>
        <div class="row">
          <select id="st_${a.id}">
            ${['pending', 'shortlisted', 'accepted', 'rejected'].map((s) =>
              `<option value="${s}" ${s === a.status ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
          <input id="rm_${a.id}" placeholder="Remarks (optional)" value="${esc(a.remarks || '')}">
          <button onclick="setStatus(${a.id}, ${jobId})">Update</button>
          <button onclick="downloadResume(${a.id})">Resume</button>
          <button onclick="openSchedule(${a.id})">Schedule interview</button>
        </div>
      </div>`).join('') : '<div class="card">No applicants for this job yet.</div>';
  } catch (err) { box.innerHTML = `<div class="card">${esc(err.message)}</div>`; }
}

async function setStatus(appId, jobId) {
  try {
    await api(`/applications/${appId}/status`, {
      method: 'PUT',
      body: {
        status: document.getElementById('st_' + appId).value,
        remarks: document.getElementById('rm_' + appId).value
      }
    });
    viewApplicants(jobId);
  } catch (err) { alert(err.message); }
}

async function loadProfile() {
  try {
    const p = await api('/users/profile');
    p_name.value = p.name || '';
    p_company.value = p.company_name || '';
    p_phone.value = p.phone || '';
    p_location.value = p.location || '';
  } catch (err) { setMsg('msg2', err.message, false); }
}

async function saveProfile() {
  try {
    const data = await api('/users/profile', {
      method: 'PUT',
      body: { name: p_name.value, company_name: p_company.value, phone: p_phone.value, location: p_location.value }
    });
    setMsg('msg2', data.message, true);
  } catch (err) { setMsg('msg2', err.message, false); }
}

function openSchedule(appId, interview) {
  const a = applicantRows.find((x) => x.id === appId);
  document.getElementById('s_app').value = interview ? interview.application_id : appId;
  document.getElementById('s_app').dataset.interviewId = interview ? interview.id : '';
  document.getElementById('s_candidate').textContent =
    'Candidate: ' + (interview ? interview.candidate : a ? a.name : '');
  document.getElementById('s_when').value = interview ? interview.scheduled_at : '';
  document.getElementById('s_mode').value = interview ? interview.mode : 'Online';
  document.getElementById('s_venue').value = interview ? interview.venue || '' : '';
  document.getElementById('s_notes').value = interview ? interview.notes || '' : '';
  document.getElementById('msg4').className = 'msg';
  document.getElementById('btn-schedule').style.display = 'inline-block';
  showTab('schedule');
}

async function saveInterview() {
  const field = document.getElementById('s_app');
  const interviewId = field.dataset.interviewId;
  const body = {
    scheduled_at: document.getElementById('s_when').value,
    mode: document.getElementById('s_mode').value,
    venue: document.getElementById('s_venue').value,
    notes: document.getElementById('s_notes').value
  };
  try {
    if (interviewId) {
      await api('/interviews/' + interviewId, { method: 'PUT', body });
    } else {
      body.application_id = field.value;
      await api('/interviews', { method: 'POST', body });
    }
    closeSchedule();
    showTab('interviews');
    loadInterviews();
  } catch (err) { setMsg('msg4', err.message, false); }
}

function closeSchedule() {
  document.getElementById('btn-schedule').style.display = 'none';
  showTab('interviews');
  loadInterviews();
}

let interviewRows = [];

async function loadInterviews() {
  const box = document.getElementById('interviewList');
  try {
    interviewRows = await api('/interviews/employer');
    box.innerHTML = interviewRows.length ? interviewRows.map((i) => `
      <div class="card">
        <h3>${esc(i.candidate)} <span class="muted">for ${esc(i.title)}</span></h3>
        <p><b>When:</b> ${esc(formatWhen(i.scheduled_at))} · <b>Mode:</b> ${esc(i.mode)}</p>
        <p><b>Where / link:</b> ${esc(i.venue || '-')}</p>
        ${i.notes ? `<p class="muted">Notes: ${esc(i.notes)}</p>` : ''}
        <p style="margin:8px 0">Status: <span class="status">${esc(i.status)}</span></p>
        ${i.status === 'scheduled' ? `
          <button onclick="openSchedule(${i.application_id}, interviewRows.find((x) => x.id === ${i.id}))">Reschedule</button>
          <button onclick="setInterviewStatus(${i.id}, 'completed')">Mark completed</button>
          <button class="danger" onclick="setInterviewStatus(${i.id}, 'cancelled')">Cancel</button>` : ''}
      </div>`).join('') : '<div class="card">No interviews scheduled yet. Open an applicant and click "Schedule interview".</div>';
  } catch (err) { box.innerHTML = `<div class="card">${esc(err.message)}</div>`; }
}

async function setInterviewStatus(id, status) {
  if (status === 'cancelled' && !confirm('Cancel this interview? The candidate will be notified.')) return;
  try { await api('/interviews/' + id, { method: 'PUT', body: { status } }); loadInterviews(); }
  catch (err) { alert(err.message); }
}