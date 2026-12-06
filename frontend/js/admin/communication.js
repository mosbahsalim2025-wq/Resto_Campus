

const PromoForm = {
  state(p) {
    if (!p.actif) return { code: 'off', tag: UI.tag('Désactivée', '', 'ban'), text: 'Désactivée' };
    if (p.dateDebut > UI.today()) return { code: 'next', tag: UI.tag('À venir', 'accent', 'clock'), text: 'À venir' };
    if (p.dateFin < UI.today()) return { code: 'done', tag: UI.tag('Terminée'), text: 'Terminée' };
    return { code: 'on', tag: UI.tag('En cours', 'good', 'check'), text: 'En cours' };
  },

  async open(promo) {
    let meals;
    try { meals = await Store.meals(); } catch (err) { UI.toast(err.message, 'error'); return; }
    Modal.form({
      title: promo ? 'Modifier la promotion' : 'Nouvelle promotion', description: 'La réduction est appliquée automatiquement aux commandes.',
      submitLabel: promo ? 'Enregistrer' : 'Créer la promotion',
      values: promo ? { ...promo, idRepas: promo.idRepas ?? '' } : { tauxReduction: 20, dateDebut: UI.today(), dateFin: UI.isoDate(UI.addDays(new Date(), 7)) },
      fields: [
        { name: 'titre', label: 'Titre', required: true, maxlength: 100, placeholder: 'Semaine du patrimoine' },
        { name: 'tauxReduction', label: 'Réduction (%)', type: 'number', required: true, min: 1, max: 100, step: 1, half: true },
        { name: 'idRepas', label: 'Repas concerné', type: 'select', half: true, options: [{ value: '', label: 'Tous les repas' }, ...meals.map((m) => ({ value: m.idRepas, label: m.nom }))] },
        { name: 'dateDebut', label: 'Début', type: 'date', required: true, half: 'keep' },
        { name: 'dateFin', label: 'Fin', type: 'date', required: true, half: 'keep' },
        { name: 'description', label: 'Description', maxlength: 255, placeholder: "Détails de l'offre" },
      ],
      onSubmit: async (data) => {
        if (data.dateFin < data.dateDebut) throw Forms.fieldError('dateFin', 'La fin doit suivre le début.');
        const payload = { ...data, tauxReduction: Number(data.tauxReduction), idRepas: data.idRepas ? Number(data.idRepas) : null };
        if (promo) await API.updatePromotion(promo.idPromotion, { ...payload, actif: promo.actif }); else await API.createPromotion(payload);
        this.saved(promo ? 'Modifications enregistrées.' : 'Promotion créée.');
      },
    });
  },

  async toggle(p, button) {
    button.disabled = true;
    try {
      await API.updatePromotion(p.idPromotion, { titre: p.titre, description: p.description || '', tauxReduction: p.tauxReduction, dateDebut: p.dateDebut, dateFin: p.dateFin, idRepas: p.idRepas ?? null, actif: !p.actif });
      this.saved(p.actif ? 'Promotion désactivée.' : 'Promotion réactivée.');
    } catch (err) {
      button.disabled = false;
      UI.toast(err.message, 'error');
    }
  },

  saved(message) {
    Store.invalidate('promotions');
    UI.toast(message);
    Pages.all.promotions.table?.reload();
  },
};

const withPromo = (task) => async ({ id }, button) => {
  const promo = (await Store.promotions()).find((p) => String(p.idPromotion) === id);
  if (promo) task(promo, button);
};
Actions.register({
  'promo-create': () => PromoForm.open(),
  'promo-edit': withPromo((p) => PromoForm.open(p)),
  'promo-toggle': withPromo((p, button) => PromoForm.toggle(p, button)),
  'promo-delete': withPromo((p) => Modal.confirm({
    title: 'Supprimer cette promotion ?', confirmLabel: 'Supprimer', text: `« ${p.titre} » ne sera plus appliquée aux nouvelles commandes.`,
    run: async () => {
      try { await API.deletePromotion(p.idPromotion); } catch (err) {
        throw /foreign key/i.test(err.message) ? new Error('Des commandes ont utilisé cette promotion : désactivez-la au lieu de la supprimer.') : err;
      }
    },
    done: () => PromoForm.saved('Promotion supprimée.'),
  })),
});

