

const Forms = {
  
  field(field, value) {
    const id = `f-${field.name}`;
    const attrs = [
      `id="${id}" name="${field.name}"`,
      field.required ? 'required' : '',
      ...['min', 'max', 'minlength', 'maxlength', 'placeholder', 'rows', 'autocomplete', 'step'].map((a) => (field[a] != null ? `${a}="${UI.esc(field[a])}"` : '')),
      field.disabled ? 'disabled' : '',
      `aria-describedby="${id}-error${field.help ? ` ${id}-help` : ''}"`,
    ].join(' ');
    const current = value ?? field.value ?? '';

    let control;
    if (field.type === 'select') {
      control = `<select class="select" ${attrs}>${field.options.map((o) => `<option value="${UI.esc(o.value)}" ${String(o.value) === String(current) ? 'selected' : ''}>${UI.esc(o.label)}</option>`).join('')}</select>`;
    } else if (field.type === 'textarea') {
      control = `<textarea class="textarea" ${attrs}>${UI.esc(current)}</textarea>`;
    } else if (field.type === 'password') {
      control = `<div class="input-wrap"><input type="password" class="input has-reveal" ${attrs} value="${UI.esc(current)}">${Forms.revealButton()}</div>`;
    } else {
      control = `<input type="${field.type || 'text'}" class="input" ${attrs} value="${UI.esc(current)}">`;
    }
    return `
      <div class="field ${field.half ? 'half' : ''} ${field.half === 'keep' ? 'keep' : ''}" data-field="${field.name}">
        <label for="${id}">${UI.esc(field.label)}${field.required || field.disabled ? '' : ' <span class="optional">(facultatif)</span>'}</label>
        ${control}
        ${field.help ? `<p class="field-help" id="${id}-help">${UI.esc(field.help)}</p>` : ''}
        <p class="field-error" id="${id}-error"></p>
      </div>`;
  },

  revealButton: () => `<button type="button" class="icon-btn reveal" data-action="reveal-password" aria-label="Afficher le mot de passe">${UI.icon('eye')}</button>`,

  message(input) {
    const v = input.validity;
    if (v.valueMissing) return input.tagName === 'SELECT' ? 'Choisissez une option.' : 'Ce champ est obligatoire.';
    if (v.typeMismatch) return 'Saisissez une adresse e-mail valide, par exemple nom@etudiant.tn.';
    if (v.tooShort) return `Saisissez au moins ${input.minLength} caractères.`;
    if (v.rangeUnderflow) return `La valeur minimale est ${input.min}.`;
    if (v.rangeOverflow) return `La valeur maximale est ${input.max}.`;
    if (v.stepMismatch || v.badInput) return 'Saisissez un nombre entier.';
    return input.validationMessage;
  },

  setError(form, name, text) {
    const field = form.querySelector(`[data-field="${name}"]`);
    if (!field) return;
    field.classList.toggle('has-error', Boolean(text));
    field.querySelector('.field-error').textContent = text || '';
    const input = field.querySelector('[name]');
    if (input) input.setAttribute('aria-invalid', String(Boolean(text)));
  },

  
  validate(form) {
    let first = null;
    [...form.elements].filter((input) => input.name && input.willValidate).forEach((input) => {
      const ok = input.validity.valid;
      Forms.setError(form, input.name, ok ? '' : Forms.message(input));
      if (!ok && !first) first = input;
    });
    first?.focus();
    return !first;
  },

  values(form) {
    const data = Object.fromEntries(new FormData(form));
    Object.keys(data).forEach((key) => {
      if (typeof data[key] === 'string' && form.elements[key]?.type !== 'password') data[key] = data[key].trim();
    });
    return data;
  },

  
  bind(form, onSubmit) {
    form.noValidate = true;
    const alertBox = form.querySelector('.form-alert');
    form.addEventListener('input', (e) => { if (e.target.name) Forms.setError(form, e.target.name, ''); });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (form.dataset.sending) return;
      if (alertBox) alertBox.hidden = true;
      if (!Forms.validate(form)) return;
      form.dataset.sending = '1';
      try {
        await UI.busy(form.querySelector('[type="submit"]'), () => onSubmit(Forms.values(form), form));
      } catch (err) {
        if (err.field) {
          Forms.setError(form, err.field, err.message);
          form.elements[err.field]?.focus();
        } else if (alertBox) {
          alertBox.querySelector('span').textContent = err.message;
          alertBox.hidden = false;
        } else {
          UI.toast(err.message, 'error');
        }
      } finally {
        delete form.dataset.sending;
      }
    });
  },

  alert: () => `<div class="notice notice-bad form-alert" role="alert" style="grid-column:1/-1" hidden>${UI.icon('circle-alert')}<span></span></div>`,


  fieldError: (field, message) => Object.assign(new Error(message), { field }),
};

