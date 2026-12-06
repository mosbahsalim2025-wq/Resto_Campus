

const CreditForm = {
  async open(idEtudiant) {
    let students;
    try { students = await Store.students(); } catch (err) { UI.toast(err.message, 'error'); return; }
    document.querySelectorAll('dialog[open]').forEach((d) => d.close());
    let direction = 1;
    let student = null;

    Modal.form({
      title: 'Opération de crédits', description: "Le mouvement est enregistré dans l'historique de l'étudiant.",
      submitLabel: "Valider l'opération", allowOverflow: true,
      extra: `
        <div class="field" id="creditStudent"></div>
        <div class="field"><span class="label">Opération</span><div id="creditDirection"></div></div>
        ${Forms.field({ name: 'montant', label: 'Montant en crédits', type: 'number', required: true, min: 1, step: 1, placeholder: '20' })}
        <div class="field" style="margin-top:-10px"><div class="chips">${[10, 20, 50, 100].map((n) => `<button type="button" class="chip" data-amount="${n}">${n}</button>`).join('')}</div></div>
        ${Forms.field({ name: 'motif', label: 'Motif', required: true, maxlength: 200, placeholder: 'Recharge bourse universitaire, semestre 1' })}
        <div class="field"><div class="notice" id="creditPreview" hidden>${UI.icon('wallet')}<span></span></div></div>`,
      onReady: (form) => {
        const preview = form.querySelector('#creditPreview');
        const refresh = () => {
          const amount = Number(form.elements.montant.value) || 0;
          preview.hidden = !student;
          if (!student) return;
          const after = student.soldeCredits + direction * amount;
          preview.classList.toggle('notice-bad', after < 0);
          preview.querySelector('span').textContent = after < 0
            ? `Retrait impossible : le solde est de ${UI.credits(student.soldeCredits)}.`
            : `Solde actuel : ${UI.credits(student.soldeCredits)}. Après l'opération : ${UI.credits(after)}.`;
        };
        new Combo(form.querySelector('#creditStudent'), {
          name: 'idEtudiant', label: 'Étudiant', placeholder: 'Rechercher un nom ou un matricule', value: idEtudiant ?? null,
          options: students.map((s) => ({ value: s.idUtilisateur, label: UI.fullName(s), hint: `${s.matricule}, ${UI.credits(s.soldeCredits)}`, search: `${s.matricule} ${s.email}` })),
          onChange: (option) => { student = option && students.find((s) => s.idUtilisateur === option.value); refresh(); },
        });
        segmented(form.querySelector('#creditDirection'), {
          label: 'Opération', value: '1', block: true,
          options: [{ value: '1', label: 'Ajouter', icon: 'plus' }, { value: '-1', label: 'Retirer', icon: 'minus' }],
          onChange: (value) => { direction = Number(value); refresh(); },
        });
        form.querySelectorAll('[data-amount]').forEach((chip) => chip.addEventListener('click', () => {
          form.elements.montant.value = chip.dataset.amount;
          Forms.setError(form, 'montant', '');
          refresh();
        }));
        form.elements.montant.addEventListener('input', refresh);
        if (idEtudiant != null) form.elements.montant.focus();
      },
      onSubmit: async ({ montant, motif }) => {
        await API.ajusterCredits(student.idUtilisateur, direction * Number(montant), motif);
        Store.invalidate('students', 'stats', 'orders', 'ordersWithMenus', 'transactions');
        UI.toast(`${UI.credits(montant)} ${direction > 0 ? 'ajoutés au' : 'retirés du'} compte de ${UI.fullName(student)}.`);
        Shell.route();
      },
    });
  },
};
Actions.register({ 'credit-student': ({ id }) => CreditForm.open(id ? Number(id) : null) });