Pages.add('promotions', {
  title: 'Promotions',

  render(root) {
    root.innerHTML = `
      <div class="page-head">
        <div><h1>Promotions</h1><p>Des réductions sur un repas précis ou sur toute la carte.</p></div>
        <div class="page-actions"><button type="button" class="btn btn-primary" data-action="promo-create">${UI.icon('plus')}<span>Nouvelle promotion</span></button></div>
      </div>
      <section></section>`;
    let meals = [];
    const target = (p) => (p.idRepas ? meals.find((m) => m.idRepas === p.idRepas)?.nom || `Repas n° ${p.idRepas}` : 'Tous les repas');
    this.table = new DataTable(root.querySelector('section'), {
      load: async () => {
        const [list, catalog] = await Promise.all([Store.promotions(), Store.meals()]);
        meals = catalog;
        return list;
      },
      search: (p) => `${p.titre} ${p.description || ''} ${target(p)}`,
      searchLabel: 'Titre ou repas',
      unit: ['promotion', 'promotions'],
      csvName: 'promotions',
      filters: [{ name: 'etat', label: 'Tous les statuts', options: [{ value: 'on', label: 'En cours' }, { value: 'next', label: 'À venir' }, { value: 'done', label: 'Terminée' }, { value: 'off', label: 'Désactivée' }], test: (p, v) => PromoForm.state(p).code === v }],
      columns: [
        { label: 'Promotion', title: true, sort: (p) => p.titre, csv: (p) => p.titre, cell: (p) => `<div class="cell-main"><div><span class="strong">${UI.esc(p.titre)}</span><small>${UI.esc(p.description || '')}</small></div></div>` },
        { label: 'Réduction', align: 'right', sort: (p) => p.tauxReduction, csv: (p) => `${p.tauxReduction} %`, cell: (p) => `<span class="num strong">${p.tauxReduction} %</span>` },
        { label: 'Repas concerné', sort: target, csv: target, cell: (p) => UI.esc(target(p)) },
        { label: 'Période', sort: (p) => p.dateDebut, csv: (p) => `${p.dateDebut} au ${p.dateFin}`, cell: (p) => `<span class="nowrap">${UI.formatDate(p.dateDebut)} au ${UI.formatDate(p.dateFin)}</span>` },
        { label: 'Statut', sort: (p) => PromoForm.state(p).text, csv: (p) => PromoForm.state(p).text, cell: (p) => PromoForm.state(p).tag },
        { label: 'Actions', align: 'right', actions: true, cell: (p) => `<div class="row-actions">${rowAction('promo-edit', p.idPromotion, 'pencil', 'Modifier')}${p.actif ? rowAction('promo-toggle', p.idPromotion, 'ban', 'Désactiver') : rowAction('promo-toggle', p.idPromotion, 'rotate-ccw', 'Réactiver', 'good')}${rowAction('promo-delete', p.idPromotion, 'trash-2', 'Supprimer', 'danger')}</div>` },
      ],
      empty: { icon: 'tag', title: 'Aucune promotion', text: 'Créez une offre pour mettre un repas en avant.', action: '<button type="button" class="btn btn-primary" data-action="promo-create">Nouvelle promotion</button>' },
    });
  },
});