Actions.register({
  'reveal-password': (_, button) => {
    const input = button.parentElement.querySelector('input');
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    button.innerHTML = UI.icon(show ? 'eye-off' : 'eye');
    button.setAttribute('aria-label', show ? 'Masquer le mot de passe' : 'Afficher le mot de passe');
  },
});



const Modal = {
  open({ title, description = '', body = '', footer = '', size = '', onClose }) {
    const dialog = UI.el(`
      <dialog class="dialog ${size ? `dialog-${size}` : ''}" aria-label="${UI.esc(title)}">
        <div class="dialog-head">
          <div><h2>${UI.esc(title)}</h2>${description ? `<p>${UI.esc(description)}</p>` : ''}</div>
          <button type="button" class="icon-btn" data-close aria-label="Fermer">${UI.icon('x')}</button>
        </div>
        ${body}${footer}
      </dialog>`);
    document.body.appendChild(dialog);
    dialog.addEventListener('close', () => { dialog.remove(); onClose?.(); });
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => { pressedOutside = e.target === dialog; });
    dialog.addEventListener('click', (e) => {
      if (e.target.closest('[data-close]') || (e.target === dialog && pressedOutside && !dialog.querySelector('form'))) dialog.close();
    });
    dialog.showModal();
    dialog.querySelector('[autofocus], .dialog-body input:not([disabled]), .dialog-body select')?.focus();
    return dialog;
  },

  
  form({ title, description, fields = [], values = {}, submitLabel, onSubmit, size, extra = '', allowOverflow = false, onReady }) {
    const dialog = Modal.open({
      title, description, size,
      body: `
        <form>
          <div class="dialog-body ${allowOverflow ? 'allow-overflow' : ''}"><div class="form-grid">
            ${Forms.alert()}
            ${fields.map((f) => Forms.field(f, values[f.name])).join('')}${extra}
          </div></div>
          <div class="dialog-foot">
            <button type="button" class="btn btn-secondary" data-close>Annuler</button>
            <button type="submit" class="btn btn-primary"><span>${UI.esc(submitLabel)}</span></button>
          </div>
        </form>`,
    });
    const form = dialog.querySelector('form');
    Forms.bind(form, async (data) => {
      await onSubmit(data, form);
      dialog.close();
    });
    onReady?.(form, dialog);
    return dialog;
  },

  
  confirm({ title, text, confirmLabel, danger = true, run, done }) {
    return Modal.form({
      title, size: 'small', submitLabel: confirmLabel,
      extra: `<p style="grid-column:1/-1;color:var(--ink-2)">${UI.esc(text)}</p>`,
      onSubmit: async () => {
        await run();
        done?.();
      },
      onReady: (form) => {
        if (danger) form.querySelector('[type="submit"]').classList.replace('btn-primary', 'btn-danger');
        form.querySelector('[data-close]').focus();
      },
    });
  },
};


