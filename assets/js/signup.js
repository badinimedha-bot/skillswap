(function(){
  const form = document.getElementById('signupForm');
  const btn = document.getElementById('signupBtn');
  const errorBox = document.getElementById('errorBox');
  const successBox = document.getElementById('successBox');
  const year = document.getElementById('year');
  if(year) year.textContent = new Date().getFullYear();

  function setLoading(isLoading){
    if(!btn) return;
    const spinner = btn.querySelector('.spinner-border');
    const text = btn.querySelector('.btn-text');
    if(isLoading){
      btn.setAttribute('disabled','disabled');
      spinner.classList.remove('d-none');
      text.textContent = 'Creating...';
    } else {
      btn.removeAttribute('disabled');
      spinner.classList.add('d-none');
      text.textContent = 'Create account';
    }
  }

  function showError(msg){
    errorBox.textContent = msg;
    errorBox.classList.remove('d-none');
    successBox.classList.add('d-none');
  }
  function showSuccess(msg){
    successBox.textContent = msg;
    successBox.classList.remove('d-none');
    errorBox.classList.add('d-none');
  }

  function validate(){
    let ok = true;
    ['name','email','password','location'].forEach(id => {
      const el = document.getElementById(id);
      if(!el.checkValidity()){
        el.classList.add('is-invalid');
        ok = false;
      } else {
        el.classList.remove('is-invalid');
      }
    });
    return ok;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if(!validate()){
      showError('Please fix the highlighted fields.');
      return;
    }

    const payload = {
      name: document.getElementById('name').value.trim(),
      email: document.getElementById('email').value.trim(),
      password: document.getElementById('password').value,
      location: document.getElementById('location').value.trim()
    };

    setLoading(true);
    try{
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const exists = users.some(u => (u.email || '').toLowerCase() === payload.email.toLowerCase());
      if(exists){
        showError('Email already exists. Try logging in.');
        return;
      }
      users.push({
        name: payload.name,
        email: payload.email,
        password: payload.password,
        location: payload.location,
        createdAt: new Date().toISOString()
      });
      localStorage.setItem('users', JSON.stringify(users));
      showSuccess('Account created! Redirecting to login...');
      setTimeout(() => { window.location.href = 'login.html'; }, 800);
    }catch(err){
      showError('Could not save locally. Please try again.');
    }finally{
      setLoading(false);
    }
  });
})();