Pages.add('paiements', {
  title: 'Gestion des paiements',

  render(root, params) {
    root.innerHTML = `
      <div class="page-head">
        <div><h1>Gestion des paiements</h1><p>Recharges, retraits, repas payés et remboursements de tous les étudiants, en crédits.</p></div>
        <div class="page-actions"><button type="button" class="btn btn-primary" data-action="credit-student">${UI.icon('plus')}<span>Nouvelle opération</span></button></div>
      </div>
      <section class="grid cols-4" style="margin-bottom:16px" id="payKpis"></section>
      <section id="payTable"></section>`;

    const kpis = root.querySelector('#payKpis');
    const paint = (v) => {
      kpis.innerHTML = [
        kpiCard({ icon: 'coins', label: 'Crédits distribués', value: v?.given, foot: 'Total des recharges' }),
        kpiCard({ icon: 'utensils', label: 'Dépensés en repas', value: v?.spent, foot: 'Commandes confirmées et annulées' }),
        kpiCard({ icon: 'rotate-ccw', label: 'Remboursés', value: v?.refunded, foot: 'Commandes annulées' }),
        kpiCard({ icon: 'wallet', label: 'En circulation', value: v?.balance, foot: 'Somme des soldes étudiants' }),
      ].join('');
    };
    paint();
    Promise.all([Store.stats(), Store.transactions(), Store.students()]).then(([stats, list, students]) => {
      const sum = (type) => Math.abs(list.filter((t) => t.typeOperation === type).reduce((total, t) => total + t.montant, 0));
      paint({ given: stats.totalCreditsDistribues, spent: sum('REPAS'), refunded: sum('REMBOURSEMENT'), balance: students.reduce((total, s) => total + s.soldeCredits, 0) });
    }).catch(() => { kpis.hidden = true; });

    this.table = new DataTable(root.querySelector('#payTable'), {
      load: () => Store.transactions(),
      query: params.q,
      search: (t) => `${UI.fullName(t.etudiant)} ${t.etudiant.nom} ${t.etudiant.prenom} ${t.etudiant.matricule} ${t.motif}`,
      searchLabel: 'Étudiant, matricule ou motif',
      unit: ['mouvement', 'mouvements'],
      csvName: 'paiements',
      filters: [{ name: 'type', label: 'Toutes les opérations', options: Object.entries(Domain.operations).map(([value, o]) => ({ value, label: o.label })), test: (t, v) => t.typeOperation === v }],
      columns: [
        { label: 'Étudiant', title: true, sort: (t) => `${t.etudiant.nom} ${t.etudiant.prenom}`, csv: (t) => UI.fullName(t.etudiant), cell: (t) => `<div class="cell-main">${UI.avatar(t.etudiant)}<div><span class="strong">${UI.esc(UI.fullName(t.etudiant))}</span><small>${UI.esc(t.etudiant.matricule)}</small></div></div>` },
        { label: 'Matricule', hidden: true, csv: (t) => t.etudiant.matricule, cell: () => '' },
        { label: 'Opération', sort: (t) => t.typeOperation, csv: (t) => Domain.operations[t.typeOperation]?.label, cell: (t) => Domain.operationTag(t.typeOperation) },
        { label: 'Motif', csv: (t) => t.motif, cell: (t) => `<span class="cell-clip">${UI.esc(t.motif || '-')}</span>` },
        { label: 'Date', sort: (t) => t.dateOperation, csv: (t) => t.dateOperation, cell: (t) => `<span class="nowrap">${UI.formatDateTime(t.dateOperation)}</span>` },
        { label: 'Montant', align: 'right', sort: (t) => t.montant, csv: (t) => t.montant, cell: (t) => Domain.amount(t.montant) },
        { label: 'Solde après', align: 'right', sort: (t) => t.soldeApres, csv: (t) => t.soldeApres, cell: (t) => `<span class="num">${UI.num(t.soldeApres)}</span>` },
      ],
      empty: { icon: 'wallet', title: 'Aucun mouvement de crédits', text: 'Créditez un étudiant pour enregistrer la première opération.', action: '<button type="button" class="btn btn-primary" data-action="credit-student">Nouvelle opération</button>' },
    });
  },
});
