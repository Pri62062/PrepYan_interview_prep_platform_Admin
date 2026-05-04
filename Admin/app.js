/* ═══════════════════════════════════════════════════════════════
   PrepYan Admin — app.js
   Shared API layer, auth helpers, UI utilities
   NO JWT — backend returns user object directly on login
═══════════════════════════════════════════════════════════════ */
'use strict';

const BASE_URL = "https://interview-prep-7s2n.onrender.com/api";

/* ── AUTH ── */
const Auth = {
  KEY: 'admin_user',
  getUser()    { try { return JSON.parse(localStorage.getItem(this.KEY)); } catch { return null; } },
  isLoggedIn() { return !!localStorage.getItem(this.KEY); },
  set(user)    { localStorage.setItem(this.KEY, JSON.stringify(user)); },
  clear()      { localStorage.removeItem(this.KEY); },
  requireAuth(){ if (!this.isLoggedIn()) { window.location.href = 'index.html'; return false; } return true; },
  populateUI() {
    const user = this.getUser(); if (!user) return;
    const name = user.name || 'Admin';
    const initials = name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
    document.querySelectorAll('[data-admin-name]').forEach(el => el.textContent = name);
    document.querySelectorAll('[data-admin-av]').forEach(el => el.textContent = initials);
    document.querySelectorAll('[data-admin-role]').forEach(el => el.textContent = user.role || 'ADMIN');
  }
};

/* ── HTTP CLIENT — no JWT, handles 204, parses errors properly ── */
const http = {
  async _req(method, path, body = null) {
    const opts = { method, headers: { 'Content-Type': 'application/json' } };
    if (body !== null) opts.body = JSON.stringify(body);
    let res;
    try { res = await fetch(`${BASE_URL}${path}`, opts); }
    catch { throw new Error('Cannot reach server. Is Spring Boot running on port 8080?'); }
    if (res.status === 204) return null;
    const text = await res.text();
    if (!res.ok) {
      let msg = `HTTP ${res.status}`;
      try { const j = JSON.parse(text); msg = j.message || j.error || text || msg; } catch { msg = text || msg; }
      throw new Error(msg);
    }
    if (!text || !text.trim()) return null;
    try { return JSON.parse(text); } catch { return text; }
  },
  get   (path)       { return this._req('GET',    path); },
  post  (path, data) { return this._req('POST',   path, data); },
  put   (path, data) { return this._req('PUT',    path, data); },
  delete(path)       { return this._req('DELETE', path); },
};

/* ── TOAST ── */
const Toast = {
  _w: null,
  _init() {
    if (this._w) return;
    this._w = document.createElement('div');
    this._w.className = 'toast-wrap';
    document.body.appendChild(this._w);
  },
  show(msg, type = 'info', dur = 3200) {
    this._init();
    const icons = { success:'bi-check-circle-fill', error:'bi-x-circle-fill', warning:'bi-exclamation-triangle-fill', info:'bi-info-circle-fill' };
    const t = document.createElement('div');
    t.className = `toast toast-${type}`;
    t.innerHTML = `<i class="bi ${icons[type]}"></i><span>${esc(msg)}</span>`;
    this._w.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 260); }, dur);
  },
  success(m){ this.show(m,'success'); },
  error(m)  { this.show(m,'error'); },
  warning(m){ this.show(m,'warning'); },
  info(m)   { this.show(m,'info'); },
};

/* ── MODAL ── */
const Modal = {
  open(id)  { document.getElementById(id)?.classList.add('show'); },
  close(id) { document.getElementById(id)?.classList.remove('show'); },
  closeAll(){ document.querySelectorAll('.modal-backdrop.show').forEach(m=>m.classList.remove('show')); }
};
document.addEventListener('click', e => { if(e.target.classList.contains('modal-backdrop')) Modal.closeAll(); });
document.addEventListener('keydown', e => { if(e.key==='Escape') Modal.closeAll(); });

/* ── SHELL SETUP — call on every protected page ── */
function setupShell() {
  if (!Auth.requireAuth()) return;
  Auth.populateUI();
  const page = window.location.pathname.split('/').pop() || 'dashboard.html';
  document.querySelectorAll('.nav-item[href]').forEach(a => {
    a.classList.toggle('active', a.getAttribute('href') === page);
  });
  document.querySelectorAll('[data-logout]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (confirm('Sign out of Admin Panel?')) { Auth.clear(); window.location.href = 'index.html'; }
    });
  });
  const menuBtn = document.getElementById('menuBtn');
  const sidebar = document.querySelector('.sidebar');
  if (menuBtn && sidebar) {
    menuBtn.addEventListener('click', () => sidebar.classList.toggle('open'));
    document.addEventListener('click', e => {
      if (sidebar.classList.contains('open') && !sidebar.contains(e.target) && e.target!==menuBtn)
        sidebar.classList.remove('open');
    });
  }
  Toast._init();
}

