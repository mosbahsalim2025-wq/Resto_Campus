
Pages.add('menus', {
  title: 'Gestion des menus',
  monday: null,

  render(root) {
    this.root = root;
    this.monday = this.monday || UI.mondayOf(new Date());
    root.innerHTML = `
      <div class="page-head">
        <div><h1>Gestion des menus</h1><p>Composez le déjeuner et le dîner de chaque jour. Un menu enregistré est aussitôt visible par les étudiants.</p></div>
        <div class="page-actions"><button type="button" class="btn btn-primary" data-action="menu-edit">${UI.icon('plus')}<span>Composer un menu</span></button></div>
      </div>
      <div class="section-bar" style="margin-top:0">
        <div class="week-nav">
          <button type="button" class="icon-btn" data-action="week-move" data-step="-7" aria-label="Semaine précédente">${UI.icon('chevron-left')}</button>
          <strong id="weekLabel" aria-live="polite"></strong>
          <button type="button" class="icon-btn" data-action="week-move" data-step="7" aria-label="Semaine suivante">${UI.icon('chevron-right')}</button>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" data-action="week-move" data-step="0">Cette semaine</button>
      </div>
      <section class="planner" id="planner"></section>`;
    this.load();
  },

  async load() {
    const monday = UI.isoDate(this.monday);
    const planner = this.root.querySelector('#planner');
    const sunday = UI.addDays(this.monday, 6);
    this.root.querySelector('#weekLabel').textContent = `Du ${this.monday.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} au ${UI.formatDate(sunday)}`;
    planner.setAttribute('aria-busy', 'true');
    if (!planner.childElementCount) planner.innerHTML = `<div class="card">${UI.skeletonRows(8)}</div>`;
    try {
      const menus = await Store.week(monday);
      if (monday !== UI.isoDate(this.monday)) return; 
      this.menus = menus;
      planner.innerHTML = Array.from({ length: 7 }, (_, i) => this.day(UI.addDays(this.monday, i))).join('');
    } catch (err) {
      planner.innerHTML = '<div class="card"></div>';
      UI.showError(planner.firstElementChild, err, () => this.load());
    } finally {
      planner.removeAttribute('aria-busy');
    }
  },

  day(date) {
    const iso = UI.isoDate(date);
    const isToday = iso === UI.today();
    return `
      <article class="card planner-day ${isToday ? 'is-today' : ''}">
        <div class="planner-date"><b>${date.getDate()}</b><span>${date.toLocaleDateString('fr-FR', { weekday: 'long' })}</span>${isToday ? `<br>${UI.tag("Aujourd'hui", 'accent')}` : ''}</div>
        ${Object.keys(Domain.services).map((service) => this.slot(iso, service)).join('')}
      </article>`;
  },

  slot(date, service) {
    const { label, icon } = Domain.services[service];
    const menu = this.menus.find((m) => m.dateMenu === date && m.service === service);
    const where = `${label} du ${UI.formatDay(date)}`;
    const head = (actions = '') => `<div class="slot-head">${UI.icon(icon)}${label}<div class="row-actions">${actions}</div></div>`;
    if (menu) {
      return `<div class="slot">${head(`
        <button type="button" class="icon-btn" data-action="menu-edit" data-date="${date}" data-service="${service}" title="Modifier" aria-label="Modifier : ${where}">${UI.icon('pencil')}</button>
        <button type="button" class="icon-btn is-danger" data-action="menu-delete" data-id="${menu.idMenu}" title="Supprimer" aria-label="Supprimer : ${where}">${UI.icon('trash-2')}</button>`)}${Tray(menu.repas || [])}</div>`;
    }
    return date < UI.today()
      ? `<div class="slot">${head()}<div class="slot-past">Aucun menu publié</div></div>`
      : `<div class="slot">${head()}<button type="button" class="slot-add" data-action="menu-edit" data-date="${date}" data-service="${service}" aria-label="Composer : ${where}">${UI.icon('plus')}Composer</button></div>`;
  },

 
  async edit({ date, service }) {
    let meals;
    try { meals = (await Store.meals()); } catch (err) { UI.toast(err.message, 'error'); return; }
    const existing = date && this.menus?.find((m) => m.dateMenu === date && m.service === service);
    const chosen = new Set((existing?.repas || []).map((r) => r.idRepas));
    const offered = meals.filter((m) => m.actif || chosen.has(m.idRepas));
    if (!offered.length) { UI.toast('Ajoutez d\'abord des repas au catalogue.', 'warning'); Shell.go('repas'); return; }

    Modal.form({
      title: existing ? 'Modifier le menu' : 'Composer un menu', size: 'wide',
      description: date ? `${Domain.services[service].label}, ${UI.formatLongDay(date)}` : 'Choisissez un jour, un service et les repas proposés.',
      submitLabel: existing ? 'Enregistrer le menu' : 'Publier le menu',
      fields: date ? [] : [
        { name: 'dateMenu', label: 'Date', type: 'date', required: true, half: true, value: UI.today() },
        { name: 'service', label: 'Service', type: 'select', required: true, half: true, options: Object.entries(Domain.services).map(([value, s]) => ({ value, label: s.label })) },
      ],
      extra: `<div class="field">${Object.entries(Domain.categories).map(([code, cat]) => {
        const list = offered.filter((m) => m.categorie === code);
        return list.length ? `<fieldset class="picker-group field"><legend>${cat.plural}</legend><div class="picker">${list.map((m) => `<label class="pick"><input type="checkbox" name="repas" value="${m.idRepas}" ${chosen.has(m.idRepas) ? 'checked' : ''}><span>${UI.esc(m.nom)}</span><small>${UI.credits(m.coutCredits)}</small></label>`).join('')}</div></fieldset>` : '';
      }).join('')}</div>`,
      onSubmit: async (data, form) => {
        const ids = [...form.querySelectorAll('[name="repas"]:checked')].map((box) => Number(box.value));
        if (!ids.length) throw new Error('Cochez au moins un repas pour ce menu.');
        const day = date || data.dateMenu;
        const slot = service || data.service;
        if (existing) {
          await this.replace(existing, ids);
        } else {
          const week = await API.getMenuSemaine(UI.isoDate(UI.mondayOf(UI.parseDate(day))));
          if (week.some((m) => m.dateMenu === day && m.service === slot)) throw new Error(`Un menu existe déjà pour ce service. Modifiez-le depuis la semaine du ${UI.formatDate(UI.mondayOf(UI.parseDate(day)))}.`);
          await API.createMenu(day, slot, ids);
        }
        this.monday = UI.mondayOf(UI.parseDate(day));
        this.saved(existing ? 'Menu enregistré.' : 'Menu publié.');
      },
    });
  },

  
  async replace(menu, ids) {
    const before = menu.repas.map((r) => r.idRepas);
    if (ids.length === before.length && ids.every((id) => before.includes(id))) return;
    await this.remove(menu);
    try {
      await API.createMenu(menu.dateMenu, menu.service, ids);
    } catch (err) {
      await API.createMenu(menu.dateMenu, menu.service, before).catch(() => {});
      this.forget();
      throw err;
    }
  },

  async remove(menu) {
    try {
      await API.deleteMenu(menu.idMenu);
    } catch (err) {
      throw /foreign key/i.test(err.message) ? new Error('Des étudiants ont déjà commandé sur ce menu : il ne peut plus être modifié ni supprimé.') : err;
    }
  },

  forget() { Object.keys(Store.cache).filter((k) => k.startsWith('week-')).forEach((k) => delete Store.cache[k]); },

  saved(message) {
    this.forget();
    Shell.refreshNotifications();
    UI.toast(message);
    if (this.root.isConnected) this.load();
  },
});

Actions.register({
  'menu-edit': (data) => Pages.all.menus.edit(data),
  'menu-delete': ({ id }) => {
    const page = Pages.all.menus;
    const menu = page.menus.find((m) => String(m.idMenu) === id);
    Modal.confirm({
      title: 'Supprimer ce menu ?', confirmLabel: 'Supprimer',
      text: `Le menu du ${Domain.services[menu.service].label.toLowerCase()} du ${UI.formatLongDay(menu.dateMenu)} ne sera plus visible par les étudiants.`,
      run: () => page.remove(menu),
      done: () => page.saved('Menu supprimé.'),
    });
  },
  'week-move': ({ step }) => {
    const page = Pages.all.menus;
    page.monday = Number(step) ? UI.addDays(page.monday, Number(step)) : UI.mondayOf(new Date());
    page.load();
  },
});
