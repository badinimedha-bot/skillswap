(function(){
  const yearEl = document.getElementById('year');
  if(yearEl) yearEl.textContent = new Date().getFullYear();

  const loggedIn = (localStorage.getItem('isLoggedIn') === 'true') || (sessionStorage.getItem('isLoggedIn') === 'true');
  const meEmail = localStorage.getItem('userEmail') || sessionStorage.getItem('userEmail');
  if(!loggedIn || !meEmail){ window.location.href = 'login.html'; return; }

  const users = JSON.parse(localStorage.getItem('users') || '[]');
  const me = users.find(u => (u.email||'').toLowerCase() === meEmail.toLowerCase());
  const myTeach = JSON.parse(localStorage.getItem(`teach:${meEmail}`) || '[]');
  const myLearn = JSON.parse(localStorage.getItem(`learn:${meEmail}`) || '[]');

  const matchesRow = document.getElementById('matchesRow');
  const findBtn = document.getElementById('findBtn');

  function intersect(a, b){
    const setB = new Set((b||[]).map(s => (s||'').toLowerCase()));
    return (a||[]).filter(x => setB.has((x||'').toLowerCase()));
  }

  function scoreMatch(other){
    const oTeach = JSON.parse(localStorage.getItem(`teach:${other.email}`) || '[]');
    const oLearn = JSON.parse(localStorage.getItem(`learn:${other.email}`) || '[]');
    const aNeeds_bCan = intersect(myLearn, oTeach);
    const bNeeds_aCan = intersect(oLearn, myTeach);
    let score = aNeeds_bCan.length * 2 + bNeeds_aCan.length * 2;
    if(other.location && me?.location && other.location.trim().toLowerCase() === me.location.trim().toLowerCase()) score += 1; // proximity bonus
    // presence bonus
    const p = localStorage.getItem(`presence:${other.email}`);
    const online = p && (Date.now() - Number(p) < 30000);
    if(online) score += 1;
    return {score, aNeeds_bCan, bNeeds_aCan, oTeach, oLearn, online};
  }

  function pairKey(a,b){ const [x,y] = [a.toLowerCase(), b.toLowerCase()].sort(); return `pair:${x}|${y}:accept`; }
  function getAcceptState(otherEmail){
    const key = pairKey(meEmail, otherEmail);
    let rec = {};
    try{ rec = JSON.parse(localStorage.getItem(key) || '{}'); }catch{}
    const meL = meEmail.toLowerCase(); const otL = (otherEmail||'').toLowerCase();
    return { me: !!rec[meL], them: !!rec[otL] };
  }
  function setAccept(otherEmail, accepted){
    const key = pairKey(meEmail, otherEmail);
    let rec = {};
    try{ rec = JSON.parse(localStorage.getItem(key) || '{}'); }catch{}
    const meL = meEmail.toLowerCase();
    if(accepted){ rec[meL] = true; } else { delete rec[meL]; }
    localStorage.setItem(key, JSON.stringify(rec));
    // notify other tabs
    localStorage.setItem(key+':ts', String(Date.now()));
  }

  function chatKey(a,b){ const [x,y] = [a.toLowerCase(), b.toLowerCase()].sort(); return `chat:${x}|${y}`; }

  function renderMatches(candidates){
    matchesRow.innerHTML = '';
    if(!candidates.length){
      matchesRow.innerHTML = '<div class="col-12"><div class="alert alert-info">No strong matches yet. Try adding more teach/learn skills in your Profile.</div></div>';
      return;
    }
    candidates.forEach(({other, info}) => {
      const col = document.createElement('div');
      col.className = 'col-12 col-md-6 col-lg-4';
      const avatar = other.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(other.email)}`;
      const statusBadge = info.online ? '<span class="badge text-bg-success ms-2">Online</span>' : '<span class="badge text-bg-secondary ms-2">Offline</span>';
      const teachBadges = (info.aNeeds_bCan.length ? info.aNeeds_bCan : info.oTeach.slice(0,3)).map(s => `<span class="badge text-bg-light me-1 mb-1">${s}</span>`).join(' ');
      const learnBadges = (info.bNeeds_aCan.length ? info.bNeeds_aCan : info.oLearn.slice(0,3)).map(s => `<span class="badge text-bg-secondary me-1 mb-1">${s}</span>`).join(' ');
      const acc = getAcceptState(other.email);
      const bothAccepted = acc.me && acc.them;
      const waiting = acc.me && !acc.them;
      col.innerHTML = `
        <div class="card shadow-sm border-0 h-100">
          <div class="card-body d-flex gap-3">
            <img src="${avatar}" alt="avatar" width="56" height="56" class="rounded-circle border">
            <div class="flex-grow-1">
              <div class="d-flex justify-content-between align-items-center">
                <h6 class="mb-0">${other.name || 'User'} ${statusBadge}</h6>
                <span class="badge text-bg-warning">Score ${info.score}</span>
              </div>
              <div class="text-secondary small">${other.location || ''}</div>
              <div class="mt-2 small"><span class="fw-semibold">They can teach:</span> ${teachBadges || '—'}</div>
              <div class="mt-1 small"><span class="fw-semibold">They want to learn:</span> ${learnBadges || '—'}</div>
              <div class="mt-3 d-flex flex-wrap gap-2 align-items-center">
                <button class="btn btn-outline-primary btn-sm" data-action="profile" data-email="${other.email}"><i class="bi bi-person"></i> View Profile</button>
                ${!bothAccepted ? `
                  ${waiting ? '<span class=\"text-warning small\">Waiting for acceptance…</span>' : ''}
                  <button class="btn btn-success btn-sm" data-action="accept" data-email="${other.email}"><i class="bi bi-hand-thumbs-up"></i> Accept</button>
                  <button class="btn btn-outline-danger btn-sm" data-action="decline" data-email="${other.email}"><i class="bi bi-x-lg"></i> Decline</button>
                ` : `
                  <a class="btn btn-secondary btn-sm" href="chat.html?with=${encodeURIComponent(other.email)}"><i class="bi bi-chat-dots"></i> Chat</a>
                  <a class="btn btn-success btn-sm" href="calendar.html?with=${encodeURIComponent(other.email)}"><i class="bi bi-calendar-event"></i> Schedule</a>
                `}
              </div>
            </div>
          </div>
        </div>`;
      matchesRow.appendChild(col);
    });
  }

  async function fetchFromBackend(){
    try{
      const res = await fetch(`/api/match/find?userId=${encodeURIComponent(meEmail)}`);
      if(res.ok){
        const data = await res.json();
        if(Array.isArray(data)){
          // Expect array of user-like objects {email,name,location,avatar,teach,learn,score}
          const candidates = data
            .filter(u => (u.email||'').toLowerCase() !== meEmail.toLowerCase())
            .map(u => ({ other: u, info: { score: u.score || 0, aNeeds_bCan: u.aNeeds_bCan || [], bNeeds_aCan: u.bNeeds_aCan || [], oTeach: u.teach||[], oLearn: u.learn||[] } }));
          if(candidates.length){ renderMatches(candidates); return true; }
        }
      }
    }catch{}
    return false;
  }

  function localMatch({onlineOnly=false}={}){
    const others = users.filter(u => (u.email||'').toLowerCase() !== meEmail.toLowerCase());
    let scored = others.map(o => ({ other: o, info: scoreMatch(o) }))
                      .filter(x => x.info.score > 0);
    if(onlineOnly){ scored = scored.filter(x => x.info.online); }
    scored = scored.sort((a,b) => (b.info.online - a.info.online) || (b.info.score - a.info.score)).slice(0,12);
    renderMatches(scored);
  }

  findBtn.addEventListener('click', async () => {
    // Try backend first, fallback to local
    const ok = await fetchFromBackend();
    if(!ok) localMatch({onlineOnly:false});
  });

  // Auto-run on load: show ONLINE first
  (async () => {
    const ok = await fetchFromBackend();
    if(!ok) localMatch({onlineOnly:true});
  })();

  // Refresh every 20s to update online statuses
  setInterval(() => {
    localMatch({onlineOnly:true});
  }, 20000);

  // Profile modal
  const modalEl = document.getElementById('profileModal');
  const profileModal = new bootstrap.Modal(modalEl);
  matchesRow.addEventListener('click', (e) => {
    const actionBtn = e.target.closest('[data-action]');
    if(!actionBtn) return;
    const email = actionBtn.getAttribute('data-email');
    const action = actionBtn.getAttribute('data-action');
    if(action === 'profile'){
      const u = users.find(x => (x.email||'').toLowerCase() === (email||'').toLowerCase());
      if(!u) return;
      const p = localStorage.getItem(`presence:${u.email}`);
      const online = p && (Date.now() - Number(p) < 30000);
      document.getElementById('pmName').innerHTML = `${u.name || 'User'} ${online ? '<span class="badge text-bg-success ms-2">Online</span>' : '<span class=\"badge text-bg-secondary ms-2\">Offline</span>'}`;
      document.getElementById('pmEmail').textContent = u.email || '';
      document.getElementById('pmLocation').textContent = u.location || '—';
      document.getElementById('pmBio').textContent = u.bio || '';
      document.getElementById('pmAvatar').src = u.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(u.email||'user')}`;
      const oTeach = JSON.parse(localStorage.getItem(`teach:${u.email}`) || '[]');
      const oLearn = JSON.parse(localStorage.getItem(`learn:${u.email}`) || '[]');
      const teachUl = document.getElementById('pmTeach');
      const learnUl = document.getElementById('pmLearn');
      teachUl.innerHTML = '';
      learnUl.innerHTML = '';
      oTeach.forEach(s => { const li = document.createElement('li'); li.textContent = s; teachUl.appendChild(li); });
      oLearn.forEach(s => { const li = document.createElement('li'); li.textContent = s; learnUl.appendChild(li); });
      document.getElementById('pmChat').href = `chat.html?with=${encodeURIComponent(u.email)}`;
      document.getElementById('pmSchedule').href = `calendar.html?with=${encodeURIComponent(u.email)}`;
      profileModal.show();
      return;
    }
    if(action === 'accept'){
      setAccept(email, true);
      // Clear previous chat history so chat starts fresh after acceptance
      try{ localStorage.removeItem(chatKey(meEmail, email)); }catch{}
      // re-run match render to reflect both-accepted state
      localMatch({onlineOnly:false});
      return;
    }
    if(action === 'decline'){
      // clear my accept and hide this candidate from the list for now
      setAccept(email, false);
      localMatch({onlineOnly:false});
      return;
    }
  });

  // React to acceptance changes from the other user (across tabs)
  window.addEventListener('storage', (e) => {
    if(!e.key) return;
    if(e.key.startsWith('pair:') && e.key.endsWith(':ts')){
      localMatch({onlineOnly:false});
    }
  });
})();
