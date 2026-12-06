

const MealForm = {
  open(meal) {
    Modal.form({
      title: meal ? 'Modifier le repas' : 'Nouveau repas',
      description: meal ? '' : 'Il sera proposé dès la composition du prochain menu.',
      submitLabel: meal ? 'Enregistrer' : 'Créer le repas',
      values: meal || { categorie: 'PLAT', coutCredits: 4 },
      fields: [
        { name: 'nom', label: 'Nom du repas', required: true, maxlength: 100, placeholder: 'Couscous au poisson' },
        { name: 'categorie', label: 'Catégorie', type: 'select', required: true, half: 'keep', options: Object.entries(Domain.categories).map(([value, c]) => ({ value, label: c.label })) },
        { name: 'coutCredits', label: 'Prix en crédits', type: 'number', required: true, min: 1, step: 1, half: 'keep' },
        { name: 'description', label: 'Description', type: 'textarea', rows: 3, maxlength: 255, placeholder: 'Ingrédients et préparation' },
      ],
      onSubmit: async (data) => {
        const payload = { ...data, coutCredits: Number(data.coutCredits) };
        if (meal) await API.updateRepas(meal.idRepas, payload); else await API.createRepas(payload);
        this.saved(meal ? 'Modifications enregistrées.' : `${data.nom} a été ajouté au catalogue.`);
      },
    });
  },
  saved(message) {
    Object.keys(Store.cache).filter((k) => k.startsWith('week-')).forEach((k) => delete Store.cache[k]);
    Store.invalidate('meals', 'stats');
    UI.toast(message);
    Pages.all.repas.table?.reload();
  },
};

const withMeal = (task) => async ({ id }, button) => {
  const meal = (await Store.meals()).find((m) => String(m.idRepas) === id);
  if (meal) task(meal, button);
};
Actions.register({
  'meal-create': () => MealForm.open(),
  'meal-edit': withMeal((meal) => MealForm.open(meal)),
  'meal-toggle': withMeal(async (meal, button) => {
    button.disabled = true;
    try {
      await (meal.actif ? API.desactiverRepas(meal.idRepas) : API.activerRepas(meal.idRepas));
      MealForm.saved(meal.actif ? `${meal.nom} est désactivé. L'historique est conservé.` : `${meal.nom} est de nouveau disponible.`);
    } catch (err) {
      button.disabled = false;
      UI.toast(err.message, 'error');
    }
  }),
});

Pages.add('repas', {
  title: 'Gestion des repas',

  render(root, params) {
    root.innerHTML = `
      <div class="page-head">
        <div><h1>Gestion des repas</h1><p>Le catalogue des entrées, plats, desserts et boissons, avec leur prix en crédits.</p></div>
        <div class="page-actions"><button type="button" class="btn btn-primary" data-action="meal-create">${UI.icon('plus')}<span>Nouveau repas</span></button></div>
      </div>
      <section></section>`;
    this.table = new DataTable(root.querySelector('section'), {
      load: () => Store.meals(),
      query: params.q,
      search: (m) => `${m.nom} ${m.description || ''} ${Domain.categories[m.categorie]?.label}`,
      searchLabel: 'Nom ou ingrédient',
      unit: ['repas', 'repas'],
      csvName: 'repas',
      filters: [
        { name: 'categorie', label: 'Toutes les catégories', options: Object.entries(Domain.categories).map(([value, c]) => ({ value, label: c.plural })), test: (m, v) => m.categorie === v },
        { name: 'actif', label: 'Tous les statuts', options: [{ value: 'oui', label: 'Disponible' }, { value: 'non', label: 'Désactivé' }], test: (m, v) => m.actif === (v === 'oui') },
      ],
      columns: [
        { label: 'Repas', title: true, sort: (m) => m.nom, csv: (m) => m.nom, cell: (m) => `<span class="strong">${UI.esc(m.nom)}</span>` },
        { label: 'Catégorie', sort: (m) => m.categorie, csv: (m) => Domain.categories[m.categorie]?.label, cell: (m) => UI.category(m.categorie) },
        { label: 'Description', csv: (m) => m.description, cell: (m) => `<span class="cell-clip">${UI.esc(m.description || '-')}</span>` },
        { label: 'Prix', align: 'right', sort: (m) => m.coutCredits, csv: (m) => m.coutCredits, cell: (m) => `<span class="num strong nowrap">${UI.credits(m.coutCredits)}</span>` },
        { label: 'Statut', sort: (m) => String(m.actif), csv: (m) => (m.actif ? 'Disponible' : 'Désactivé'), cell: (m) => (m.actif ? UI.tag('Disponible', 'good', 'check') : UI.tag('Désactivé', '', 'ban')) },
        {
          label: 'Actions', align: 'right', actions: true,
          cell: (m) => `<div class="row-actions">${rowAction('meal-edit', m.idRepas, 'pencil', 'Modifier')}${m.actif ? rowAction('meal-toggle', m.idRepas, 'ban', 'Désactiver', 'danger') : rowAction('meal-toggle', m.idRepas, 'rotate-ccw', 'Réactiver', 'good')}</div>`,
        },
      ],
      empty: { icon: 'utensils', title: 'Le catalogue est vide', text: 'Ajoutez un premier repas pour pouvoir composer des menus.', action: '<button type="button" class="btn btn-primary" data-action="meal-create">Nouveau repas</button>' },
    });
  },
});
