(function(){
  // Year
  const yearEl = document.getElementById('year');
  if(yearEl) yearEl.textContent = new Date().getFullYear();

  // Auth guard
  const email = sessionStorage.getItem('userEmail') || localStorage.getItem('userEmail') || 'User';
  const loggedIn = (sessionStorage.getItem('isLoggedIn') === 'true') || (localStorage.getItem('isLoggedIn') === 'true');
  if(!loggedIn){ window.location.href = 'login.html'; return; }

  // Navbar email label (if present)
  const label = document.getElementById('userEmailLabel');
  if(label) label.textContent = email;

  // Presence
  const presenceKey = `presence:${email}`;
  function beat(){ try{ localStorage.setItem(presenceKey, String(Date.now())); }catch{} }
  beat();
  const beatTimer = setInterval(beat, 15000);
  document.addEventListener('visibilitychange', () => { if(!document.hidden) beat(); });
  const selfStatus = document.getElementById('selfStatus');
  if(selfStatus){ selfStatus.textContent = 'Online'; selfStatus.className = 'badge text-bg-success'; }

  // Requests badge
  function updateRequestsBadge(){
    const badge = document.getElementById('requestsBadge');
    if(!badge) return;
    const reqs = JSON.parse(localStorage.getItem(`requests:${email}`) || '[]');
    const n = reqs.length;
    if(n > 0){ badge.textContent = String(n); badge.hidden = false; } else { badge.hidden = true; }
  }
  updateRequestsBadge();
  window.addEventListener('storage', (e) => { if(e.key === `requests:${email}`) updateRequestsBadge(); });

  // Logout
  const logoutBtn = document.getElementById('logoutBtn');
  logoutBtn?.addEventListener('click', () => {
    localStorage.removeItem('isLoggedIn');
    sessionStorage.removeItem('isLoggedIn');
    localStorage.removeItem('userEmail');
    sessionStorage.removeItem('userEmail');
    localStorage.removeItem('authToken');
    sessionStorage.removeItem('authToken');
    localStorage.removeItem(presenceKey);
    clearInterval(beatTimer);
    window.location.href = 'index.html';
  });
})();
