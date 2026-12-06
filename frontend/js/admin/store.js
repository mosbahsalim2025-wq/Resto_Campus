
const Store = {
  TTL: 60000,
  PARALLEL: 6,
  cache: {},


  get(key, loader) {
    const entry = this.cache[key];
    if (entry && Date.now() - entry.at < this.TTL) return entry.promise;
    const promise = loader();
    this.cache[key] = { at: Date.now(), promise };
    promise.catch(() => { if (this.cache[key]?.promise === promise) delete this.cache[key]; });
    return promise;
  },

  invalidate(...keys) {
    keys.forEach((key) => delete this.cache[key]);
    Shell.refreshNotifications();
  },


  async pool(items, task) {
    const results = new Array(items.length);
    let next = 0;
    const worker = async () => {
      while (next < items.length) {
        const i = next;
        next += 1;
        results[i] = await task(items[i]);
      }
    };
    await Promise.all(Array.from({ length: Math.min(this.PARALLEL, items.length) }, worker));
    return results;
  },

  stats() { return this.get('stats', () => API.getDashboardStats()); },
  students() { return this.get('students', () => API.getEtudiants()); },
  meals() { return this.get('meals', () => API.getRepas()); },
  promotions() { return this.get('promotions', () => API.getPromotions(true)); },
  events() { return this.get('events', () => API.getEvenements(true)); },
  week(monday) { return this.get(`week-${monday}`, () => API.getMenuSemaine(monday)); },

 
  orders() {
    return this.get('orders', async () => {
      const students = await this.students();
      const lists = await this.pool(students, (s) => API.getHistoriqueRepas(s.idUtilisateur));
      return lists.flatMap((list, i) => list.map((order) => ({ ...order, etudiant: students[i] })))
        .sort((a, b) => b.dateCommande.localeCompare(a.dateCommande) || b.idCommande - a.idCommande);
    });
  },


  ordersWithMenus() {
    return this.get('ordersWithMenus', async () => {
      const orders = await this.orders();
      const ids = [...new Set(orders.map((o) => o.idMenu))];
      this.menus = this.menus || {};
      await this.pool(ids.filter((id) => !this.menus[id]), async (id) => { this.menus[id] = await API.getMenuById(id); });
      return orders.map((o) => ({ ...o, menu: this.menus[o.idMenu] }));
    });
  },

  transactions() {
    return this.get('transactions', async () => {
      const students = await this.students();
      const lists = await this.pool(students, (s) => API.getHistoriqueCredits(s.idUtilisateur));
      return lists.flatMap((list, i) => list.map((tx) => ({ ...tx, etudiant: students[i] })))
        .sort((a, b) => b.dateOperation.localeCompare(a.dateOperation) || b.idTransaction - a.idTransaction);
    });
  },
};


const Analytics = {
  periods: [
    { value: '7', label: '7 jours' },
    { value: '30', label: '30 jours' },
    { value: '90', label: '3 mois' },
    { value: '365', label: '12 mois' },
  ],

  buckets(period) {
    const now = new Date();
    const short = (d) => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    if (period === '365') {
      return Array.from({ length: 12 }, (_, i) => {
        const start = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
        return { start, end: new Date(start.getFullYear(), start.getMonth() + 1, 1), short: start.toLocaleDateString('fr-FR', { month: 'short' }), full: start.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) };
      });
    }
    if (period === '90') {
      const first = UI.addDays(UI.mondayOf(now), -12 * 7);
      return Array.from({ length: 13 }, (_, i) => {
        const start = UI.addDays(first, i * 7);
        return { start, end: UI.addDays(start, 7), short: short(start), full: `Semaine du ${short(start)}` };
      });
    }
    const days = Number(period);
    return Array.from({ length: days }, (_, i) => {
      const start = UI.addDays(now, i - days + 1);
      return { start, end: UI.addDays(start, 1), short: period === '7' ? start.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }) : short(start), full: UI.formatLongDay(start) };
    });
  },

  within: (orders, from, to) => orders.filter((o) => { const d = UI.parseDate(o.dateCommande); return d >= from && d < to; }),
  confirmed: (orders) => orders.filter((o) => o.statut === 'CONFIRMEE'),
  revenue: (orders) => Analytics.confirmed(orders).reduce((sum, o) => sum + o.totalCredits, 0),

  
  renderCharts(revenueRoot, ordersRoot, orders, period) {
    const buckets = this.buckets(period);
    const groups = buckets.map((b) => this.within(orders, b.start, b.end));
    const step = { 90: 'par semaine', 365: 'par mois' }[period] || 'par jour';
    Charts.card(revenueRoot, {
      type: 'area', title: 'Revenus', subtitle: `Crédits encaissés ${step}`, totalLabel: 'crédits sur la période',
      labels: buckets, format: UI.credits,
      series: [{ name: 'Crédits', color: 'var(--accent)', values: groups.map((g) => this.revenue(g)) }],
    });
    Charts.card(ordersRoot, {
      type: 'bars', title: 'Commandes', subtitle: `Nombre de commandes ${step}`, totalLabel: 'confirmées sur la période',
      labels: buckets, format: UI.num,
      series: [
        { name: 'Confirmées', color: 'var(--accent)', values: groups.map((g) => this.confirmed(g).length) },
        { name: 'Annulées', color: 'var(--warn-mark)', values: groups.map((g) => g.length - this.confirmed(g).length) },
      ],
    });
  },
  weekDelta(orders, measure) {
    const tomorrow = UI.addDays(new Date(), 1);
    const current = measure(this.within(orders, UI.addDays(tomorrow, -7), tomorrow));
    const previous = measure(this.within(orders, UI.addDays(tomorrow, -14), UI.addDays(tomorrow, -7)));
    if (!previous) return current ? `${UI.num(current)} sur les 7 derniers jours` : 'Aucune activité sur 7 jours';
    const change = Math.round(((current - previous) / previous) * 100);
    if (!change) return 'Stable sur 7 jours';
    return `<span class="delta ${change > 0 ? 'is-up' : 'is-down'}">${UI.icon(change > 0 ? 'trending-up' : 'trending-down')}${change > 0 ? '+' : ''}${change} %</span><span>sur 7 jours</span>`;
  },

  topMeals(orders, count) {
    const meals = {};
    this.confirmed(orders).forEach((o) => o.lignes.forEach((l) => {
      meals[l.idRepas] = meals[l.idRepas] || { label: l.repas.nom, hint: Domain.categories[l.repas.categorie]?.label, value: 0 };
      meals[l.idRepas].value += l.quantite;
    }));
    return Object.values(meals).sort((a, b) => b.value - a.value).slice(0, count);
  },
};

function kpiCard({ icon, label, value, unit = '', foot = '' }) {
  return `<div class="card kpi"><div class="kpi-top">${UI.icon(icon)}${UI.esc(label)}</div><div class="kpi-value">${value == null ? '<span class="skel" style="width:90px;height:30px"></span>' : UI.num(value)}${unit ? `<small>${UI.esc(unit)}</small>` : ''}</div><div class="kpi-foot">${foot}</div></div>`;
}
