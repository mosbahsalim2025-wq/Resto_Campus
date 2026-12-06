

Pages.add('dashboard', {
  title: 'Dashboard',

  render(root) {
    root.innerHTML = `
      <section class="welcome">
        <div>
          <h1>Bonjour ${UI.esc(Shell.user.prenom)}</h1>
          <p class="welcome-text" id="welcomeText"><span class="skel" style="width:280px;max-width:100%;margin-top:8px"></span></p>
          <div class="welcome-actions">
            <a class="btn btn-primary" href="#menus">${UI.icon('calendar-plus')}<span>Composer un menu</span></a>
            <button type="button" class="btn btn-secondary" data-action="credit-student">${UI.icon('coins')}<span>Créditer un étudiant</span></button>
          </div>
        </div>
        <div>
          <div class="service-head"><h2>Au menu aujourd'hui</h2><div id="serviceChoice"></div></div>
          <div id="todayTray">${Tray([])}</div>
        </div>
      </section>
      <div id="dashError"></div>
      <section class="grid cols-4" id="kpis" aria-label="Chiffres clés"></section>
      <div class="section-bar"><h2>Activité du restaurant</h2><div id="periodChoice"></div></div>
      <section class="grid cols-2" id="charts"><div id="revenueChart" class="card">${UI.skeletonRows(7)}</div><div id="ordersChart" class="card">${UI.skeletonRows(7)}</div></section>
      <section class="grid cols-2" style="margin-top:16px">
        <div class="card"><div class="card-head"><div><h2>Repas les plus populaires</h2><p>Depuis l'ouverture, commandes confirmées</p></div></div><div class="card-body" id="popular">${UI.skeletonRows(5)}</div></div>
        <div class="card"><div class="card-head"><div><h2>Activités récentes</h2><p>Commandes, crédits et inscriptions</p></div></div><div class="card-body" id="activity">${UI.skeletonRows(5)}</div></div>
      </section>
      <div class="section-bar"><h2>Dernières commandes</h2><a class="btn btn-ghost btn-sm" href="#commandes">Voir toutes les commandes</a></div>
      <section id="latestOrders"></section>`;
    this.load(root);
  },

  async load(root) {
    const $ = (id) => root.querySelector(`#${id}`);
    const fail = (container) => (err) => { UI.showError(container, err, () => Shell.go('dashboard')); };
    let period = '30';

    this.loadTray(root);
    this.renderKpis($('kpis'), {});
    const kpiData = {};
    const update = (patch) => { Object.assign(kpiData, patch); this.renderKpis($('kpis'), kpiData); };

   
    Store.stats().then((stats) => {
      update({ stats });
      const items = (stats.repasPopulaires || []).map((r) => ({ label: r.nom, hint: Domain.categories[r.categorie]?.label || r.categorie, value: r.totalChoix }));
      $('popular').innerHTML = items.length ? Charts.hbars(items, ['portion'])
        : UI.emptyState({ icon: 'utensils', title: 'Aucune commande pour le moment', text: 'Le classement apparaîtra dès la première commande.', compact: true });
    }).catch((err) => {
      $('kpis').hidden = true;
      $('dashError').innerHTML = '<div class="card"></div>';
      fail($('dashError').firstElementChild)(err);
      $('popular').innerHTML = UI.emptyState({ icon: 'triangle-alert', title: 'Classement indisponible', compact: true });
    });
    Store.students().then((students) => update({ students })).catch(() => {});
    Store.meals().then((meals) => update({ meals })).catch(() => {});

    segmented($('periodChoice'), {
      label: 'Période des graphiques', options: Analytics.periods, value: period,
      onChange: async (value) => {
        period = value;
        const orders = await Store.orders().catch(() => null);
        if (orders) Analytics.renderCharts($('revenueChart'), $('ordersChart'), orders, period);
      },
    });

    Store.orders().then((orders) => {
      update({ orders });
      this.renderSummary($('welcomeText'), orders);
      Analytics.renderCharts($('revenueChart'), $('ordersChart'), orders, period);
    }).catch((err) => {
      $('welcomeText').textContent = 'Voici la situation du restaurant.';
      fail($('revenueChart'))(err);
      fail($('ordersChart'))(err);
    });

    new DataTable($('latestOrders'), {
      ...OrdersTable.config(),
      load: async () => (await Store.ordersWithMenus()).slice(0, 6),
      pageSize: 6, csvName: null,
    });

    Promise.all([Store.transactions(), Store.students()])
      .then(([transactions, students]) => this.renderActivity($('activity'), transactions, students))
      .catch(fail($('activity')));
  },

  renderKpis(root, { stats = {}, students, meals, orders }) {
    const suspended = students?.filter((s) => s.statut === 'SUSPENDU').length;
    const inactive = meals?.filter((m) => !m.actif).length;
    root.innerHTML = [
      kpiCard({ icon: 'graduation-cap', label: 'Étudiants inscrits', value: stats.totalEtudiants, foot: students ? `${UI.plural(students.length - suspended, 'compte actif', 'comptes actifs')}${suspended ? `, ${UI.plural(suspended, 'suspendu')}` : ''}` : '' }),
      kpiCard({ icon: 'shopping-bag', label: 'Commandes confirmées', value: stats.totalCommandes, foot: orders ? Analytics.weekDelta(orders, (list) => Analytics.confirmed(list).length) : '' }),
      kpiCard({ icon: 'coins', label: 'Revenus', value: orders ? Analytics.revenue(orders) : null, unit: 'crédits', foot: orders ? `${Analytics.weekDelta(orders, Analytics.revenue)}` : '' }),
      kpiCard({ icon: 'utensils', label: 'Repas disponibles', value: stats.totalRepasActifs, foot: meals ? (inactive ? `${UI.plural(inactive, 'repas désactivé', 'repas désactivés')}` : 'Tout le catalogue est actif') : '' }),
    ].join('');
  },

  renderSummary(node, orders) {
    const today = orders.filter((o) => o.dateCommande.startsWith(UI.today()) && o.statut === 'CONFIRMEE');
    node.textContent = today.length
      ? `${UI.plural(today.length, 'commande passée', 'commandes passées')} aujourd'hui, pour ${UI.credits(Analytics.revenue(today))}.`
      : "Aucune commande n'a encore été passée aujourd'hui.";
  },

  async loadTray(root) {
    const holder = root.querySelector('#todayTray');
    let service = new Date().getHours() < 15 ? 'DEJEUNER' : 'DINER';
    let menus = [];
    const paint = () => {
      const menu = menus.find((m) => m.dateMenu === UI.today() && m.service === service);
      holder.innerHTML = Tray(menu?.repas || []);
    };
    segmented(root.querySelector('#serviceChoice'), {
      label: 'Service', value: service,
      options: Object.entries(Domain.services).map(([value, s]) => ({ value, label: s.label })),
      onChange: (value) => { service = value; paint(); },
    });
    try { menus = await Store.week(UI.getCurrentMonday()); } catch { return; }
    paint();
  },

  renderActivity(root, transactions, students) {
    const looks = { AJOUT: ['good', 'coins'], RETRAIT: ['warn', 'minus'], REPAS: ['', 'shopping-bag'], REMBOURSEMENT: ['flat', 'rotate-ccw'] };
    const texts = {
      AJOUT: (n) => `Crédits ajoutés au compte de ${n}`,
      RETRAIT: (n) => `Crédits retirés du compte de ${n}`,
      REPAS: (n) => `${n} a commandé un plateau`,
      REMBOURSEMENT: (n) => `Commande annulée et remboursée pour ${n}`,
    };
    const name = (person) => `<strong>${UI.esc(UI.fullName(person))}</strong>`;
    const items = [
      ...transactions.slice(0, 5).map((tx) => ({ date: tx.dateOperation, look: looks[tx.typeOperation], text: texts[tx.typeOperation](name(tx.etudiant)), amount: Domain.amount(tx.montant) })),
      ...students.filter((s) => s.dateCreation).map((s) => ({ date: s.dateCreation, look: ['flat', 'user'], text: `Nouveau compte pour ${name(s)}`, amount: '' })),
    ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
    root.innerHTML = items.length ? `<ul class="activity">${items.map((i) => `
      <li><span class="bubble ${i.look[0]}">${UI.icon(i.look[1])}</span><div><p>${i.text}</p><time datetime="${UI.esc(i.date)}">${UI.formatAgo(i.date)}</time></div><span class="amount">${i.amount}</span></li>`).join('')}</ul>`
      : UI.emptyState({ icon: 'history', title: 'Aucune activité', compact: true });
  },
});
