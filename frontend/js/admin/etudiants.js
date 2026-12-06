
const StudentForm = {
  fields: (creating) => [
    ...(creating ? [{ name: 'matricule', label: 'Matricule', required: true, maxlength: 20, placeholder: 'ETU-2026-042' }] : []),
    { name: 'prenom', label: 'Prénom', required: true, maxlength: 60, half: true },
    { name: 'nom', label: 'Nom', required: true, maxlength: 60, half: true },
    { name: 'email', label: 'Adresse e-mail universitaire', type: 'email', required: true, maxlength: 120, placeholder: 'prenom.nom@etudiant.tn' },
    ...(creating ? [{ name: 'motDePasse', label: 'Mot de passe provisoire', type: 'password', required: true, minlength: 8, value: 'password', autocomplete: 'new-password', help: "8 caractères au minimum. L'étudiant pourra le changer dans ses paramètres." }] : []),
  ],
  saved(message) {
    Store.invalidate('students', 'stats', 'orders', 'ordersWithMenus', 'transactions');
    UI.toast(message);
    Pages.all.etudiants.table?.reload();
  },
  create() {
    Modal.form({
      title: 'Nouvel étudiant', description: 'Le compte est actif dès sa création, avec un solde de 0 crédit.', submitLabel: "Créer l'étudiant",
      fields: this.fields(true),
      values: { matricule: `ETU-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}` },
      onSubmit: async (data) => {
        await API.createEtudiant(data);
        this.saved(`Le compte de ${data.prenom} ${data.nom} a été créé.`);
      },
    });
  },
  edit(student) {
    Modal.form({
      title: "Modifier l'étudiant", description: `Matricule ${student.matricule}`, submitLabel: 'Enregistrer',
      fields: this.fields(false), values: student,
      onSubmit: async ({ nom, prenom, email }) => {
        await API.updateEtudiant(student.idUtilisateur, { nom, prenom, email });
        this.saved('Modifications enregistrées.');
      },
    });
  },
  toggle(student) {
    const suspend = student.statut === 'ACTIF';
    Modal.confirm({
      title: suspend ? 'Suspendre ce compte ?' : 'Réactiver ce compte ?',
      text: suspend
        ? `${UI.fullName(student)} ne pourra plus se connecter ni commander. Le solde et l'historique sont conservés.`
        : `${UI.fullName(student)} pourra de nouveau se connecter et commander.`,
      confirmLabel: suspend ? 'Suspendre' : 'Réactiver', danger: suspend,
      run: () => (suspend ? API.suspendreEtudiant(student.idUtilisateur) : API.reactiverEtudiant(student.idUtilisateur)),
      done: () => this.saved(suspend ? 'Compte suspendu.' : 'Compte réactivé.'),
    });
  },
  async details(student) {
    const dialog = Modal.open({
      title: UI.fullName(student), description: student.email, size: 'wide',
      body: `<div class="dialog-body">
        <dl class="facts">
          <div><dt>Matricule</dt><dd>${UI.esc(student.matricule)}</dd></div>
          <div><dt>Solde</dt><dd>${UI.credits(student.soldeCredits)}</dd></div>
          <div><dt>Statut</dt><dd>${StudentForm.status(student)}</dd></div>
          <div><dt>Inscription</dt><dd>${UI.formatDate(student.dateCreation)}</dd></div>
        </dl><div data-history>${UI.skeletonRows(5)}</div></div>`,
      footer: `<div class="dialog-foot"><a class="btn btn-secondary" href="#paiements?q=${encodeURIComponent(student.matricule)}">Tous ses mouvements</a><button type="button" class="btn btn-primary" data-action="credit-student" data-id="${student.idUtilisateur}">${UI.icon('coins')}<span>Créditer</span></button></div>`,
    });
    const zone = dialog.querySelector('[data-history]');
    const load = async () => {
      try {
        const [orders, moves] = await Promise.all([API.getHistoriqueRepas(student.idUtilisateur), API.getHistoriqueCredits(student.idUtilisateur)]);
        const line = (left, right) => `<li><span>${left}</span><span class="nowrap">${right}</span></li>`;
        zone.innerHTML = `
          <h3 class="sub-title">Dernières commandes</h3>
          ${orders.length ? `<ul class="receipt">${orders.slice(0, 4).map((o) => line(`${UI.esc(Domain.orderLines(o))}<br><small class="muted">${UI.formatDateTime(o.dateCommande)}</small>`, `${Domain.orderTag(o.statut)} <b class="num">${o.totalCredits}</b>`)).join('')}</ul>` : '<p class="muted">Aucune commande.</p>'}
          <h3 class="sub-title">Derniers mouvements de crédits</h3>
          ${moves.length ? `<ul class="receipt">${moves.slice(0, 4).map((m) => line(`${UI.esc(m.motif || '-')}<br><small class="muted">${UI.formatDateTime(m.dateOperation)}</small>`, Domain.amount(m.montant))).join('')}</ul>` : '<p class="muted">Aucun mouvement.</p>'}`;
      } catch (err) { UI.showError(zone, err, load); }
    };
    load();
  },
  status: (s) => (s.statut === 'ACTIF' ? UI.tag('Actif', 'good', 'check') : UI.tag('Suspendu', 'bad', 'ban')),
};

