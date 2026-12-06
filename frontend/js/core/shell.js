

const Pages = {
  all: {},
  add(name, page) { this.all[name] = page; },
};

const Shell = {
  config: null,
  user: null,

  async start(config) {
    this.config = config;
    const root = document.getElementById('app');
    try {
      this.user = await API.getMe();
    } catch (err) {
      if (!err.network) { window.location.href = '../index.html'; return; }
      UI.showError(root, err, () => window.location.reload());
      return;
    }
    if (this.user.role !== config.role) {
      window.location.href = config.role === 'ADMIN' ? 'student.html' : 'admin.html';
      return;
    }
    this.mount(root);
    await config.ready?.();
    window.addEventListener('hashchange', () => this.route());
    this.route();
    this.refreshNotifications();
  },

  go(page, params) {
    const query = params ? `?${new URLSearchParams(params)}` : '';
    const hash = `#${page}${query}`;
    if (window.location.hash === hash) this.route(); else window.location.hash = hash;
  },

  mount(root) {
    const { nav, space, balance } = this.config;
    root.className = 'app';
    root.innerHTML = `
      <aside class="sidebar" id="sidebar">
        <a class="brand" href="#${this.config.home}">${LOGO}<span class="brand-name">Resto Campus<span class="brand-space">${UI.esc(space)}</span></span></a>
        <nav class="side-nav" aria-label="Navigation principale">
          ${nav.map((group) => `<div class="side-group">${group.title ? `<p class="side-title">${UI.esc(group.title)}</p>` : ''}${group.items.map((item) => `
            <a class="side-link" href="#${item.page}" data-page-link="${item.page}" title="${UI.esc(item.label)}">${UI.icon(item.icon)}<span class="side-label">${UI.esc(item.label)}</span></a>`).join('')}</div>`).join('')}
        </nav>
        <div class="side-foot"><button type="button" class="side-link" data-action="logout" title="Déconnexion">${UI.icon('log-out')}<span class="side-label">Déconnexion</span></button></div>
      </aside>
      <div class="scrim" data-action="close-sidebar"></div>
      <div class="main">
        <header class="topbar">
          <button type="button" class="icon-btn" data-action="toggle-sidebar" aria-controls="sidebar" aria-label="Afficher ou réduire le menu">${UI.icon('panel-left')}</button>
          <div class="search" role="search">
            ${UI.icon('search')}
            <input type="search" class="search-input" id="globalSearch" role="combobox" aria-expanded="false" aria-controls="searchResults" aria-label="Rechercher" placeholder="Rechercher" autocomplete="off">
            <kbd class="search-key">Ctrl K</kbd>
            <div class="popover search-results" id="searchResults" role="listbox" aria-label="Résultats" hidden></div>
          </div>
          <span class="spacer"></span>
          <time class="topbar-date" datetime="${UI.today()}">${UI._date(new Date(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</time>
          ${balance ? `<a class="topbar-balance" href="#credits" title="Mes crédits">${UI.icon('wallet')}<strong id="userBalance"></strong><span class="unit">crédits</span></a>` : ''}
          <button type="button" class="icon-btn" data-action="toggle-theme" id="themeButton"></button>
          <div class="menu-wrap">
            <button type="button" class="icon-btn" data-action="toggle-popover" data-target="notifPanel" aria-expanded="false" aria-label="Notifications">${UI.icon('bell')}<span class="dot" id="notifCount" hidden></span></button>
            <div class="popover notif-panel" id="notifPanel" hidden></div>
          </div>
          <div class="menu-wrap">
            <button type="button" class="profile-btn" data-action="toggle-popover" data-target="userMenu" aria-expanded="false" aria-label="Mon compte"><span id="userAvatar"></span><span class="profile-text"><span class="profile-name" id="userName"></span><br><span class="profile-role" id="userRole"></span></span>${UI.icon('chevron-down')}</button>
            <div class="popover user-menu" id="userMenu" hidden></div>
          </div>
        </header>
        <main class="view" id="view" tabindex="-1"></main>
      </div>`;
    if (Prefs.get('resto_sidebar', window.innerWidth < 1180 ? 'collapsed' : 'open') === 'collapsed') root.classList.add('is-collapsed');
    this.updateUser();
    this.updateThemeButton();
    this.bindSearch();
  },

  updateUser() {
    const { user } = this;
    document.getElementById('userAvatar').innerHTML = UI.avatar(user, 'avatar-solid');
    document.getElementById('userName').textContent = UI.fullName(user);
    document.getElementById('userRole').textContent = user.role === 'ADMIN' ? 'Administrateur' : (user.matricule || 'Étudiant');
    document.getElementById('userMenu').innerHTML = `
      <div class="user-menu-head"><strong>${UI.esc(UI.fullName(user))}</strong><br><span class="muted">${UI.esc(user.email)}</span></div>
      <a class="menu-item" href="#${this.config.settingsPage}">${UI.icon('settings')}Paramètres</a>
      <button type="button" class="menu-item is-danger" data-action="logout">${UI.icon('log-out')}Déconnexion</button>`;
    const balance = document.getElementById('userBalance');
    if (balance) balance.textContent = UI.num(user.soldeCredits);
  },

  updateThemeButton() {
    const button = document.getElementById('themeButton');
    if (!button) return;
    const dark = ThemeManager.current === 'dark';
    const label = dark ? 'Passer au thème clair' : 'Passer au thème sombre';
    button.innerHTML = UI.icon(dark ? 'sun' : 'moon');
    button.title = label;
    button.setAttribute('aria-label', label);
  },

  
  route() {
    const [name, query] = window.location.hash.slice(1).split('?');
    const pageName = Pages.all[name] ? name : this.config.home;
    const page = Pages.all[pageName];
    document.querySelectorAll('[data-page-link]').forEach((link) => {
      if (link.dataset.pageLink === pageName) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
    });
    document.title = `${page.title} | Resto Campus`;
    this.closeSidebar();
    this.closePopovers();
    document.querySelectorAll('dialog[open]').forEach((d) => d.close());
    // Chaque page reçoit un conteneur neuf : une réponse tardive ne peut pas écraser la page suivante
    const root = UI.el('<div class="page"></div>');
    const view = document.getElementById('view');
    view.replaceChildren(root);
    window.scrollTo(0, 0);
    if (this.routed) view.focus({ preventScroll: true });
    this.routed = true;
    page.render(root, Object.fromEntries(new URLSearchParams(query)));
  },

  closeSidebar() { document.getElementById('app').classList.remove('is-open'); },

  closePopovers(except) {
    document.querySelectorAll('.menu-wrap .popover').forEach((panel) => {
      if (panel === except) return;
      panel.hidden = true;
      panel.previousElementSibling.setAttribute('aria-expanded', 'false');
    });
  },

 
  bindSearch() {
    const input = document.getElementById('globalSearch');
    const panel = document.getElementById('searchResults');
    const index = this.config.nav.flatMap((g) => g.items).map((i) => ({ group: 'Pages', label: i.label, icon: i.icon, href: `#${i.page}` }));
    let entries = index;
    let matches = [];
    let active = 0;

    const close = () => { panel.hidden = true; input.setAttribute('aria-expanded', 'false'); };
    const paint = () => {
      let group = '';
      panel.innerHTML = matches.length ? matches.map((m, i) => {
        const head = m.group !== group ? `<div class="search-group">${UI.esc(m.group)}</div>` : '';
        group = m.group;
        return `${head}<button type="button" tabindex="-1" role="option" id="sr-${i}" aria-selected="${i === active}" class="search-item ${i === active ? 'is-active' : ''}" data-index="${i}">${UI.icon(m.icon)}<span>${UI.esc(m.label)}${m.hint ? `<small>${UI.esc(m.hint)}</small>` : ''}</span></button>`;
      }).join('') : `<p class="search-none">Aucun résultat pour « ${UI.esc(input.value)} »</p>`;
      input.setAttribute('aria-activedescendant', matches.length ? `sr-${active}` : '');
      panel.querySelector('.is-active')?.scrollIntoView({ block: 'nearest' });
    };
    const update = () => {
      const needle = UI.normalize(input.value.trim());
      const counts = {};
      matches = (needle ? entries : index).filter((e) => {
        if (needle && !UI.normalize(`${e.label} ${e.hint || ''}`).includes(needle)) return false;
        counts[e.group] = (counts[e.group] || 0) + 1;
        return counts[e.group] <= (needle ? 5 : 20);
      });
      active = 0;
      panel.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      paint();
    };
    const open = (i) => {
      const target = matches[i];
      if (!target) return;
      input.value = '';
      input.blur();
      close();
      if (window.location.hash === target.href) this.route(); else window.location.hash = target.href;
    };

    input.addEventListener('focus', async () => {
      this.closePopovers();
      update();
      entries = [...index, ...await this.config.search().catch(() => [])];
      if (document.activeElement === input && input.value) update();
    });
    input.addEventListener('input', update);
    input.addEventListener('blur', close);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (matches.length) { active = (active + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length; paint(); }
      } else if (e.key === 'Enter') { e.preventDefault(); open(active); } else if (e.key === 'Escape') { input.value = ''; input.blur(); }
    });
    panel.addEventListener('mousedown', (e) => e.preventDefault());
    panel.addEventListener('click', (e) => {
      const item = e.target.closest('[data-index]');
      if (item) open(Number(item.dataset.index));
    });
  },

  async refreshNotifications() {
    const panel = document.getElementById('notifPanel');
    const badge = document.getElementById('notifCount');
    const key = `resto_seen_${this.user.idUtilisateur}`;
    try {
      const list = await this.config.notifications();
      const seen = (Prefs.get(key, '') || '').split('|');
      const fresh = list.filter((n) => !seen.includes(n.id)).length;
      this.seenValue = [key, list.map((n) => n.id).join('|')];
      badge.hidden = !fresh;
      badge.textContent = fresh;
      panel.innerHTML = `<div class="notif-head"><h2>Notifications</h2></div>${list.length
        ? `<div class="notif-list">${list.map((n) => `<a class="notif" href="${n.href}"><span class="bubble ${n.tone || ''}">${UI.icon(n.icon)}</span><span><strong>${UI.esc(n.title)}</strong><p>${UI.esc(n.text)}</p></span></a>`).join('')}</div>`
        : UI.emptyState({ icon: 'bell', title: 'Rien à signaler', text: 'Les alertes importantes apparaîtront ici.', compact: true })}`;
    } catch (err) {
      panel.innerHTML = UI.emptyState({ icon: 'wifi-off', title: 'Notifications indisponibles', text: err.message, compact: true });
    }
  },
};

