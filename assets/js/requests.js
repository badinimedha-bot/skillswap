(function(){
  document.getElementById('year').textContent = new Date().getFullYear();
  const me = localStorage.getItem('userEmail') || sessionStorage.getItem('userEmail');
  if(!me){ window.location.href = 'login.html'; return; }

  const listEl = document.getElementById('reqList');
  function getRequests(){ return JSON.parse(localStorage.getItem(`requests:${me}`) || '[]'); }
  function saveRequests(reqs){ localStorage.setItem(`requests:${me}`, JSON.stringify(reqs)); }

  function render(){
    const reqs = getRequests();
    listEl.innerHTML = '';
    if(!reqs.length){
      listEl.innerHTML = '<div class="alert alert-info">No new requests.</div>';
      return;
    }
    reqs.forEach((r, idx) => {
      const card = document.createElement('div');
      card.className = 'card shadow-sm border-0';
      card.innerHTML = `
        <div class="card-body d-flex justify-content-between align-items-center">
          <div>
            <div class="fw-semibold">${r.fromName || r.from}</div>
            <div class="text-secondary small">${r.from}</div>
            <div class="small mt-1">Wants to chat about: ${r.topic || 'SkillSwap'}</div>
          </div>
          <div class="d-flex gap-2">
            <a class="btn btn-primary btn-sm" href="chat.html?with=${encodeURIComponent(r.from)}">Accept</a>
            <button class="btn btn-outline-danger btn-sm" data-idx="${idx}">Decline</button>
          </div>
        </div>`;
      listEl.appendChild(card);
    });
  }

  listEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if(!btn) return;
    const idx = +btn.getAttribute('data-idx');
    const reqs = getRequests();
    reqs.splice(idx,1);
    saveRequests(reqs);
    render();
  });

  // React to cross-tab updates
  window.addEventListener('storage', (e) => {
    if(e.key === `requests:${me}`) render();
  });

  render();
})();
