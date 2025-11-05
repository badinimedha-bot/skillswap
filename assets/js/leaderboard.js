(function(){
  document.getElementById('year').textContent = new Date().getFullYear();
  const tbody = document.getElementById('lbBody');

  function medal(i){ return i===0?'🥇':i===1?'🥈':i===2?'🥉':''; }

  async function load(){
    // Try backend first
    try{
      const res = await fetch('/api/leaderboard');
      if(res.ok){
        const data = await res.json();
        if(Array.isArray(data) && data.length){ return render(data); }
      }
    }catch{}

    // Fallback: compute from local mock SkillCoins
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const rows = users.map(u => {
      const coins = parseInt(localStorage.getItem(`coins:${u.email}`) || '120', 10);
      const verified = (JSON.parse(localStorage.getItem(`certs:${u.email}`) || '[]').length > 0);
      return { name: u.name || u.email, email: u.email, coins, verified };
    }).sort((a,b) => b.coins - a.coins).slice(0, 20);
    render(rows);
  }

  function render(rows){
    tbody.innerHTML = '';
    rows.forEach((r, i) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${medal(i)} ${i+1}</td>
        <td>${r.name || r.email}</td>
        <td>${r.coins}</td>
        <td>${r.verified ? '<span class="badge text-bg-success">Verified</span>' : ''}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  load();
})();