class Combo {
  constructor(root, { name, label, options, value = null, placeholder = '', onChange }) {
    this.options = options;
    this.onChange = onChange;
    this.active = 0;
    root.innerHTML = `
      <div class="field" data-field="${name}-label">
        <label for="c-${name}">${UI.esc(label)}</label>
        <div class="combo">
          <input class="input" id="c-${name}" name="${name}-label" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="c-${name}-list" autocomplete="off" required placeholder="${UI.esc(placeholder)}">
          <input type="hidden" name="${name}">
          <div class="combo-list" id="c-${name}-list" role="listbox" aria-label="${UI.esc(label)}" hidden></div>
        </div>
        <p class="field-error"></p>
      </div>`;
    this.input = root.querySelector('[role="combobox"]');
    this.hidden = root.querySelector('[type="hidden"]');
    this.list = root.querySelector('.combo-list');

    this.input.addEventListener('focus', () => { this.input.select(); this.show(''); });
    this.input.addEventListener('click', () => { if (this.list.hidden) this.show(''); });
    this.input.addEventListener('input', () => { this.hidden.value = ''; this.onChange?.(null); this.show(this.input.value); });
    this.input.addEventListener('blur', () => {
      this.close();
      const chosen = this.options.find((o) => String(o.value) === this.hidden.value);
      this.input.value = chosen ? chosen.label : '';
    });
    this.input.addEventListener('keydown', (e) => this.onKey(e));
    this.list.addEventListener('mousedown', (e) => {
      e.preventDefault();
      const option = e.target.closest('[data-value]');
      if (option) this.choose(option.dataset.value);
    });
    if (value != null) this.choose(value);
  }

  show(query) {
    const needle = UI.normalize(query);
    this.matches = this.options.filter((o) => !needle || UI.normalize(`${o.label} ${o.search || ''}`).includes(needle)).slice(0, 50);
    this.active = 0;
    this.list.hidden = false;
    this.input.setAttribute('aria-expanded', 'true');
    this.paint();
  }

  paint() {
    this.list.innerHTML = this.matches.length
      ? this.matches.map((o, i) => `<div class="combo-option" role="option" id="${this.list.id}-${i}" data-value="${UI.esc(o.value)}" aria-selected="${i === this.active}"><span>${UI.esc(o.label)}</span><small>${UI.esc(o.hint || '')}</small></div>`).join('')
      : '<div class="combo-none">Aucun résultat</div>';
    this.input.setAttribute('aria-activedescendant', this.matches.length ? `${this.list.id}-${this.active}` : '');
    this.list.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }

  onKey(e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (this.list.hidden) return this.show('');
      if (!this.matches.length) return;
      this.active = (this.active + (e.key === 'ArrowDown' ? 1 : -1) + this.matches.length) % this.matches.length;
      this.paint();
    } else if (e.key === 'Enter' && !this.list.hidden) {
      e.preventDefault();
      if (this.matches[this.active]) this.choose(this.matches[this.active].value);
    } else if (e.key === 'Escape' && !this.list.hidden) {
      e.preventDefault();
      e.stopPropagation();
      this.close();
    }
  }

  choose(value) {
    const option = this.options.find((o) => String(o.value) === String(value));
    if (!option) return;
    this.hidden.value = option.value;
    this.input.value = option.label;
    this.input.closest('.field').classList.remove('has-error');
    this.input.closest('.field').querySelector('.field-error').textContent = '';
    this.close();
    this.onChange?.(option);
  }

  close() {
    this.list.hidden = true;
    this.input.setAttribute('aria-expanded', 'false');
    this.input.removeAttribute('aria-activedescendant');
  }
}


function Tray(items) {
  return `<div class="tray">${['PLAT', 'ENTREE', 'DESSERT', 'BOISSON'].map((code) => {
    const inside = items.filter((item) => item.categorie === code);
    const cat = Domain.categories[code];
    return `
      <div class="tray-cell ${inside.length ? '' : 'is-empty'}" data-cat="${code}">
        <span class="tray-cat">${UI.icon(cat.icon)}${cat.label}</span>
        ${inside.length ? `<ul>${inside.map((item) => `<li>${UI.esc(item.nom)}${item.quantite > 1 ? ` x${item.quantite}` : ''}</li>`).join('')}</ul>` : ''}
      </div>`;
  }).join('')}</div>`;
}