Pages.add('etudiants', {
  title: 'Gestion des étudiants',

  render(root, params) {
    root.innerHTML = `
      <div class="page-head">
        <div><h1>Gestion des étudiants</h1><p>Créez les comptes, suivez les soldes et gérez les accès au restaurant.</p></div>
        <div class="page-actions"><button type="button" class="btn btn-primary" data-action="student-create">${UI.icon('plus')}<span>Nouvel étudiant</span></button></div>
      </div>
      <section></section>`;
    this.table = new DataTable(root.querySelector('section'), {
      load: () => Store.students(),
      query: params.q,
      search: (s) => `${s.prenom} ${s.nom} ${s.prenom} ${s.matricule} ${s.email}`,
      searchLabel: 'Nom, matricule ou e-mail',
      unit: ['étudiant', 'étudiants'],
      csvName: 'etudiants',
      filters: [
        { name: 'statut', label: 'Tous les statuts', options: [{ value: 'ACTIF', label: 'Actif' }, { value: 'SUSPENDU', label: 'Suspendu' }], test: (s, v) => s.statut === v },
        { name: 'solde', label: 'Tous les soldes', value: params.solde, options: [{ value: 'bas', label: 'Solde inférieur à 5' }, { value: 'ok', label: 'Solde de 5 ou plus' }], test: (s, v) => (v === 'bas') === (s.soldeCredits < 5) },
      ],
      columns: [
        { label: 'Étudiant', title: true, sort: (s) => `${s.nom} ${s.prenom}`, csv: (s) => UI.fullName(s), cell: (s) => `<div class="cell-main">${UI.avatar(s)}<div><span class="strong">${UI.esc(UI.fullName(s))}</span><small>${UI.esc(s.email)}</small></div></div>` },
        { label: 'E-mail', hidden: true, csv: (s) => s.email, cell: () => '' },
        { label: 'Matricule', sort: (s) => s.matricule, csv: (s) => s.matricule, cell: (s) => `<span class="num nowrap">${UI.esc(s.matricule || '-')}</span>` },
        { label: 'Solde', align: 'right', sort: (s) => s.soldeCredits, csv: (s) => s.soldeCredits, cell: (s) => `<span class="num strong nowrap">${UI.credits(s.soldeCredits)}</span>` },
        { label: 'Statut', sort: (s) => s.statut, csv: (s) => (s.statut === 'ACTIF' ? 'Actif' : 'Suspendu'), cell: StudentForm.status },
        { label: 'Inscription', sort: (s) => s.dateCreation, csv: (s) => s.dateCreation, cell: (s) => `<span class="nowrap">${UI.formatDate(s.dateCreation)}</span>` },
        {
          label: 'Actions', align: 'right', actions: true,
          cell: (s) => `<div class="row-actions">
            ${rowAction('student-details', s.idUtilisateur, 'eye', 'Voir la fiche')}
            ${rowAction('credit-student', s.idUtilisateur, 'coins', 'Créditer')}
            ${rowAction('student-edit', s.idUtilisateur, 'pencil', 'Modifier')}
            ${s.statut === 'ACTIF' ? rowAction('student-toggle', s.idUtilisateur, 'ban', 'Suspendre', 'danger') : rowAction('student-toggle', s.idUtilisateur, 'rotate-ccw', 'Réactiver', 'good')}
          </div>`,
        },
      ],
      empty: { icon: 'graduation-cap', title: 'Aucun étudiant inscrit', text: 'Créez un premier compte pour que les étudiants puissent commander.', action: '<button type="button" class="btn btn-primary" data-action="student-create">Nouvel étudiant</button>' },
    });
  },
});

const withStudent = (task) => async ({ id }) => {
  const student = (await Store.students()).find((s) => String(s.idUtilisateur) === id);
  if (student) task(student);
};
Actions.register({
  'student-create': () => StudentForm.create(),
  'student-details': withStudent((s) => StudentForm.details(s)),
  'student-edit': withStudent((s) => StudentForm.edit(s)),
  'student-toggle': withStudent((s) => StudentForm.toggle(s)),
});
