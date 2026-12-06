/**
 * UniResto — Utilitaires UI, Notifications Toast v2 & Helpers
 */

const UI = {
  /**
   * Affiche un toast notification avec barre de progression
   * @param {string} message
   * @param {'success'|'error'|'info'|'warning'} type
   * @param {number} duration ms
   */
  toast: (message, type = 'success', duration = 4000) => {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const icons = { success: '✓', error: '✕', info: 'ℹ', warning: '⚠' };
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.style.setProperty('--toast-duration', `${duration}ms`);
    toast.innerHTML = `
      <span class="toast-icon">${icons[type] || 'ℹ'}</span>
      <span class="toast-msg">${message}</span>
      <div class="toast-progress"></div>
    `;

    // Click to dismiss early
    toast.addEventListener('click', () => UI._removeToast(toast));

    container.appendChild(toast);

    // Auto-remove
    setTimeout(() => UI._removeToast(toast), duration);
  },

  _removeToast: (toast) => {
    if (toast.classList.contains('removing')) return;
    toast.classList.add('removing');
    setTimeout(() => toast.remove(), 300);
  },

  formatDate: (dateStr) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('fr-FR', { year: 'numeric', month: 'short', day: 'numeric' });
    } catch { return dateStr; }
  },

  formatDateTime: (dateStr) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch { return dateStr; }
  },

  // Obtient la date du lundi de la semaine courante au format YYYY-MM-DD
  getCurrentMonday: () => {
    const d = new Date();
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(d.setDate(diff));
    return monday.toISOString().split('T')[0];
  },

  /**
   * Génère des cartes squelettes pour le chargement
   * @param {number} count
   * @returns {string} HTML
   */
  skeletonCards: (count = 4) => {
    return Array.from({ length: count }, () => `
      <div class="skeleton-card">
        <div class="skeleton skel-emoji"></div>
        <div class="skeleton skel-line w-50"></div>
        <div class="skeleton skel-line w-90"></div>
        <div class="skeleton skel-line w-70"></div>
        <div style="display:flex;justify-content:space-between;margin-top:12px;padding-top:12px;border-top:1px solid var(--border);">
          <div class="skeleton skel-line w-50" style="height:16px;width:30%;"></div>
          <div class="skeleton skel-btn" style="width:80px;"></div>
        </div>
      </div>
    `).join('');
  },
};

// ===================== DARK MODE =====================
const ThemeManager = {
  init() {
    const saved = localStorage.getItem('uniresto_theme') || 'light';
    this.apply(saved);
  },
  apply(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('uniresto_theme', theme);
    const btn = document.getElementById('darkToggleBtn');
    if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
  },
  toggle() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    this.apply(current === 'dark' ? 'light' : 'dark');
  },
};

// ===================== SIDEBAR MOBILE =====================
const SidebarManager = {
  init() {
    // Create hamburger button
    const hamburger = document.createElement('button');
    hamburger.className = 'hamburger-btn';
    hamburger.id = 'hamburgerBtn';
    hamburger.setAttribute('aria-label', 'Ouvrir le menu');
    hamburger.textContent = '☰';
    hamburger.addEventListener('click', () => SidebarManager.toggle());
    document.body.appendChild(hamburger);

    // Create overlay
    const overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    overlay.id = 'sidebarOverlay';
    overlay.addEventListener('click', () => SidebarManager.close());
    document.body.appendChild(overlay);
  },

  toggle() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    if (!sidebar) return;
    const isOpen = sidebar.classList.toggle('open');
    overlay && overlay.classList.toggle('show', isOpen);
    document.getElementById('hamburgerBtn').textContent = isOpen ? '✕' : '☰';
  },

  close() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    if (!sidebar) return;
    sidebar.classList.remove('open');
    overlay && overlay.classList.remove('show');
    const btn = document.getElementById('hamburgerBtn');
    if (btn) btn.textContent = '☰';
  },
};

// ===================== KEYBOARD NAVIGATION =====================
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    // Close any open modal
    document.querySelectorAll('.modal-backdrop.show').forEach((m) => {
      m.classList.remove('show');
    });
    // Close mobile sidebar
    SidebarManager.close();
  }
});

// ===================== INIT =====================
document.addEventListener('DOMContentLoaded', () => {
  ThemeManager.init();
  SidebarManager.init();
});
