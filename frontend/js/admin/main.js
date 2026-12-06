
Shell.start({
  role: 'ADMIN',
  space: 'Administration',
  home: 'dashboard',
  settingsPage: 'parametres',
  nav: [
    { items: [{ page: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard' }] },
    {
      title: 'Gestion',
      items: [
        { page: 'etudiants', label: 'Étudiants', icon: 'graduation-cap' },
        { page: 'repas', label: 'Repas', icon: 'utensils' },
        { page: 'menus', label: 'Menus', icon: 'calendar-days' },
        { page: 'commandes', label: 'Commandes', icon: 'shopping-bag' },
        { page: 'paiements', label: 'Paiements', icon: 'wallet' },
        { page: 'personnel', label: 'Personnel', icon: 'users' },
      ],
    },
    {
      title: 'Communication',
      items: [
        { page: 'promotions', label: 'Promotions', icon: 'tag' },
        { page: 'evenements', label: 'Événements', icon: 'party-popper' },
      ],
    },
    {
      title: 'Suivi',
      items: [
        { page: 'statistiques', label: 'Statistiques et rapports', icon: 'chart-column' },
        { page: 'parametres', label: 'Paramètres', icon: 'settings' },
      ],
    },
  ],

  async search() {
    const [students, meals, orders] = await Promise.all([Store.students(), Store.meals(), Store.orders()]);
    return [
      ...students.map((s) => ({ group: 'Étudiants', label: UI.fullName(s), hint: `${s.matricule}, ${s.email}`, icon: 'graduation-cap', href: `#etudiants?q=${encodeURIComponent(s.matricule)}` })),
      ...meals.map((m) => ({ group: 'Repas', label: m.nom, hint: `${Domain.categories[m.categorie]?.label}, ${UI.credits(m.coutCredits)}`, icon: Domain.categories[m.categorie]?.icon, href: `#repas?q=${encodeURIComponent(m.nom)}` })),
      ...orders.map((o) => ({ group: 'Commandes', label: `Commande n° ${o.idCommande}`, hint: `${UI.fullName(o.etudiant)}, ${UI.credits(o.totalCredits)}`, icon: 'shopping-bag', href: `#commandes?q=${o.idCommande}` })),
    ];
  },

  async notifications() {
    const today = UI.today();
    const tomorrow = UI.isoDate(UI.addDays(new Date(), 1));
    const inDays = (n) => UI.isoDate(UI.addDays(new Date(), n));
    const [students, promotions, events, week, next] = await Promise.all([
      Store.students(), Store.promotions(), Store.events(),
      Store.week(UI.getCurrentMonday()), Store.week(UI.isoDate(UI.mondayOf(UI.addDays(new Date(), 1)))),
    ]);
    const list = [];
    [[today, "aujourd'hui"], [tomorrow, 'demain']].forEach(([date, label]) => {
      const missing = Object.keys(Domain.services).filter((s) => ![...week, ...next].some((m) => m.dateMenu === date && m.service === s));
      if (missing.length) list.push({ id: `menu-${date}-${missing.length}`, icon: 'calendar-plus', tone: 'warn', title: `Menu à composer pour ${label}`, text: `${missing.map((s) => Domain.services[s].label).join(' et ')} : aucun repas publié.`, href: '#menus' });
    });
    const low = students.filter((s) => s.statut === 'ACTIF' && s.soldeCredits < 5);
    if (low.length) list.push({ id: `low-${low.map((s) => s.idUtilisateur).join('-')}`, icon: 'wallet', tone: 'bad', title: `${UI.plural(low.length, 'solde')} inférieur${low.length > 1 ? 's' : ''} à 5 crédits`, text: low.slice(0, 3).map(UI.fullName).join(', ') + (low.length > 3 ? ` et ${low.length - 3} de plus` : ''), href: '#etudiants?solde=bas' });
    promotions.filter((p) => p.actif && p.dateDebut <= today && p.dateFin >= today && p.dateFin <= inDays(3))
      .forEach((p) => list.push({ id: `promo-${p.idPromotion}-${p.dateFin}`, icon: 'tag', tone: 'flat', title: `${p.titre} se termine bientôt`, text: `Dernier jour : ${UI.formatLongDay(p.dateFin)}.`, href: '#promotions' }));
    events.filter((e) => e.dateEvenement.slice(0, 10) >= today && e.dateEvenement.slice(0, 10) <= inDays(7))
      .forEach((e) => list.push({ id: `event-${e.idEvenement}-${e.dateEvenement}`, icon: 'party-popper', title: e.titre, text: UI.formatDateTime(e.dateEvenement), href: '#evenements' }));
    return list;
  },
});
