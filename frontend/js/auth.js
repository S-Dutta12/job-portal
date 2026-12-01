async function handleLogin(event) {
  event.preventDefault();
  const msg = document.getElementById('msg');
  try {
    const data = await api('/auth/login', {
      method: 'POST',
      body: {
        email: document.getElementById('email').value,
        password: document.getElementById('password').value
      }
    });
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    location.href = `/pages/${data.user.role}-dashboard.html`;
  } catch (err) {
    msg.className = 'msg error';
    msg.textContent = err.message;
  }
}

async function handleRegister(event) {
  event.preventDefault();
  const msg = document.getElementById('msg');
  const val = (id) => document.getElementById(id).value;
  try {
    await api('/auth/register', {
      method: 'POST',
      body: {
        name: val('name'),
        email: val('email'),
        password: val('password'),
        role: val('role'),
        phone: val('phone'),
        location: val('location_'),
        company_name: val('company_name')
      }
    });
    msg.className = 'msg ok';
    msg.textContent = 'Registration successful! Redirecting to login...';
    setTimeout(() => (location.href = '/login.html'), 1200);
  } catch (err) {
    msg.className = 'msg error';
    msg.textContent = err.message;
  }
}

function toggleCompany() {
  const role = document.getElementById('role').value;
  document.getElementById('companyBox').style.display = role === 'employer' ? 'block' : 'none';
}