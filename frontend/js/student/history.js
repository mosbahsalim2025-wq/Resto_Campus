/**
 * Pages étudiant : crédits, commandes, promotions et événements, paramètres
 */

Pages.add('credits', {
  title: 'Mes crédits',
  render(root) {
    root.innerHTML = `
      <div class="page-head">
        <div><h1>Mes crédits</h1><p>Solde actuel : <strong>${UI.credits(Shell.user.soldeCredits)}</strong>. Retrouvez ici vos repas, recharges et remboursements.</p></div>
        <div class="page-actions"><button type="button" class="btn btn-secondary" data-action="print">${UI.icon('printer')}<span>Imprimer</span></button></div>
      </div><section></section>`;
    new DataTable(root.querySelector('section'), {
      load: () => API.getHistoriqueCredits(),
      search: (t) => `${t.motif || ''} ${Domain.operations[t.typeOperation]?.label}`,
      searchLabel: 'Rechercher un motif',
      unit: ['mouvement', 'mouvements'], csvName: 'mes-credits',
      filters: [{ name: 'type', label: 'Toutes les opérations', options: Object.entries(Domain.operations).map(([value, o]) => ({ value, label: o.label })), test: (t, v) => t.typeOperation === v }],
      columns: [
        { label: 'Motif', title: true, csv: (t) => t.motif, cell: (t) => `<span class="strong">${UI.esc(t.motif || '-')}</span>` },
        { label: 'Opération', csv: (t) => Domain.operations[t.typeOperation]?.label, cell: (t) => Domain.operationTag(t.typeOperation) },
        { label: 'Date', sort: (t) => t.dateOperation, csv: (t) => t.dateOperation, cell: (t) => `<span class="nowrap">${UI.formatDateTime(t.dateOperation)}</span>` },
        { label: 'Montant', align: 'right', sort: (t) => t.montant, csv: (t) => t.montant, cell: (t) => Domain.amount(t.montant) },
        { label: 'Solde après', align: 'right', csv: (t) => t.soldeApres, cell: (t) => `<span class="num">${UI.num(t.soldeApres)}</span>` },
      ],
      empty: { icon: 'wallet', title: 'Aucun mouvement', text: "Votre première recharge ou commande s'affichera ici." },
    });
  },
});

Pages.add('repas', {
  title: 'Mes commandes',
  render(root) {
    root.innerHTML = `
      <div class="page-head"><div><h1>Mes commandes</h1><p>Vous pouvez annuler une commande jusqu'à la veille du service. Les crédits sont remboursés aussitôt.</p></div></div><section></section>`;
    this.table = new DataTable(root.querySelector('section'), {
      load: async () => {
        const orders = await API.getHistoriqueRepas();
        const ids = [...new Set(orders.map((o) => o.idMenu))];
        await Promise.all(ids.map((id) => Student.menuById(id).catch(() => null)));
        return orders.map((o) => ({ ...o, menu: Student.menus[o.idMenu] }));
      },
      search: (o) => `${o.idCommande} ${Domain.orderLines(o)}`,
      searchLabel: 'Numéro ou plat',
      unit: ['commande', 'commandes'], csvName: 'mes-commandes',
      filters: [{ name: 'statut', label: 'Tous les statuts', options: [{ value: 'CONFIRMEE', label: 'Confirmée' }, { value: 'ANNULEE', label: 'Annulée' }], test: (o, v) => o.statut === v }],
      columns: [
        { label: 'Service', title: true, sort: (o) => `${o.menu?.dateMenu}`, csv: (o) => (o.menu ? `${o.menu.dateMenu} ${Domain.services[o.menu.service].label}` : ''), cell: (o) => `<div class="cell-main"><div><span class="strong nowrap">${o.menu ? `${Domain.services[o.menu.service].label}, ${UI.formatDay(o.menu.dateMenu)}` : 'Repas'}</span><small>Commande n° ${o.idCommande}</small></div></div>` },
        { label: 'Plateau', csv: Domain.orderLines, cell: (o) => `<span class="cell-clip">${UI.esc(Domain.orderLines(o))}</span>` },
        { label: 'Passée le', sort: (o) => o.dateCommande, csv: (o) => o.dateCommande, cell: (o) => `<span class="nowrap">${UI.formatDateTime(o.dateCommande)}</span>` },
        { label: 'Total', align: 'right', sort: (o) => o.totalCredits, csv: (o) => o.totalCredits, cell: (o) => `<span class="num strong nowrap">${UI.credits(o.totalCredits)}</span>` },
        { label: 'Statut', csv: (o) => (o.statut === 'CONFIRMEE' ? 'Confirmée' : 'Annulée'), cell: (o) => Domain.orderTag(o.statut) },
        { label: 'Actions', align: 'right', actions: true, cell: (o) => (Domain.canCancel(o, o.menu) ? `<button type="button" class="btn btn-secondary btn-sm" data-action="order-cancel" data-id="${o.idCommande}">Annuler</button>` : '') },
      ],
      empty: { icon: 'shopping-bag', title: 'Aucune commande', text: 'Composez votre premier plateau pour un prochain service.', action: '<a class="btn btn-primary" href="#commande">Composer mon plateau</a>' },
    });
  },
});

