let currentPage = 1;

async function loadJobs(page = 1) {
  currentPage = page;
  const params = new URLSearchParams({ page, limit: 5 });
  if (keyword.value) params.set('keyword', keyword.value);
  if (location_.value) params.set('location', location_.value);
  if (job_type.value) params.set('job_type', job_type.value);

  const list = document.getElementById('jobList');
  try {
    const data = await api('/jobs?' + params);
    if (data.jobs.length === 0) {
      list.innerHTML = '<div class="card">No matching jobs found</div>';
      document.getElementById('pager').innerHTML = '';
      return;
    }
    list.innerHTML = data.jobs.map((j) => `
      <div class="card">
        <h3>${esc(j.title)}</h3>
        <p class="muted">${esc(j.company_name || 'Company')} · ${esc(j.location || 'Anywhere')}</p>
        <p style="margin:8px 0">${esc((j.description || '').slice(0, 140))}...</p>
        <span class="tag">${esc(j.job_type || 'Not specified')}</span>
        <span class="tag">${esc(j.salary_range || 'Salary not listed')}</span>
        <p style="margin-top:10px"><a class="btn" href="/job-details.html?id=${j.id}">View details</a></p>
      </div>`).join('');

    const pages = Math.ceil(data.total / data.limit);
    document.getElementById('pager').innerHTML =
      (page > 1 ? `<button onclick="loadJobs(${page - 1})">Previous</button> ` : '') +
      `<span class="muted">Page ${page} of ${pages}</span> ` +
      (page < pages ? `<button onclick="loadJobs(${page + 1})">Next</button>` : '');
  } catch (err) {
    list.innerHTML = `<div class="card">${esc(err.message)}</div>`;
  }
}