/* ── PAGINATION ── */
function renderPagination(containerId, curPage, totalItems, perPage, callbackName) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const totalPages = Math.ceil(totalItems / perPage);
  if (totalPages <= 1) { container.innerHTML = ''; return; }
  const start = (curPage-1)*perPage+1, end = Math.min(curPage*perPage, totalItems);
  let btns = `<button class="pg-btn" onclick="${callbackName}(${curPage-1})" ${curPage===1?'disabled':''}>‹</button>`;
  for (let i=1; i<=totalPages; i++) {
    if (i===1||i===totalPages||Math.abs(i-curPage)<=1)
      btns += `<button class="pg-btn ${i===curPage?'active':''}" onclick="${callbackName}(${i})">${i}</button>`;
    else if (Math.abs(i-curPage)===2)
      btns += `<span style="padding:0 4px;color:var(--ink3)">…</span>`;
  }
  btns += `<button class="pg-btn" onclick="${callbackName}(${curPage+1})" ${curPage===totalPages?'disabled':''}>›</button>`;
  container.innerHTML = `<div class="pagination-row"><span class="pg-info">Showing ${start}–${end} of ${totalItems}</span><div class="pg-btns">${btns}</div></div>`;
}

/* ── TABLE HELPERS ── */
function tableLoading(tbodyId, cols) {
  const el = document.getElementById(tbodyId); if(!el) return;
  el.innerHTML = `<tr><td colspan="${cols}" style="padding:40px;text-align:center"><div style="display:inline-flex;align-items:center;gap:10px;color:var(--ink3)"><div class="spinner"></div><span>Loading…</span></div></td></tr>`;
}
function tableEmpty(tbodyId, cols, msg='No data found') {
  const el = document.getElementById(tbodyId); if(!el) return;
  el.innerHTML = `<tr><td colspan="${cols}"><div class="empty-state"><div class="empty-icon"><i class="bi bi-inbox" style="font-size:28px;color:var(--ink3)"></i></div><h3>Nothing here</h3><p>${esc(msg)}</p></div></td></tr>`;
}

/* ── BADGE HELPERS — same colors as user section ── */
function roleBadge(role) {
  const cls = (role||'').toUpperCase()==='ADMIN' ? 't-admin' : 't-user';
  return `<span class="tag ${cls}">${role||'USER'}</span>`;
}
function diffBadge(diff) {
  if (!diff) return '<span class="tag t-general">—</span>';
  const d = diff.toLowerCase();
  const cls = d==='easy'?'t-easy':d==='medium'?'t-medium':d==='hard'?'t-hard':'t-general';
  return `<span class="tag ${cls}">${diff}</span>`;
}
function topicBadge(topic) {
  if (!topic) return '<span class="tag t-general">—</span>';
  const map = {'java':'t-java','sql':'t-sql','dsa':'t-dsa','system design':'t-sys','system-design':'t-sys'};
  const cls = map[topic.toLowerCase()] || 't-general';
  return `<span class="tag ${cls}">${topic}</span>`;
}
function verdictBadge(isCorrect) {
  return isCorrect
    ? `<span class="tag t-correct"><i class="bi bi-check-circle-fill"></i> Correct</span>`
    : `<span class="tag t-incorrect"><i class="bi bi-x-circle-fill"></i> Incorrect</span>`;
}

/* ── FORMAT HELPERS ── */
const fmt = {
  date(s)     { if(!s) return '—'; try{return new Date(s).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});}catch{return s;} },
  datetime(s) { if(!s) return '—'; try{return new Date(s).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});}catch{return s;} },
  num(n)      { return (n??0).toLocaleString(); },
};

/* ── XSS ESCAPE ── */
function esc(str) {
  if (!str && str!==0) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

/* ── AVATAR ── */
function avatarCircle(name, size=32) {
  const i = (name||'?').split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
  return `<div style="width:${size}px;height:${size}px;border-radius:${Math.round(size/3)}px;background:var(--aclt);color:var(--accent);font-size:${Math.round(size/3)}px;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0">${i}</div>`;
}