/**
 * Pages étudiant : menu de la semaine et composition du plateau
 */

/** Menus, promotions et panier de l'étudiant connecté. */
const Student = {
  weeks: {},
  menus: {},
  promotions: [],
  cart: {}, // idRepas -> { repas, quantite, prix }
  slot: { date: null, service: new Date().getHours() < 15 ? 'DEJEUNER' : 'DINER' },

  async week(monday, force = false) {
    if (force || !this.weeks[monday]) this.weeks[monday] = await API.getMenuSemaine(monday);
    return this.weeks[monday];
  },
  async menuFor(date, service) {
    const list = await this.week(UI.isoDate(UI.mondayOf(UI.parseDate(date))));
    return list.find((m) => m.dateMenu === date && m.service === service) || null;
  },
  async menuById(id) {
    if (!this.menus[id]) this.menus[id] = await API.getMenuById(id);
    return this.menus[id];
  },
  price(repas) { return Domain.priceWith(repas, Domain.promoFor(this.promotions, repas.idRepas)); },

  async refreshUser() {
    Object.assign(Shell.user, await API.getMe());
    Shell.updateUser();
  },

  // ---------- Panier ----------
  get items() { return Object.values(this.cart); },
  get count() { return this.items.reduce((sum, i) => sum + i.quantite, 0); },
  get total() { return this.items.reduce((sum, i) => sum + i.quantite * i.prix, 0); },
  add(repas) {
    if (this.cart[repas.idRepas]) this.cart[repas.idRepas].quantite += 1;
    else this.cart[repas.idRepas] = { repas, quantite: 1, prix: this.price(repas) };
    this.updateBadge();
  },
  remove(id) {
    const item = this.cart[id];
    if (!item) return;
    item.quantite -= 1;
    if (item.quantite < 1) delete this.cart[id];
    this.updateBadge();
  },
  empty() { this.cart = {}; this.updateBadge(); },
  updateBadge() {
    const link = document.querySelector('[data-page-link="commande"]');
    link.querySelector('.side-count')?.remove();
    if (this.count) link.insertAdjacentHTML('beforeend', `<span class="side-count" aria-label="${UI.plural(this.count, 'repas', 'repas')} dans le plateau">${this.count}</span>`);
  },

  /** Carte d'un repas, avec le prix réellement facturé par le serveur. */
  mealCard(repas, canOrder = true) {
    const promo = Domain.promoFor(this.promotions, repas.idRepas);
    const price = Domain.priceWith(repas, promo);
    return `
      <article class="card meal">
        <div class="meal-top">${UI.category(repas.categorie)}${promo ? UI.tag(`-${promo.tauxReduction} %`, 'warn') : ''}</div>
        <h3>${UI.esc(repas.nom)}</h3>
        <p>${UI.esc(repas.description || '')}</p>
        <div class="meal-foot">
          <span class="price">${price !== repas.coutCredits ? `<s>${repas.coutCredits}</s>` : ''}${price} <small>${price < 2 ? 'crédit' : 'crédits'}</small></span>
          ${canOrder ? `<button type="button" class="btn btn-secondary btn-sm" data-action="meal-add" data-id="${repas.idRepas}" aria-label="Ajouter ${UI.esc(repas.nom)}">${UI.icon('plus')}<span>Ajouter</span></button>` : ''}
        </div>
      </article>`;
  },
};

// ===================== MENU DE LA SEMAINE =====================