function segmented(root, { options, value, label, block = false, onChange }) {
  root.innerHTML = `<div class="seg ${block ? 'seg-block' : ''}" role="group" aria-label="${UI.esc(label)}">${options.map((o) => `<button type="button" data-value="${UI.esc(o.value)}" aria-pressed="${o.value === value}">${o.icon ? UI.icon(o.icon) : ''}${UI.esc(o.label)}</button>`).join('')}</div>`;
  const select = (next) => root.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === next)));
  root.firstElementChild.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;
    select(button.dataset.value);
    onChange(button.dataset.value);
  });
  return { select };
}


class DataTable {
  constructor(root, config) {
    this.root = root;
    this.config = { pageSize: 10, filters: [], ...config };
    this.rows = [];
    this.page = 1;
    this.query = config.query || '';
    this.sort = config.sort || null; 
    this.values = Object.fromEntries(this.config.filters.map((f) => [f.name, f.value || '']));
    this.mount();
    this.reload();
  }

  mount() {
    const { search, searchLabel = 'Rechercher', filters, csvName } = this.config;
    this.root.classList.add('card');
    this.root.innerHTML = `
      <div class="table-tools">
        ${search ? `<div class="table-search">${UI.icon('search')}<input type="search" class="input" placeholder="${UI.esc(searchLabel)}" aria-label="${UI.esc(searchLabel)}" value="${UI.esc(this.query)}"></div>` : ''}
        ${filters.map((f) => `<select class="select" data-filter="${f.name}" aria-label="${UI.esc(f.label)}"><option value="">${UI.esc(f.label)}</option>${f.options.map((o) => `<option value="${UI.esc(o.value)}" ${o.value === f.value ? 'selected' : ''}>${UI.esc(o.label)}</option>`).join('')}</select>`).join('')}
        ${csvName ? `<button type="button" class="btn btn-ghost push" data-csv>${UI.icon('download')}<span>Exporter</span></button>` : ''}
      </div>
      <div data-body></div>`;
    this.body = this.root.querySelector('[data-body]');
    if (!search && !filters.length && !csvName) this.root.querySelector('.table-tools').remove();

    this.root.querySelector('.table-search input')?.addEventListener('input', (e) => { this.query = e.target.value; this.page = 1; this.render(); });
    this.root.querySelectorAll('[data-filter]').forEach((select) => select.addEventListener('change', () => {
      this.values[select.dataset.filter] = select.value;
      this.page = 1;
      this.render();
    }));
    this.root.querySelector('[data-csv]')?.addEventListener('click', () => this.exportCSV());
    this.body.addEventListener('click', (e) => {
      const sort = e.target.closest('[data-sort]');
      const page = e.target.closest('[data-page]');
      if (sort) {
        const column = Number(sort.dataset.sort);
        this.sort = { column, dir: this.sort?.column === column ? -this.sort.dir : 1 };
        this.render();
        this.body.querySelector(`[data-sort="${column}"]`)?.focus();
      } else if (page) {
        this.page = Number(page.dataset.page);
        this.render();
        this.root.scrollIntoView({ block: 'nearest' });
      } else if (e.target.closest('[data-reset]')) {
        this.reset();
      }
    });
  }

  async reload() {
    if (!this.rows.length) this.body.innerHTML = UI.skeletonRows(6);
    try {
      this.rows = await this.config.load();
      this.render();
    } catch (err) {
      UI.showError(this.body, err, () => { this.rows = []; this.reload(); });
    }
  }

  reset() {
    this.query = '';
    this.page = 1;
    Object.keys(this.values).forEach((k) => { this.values[k] = ''; });
    this.root.querySelectorAll('.table-tools input, .table-tools select').forEach((input) => { input.value = ''; });
    this.render();
  }

