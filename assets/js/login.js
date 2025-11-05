(function(){
  const form = document.getElementById('loginForm');
  const btn = document.getElementById('loginBtn');
  const errorBox = document.getElementById('errorBox');
  const year = document.getElementById('year');
  if(year) year.textContent = new Date().getFullYear();

  function setLoading(isLoading){
    if(!btn) return;
    const spinner = btn.querySelector('.spinner-border');
    const text = btn.querySelector('.btn-text');
    if(isLoading){
      btn.setAttribute('disabled','disabled');
      spinner.classList.remove('d-none');
      text.textContent = 'Logging in...';
    } else {
      btn.removeAttribute('disabled');
      spinner.classList.add('d-none');
      text.textContent = 'Log in';
    }
  }

  function showError(msg){
    if(!errorBox) return;
    errorBox.textContent = msg;
    errorBox.classList.remove('d-none');
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const remember = document.getElementById('rememberMe')?.checked;

    if(!email || !password){
      showError('Enter email and password.');
      return;
    }

    setLoading(true);

    try{
      // First try real backend (optional)
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
        signal: controller.signal
      }).catch(() => null);
      clearTimeout(timeout);
      if(res && res.ok){
        let token = null;
        try { const body = await res.json(); token = body?.token || body?.accessToken || null; } catch {}
        // Storage target based on remember me
        const store = remember ? localStorage : sessionStorage;
        store.setItem('isLoggedIn','true');
        store.setItem('userEmail', email);
        if(token) store.setItem('authToken', token);
        window.location.href = 'dashboard.html';
        return;
      }

      // Static preview fallback: check local users
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const match = users.find(u => (u.email || '').toLowerCase() === email.toLowerCase() && u.password === password);
      if(!match){
        showError('Invalid email or password.');
        return;
      }
      const store = remember ? localStorage : sessionStorage;
      store.setItem('isLoggedIn','true');
      store.setItem('userEmail', email);
      store.setItem('authToken', 'demo-token');
      window.location.href = 'dashboard.html';
    }catch(err){
      showError('Login failed. Try again.');
    }finally{
      setLoading(false);
    }
  });
})();
