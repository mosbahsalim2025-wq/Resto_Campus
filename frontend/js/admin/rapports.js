
Pages.add('personnel', {
  title: 'Gestion du personnel',

  render(root) {
    const { user } = Shell;
    root.innerHTML = `
      <div class="page-head"><div><h1>Gestion du personnel</h1><p>Les comptes qui administrent le restaurant.</p></div></div>
      <section class="card">
        <div class="card-head"><h2>Votre compte</h2>${UI.tag('Administrateur', 'accent', 'shield-check')}</div>
        <div class="card-body setting">
          <div class="person">${UI.avatar(user, 'avatar-lg avatar-solid')}<div><strong>${UI.esc(UI.fullName(user))}</strong><p>${UI.esc(user.email)}</p></div></div>
          <a class="btn btn-secondary" href="#parametres">${UI.icon('pencil')}<span>Modifier mon compte</span></a>
        </div>
      </section>
      <section class="card" style="margin-top:16px">${UI.emptyState({
        icon: 'users', title: "L'équipe n'est pas encore gérée par le serveur",
        text: "Le serveur actuel ne permet pas de lister ni d'ajouter d'autres membres du personnel. Cette page est prête à les afficher dès que cette fonction existera.",
      })}</section>`;
  },
});

Pages.add('statistiques', {
  title: 'Statistiques et rapports',
  period: '30',

  render(root) {
    root.innerHTML = `
      <div class="page-head">
        <div><h1>Statistiques et rapports</h1><p>Les résultats du restaurant sur la période choisie.</p></div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary" data-action="report-print">${UI.icon('printer')}<span>Imprimer</span></button>
          <button type="button" class="btn btn-secondary" data-action="report-export">${UI.icon('download')}<span>Exporter</span></button>
        </div>
      </div>
      <div class="section-bar" style="margin-top:0"><div id="reportPeriod"></div><span class="muted" id="reportRange"></span></div>
      <div id="report"><div class="card">${UI.skeletonRows(10)}</div></div>`;
    segmented(root.querySelector('#reportPeriod'), {
      label: 'Période du rapport', options: Analytics.periods, value: this.period,
      onChange: (value) => { this.period = value; this.load(root); },
    });
    this.load(root);
  },

  async load(root) {
    const report = root.querySelector('#report');
    try {
      const all = await Store.ordersWithMenus();
      const buckets = Analytics.buckets(this.period);
      root.querySelector('#reportRange').textContent = `Du ${UI.formatDate(buckets[0].start)} au ${UI.formatDate(new Date())}`;
      this.buckets = buckets;
      this.orders = Analytics.within(all, buckets[0].start, buckets[buckets.length - 1].end);
      this.paint(report);
    } catch (err) {
      report.innerHTML = '<div class="card"></div>';
      UI.showError(report.firstElementChild, err, () => this.load(root));
    }
  },

  paint(report) {
    const { orders } = this;
    const confirmed = Analytics.confirmed(orders);
    const revenue = Analytics.revenue(orders);
    const cancelled = orders.length - confirmed.length;
    if (!orders.length) {
      report.innerHTML = `<div class="card">${UI.emptyState({ icon: 'chart-column', title: 'Aucune commande sur cette période', text: 'Choisissez une période plus longue pour voir des résultats.' })}</div>`;
      return;
    }
    const portions = (code) => confirmed.reduce((sum, o) => sum + o.lignes.filter((l) => l.repas.categorie === code).reduce((n, l) => n + l.quantite, 0), 0);
    const perService = (code) => confirmed.filter((o) => o.menu?.service === code).length;
    const average = confirmed.length ? revenue / confirmed.length : 0;
    const stat = (icon, label, value, foot) => `<div class="card kpi"><div class="kpi-top">${UI.icon(icon)}${label}</div><div class="kpi-value">${value}</div><div class="kpi-foot">${foot}</div></div>`;

    report.innerHTML = `
      <section class="grid cols-4">
        ${stat('coins', 'Revenus', `${UI.num(revenue)}<small>crédits</small>`, 'Commandes confirmées')}
        ${stat('shopping-bag', 'Commandes confirmées', UI.num(confirmed.length), UI.plural(new Set(confirmed.map((o) => o.idEtudiant)).size, 'étudiant différent', 'étudiants différents'))}
        ${stat('receipt-text', 'Plateau moyen', `${average.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}<small>crédits</small>`, 'Par commande confirmée')}
        ${stat('ban', "Taux d'annulation", `${Math.round((cancelled / orders.length) * 100)} %`, UI.plural(cancelled, 'commande annulée', 'commandes annulées'))}
      </section>
      <section class="grid cols-2" style="margin-top:16px"><div id="rRevenue"></div><div id="rOrders"></div></section>
      <section class="grid cols-2" style="margin-top:16px;align-items:start">
        <div class="card"><div class="card-head"><div><h2>Repas les plus populaires</h2><p>Portions commandées sur la période</p></div></div><div class="card-body">${confirmed.length ? Charts.hbars(Analytics.topMeals(orders, 8), ['portion']) : '<p class="muted">Aucune commande confirmée.</p>'}</div></div>
        <div class="stack">
          <div class="card"><div class="card-head"><div><h2>Répartition par catégorie</h2><p>Portions commandées</p></div></div><div class="card-body">${Charts.split(['PLAT', 'ENTREE', 'BOISSON', 'DESSERT'].map((code) => ({ label: Domain.categories[code].plural, value: portions(code), color: `var(--cat-${code.toLowerCase()})` })), 'Répartition par catégorie')}</div></div>
          <div class="card"><div class="card-head"><div><h2>Déjeuner et dîner</h2><p>Commandes confirmées</p></div></div><div class="card-body">${Charts.split([{ label: 'Déjeuner', value: perService('DEJEUNER'), color: 'var(--warn-mark)' }, { label: 'Dîner', value: perService('DINER'), color: 'var(--accent)' }], 'Répartition par service')}</div></div>
        </div>
      </section>`;
    Analytics.renderCharts(report.querySelector('#rRevenue'), report.querySelector('#rOrders'), orders, this.period);
  },

  export() {
    if (!this.orders?.length) { UI.toast('Aucune donnée à exporter sur cette période.', 'info'); return; }
    UI.downloadCSV('rapport', ['Période', 'Revenus (crédits)', 'Commandes confirmées', 'Commandes annulées'], this.buckets.map((b) => {
      const group = Analytics.within(this.orders, b.start, b.end);
      const ok = Analytics.confirmed(group).length;
      return [b.full, Analytics.revenue(group), ok, group.length - ok];
    }));
    UI.toast('Rapport exporté.');
  },
});
Actions.register({
  'report-print': () => window.print(),
  'report-export': () => Pages.all.statistiques.export(),
});

Pages.add('parametres', { title: 'Paramètres', render: (root) => renderAccountPage(root) });
