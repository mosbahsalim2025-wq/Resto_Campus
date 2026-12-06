

const OrdersTable = {
  config: () => ({
    unit: ['commande', 'commandes'],
    columns: [
      { label: 'Étudiant', title: true, sort: (o) => `${o.etudiant.nom} ${o.etudiant.prenom}`, csv: (o) => UI.fullName(o.etudiant), cell: (o) => `<div class="cell-main">${UI.avatar(o.etudiant)}<div><span class="strong">${UI.esc(UI.fullName(o.etudiant))}</span><small>Commande n° ${o.idCommande}</small></div></div>` },
      { label: 'Numéro', hidden: true, csv: (o) => o.idCommande, cell: () => '' },
      { label: 'Service', sort: (o) => `${o.menu?.dateMenu} ${o.menu?.service}`, csv: (o) => (o.menu ? `${o.menu.dateMenu} ${Domain.services[o.menu.service].label}` : ''), cell: (o) => (o.menu ? `<span class="nowrap">${Domain.services[o.menu.service].label}, ${UI.formatDay(o.menu.dateMenu)}</span>` : '-') },
      { label: 'Plateau', csv: Domain.orderLines, cell: (o) => `<span class="cell-clip">${UI.esc(Domain.orderLines(o))}</span>` },
      { label: 'Passée le', sort: (o) => o.dateCommande, csv: (o) => o.dateCommande, cell: (o) => `<span class="nowrap">${UI.formatDateTime(o.dateCommande)}</span>` },
      { label: 'Total', align: 'right', sort: (o) => o.totalCredits, csv: (o) => o.totalCredits, cell: (o) => `<span class="num strong nowrap">${UI.credits(o.totalCredits)}</span>` },
      { label: 'Statut', sort: (o) => o.statut, csv: (o) => (o.statut === 'CONFIRMEE' ? 'Confirmée' : 'Annulée'), cell: (o) => Domain.orderTag(o.statut) },
      { label: 'Actions', align: 'right', actions: true, cell: (o) => `<div class="row-actions">${rowAction('order-details', o.idCommande, 'receipt-text', 'Voir le détail')}</div>` },
    ],
    empty: { icon: 'shopping-bag', title: 'Aucune commande', text: 'Les commandes des étudiants apparaîtront ici dès qu\'un menu sera publié et réservé.' },
  }),

  async details({ id }) {
    const order = (await Store.ordersWithMenus()).find((o) => String(o.idCommande) === id);
    if (!order) return;
    const canCancel = Domain.canCancel(order, order.menu);
    const dialog = Modal.open({
      title: `Commande n° ${order.idCommande}`, description: `Passée le ${UI.formatDateTime(order.dateCommande)}`,
      body: `<div class="dialog-body">
        <dl class="facts">
          <div><dt>Étudiant</dt><dd>${UI.esc(UI.fullName(order.etudiant))}</dd></div>
          <div><dt>Matricule</dt><dd>${UI.esc(order.etudiant.matricule)}</dd></div>
          <div><dt>Service</dt><dd>${order.menu ? `${Domain.services[order.menu.service].label}, ${UI.formatDay(order.menu.dateMenu)}` : '-'}</dd></div>
          <div><dt>Statut</dt><dd>${Domain.orderTag(order.statut)}</dd></div>
        </dl>
        <ul class="receipt">${order.lignes.map((l) => `<li><span>${UI.esc(l.repas?.nom || 'Repas')}${l.quantite > 1 ? ` x${l.quantite}` : ''}${l.idPromotion ? ' <span class="muted">(promotion)</span>' : ''}</span><span class="num nowrap">${UI.credits(l.coutUnitaire * l.quantite)}</span></li>`).join('')}
          <li class="total"><span>Total</span><span class="num">${UI.credits(order.totalCredits)}</span></li></ul>
        ${order.statut === 'CONFIRMEE' && !canCancel ? '<p class="field-help">Cette commande ne peut plus être annulée : le délai se termine la veille du service.</p>' : ''}
      </div>`,
      footer: `<div class="dialog-foot">${canCancel ? '<button type="button" class="btn btn-danger" data-cancel>Annuler la commande</button>' : ''}<button type="button" class="btn btn-secondary" data-close>Fermer</button></div>`,
    });
    dialog.querySelector('[data-cancel]')?.addEventListener('click', () => {
      dialog.close();
      Modal.confirm({
        title: 'Annuler cette commande ?', confirmLabel: 'Annuler et rembourser',
        text: `${UI.credits(order.totalCredits)} seront remboursés sur le solde de ${UI.fullName(order.etudiant)}.`,
        run: () => API.annulerCommande(order.idCommande),
        done: () => {
          Store.invalidate('students', 'stats', 'orders', 'ordersWithMenus', 'transactions');
          UI.toast('Commande annulée et remboursée.');
          Shell.route();
        },
      });
    });
  },
};
Actions.register({ 'order-details': (data) => OrdersTable.details(data) });

Pages.add('commandes', {
  title: 'Gestion des commandes',

  render(root, params) {
    root.innerHTML = `
      <div class="page-head"><div><h1>Gestion des commandes</h1><p>Tous les plateaux réservés par les étudiants, avec leur détail et leur statut.</p></div></div>
      <section></section>`;
    const since = (days) => UI.isoDate(UI.addDays(new Date(), -days));
    this.table = new DataTable(root.querySelector('section'), {
      ...OrdersTable.config(),
      load: () => Store.ordersWithMenus(),
      query: params.q,
      search: (o) => `${UI.fullName(o.etudiant)} ${o.etudiant.nom} ${o.etudiant.prenom} ${o.etudiant.matricule} ${o.idCommande} ${Domain.orderLines(o)}`,
      searchLabel: 'Étudiant, numéro ou plat',
      csvName: 'commandes',
      filters: [
        { name: 'statut', label: 'Tous les statuts', options: [{ value: 'CONFIRMEE', label: 'Confirmée' }, { value: 'ANNULEE', label: 'Annulée' }], test: (o, v) => o.statut === v },
        { name: 'service', label: 'Tous les services', options: Object.entries(Domain.services).map(([value, s]) => ({ value, label: s.label })), test: (o, v) => o.menu?.service === v },
        { name: 'periode', label: 'Toutes les dates', options: [{ value: '0', label: "Aujourd'hui" }, { value: '6', label: '7 derniers jours' }, { value: '29', label: '30 derniers jours' }], test: (o, v) => o.dateCommande.slice(0, 10) >= since(Number(v)) },
      ],
    });
  },
});
