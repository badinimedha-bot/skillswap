(function(){
  const yearEl = document.getElementById('year');
  if(yearEl) yearEl.textContent = new Date().getFullYear();

  const u1 = { email: 'user1@example.com', name: 'User One', location: 'City A' };
  const u2 = { email: 'user2@example.com', name: 'User Two', location: 'City B' };

  // Ensure demo users exist
  const users = JSON.parse(localStorage.getItem('users') || '[]');
  function ensureUser(u){
    const idx = users.findIndex(x => (x.email||'').toLowerCase() === u.email.toLowerCase());
    if(idx === -1){ users.push({ email: u.email, name: u.name, location: u.location, bio: '', createdAt: new Date().toISOString() }); }
  }
  ensureUser(u1); ensureUser(u2);
  localStorage.setItem('users', JSON.stringify(users));

  // Default skills for demo if absent
  const dTeach1 = `teach:${u1.email}`; const dLearn1 = `learn:${u1.email}`;
  const dTeach2 = `teach:${u2.email}`; const dLearn2 = `learn:${u2.email}`;
  if(!localStorage.getItem(dTeach1)) localStorage.setItem(dTeach1, JSON.stringify(['JavaScript','Public Speaking']));
  if(!localStorage.getItem(dLearn1)) localStorage.setItem(dLearn1, JSON.stringify(['UI/UX Design','SQL Fundamentals']));
  if(!localStorage.getItem(dTeach2)) localStorage.setItem(dTeach2, JSON.stringify(['UI/UX Design','Data Analysis']));
  if(!localStorage.getItem(dLearn2)) localStorage.setItem(dLearn2, JSON.stringify(['JavaScript','Public Speaking']));

  // Presence heartbeats for both users (simulate both Online during demo)
  function beat(email){ try{ localStorage.setItem(`presence:${email}`, String(Date.now())); }catch{} }
  beat(u1.email); beat(u2.email);
  const hb = setInterval(() => { beat(u1.email); beat(u2.email); }, 15000);

  // Bind UI
  document.getElementById('u1Name').textContent = u1.name;
  document.getElementById('u1Email').textContent = u1.email;
  document.getElementById('u2Name').textContent = u2.name;
  document.getElementById('u2Email').textContent = u2.email;

  function setStatus(){
    const p1 = localStorage.getItem(`presence:${u1.email}`);
    const p2 = localStorage.getItem(`presence:${u2.email}`);
    const online1 = p1 && (Date.now() - Number(p1) < 30000);
    const online2 = p2 && (Date.now() - Number(p2) < 30000);
    const s1 = document.getElementById('u1Status');
    const s2 = document.getElementById('u2Status');
    s1.textContent = online1 ? 'Online' : 'Offline';
    s2.textContent = online2 ? 'Online' : 'Offline';
    s1.className = 'badge ' + (online1 ? 'text-bg-success' : 'text-bg-secondary');
    s2.className = 'badge ' + (online2 ? 'text-bg-success' : 'text-bg-secondary');
  }
  setStatus();

  const u1Teach = JSON.parse(localStorage.getItem(dTeach1) || '[]');
  const u1Learn = JSON.parse(localStorage.getItem(dLearn1) || '[]');
  const u2Teach = JSON.parse(localStorage.getItem(dTeach2) || '[]');
  const u2Learn = JSON.parse(localStorage.getItem(dLearn2) || '[]');
  document.getElementById('u1Teach').textContent = u1Teach.join(', ');
  document.getElementById('u1Learn').textContent = u1Learn.join(', ');
  document.getElementById('u2Teach').textContent = u2Teach.join(', ');
  document.getElementById('u2Learn').textContent = u2Learn.join(', ');

  // Chat rendering
  const u1Chat = document.getElementById('u1Chat');
  const u2Chat = document.getElementById('u2Chat');
  const chatKey = (a,b) => {
    const [x,y] = [a.toLowerCase(), b.toLowerCase()].sort();
    return `chat:${x}|${y}`;
  };
  function renderChat(){
    const list = JSON.parse(localStorage.getItem(chatKey(u1.email, u2.email)) || '[]');
    function draw(el, role, text){
      const b = document.createElement('div');
      b.className = `msg ${role}`;
      b.textContent = text;
      el.appendChild(b);
    }
    u1Chat.innerHTML = ''; u2Chat.innerHTML = '';
    list.forEach(m => {
      const r1 = (m.from.toLowerCase() === u1.email.toLowerCase()) ? 'me' : 'them';
      const r2 = (m.from.toLowerCase() === u2.email.toLowerCase()) ? 'me' : 'them';
      draw(u1Chat, r1, m.text);
      draw(u2Chat, r2, m.text);
    });
    u1Chat.scrollTop = u1Chat.scrollHeight;
    u2Chat.scrollTop = u2Chat.scrollHeight;
  }
  renderChat();

  function send(from, to, text){
    const key = chatKey(from, to);
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    list.push({ from, to, text, ts: Date.now() });
    localStorage.setItem(key, JSON.stringify(list));
    // Generate request for first-time message
    const already = list.some(m => m.from.toLowerCase() === from.toLowerCase());
    if(!already){
      const reqKey = `requests:${to}`;
      const reqs = JSON.parse(localStorage.getItem(reqKey) || '[]');
      reqs.push({ from, fromName: from, topic: text, ts: Date.now() });
      localStorage.setItem(reqKey, JSON.stringify(reqs));
    }
    renderChat();
  }

  document.getElementById('u1Form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('u1Input');
    const val = input.value.trim();
    if(!val) return;
    send(u1.email, u2.email, val);
    input.value='';
  });
  document.getElementById('u2Form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('u2Input');
    const val = input.value.trim();
    if(!val) return;
    send(u2.email, u1.email, val);
    input.value='';
  });

  // Listen cross-tab
  window.addEventListener('storage', (e) => {
    if(e.key && e.key.startsWith('chat:')) renderChat();
    if(e.key && e.key.startsWith('presence:')) setStatus();
    if(e.key && e.key.startsWith('events:')) { renderEvents(u1.email, 'u1Events'); renderEvents(u2.email, 'u2Events'); }
  });

  // Schedule preview
  function eventsKey(email){ return `events:${email}`; }
  function renderEvents(email, ulId){
    const ul = document.getElementById(ulId);
    const list = JSON.parse(localStorage.getItem(eventsKey(email)) || '[]');
    ul.innerHTML = '';
    list.slice(-5).forEach(ev => {
      const li = document.createElement('li');
      li.textContent = `${ev.date} ${ev.time} · ${ev.skill || ev.note || 'Skill'} with ${ev.peer}`;
      ul.appendChild(li);
    });
  }
  renderEvents(u1.email, 'u1Events');
  renderEvents(u2.email, 'u2Events');

  function addEvent(who, peer, date, time, skill){
    const k1 = eventsKey(who); const k2 = eventsKey(peer);
    const e1 = JSON.parse(localStorage.getItem(k1) || '[]');
    const e2 = JSON.parse(localStorage.getItem(k2) || '[]');
    const ev = { peer, date, time, skill, createdAt: Date.now() };
    e1.push(ev);
    e2.push({ peer: who, date, time, skill, createdAt: Date.now() });
    localStorage.setItem(k1, JSON.stringify(e1));
    localStorage.setItem(k2, JSON.stringify(e2));
    renderEvents(who, who === u1.email ? 'u1Events' : 'u2Events');
    renderEvents(peer, peer === u1.email ? 'u1Events' : 'u2Events');
  }

  document.getElementById('u1Cal').addEventListener('submit', (e) => {
    e.preventDefault();
    const date = document.getElementById('u1Date').value;
    const time = document.getElementById('u1Time').value;
    const skill = document.getElementById('u1Skill').value.trim();
    if(!date || !time || !skill) return;
    addEvent(u1.email, u2.email, date, time, skill);
    e.target.reset();
  });
  document.getElementById('u2Cal').addEventListener('submit', (e) => {
    e.preventDefault();
    const date = document.getElementById('u2Date').value;
    const time = document.getElementById('u2Time').value;
    const skill = document.getElementById('u2Skill').value.trim();
    if(!date || !time || !skill) return;
    addEvent(u2.email, u1.email, date, time, skill);
    e.target.reset();
  });

  // Reset demo
  document.getElementById('resetDemo').addEventListener('click', () => {
    [u1.email, u2.email].forEach(em => {
      localStorage.removeItem(`presence:${em}`);
      localStorage.removeItem(`teach:${em}`);
      localStorage.removeItem(`learn:${em}`);
      localStorage.removeItem(`events:${em}`);
      localStorage.removeItem(`requests:${em}`);
    });
    localStorage.removeItem(`chat:${u1.email.toLowerCase()}|${u2.email.toLowerCase()}`);
    localStorage.removeItem(`chat:${u2.email.toLowerCase()}|${u1.email.toLowerCase()}`);
    alert('Demo data cleared. Reloading...');
    location.reload();
  });
})();
