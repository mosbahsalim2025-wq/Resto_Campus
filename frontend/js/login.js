/** Page de connexion */

(() => {
  const form = document.getElementById('loginForm');
  const homeOf = (user) => (user.role === 'ADMIN' ? 'pages/admin.html' : 'pages/student.html');
  let role = 'ETUDIANT';

  document.querySelectorAll('[data-icon]').forEach((node) => { node.outerHTML = UI.icon(node.dataset.icon); });
  document.querySelectorAll('[data-logo]').forEach((node) => { node.outerHTML = LOGO; });
  form.querySelector('.reveal').innerHTML = UI.icon('eye');

  const choice = segmented(document.getElementById('roleChoice'), {
    label: 'Type de compte', value: role, block: true,
    options: [{ value: 'ETUDIANT', label: 'Étudiant', icon: 'graduation-cap' }, { value: 'ADMIN', label: 'Administrateur', icon: 'shield-check' }],
    onChange: (value) => setRole(value),
  });

  function setRole(value) {
    role = value;
    choice.select(value);
    form.elements.email.placeholder = value === 'ADMIN' ? 'admin@uniresto.tn' : 'prenom.nom@etudiant.tn';
  }

  Forms.bind(form, async ({ email, motDePasse }) => {
    const user = await API.login(email, motDePasse, role);
    sessionStorage.setItem('uniresto_user', JSON.stringify(user));
    window.location.href = homeOf(user);
  });

  // Comptes de démonstration du fichier sql/data.sql
  Actions.register({
    'fill-demo': (data) => {
      setRole(data.role);
      form.elements.email.value = data.email;
      form.elements.motDePasse.value = data.password;
      ['email', 'motDePasse'].forEach((name) => Forms.setError(form, name, ''));
      form.querySelector('[type="submit"]').focus();
    },
  });

  // Déjà connecté : on rejoint directement son espace
  API.getMe().then((user) => { if (user?.role) window.location.href = homeOf(user); }).catch(() => {});
})();