Pages.add('promos', {
  title: 'Promotions et événements',
  async render(root) {
    root.innerHTML = `
      <div class="page-head"><div><h1>Promotions et événements</h1><p>Les offres du moment et les rendez-vous du campus.</p></div></div>
      <div class="section-bar" style="margin-top:0"><h2>Promotions en cours</h2></div><div class="offers" id="promos"><div class="card">${UI.skeletonRows(3)}</div></div>
      <div class="section-bar"><h2>Événements à venir</h2></div><div class="offers" id="events"><div class="card">${UI.skeletonRows(3)}</div></div>`;
    const fill = async (box, load, card, empty) => {
      try {
        const list = await load();
        box.innerHTML = list.length ? list.map(card).join('') : UI.emptyState({ ...empty, compact: true });
      } catch (err) {
        box.innerHTML = '<div class="card" style="grid-column:1/-1"></div>';
        UI.showError(box.firstElementChild, err, () => fill(box, load, card, empty));
      }
    };
    fill(root.querySelector('#promos'), () => API.getPromotions(false), (p) => `
      <article class="card offer"><span class="offer-mark">-${p.tauxReduction} %</span><div><h3>${UI.esc(p.titre)}</h3><p>${UI.esc(p.description || '')}</p><span class="offer-meta">${UI.icon('calendar-days')}Jusqu'au ${UI.formatDate(p.dateFin)}</span></div></article>`,
    { icon: 'tag', title: 'Aucune promotion en cours', text: 'Les prochaines offres seront affichées ici.' });
    fill(root.querySelector('#events'), () => API.getEvenements(false), (e) => `
      <article class="card offer"><span class="offer-mark is-date">${UI.parseDate(e.dateEvenement).getDate()}<small>${UI._date(e.dateEvenement, { month: 'short' })}</small></span><div><h3>${UI.esc(e.titre)}</h3><p>${UI.esc(e.description || '')}</p><span class="offer-meta">${UI.icon('clock')}${UI.formatDateTime(e.dateEvenement)}</span><span class="offer-meta">${UI.icon('map-pin')}${UI.esc(e.lieu || 'Restaurant universitaire')}</span></div></article>`,
    { icon: 'party-popper', title: 'Aucun événement programmé', text: 'Les prochains rendez-vous seront annoncés ici.' });
  },
});

Pages.add('profil', { title: 'Paramètres', render: (root) => renderAccountPage(root) });

Actions.register({
  print: () => window.print(),
  'order-cancel': ({ id }) => Modal.confirm({
    title: 'Annuler cette commande ?', confirmLabel: 'Annuler la commande',
    text: `Les crédits de la commande n° ${id} seront remboursés sur votre solde.`,
    run: () => API.annulerCommande(id),
    done: () => {
      UI.toast('Commande annulée, crédits remboursés.');
      Student.refreshUser().catch(() => {});
      Pages.all.repas.table.reload();
    },
  }),
});
