(function(){
  const yearEl = document.getElementById('year');
  if(yearEl) yearEl.textContent = new Date().getFullYear();
  const me = sessionStorage.getItem('userEmail') || localStorage.getItem('userEmail');
  const loggedIn = (sessionStorage.getItem('isLoggedIn') === 'true') || (localStorage.getItem('isLoggedIn') === 'true');
  if(!loggedIn || !me){ window.location.href = 'login.html'; return; }

  const partner = new URLSearchParams(location.search).get('with');
  if(!partner){ document.getElementById('peer').textContent = 'Partner'; }
  else { document.getElementById('peer').textContent = partner; }

  // Partner info & online
  (function(){
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const u = users.find(x => (x.email||'').toLowerCase() === (partner||'').toLowerCase());
    const badge = document.createElement('span');
    const p = localStorage.getItem(`presence:${partner}`);
    const online = p && (Date.now() - Number(p) < 30000);
    badge.className = 'badge ' + (online ? 'text-bg-success' : 'text-bg-secondary');
    badge.textContent = online ? 'Online' : 'Offline';
    document.querySelector('h1').appendChild(badge);
    if(u){
      document.title = `Chat · ${u.name || partner} · SkillSwap`;
    }
  })();

  // Chat history storage key (two-way conversation normalized)
  const chatKey = (a,b) => {
    const [x,y] = [a.toLowerCase(), b.toLowerCase()].sort();
    return `chat:${x}|${y}`;
  };

  const messagesEl = document.getElementById('messages');
  const form = document.getElementById('chatForm');

  function renderHistory(){
    messagesEl.innerHTML = '';
    const list = JSON.parse(localStorage.getItem(chatKey(me, partner || 'unknown')) || '[]');
    list.forEach(m => add(m.from === me ? 'me' : 'them', m.text));
  }

  function add(role, text){
    const div = document.createElement('div');
    div.className = 'bot-msg ' + (role === 'me' ? 'user' : 'bot');
    div.textContent = text;
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  // Simulate real-time using storage event (works across tabs)
  window.addEventListener('storage', (e) => {
    if(e.key === chatKey(me, partner || 'unknown')){
      renderHistory();
    }
  });

  async function sendMessage(text){
    // Try real backend first
    try{
      const res = await fetch('/api/chats/history?partnerId=' + encodeURIComponent(partner || ''), { method: 'GET' }).catch(()=>null);
      // Not actually sending; real-time would use WebSocket/STOMP. This is a placeholder check.
    }catch{}

    // Fallback: save to localStorage
    const key = chatKey(me, partner || 'unknown');
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    // If this is the first outbound message from me in this thread, create a request for the partner
    const alreadyMessaged = list.some(m => m.from === me);
    if(!alreadyMessaged && partner){
      try{
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        const u = users.find(x => (x.email||'').toLowerCase() === (me||'').toLowerCase());
        const reqKey = `requests:${partner}`;
        const reqs = JSON.parse(localStorage.getItem(reqKey) || '[]');
        reqs.push({ from: me, fromName: (u && u.name) || me, topic: text, ts: Date.now() });
        localStorage.setItem(reqKey, JSON.stringify(reqs));
      }catch{}
    }
    list.push({ from: me, to: partner || 'unknown', text, ts: Date.now() });
    localStorage.setItem(key, JSON.stringify(list));
    renderHistory();
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('msg');
    const val = input.value.trim();
    if(!val) return;
    add('me', val);
    sendMessage(val);
    input.value = '';
  });

  renderHistory();
})();
