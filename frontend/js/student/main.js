/** Démarrage de l'espace étudiant : menu, recherche globale et notifications */

Shell.start({
  role: 'ETUDIANT',
  space: 'Espace étudiant',
  home: 'menu',
  settingsPage: 'profil',
  balance: true,
  nav: [
    {
      items: [
        { page: 'menu', label: 'Menu de la semaine', icon: 'calendar-days' },
        { page: 'commande', label: 'Composer mon plateau', icon: 'shopping-bag' },
        { page: 'repas', label: 'Mes commandes', icon: 'receipt-text' },
        { page: 'credits', label: 'Mes crédits', icon: 'wallet' },
        { page: 'promos', label: 'Promotions et événements', icon: 'tag' },
        { page: 'profil', label: 'Paramètres', icon: 'settings' },
      ],
    },
  ],

  async ready() {
    Student.promotions = await API.getPromotions(false).catch(() => []);
  },

  async search() {
    const week = await Student.week(UI.getCurrentMonday());
    return week.filter((m) => m.dateMenu >= UI.today()).flatMap((m) => m.repas.map((r) => ({
      group: 'Repas de la semaine', label: r.nom, hint: `${Domain.services[m.service].label}, ${UI.formatLongDay(m.dateMenu)}`,
      icon: Domain.categories[r.categorie]?.icon, href: `#menu?jour=${m.dateMenu}&service=${m.service}`,
    })));
  },

  async notifications() {
    const [promotions, events] = await Promise.all([API.getPromotions(false), API.getEvenements(false)]);
    const list = [];
    if (Shell.user.soldeCredits < 5) list.push({ id: `low-${Shell.user.soldeCredits}`, icon: 'wallet', tone: 'bad', title: 'Votre solde est bas', text: `Il vous reste ${UI.credits(Shell.user.soldeCredits)}. Contactez l'administration pour le recharger.`, href: '#credits' });
    promotions.forEach((p) => list.push({ id: `promo-${p.idPromotion}`, icon: 'tag', tone: 'warn', title: `${p.titre} : -${p.tauxReduction} %`, text: `Jusqu'au ${UI.formatLongDay(p.dateFin)}.`, href: '#promos' }));
    const soon = UI.isoDate(UI.addDays(new Date(), 14));
    events.filter((e) => e.dateEvenement.slice(0, 10) <= soon).forEach((e) => list.push({ id: `event-${e.idEvenement}`, icon: 'party-popper', title: e.titre, text: UI.formatDateTime(e.dateEvenement), href: '#promos' }));
    return list;
  },
});