Pages.add('menu', {
  title: 'Menu de la semaine',
  day: UI.today(),
  service: new Date().getHours() < 15 ? 'DEJEUNER' : 'DINER',
  next: false,

  render(root, params) {
    this.root = root;
    // Lien venant de la recherche : #menu?jour=2026-12-01&service=DINER
    if (params.jour && Domain.services[params.service]) Object.assign(this, { day: params.jour, service: params.service, next: false });
    root.innerHTML = `
      <div class="page-head">
        <div><h1>Bonjour ${UI.esc(Shell.user.prenom)}, que mange-t-on ?</h1><p>Choisissez un jour et un service pour voir les repas proposés.</p></div>
        <div class="page-actions"><a class="btn btn-primary" href="#commande">${UI.icon('shopping-bag')}<span>Composer mon plateau</span></a></div>
      </div>
      <div class="section-bar" style="margin-top:0"><div id="weekChoice"></div></div>
      <div class="day-tabs" id="dayTabs" role="group" aria-label="Jour"></div>
      <div class="meal-tools"><div id="serviceTabs"></div>
        <div class="table-search">${UI.icon('search')}<input type="search" class="input" id="mealSearch" placeholder="Rechercher un repas" aria-label="Rechercher un repas"></div></div>
      <div class="meals" id="meals"></div>`;

    segmented(root.querySelector('#weekChoice'), {
      label: 'Semaine', value: this.next ? 'next' : 'now', options: [{ value: 'now', label: 'Cette semaine' }, { value: 'next', label: 'Semaine prochaine' }],
      onChange: (value) => {
        this.next = value === 'next';
        this.day = this.next ? UI.isoDate(this.monday) : UI.today();
        this.load();
      },
    });
    segmented(root.querySelector('#serviceTabs'), {
      label: 'Service', value: this.service, options: Object.entries(Domain.services).map(([value, s]) => ({ value, label: s.label, icon: s.icon })),
      onChange: (value) => { this.service = value; root.querySelector('#mealSearch').value = ''; this.paint(); },
    });
    root.querySelector('#dayTabs').addEventListener('click', (e) => {
      const tab = e.target.closest('[data-day]');
      if (!tab) return;
      this.day = tab.dataset.day;
      root.querySelector('#mealSearch').value = '';
      root.querySelectorAll('[data-day]').forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
      this.paint();
    });
    root.querySelector('#mealSearch').addEventListener('input', () => this.paint());
    this.load();
  },

  get monday() { return UI.addDays(UI.mondayOf(new Date()), this.next ? 7 : 0); },

  async load() {
    const { root } = this;
    const meals = root.querySelector('#meals');
    const monday = UI.isoDate(this.monday);
    meals.innerHTML = Array.from({ length: 4 }, () => `<div class="card">${UI.skeletonRows(4)}</div>`).join('');
    this.menus = [];
    this.paintDays();
    try {
      const menus = await Student.week(monday, true);
      if (monday !== UI.isoDate(this.monday)) return;
      this.menus = menus;
      this.paintDays();
      this.paint();
    } catch (err) {
      meals.innerHTML = '<div class="card" style="grid-column:1/-1"></div>';
      UI.showError(meals.firstElementChild, err, () => this.load());
    }
  },

  paintDays() {
    const tabs = this.root.querySelector('#dayTabs');
    tabs.innerHTML = Array.from({ length: 7 }, (_, i) => {
      const date = UI.addDays(this.monday, i);
      const iso = UI.isoDate(date);
      const count = this.menus.filter((m) => m.dateMenu === iso).length;
      return `<button type="button" class="day-tab" data-day="${iso}" aria-pressed="${iso === this.day}"><span>${date.toLocaleDateString('fr-FR', { weekday: 'short' })}</span><b>${date.getDate()}</b><small>${iso === UI.today() ? "Aujourd'hui" : count ? UI.plural(count, 'menu') : ''}</small></button>`;
    }).join('');
    tabs.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  },

  paint() {
    const meals = this.root.querySelector('#meals');
    const query = this.root.querySelector('#mealSearch').value.trim();
    const menu = this.menus.find((m) => m.dateMenu === this.day && m.service === this.service);
    if (!menu?.repas?.length) {
      meals.innerHTML = UI.emptyState({ icon: 'utensils', title: 'Aucun menu publié pour ce service', text: "Le restaurant n'a pas encore composé ce menu. Essayez un autre jour ou l'autre service." });
      return;
    }
    const list = menu.repas.filter((r) => UI.normalize(`${r.nom} ${r.description || ''} ${Domain.categories[r.categorie]?.label}`).includes(UI.normalize(query)));
    meals.innerHTML = list.length ? list.map((r) => Student.mealCard(r, this.day >= UI.today())).join('')
      : UI.emptyState({ icon: 'search', title: `Aucun repas pour « ${query} »`, text: 'Essayez un autre mot.' });
  },

  /** Ajoute le repas et ouvre le plateau sur le même créneau. */
  add(id) {
    const menu = this.menus.find((m) => m.dateMenu === this.day && m.service === this.service);
    const repas = menu.repas.find((r) => r.idRepas === id);
    const sameSlot = Student.slot.date === this.day && Student.slot.service === this.service;
    if (!sameSlot) {
      if (Student.count) UI.toast('Votre plateau a été vidé, car il concernait un autre service.', 'info');
      Student.empty();
      Student.slot = { date: this.day, service: this.service };
    }
    Student.add(repas);
    Shell.go('commande');
  },
});

