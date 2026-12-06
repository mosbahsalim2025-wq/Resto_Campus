

function renderAccountPage(root) {
  const { user } = Shell;
  const identity = [
    { name: 'prenom', label: 'Prénom', required: true, maxlength: 60, half: true, autocomplete: 'given-name' },
    { name: 'nom', label: 'Nom', required: true, maxlength: 60, half: true, autocomplete: 'family-name' },
    { name: 'email', label: 'Adresse e-mail', type: 'email', disabled: true, help: "L'adresse e-mail sert d'identifiant et ne peut pas être modifiée ici." },
  ];
  const security = [
    { name: 'ancien', label: 'Mot de passe actuel', type: 'password', required: true, autocomplete: 'current-password' },
    { name: 'nouveau', label: 'Nouveau mot de passe', type: 'password', required: true, minlength: 8, autocomplete: 'new-password', help: '8 caractères au minimum.' },
    { name: 'confirmation', label: 'Confirmer le nouveau mot de passe', type: 'password', required: true, autocomplete: 'new-password' },
  ];

  root.innerHTML = `
    <div class="page-head"><div><h1>Paramètres</h1><p>Vos informations, votre mot de passe et l'apparence de l'application.</p></div></div>
    <div class="grid cols-2" style="align-items:start">
      <section class="card">
        <div class="card-head"><h2>Identité</h2></div>
        <form class="card-body" id="identityForm"><div class="form-grid">${Forms.alert()}${identity.map((f) => Forms.field(f, user[f.name])).join('')}
          <div class="field"><button type="submit" class="btn btn-primary"><span>Enregistrer les modifications</span></button></div></div></form>
      </section>
      <section class="card">
        <div class="card-head"><h2>Mot de passe</h2></div>
        <form class="card-body" id="passwordForm"><div class="form-grid">${Forms.alert()}${security.map((f) => Forms.field(f)).join('')}
          <div class="field"><button type="submit" class="btn btn-primary"><span>Changer le mot de passe</span></button></div></div></form>
      </section>
      <section class="card" style="grid-column:1/-1">
        <div class="card-body setting"><div><h2>Apparence</h2><p>Ce choix est mémorisé dans ce navigateur.</p></div><div id="themeChoice"></div></div>
      </section>
    </div>`;

  Forms.bind(root.querySelector('#identityForm'), async ({ nom, prenom }) => {
    await API.changerNom(nom, prenom);
    Object.assign(user, { nom, prenom });
    Shell.updateUser();
    UI.toast('Modifications enregistrées.');
  });

  Forms.bind(root.querySelector('#passwordForm'), async ({ ancien, nouveau, confirmation }, form) => {
    if (nouveau !== confirmation) throw Forms.fieldError('confirmation', 'Les deux mots de passe sont différents.');
    try {
      await API.changerMotDePasse(ancien, nouveau);
    } catch (err) {
      throw err.status === 401 ? Forms.fieldError('ancien', err.message) : err;
    }
    form.reset();
    UI.toast('Mot de passe changé.');
  });

  const theme = segmented(root.querySelector('#themeChoice'), {
    label: "Thème de l'application", value: ThemeManager.current,
    options: [{ value: 'light', label: 'Clair', icon: 'sun' }, { value: 'dark', label: 'Sombre', icon: 'moon' }],
    onChange: (value) => ThemeManager.apply(value),
  });
  
  const follow = (e) => {
    if (root.isConnected) theme.select(e.detail); else document.removeEventListener('themechange', follow);
  };
  document.addEventListener('themechange', follow);
}