  get filtered() {
    const needle = UI.normalize(this.query.trim());
    const rows = this.rows.filter((row) => (!needle || UI.normalize(this.config.search(row)).includes(needle))
      && this.config.filters.every((f) => !this.values[f.name] || f.test(row, this.values[f.name])));
    if (!this.sort) return rows;
    const key = this.config.columns[this.sort.column].sort;
    return rows.sort((a, b) => {
      const x = key(a); const y = key(b);
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''), 'fr', { numeric: true })) * this.sort.dir;
    });
  }

  render() {
    const { columns, empty, unit = ['ligne', 'lignes'], pageSize } = this.config;
    if (!this.rows.length) { this.body.innerHTML = UI.emptyState(empty); return; }
    const rows = this.filtered;
    if (!rows.length) {
      this.body.innerHTML = UI.emptyState({
        icon: 'search', title: 'Aucun résultat', text: 'Modifiez la recherche ou les filtres pour élargir la liste.',
        action: '<button type="button" class="btn btn-secondary" data-reset>Effacer les filtres</button>',
      });
      return;
    }
    const pages = Math.ceil(rows.length / pageSize);
    this.page = Math.min(this.page, pages);
    const start = (this.page - 1) * pageSize;

    const head = columns.map((c, i) => {
      if (c.hidden) return '';
      const active = this.sort?.column === i;
      const inner = c.sort
        ? `<button type="button" data-sort="${i}">${UI.esc(c.label)}${UI.icon(active ? (this.sort.dir > 0 ? 'arrow-up' : 'arrow-down') : 'arrow-up-down')}</button>`
        : (c.actions ? '<span class="sr-only">Actions</span>' : UI.esc(c.label));
      return `<th scope="col" class="${c.align || ''} ${c.actions ? 'is-actions' : ''}" ${active ? `aria-sort="${this.sort.dir > 0 ? 'ascending' : 'descending'}"` : ''}>${inner}</th>`;
    }).join('');

    this.body.innerHTML = `
      <div class="table-scroll"><table class="table table-cards">
        <thead><tr>${head}</tr></thead>
        <tbody>${rows.slice(start, start + pageSize).map((row) => `<tr>${columns.filter((c) => !c.hidden).map((c) => `<td data-label="${UI.esc(c.label || '')}" class="${c.align || ''} ${c.title ? 'is-title' : ''} ${c.actions ? 'is-actions' : ''}">${c.cell(row)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table></div>
      <div class="pager"><span>${UI.plural(rows.length, ...unit)}${rows.length < this.rows.length ? ` sur ${UI.num(this.rows.length)}` : ''}</span>${this.pager(pages)}</div>`;
  }

  pager(pages) {
    if (pages < 2) return '';
    const shown = [...new Set([1, this.page - 1, this.page, this.page + 1, pages])].filter((p) => p >= 1 && p <= pages);
    let html = '';
    shown.forEach((p, i) => {
      if (i && p - shown[i - 1] > 1) html += '<span>...</span>';
      html += `<button type="button" data-page="${p}" ${p === this.page ? 'aria-current="page"' : ''} aria-label="Page ${p}">${p}</button>`;
    });
    return `<nav class="pager-nav" aria-label="Pagination">
      <button type="button" data-page="${this.page - 1}" aria-label="Page précédente" ${this.page === 1 ? 'disabled' : ''}>${UI.icon('chevron-left')}</button>${html}
      <button type="button" data-page="${this.page + 1}" aria-label="Page suivante" ${this.page === pages ? 'disabled' : ''}>${UI.icon('chevron-right')}</button></nav>`;
  }

  exportCSV() {
    const rows = this.filtered;
    if (!rows.length) { UI.toast('Aucune ligne à exporter.', 'info'); return; }
    const columns = this.config.columns.filter((c) => c.csv);
    UI.downloadCSV(this.config.csvName, columns.map((c) => c.label), rows.map((row) => columns.map((c) => c.csv(row))));
    UI.toast(`${UI.plural(rows.length, 'ligne exportée', 'lignes exportées')}.`);
  }
}

function rowAction(action, id, icon, label, tone = '') {
  return `<button type="button" class="icon-btn ${tone ? `is-${tone}` : ''}" data-action="${action}" data-id="${id}" aria-label="${UI.esc(label)}" title="${UI.esc(label)}">${UI.icon(icon)}</button>`;
}
