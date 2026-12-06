
const UI = {
  esc: (value) => String(value ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  )),

  icon: (name) => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`,

  
  el: (html) => {
    const template = document.createElement('template');
    template.innerHTML = html.trim();
    return template.content.firstElementChild;
  },

 
  parseDate: (value) => {
    if (value instanceof Date) return value;
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(value || '');
    return m ? new Date(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)) : null;
  },
  isoDate: (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
  today: () => UI.isoDate(new Date()),
  addDays: (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days),
  mondayOf: (date) => UI.addDays(date, -((date.getDay() + 6) % 7)),
  getCurrentMonday: () => UI.isoDate(UI.mondayOf(new Date())),

  _date: (value, options) => {
    const date = UI.parseDate(value);
    return date ? date.toLocaleDateString('fr-FR', options) : '-';
  },
  formatDate: (value) => UI._date(value, { day: 'numeric', month: 'short', year: 'numeric' }),
  formatDay: (value) => UI._date(value, { weekday: 'short', day: 'numeric', month: 'short' }),
  formatLongDay: (value) => UI._date(value, { weekday: 'long', day: 'numeric', month: 'long' }),
  formatDateTime: (value) => {
    const date = UI.parseDate(value);
    return date ? `${UI.formatDate(date)} à ${UI.formatTime(date)}` : '-';
  },
  formatTime: (value) => UI.parseDate(value).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
  formatAgo: (value) => {
    const date = UI.parseDate(value);
    if (!date) return '';
    const minutes = Math.round((Date.now() - date) / 60000);
    if (minutes < 1) return "à l'instant";
    if (minutes < 60) return `il y a ${minutes} min`;
    if (UI.isoDate(date) === UI.today()) return `aujourd'hui à ${UI.formatTime(date)}`;
    if (UI.isoDate(date) === UI.isoDate(UI.addDays(new Date(), -1))) return `hier à ${UI.formatTime(date)}`;
    return UI.formatDateTime(date);
  },


  num: (value) => Number(value || 0).toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0'),
  plural: (count, one, many = `${one}s`) => `${UI.num(count)} ${Math.abs(count) < 2 ? one : many}`,
  credits: (value) => UI.plural(value, 'crédit'),
  fullName: (person) => `${person.prenom || ''} ${person.nom || ''}`.trim(),
  normalize: (text) => String(text ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(),
  avatar: (person, extra = '') => `<span class="avatar ${extra}" aria-hidden="true">${UI.esc(((person.prenom || '')[0] || '') + ((person.nom || '')[0] || '')).toUpperCase()}</span>`,
  tag: (text, tone = '', icon = '') => `<span class="tag ${tone ? `tag-${tone}` : ''}">${icon ? UI.icon(icon) : ''}${UI.esc(text)}</span>`,
  category: (code) => `<span class="cat" data-cat="${UI.esc(code)}">${UI.icon(Domain.categories[code]?.icon || 'utensils')}${UI.esc(Domain.categories[code]?.label || code)}</span>`,

  
  skeletonRows: (rows = 5) => `<div class="stack" style="padding:20px" role="status" aria-label="Chargement">${
    Array.from({ length: rows }, (_, i) => `<span class="skel" style="width:${92 - (i % 3) * 14}%;height:16px"></span>`).join('')}</div>`,
  emptyState: ({ icon = 'inbox', title, text = '', action = '', compact = false }) => `
    <div class="state ${compact ? 'state-compact' : ''}">
      <span class="bubble flat">${UI.icon(icon)}</span>
      <h3>${UI.esc(title)}</h3>
      ${text ? `<p>${UI.esc(text)}</p>` : ''}${action}
    </div>`,
  
  showError: (container, err, retry) => {
    container.innerHTML = `
      <div class="state" role="alert">
        <span class="bubble bad">${UI.icon(err.network ? 'wifi-off' : 'triangle-alert')}</span>
        <h3>${err.network ? 'Connexion au serveur impossible' : 'Les données ne se chargent pas'}</h3>
        <p>${UI.esc(err.message)}</p>
        <button type="button" class="btn btn-secondary">${UI.icon('refresh-cw')}<span>Réessayer</span></button>
      </div>`;
    container.querySelector('button').addEventListener('click', retry);
  },

  
  busy: async (button, task) => {
    button?.classList.add('is-busy');
    button?.setAttribute('aria-busy', 'true');
    try {
      return await task();
    } finally {
      button?.classList.remove('is-busy');
      button?.removeAttribute('aria-busy');
    }
  },

  
  toast: (message, type = 'success', duration = 4500) => {
    let zone = document.querySelector('.toasts');
    if (!zone) {
      zone = UI.el('<div class="toasts" role="status" aria-live="polite"></div>');
      if ('popover' in zone) zone.popover = 'manual';
      document.body.appendChild(zone);
    }
  
    if (zone.showPopover) {
      if (zone.matches(':popover-open')) zone.hidePopover();
      zone.showPopover();
    }
    const icons = { success: 'circle-check', error: 'circle-alert', info: 'info', warning: 'triangle-alert' };
    const toast = UI.el(`<div class="toast toast-${type}">${UI.icon(icons[type] || 'info')}<p></p><button type="button" aria-label="Fermer">${UI.icon('x')}</button></div>`);
    toast.querySelector('p').textContent = message;
    const close = () => {
      toast.classList.add('is-leaving');
      setTimeout(() => {
        toast.remove();
        if (!zone.childElementCount && zone.hidePopover && zone.matches(':popover-open')) zone.hidePopover();
      }, 220);
    };
    toast.querySelector('button').addEventListener('click', close);
    while (zone.childElementCount > 2) zone.firstElementChild.remove(); 
    zone.appendChild(toast);
    setTimeout(close, duration);
  },

  
  downloadCSV: (filename, headers, rows) => {
    const cell = (value) => {
      let text = String(value ?? '');
      if (/^[=+@\t]|^-(?!\d)/.test(text)) text = `'${text}`; 
      return /[";\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };
    const csv = [headers, ...rows].map((row) => row.map(cell).join(';')).join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' }));
    link.download = `${filename}-${UI.today()}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  },
};

const Domain = {
  categories: {
    ENTREE: { label: 'Entrée', plural: 'Entrées', icon: 'salad' },
    PLAT: { label: 'Plat', plural: 'Plats', icon: 'utensils' },
    DESSERT: { label: 'Dessert', plural: 'Desserts', icon: 'cake-slice' },
    BOISSON: { label: 'Boisson', plural: 'Boissons', icon: 'cup-soda' },
  },
  services: {
    DEJEUNER: { label: 'Déjeuner', icon: 'sun' },
    DINER: { label: 'Dîner', icon: 'moon' },
  },
  operations: {
    AJOUT: { label: 'Ajout', tone: 'good', icon: 'arrow-down' },
    RETRAIT: { label: 'Retrait', tone: 'warn', icon: 'arrow-up' },
    REPAS: { label: 'Repas', tone: '', icon: 'utensils' },
    REMBOURSEMENT: { label: 'Remboursement', tone: 'accent', icon: 'rotate-ccw' },
  },
  operationTag: (code) => {
    const op = Domain.operations[code] || { label: code, tone: '', icon: '' };
    return UI.tag(op.label, op.tone, op.icon);
  },
  amount: (value) => `<span class="num ${value > 0 ? 'amount-in' : 'amount-out'}">${value > 0 ? '+' : ''}${UI.num(value)}</span>`,
  orderTag: (status) => (status === 'CONFIRMEE' ? UI.tag('Confirmée', 'good', 'check') : UI.tag('Annulée', 'bad', 'x')),
  orderLines: (order) => (order.lignes || []).map((l) => `${l.repas?.nom || 'Repas'}${l.quantite > 1 ? ` (${l.quantite})` : ''}`).join(', '),
 
  canCancel: (order, menu) => order.statut === 'CONFIRMEE' && (!menu || menu.dateMenu > UI.today()),

 
  promoFor: (promotions, idRepas) => promotions
    .filter((p) => p.idRepas == null || p.idRepas === idRepas)
    .sort((a, b) => (b.idRepas != null) - (a.idRepas != null) || b.tauxReduction - a.tauxReduction)[0] || null,
  priceWith: (repas, promo) => (promo ? Math.ceil((repas.coutCredits * (100 - promo.tauxReduction)) / 100) : repas.coutCredits),
};


const Prefs = {
  get: (key, fallback = null) => { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } },
  set: (key, value) => { try { localStorage.setItem(key, value); } catch { /* stockage indisponible */ } },
};

const ThemeManager = {
  get current() { return document.documentElement.dataset.theme || 'light'; },
  apply(theme) {
    document.documentElement.dataset.theme = theme;
    Prefs.set('uniresto_theme', theme);
    document.dispatchEvent(new CustomEvent('themechange', { detail: theme }));
  },
  toggle() { this.apply(this.current === 'dark' ? 'light' : 'dark'); },
};
ThemeManager.apply(Prefs.get('uniresto_theme', 'light'));

const Actions = {
  handlers: {},
  register(handlers) { Object.assign(this.handlers, handlers); },
};
document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  const handler = target && Actions.handlers[target.dataset.action];
  if (handler) handler(target.dataset, target, event);
});


const LOGO = '<svg class="brand-mark" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#2563eb"/><rect x="6" y="7" width="9" height="18" rx="3" fill="#fff"/><rect x="17" y="7" width="9" height="8" rx="3" fill="#fff" fill-opacity=".72"/><circle cx="21.5" cy="21" r="4" fill="#fff" fill-opacity=".9"/></svg>';