// ===================== COMPOSITION DU PLATEAU =====================

Pages.add('commande', {
  title: 'Composer mon plateau',

  render(root) {
    this.root = root;
    const { slot } = Student;
    slot.date = slot.date && slot.date >= UI.today() ? slot.date : UI.today();
    const monday = UI.mondayOf(new Date());
    const days = Array.from({ length: 14 }, (_, i) => UI.isoDate(UI.addDays(monday, i))).filter((d) => d >= UI.today());

    root.innerHTML = `
      <div class="page-head"><div><h1>Composer mon plateau</h1><p>Une commande par service. Les promotions sont déjà comprises dans les prix.</p></div></div>
      <div class="order-grid">
        <div>
          <div class="card slot-form">
            <div><label class="label" for="slotDate">Jour du repas</label><select class="select" id="slotDate">${days.map((d) => `<option value="${d}" ${d === slot.date ? 'selected' : ''}>${d === UI.today() ? "Aujourd'hui, " : ''}${UI.formatLongDay(d)}</option>`).join('')}</select></div>
            <div><span class="label">Service</span><div id="slotService"></div></div>
          </div>
          <div class="meals" id="offer"></div>
        </div>
        <aside class="card order-side" id="cart" aria-label="Mon plateau"></aside>
      </div>
      <button type="button" class="cart-bar" data-action="cart-show" hidden></button>`;
    const change = (patch) => {
      Object.assign(slot, patch);
      Student.empty();
      this.load();
    };
    root.querySelector('#slotDate').addEventListener('change', (e) => change({ date: e.target.value }));
    segmented(root.querySelector('#slotService'), {
      label: 'Service', value: slot.service, options: Object.entries(Domain.services).map(([value, s]) => ({ value, label: s.label, icon: s.icon })),
      onChange: (service) => change({ service }),
    });
    this.load();
  },

  async load() {
    const { date, service } = Student.slot;
    const offer = this.root.querySelector('#offer');
    this.menu = null;
    offer.innerHTML = Array.from({ length: 3 }, () => `<div class="card">${UI.skeletonRows(4)}</div>`).join('');
    this.paintCart();
    try {
      const menu = await Student.menuFor(date, service);
      if (date !== Student.slot.date || service !== Student.slot.service) return;
      this.menu = menu;
      offer.innerHTML = menu?.repas?.length ? menu.repas.map((r) => Student.mealCard(r)).join('')
        : UI.emptyState({ icon: 'calendar-days', title: 'Aucun menu pour ce service', text: `Rien n'est encore publié pour le ${UI.formatLongDay(date)}. Choisissez un autre jour ou l'autre service.` });
    } catch (err) {
      offer.innerHTML = '<div class="card" style="grid-column:1/-1"></div>';
      UI.showError(offer.firstElementChild, err, () => this.load());
    }
    this.paintCart();
  },

  paintCart() {
    const { items, total } = Student;
    const after = Shell.user.soldeCredits - total;
    const bar = this.root.querySelector('.cart-bar'); // raccourci affiché sur mobile et tablette
    bar.hidden = !items.length;
    bar.innerHTML = `${UI.icon('shopping-bag')}<span>Voir mon plateau (${Student.count})</span><b>${UI.credits(total)}</b>`;
    this.root.querySelector('#cart').innerHTML = `
      <div class="card-head"><div><h2>Mon plateau</h2><p>${Domain.services[Student.slot.service].label}, ${UI.formatLongDay(Student.slot.date)}</p></div></div>
      <div class="card-body">
        ${Tray(items.map((i) => ({ ...i.repas, quantite: i.quantite })))}
        ${items.length ? `<ul class="cart-list">${items.map((i) => `
          <li><div><span class="strong">${UI.esc(i.repas.nom)}</span><br><small>${UI.credits(i.prix)} l'unité</small></div>
            <div class="stepper"><button type="button" data-action="cart-less" data-id="${i.repas.idRepas}" aria-label="Retirer un ${UI.esc(i.repas.nom)}">${UI.icon('minus')}</button><span>${i.quantite}</span><button type="button" data-action="cart-more" data-id="${i.repas.idRepas}" aria-label="Ajouter un ${UI.esc(i.repas.nom)}">${UI.icon('plus')}</button></div></li>`).join('')}</ul>`
          : '<p class="muted" style="margin:14px 0">Votre plateau est vide. Ajoutez un repas pour commencer.</p>'}
        <div class="sum is-total"><span>Total</span><span class="num">${UI.credits(total)}</span></div>
        <div class="sum ${after < 0 ? 'is-bad' : ''}"><span>Solde après commande</span><span class="num">${UI.credits(after)}</span></div>
        <button type="button" class="btn btn-primary btn-lg btn-block" data-action="order-review" ${!items.length || after < 0 || !this.menu ? 'disabled' : ''}>${after < 0 ? 'Solde insuffisant' : 'Vérifier ma commande'}</button>
        ${after < 0 ? `<p class="field-help">Il manque ${UI.credits(-after)}. L'administration peut recharger votre compte.</p>` : ''}
      </div>`;
  },

  receipt(items, total) {
    return `<ul class="receipt">${items.map((i) => `<li><span>${UI.esc(i.repas.nom)}${i.quantite > 1 ? ` x${i.quantite}` : ''}</span><span class="num nowrap">${UI.credits(i.prix * i.quantite)}</span></li>`).join('')}<li class="total"><span>Total</span><span class="num">${UI.credits(total)}</span></li></ul>`;
  },

  review() {
    const { items, total, slot } = Student;
    const { menu } = this;
    const when = `${Domain.services[slot.service].label}, ${UI.formatLongDay(slot.date)}`;
    Modal.form({
      title: 'Confirmer la commande', description: when, submitLabel: `Payer ${UI.credits(total)}`,
      extra: `<div class="field">${this.receipt(items, total)}<p class="field-help">Il vous restera ${UI.credits(Shell.user.soldeCredits - total)}. Annulation possible jusqu'à la veille du service.</p></div>`,
      onSubmit: async () => {
        const order = await API.passerCommande(menu.idMenu, Object.fromEntries(items.map((i) => [i.repas.idRepas, i.quantite])));
        Student.empty();
        await Student.refreshUser().catch(() => {});
        this.paintCart();
        // Le montant affiché est celui enregistré par le serveur
        setTimeout(() => Modal.open({
          title: 'Commande confirmée', description: `Commande n° ${order.idCommande}. ${when}`,
          body: `<div class="dialog-body">${this.receipt(items, order.totalCredits ?? total)}</div>`,
          footer: '<div class="dialog-foot"><button type="button" class="btn btn-secondary" data-close>Fermer</button><a class="btn btn-primary" href="#repas">Voir mes commandes</a></div>',
        }));
      },
      onReady: (form) => form.querySelector('[type="submit"]').focus(),
    });
  },
});

Actions.register({
  'meal-add': ({ id }) => {
    const order = Pages.all.commande;
    if (!order.root?.isConnected) { Pages.all.menu.add(Number(id)); return; }
    Student.add(order.menu.repas.find((r) => r.idRepas === Number(id)));
    order.paintCart();
  },
  'cart-more': ({ id }) => { Student.add(Student.cart[id].repas); Pages.all.commande.paintCart(); document.querySelector(`[data-action="cart-more"][data-id="${id}"]`)?.focus(); },
  'cart-less': ({ id }) => { Student.remove(id); Pages.all.commande.paintCart(); document.querySelector(`[data-action="cart-less"][data-id="${id}"]`)?.focus(); },
  'cart-show': () => document.getElementById('cart').scrollIntoView({ behavior: 'smooth' }),
  'order-review': () => Pages.all.commande.review(),
});
