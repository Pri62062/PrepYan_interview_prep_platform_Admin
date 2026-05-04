/* =============================================
   PrepYan Admin — shell.js
   Injects sidebar + topbar HTML into pages
   ============================================= */

function injectShell(activePage) {
  const nav = [
    { href: 'dashboard.html', icon: '⊞',  label: 'Dashboard' },
    { href: 'users.html',     icon: '👥', label: 'Users' },
    { href: 'questions.html', icon: '❓', label: 'Questions' },
    { href: 'attempts.html',  icon: '📊', label: 'Attempts' },
    { href: 'ai-logs.html',   icon: '🤖', label: 'AI Logs' },
  ];

  const navHTML = nav.map(item => `
    <a href="${item.href}" class="nav-item ${activePage === item.href ? 'active' : ''}">
      <span class="nav-icon">${item.icon}</span>
      ${item.label}
    </a>
  `).join('');

  const shellHTML = `
  <div id="sidebarOverlay" class="sidebar-overlay"></div>
  <aside class="sidebar" id="sidebar">
    <div class="sidebar-brand">
      <div class="logo-icon">🎯</div>
      <span class="logo-text">PrepYan</span>
      <span class="admin-badge">Admin</span>
    </div>
    <nav class="sidebar-nav">
      <div class="nav-section-label">Main</div>
      ${navHTML}
    </nav>
    <div class="sidebar-footer">
      <div class="sidebar-user">
        <div class="avatar" data-admin-initial>A</div>
        <div class="user-info">
          <div class="user-name" data-admin-name>Admin</div>
          <div class="user-role">Administrator</div>
        </div>
        <button class="logout-btn" data-logout title="Logout">⏻</button>
      </div>
    </div>
  </aside>
  `;

  document.getElementById('shellMount').innerHTML = shellHTML;
}