const EventForm = {
  open(event) {
    Modal.form({
      title: event ? "Modifier l'événement" : 'Nouvel événement', submitLabel: event ? 'Enregistrer' : "Publier l'événement",
      values: event ? { ...event, dateEvenement: event.dateEvenement.slice(0, 16).replace(' ', 'T') } : {},
      fields: [
        { name: 'titre', label: 'Titre', required: true, maxlength: 120, placeholder: 'Journée gastronomique tunisienne' },
        { name: 'dateEvenement', label: 'Date et heure', type: 'datetime-local', required: true, half: true },
        { name: 'lieu', label: 'Lieu', maxlength: 120, half: true, placeholder: 'Salle principale' },
        { name: 'description', label: 'Description', type: 'textarea', rows: 4 },
      ],
      onSubmit: async (data) => {
        if (event) await API.updateEvenement(event.idEvenement, { ...data, ...(event.imagePath ? { imagePath: event.imagePath } : {}) }); else await API.createEvenement(data);
        this.saved(event ? 'Modifications enregistrées.' : 'Événement publié.');
      },
    });
  },
  saved(message) {
    Store.invalidate('events');
    UI.toast(message);
    Pages.all.evenements.table?.reload();
  },
  isPast: (e) => UI.parseDate(e.dateEvenement) < new Date(),
};

const withEvent = (task) => async ({ id }) => {
  const event = (await Store.events()).find((e) => String(e.idEvenement) === id);
  if (event) task(event);
};
Actions.register({
  'event-create': () => EventForm.open(),
  'event-edit': withEvent((e) => EventForm.open(e)),
  'event-delete': withEvent((e) => Modal.confirm({
    title: 'Supprimer cet événement ?', confirmLabel: 'Supprimer', text: `« ${e.titre} » disparaîtra de l'espace étudiant.`,
    run: () => API.deleteEvenement(e.idEvenement),
    done: () => EventForm.saved('Événement supprimé.'),
  })),
});

Pages.add('evenements', {
  title: 'Événements',

  render(root) {
    root.innerHTML = `
      <div class="page-head">
        <div><h1>Événements</h1><p>Journées spéciales et repas à thème annoncés aux étudiants.</p></div>
        <div class="page-actions"><button type="button" class="btn btn-primary" data-action="event-create">${UI.icon('plus')}<span>Nouvel événement</span></button></div>
      </div>
      <section></section>`;
    this.table = new DataTable(root.querySelector('section'), {
      load: () => Store.events(),
      search: (e) => `${e.titre} ${e.lieu || ''} ${e.description || ''}`,
      searchLabel: 'Titre ou lieu',
      unit: ['événement', 'événements'],
      csvName: 'evenements',
      filters: [{ name: 'quand', label: 'Toutes les dates', options: [{ value: 'next', label: 'À venir' }, { value: 'past', label: 'Passé' }], test: (e, v) => (v === 'past') === EventForm.isPast(e) }],
      columns: [
        { label: 'Événement', title: true, sort: (e) => e.titre, csv: (e) => e.titre, cell: (e) => `<span class="strong">${UI.esc(e.titre)}</span>` },
        { label: 'Date', sort: (e) => e.dateEvenement, csv: (e) => e.dateEvenement, cell: (e) => `<span class="nowrap">${UI.formatDateTime(e.dateEvenement)}</span>` },
        { label: 'Lieu', sort: (e) => e.lieu, csv: (e) => e.lieu, cell: (e) => UI.esc(e.lieu || '-') },
        { label: 'Description', csv: (e) => e.description, cell: (e) => `<span class="cell-clip">${UI.esc(e.description || '-')}</span>` },
        { label: 'Statut', csv: (e) => (EventForm.isPast(e) ? 'Passé' : 'À venir'), cell: (e) => (EventForm.isPast(e) ? UI.tag('Passé') : UI.tag('À venir', 'accent', 'clock')) },
        { label: 'Actions', align: 'right', actions: true, cell: (e) => `<div class="row-actions">${rowAction('event-edit', e.idEvenement, 'pencil', 'Modifier')}${rowAction('event-delete', e.idEvenement, 'trash-2', 'Supprimer', 'danger')}</div>` },
      ],
      empty: { icon: 'party-popper', title: 'Aucun événement programmé', text: 'Annoncez un repas à thème ou une journée spéciale.', action: '<button type="button" class="btn btn-primary" data-action="event-create">Nouvel événement</button>' },
    });
  },
});
