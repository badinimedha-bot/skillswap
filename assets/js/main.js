/* Global State */
const state = {
  trending: [
    { name: 'Web Development', tag: 'web', popularity: 98 },
    { name: 'UI/UX Design', tag: 'design', popularity: 92 },
    { name: 'Data Analysis', tag: 'data', popularity: 90 },
    { name: 'Spoken English', tag: 'language', popularity: 88 },
    { name: 'Digital Marketing', tag: 'marketing', popularity: 86 }
  ]
};

/* Helpers */
function isLoggedIn(){
  try{ return localStorage.getItem('isLoggedIn') === 'true'; }catch{ return false; }
}

async function fetchTrending(){
  try{
    const res = await fetch('/api/skills/suggestions');
    if(!res.ok) throw new Error('bad status');
    const data = await res.json();
    if(Array.isArray(data) && data.length){
      state.trending = data.slice(0,8);
    }
  }catch(err){
    // fallback to local trending
  }
}

function renderTrending(){
  const ul = document.getElementById('trendingList');
  if(!ul) return;
  ul.innerHTML = '';
  state.trending.forEach(item => {
    const li = document.createElement('li');
    li.className = 'd-flex align-items-center justify-content-between py-2';
    li.innerHTML = `
      <span><i class="bi bi-lightning-charge text-warning me-2"></i>${item.name || item}</span>
      <span class="text-secondary small">${item.popularity ? item.popularity + '%': ''}</span>
    `;
    ul.appendChild(li);
  });
}

/* Skill Bot */
function botMessage(text, role='bot'){
  const wrap = document.getElementById('botMessages');
  const div = document.createElement('div');
  div.className = `bot-msg ${role}`;
  div.textContent = text;
  wrap.appendChild(div);
  wrap.scrollTop = wrap.scrollHeight;
}

function suggestSkillsFromQuery(q){
  const s = q.toLowerCase();
  if(s.includes('design')) return ['UI/UX Design','Product Design','Figma Basics'];
  if(s.includes('web') || s.includes('code') || s.includes('dev')) return ['HTML & CSS','JavaScript','React Basics'];
  if(s.includes('data')) return ['Excel for Data','Python Data Analysis','SQL Fundamentals'];
  if(s.includes('language') || s.includes('english')) return ['Spoken English','Public Speaking','Writing Basics'];
  return state.trending.slice(0,3).map(it => it.name || it);
}

async function initBot(){
  const toggle = document.getElementById('botToggle');
  const panel = document.getElementById('botPanel');
  const closeBtn = document.getElementById('botClose');
  const form = document.getElementById('botForm');
  const input = document.getElementById('botInput');

  function open(){ panel.hidden = false; toggle.setAttribute('aria-expanded','true'); }
  function close(){ panel.hidden = true; toggle.setAttribute('aria-expanded','false'); }

  toggle.addEventListener('click', () => panel.hidden ? open() : close());
  closeBtn.addEventListener('click', close);

  // Welcome message
  botMessage('Hi! Tell me what you want to learn or teach, and I\'ll suggest skills.');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if(!q) return;
    botMessage(q, 'user');

    // Try server suggestions first
    try{
      const res = await fetch(`/api/skills/suggestions?q=${encodeURIComponent(q)}`);
      if(res.ok){
        const data = await res.json();
        if(Array.isArray(data) && data.length){
          botMessage(`You might like: ${data.slice(0,3).join(', ')}`);
          input.value = '';
          return;
        }
      }
    }catch{}

    // fallback rule-based
    const picks = suggestSkillsFromQuery(q);
    botMessage(`You might like: ${picks.join(', ')}`);
    input.value = '';
  });
}

/* Match button */
function initFindMatch(){
  const btn = document.getElementById('findMatchBtn');
  if(!btn) return;
  btn.addEventListener('click', () => {
    if(isLoggedIn()){
      window.location.href = 'dashboard.html';
    } else {
      window.location.href = 'login.html';
    }
  });
}

/* Init */
(async function init(){
  document.getElementById('year').textContent = new Date().getFullYear();
  await fetchTrending();
  renderTrending();
  initFindMatch();
  initBot();
})();