Actions.register({
  'toggle-sidebar': () => {
    const app = document.getElementById('app');
    if (window.innerWidth <= 860) {
      app.classList.toggle('is-open');
      if (app.classList.contains('is-open')) document.querySelector('.side-link')?.focus();
    } else {
      Prefs.set('resto_sidebar', app.classList.toggle('is-collapsed') ? 'collapsed' : 'open');
    }
  },
  'close-sidebar': () => Shell.closeSidebar(),
  'toggle-theme': () => ThemeManager.toggle(),
  'toggle-popover': ({ target }, button) => {
    const panel = document.getElementById(target);
    Shell.closePopovers(panel);
    panel.hidden = !panel.hidden;
    button.setAttribute('aria-expanded', String(!panel.hidden));
    if (target === 'notifPanel' && !panel.hidden && Shell.seenValue) {
      Prefs.set(...Shell.seenValue);
      document.getElementById('notifCount').hidden = true;
    }
  },
  logout: async () => {
    try { await API.logout(); } catch { /* la session locale est effacée dans tous les cas */ }
    sessionStorage.removeItem('uniresto_user');
    window.location.href = '../index.html';
  },
});

document.addEventListener('themechange', () => Shell.updateThemeButton());
document.addEventListener('click', (e) => {
  if (!Shell.config) return;
  if (!e.target.closest('.menu-wrap')) Shell.closePopovers();
  else if (e.target.closest('.menu-item, .notif')) Shell.closePopovers();
});
document.addEventListener('keydown', (e) => {
  if (!Shell.config) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
    e.preventDefault();
    document.getElementById('globalSearch')?.focus();
  }
  if (e.key === 'Escape') {
    const open = document.querySelector('.menu-wrap .popover:not([hidden])');
    if (open) open.previousElementSibling.focus();
    Shell.closePopovers();
    Shell.closeSidebar();
  }
});
