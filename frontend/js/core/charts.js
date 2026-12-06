
const Charts = {
  niceMax(value) {
    const step = Math.max(1, value / 4);
    const power = 10 ** Math.floor(Math.log10(step));
    return [1, 2, 5, 10].map((s) => s * power).find((s) => s >= step) * 4;
  },


  time(root, data) {
    const { type, labels, series, format } = data;
    root.classList.add('chart');
    root.innerHTML = '<div class="chart-tip" aria-hidden="true"></div>';
    const tip = root.firstElementChild;
    let hovered = null;
    let geometry = null;

    const draw = () => {
      const width = root.clientWidth; const height = root.clientHeight;
      if (!width) return;
      root.querySelector('svg')?.remove();
      const totals = labels.map((_, i) => series.reduce((sum, s) => sum + s.values[i], 0));
      const max = Charts.niceMax(Math.max(...totals));
      const left = Math.max(26, UI.num(max).length * 7.5 + 10); const top = 8; const bottom = height - 26; const right = width - 8;
      const band = (right - left) / labels.length;
      const x = (i) => (type === 'bars' || labels.length === 1 ? left + band * (i + 0.5) : left + 6 + ((right - left - 12) * i) / (labels.length - 1));
      const y = (v) => bottom - ((bottom - top) * v) / max;

      let svg = '';
      for (let t = 0; t <= 4; t += 1) {
        const v = (max / 4) * t;
        svg += `<line class="${t ? 'grid-line' : 'base-line'}" x1="${left}" x2="${right}" y1="${y(v)}" y2="${y(v)}"/><text class="axis" x="${left - 8}" y="${y(v) + 4}" text-anchor="end">${UI.num(v)}</text>`;
      }
      const every = Math.ceil(labels.length / Math.max(2, Math.floor((right - left) / 62)));
      labels.forEach((label, i) => {
        if ((labels.length - 1 - i) % every) return;
        const anchor = type === 'area' && i === labels.length - 1 && labels.length > 1 ? 'end' : 'middle';
        svg += `<text class="axis" x="${anchor === 'end' ? x(i) + 6 : x(i)}" y="${height - 6}" text-anchor="${anchor}">${UI.esc(label.short)}</text>`;
      });

      if (type === 'area') {
        const s = series[0];
        const points = s.values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`);
        const last = labels.length - 1;
        svg += `<path class="area" style="fill:${s.color}" d="M${x(0)},${bottom}L${points.join('L')}L${x(last)},${bottom}Z"/>
          <path class="line" style="stroke:${s.color}" d="M${points.join('L')}"/>
          <g class="hover"><line class="cursor" y1="${top}" y2="${bottom}"/><circle class="dot" r="5" style="fill:${s.color}"/></g>`;
      } else {
        const w = Math.min(24, Math.max(3, band * 0.62));
        labels.forEach((_, i) => {
          let base = bottom;
          const visible = series.filter((s) => s.values[i] > 0);
          svg += `<g class="col" data-i="${i}">${visible.map((s, k) => {
            const h = bottom - y(s.values[i]);
            const isTop = k === visible.length - 1;
            const gap = isTop ? 0 : 2;
            const r = isTop ? Math.min(4, w / 2, h) : 0;
            const y0 = base - h + gap;
            const path = `M${x(i) - w / 2},${base}V${y0 + r}q0,${-r} ${r},${-r}h${w - 2 * r}q${r},0 ${r},${r}V${base}Z`;
            base -= h;
            return `<path style="fill:${s.color}" d="${path}"/>`;
          }).join('')}</g>`;
        });
      }
      const summary = series.map((s) => `${s.name} : ${format(s.values.reduce((a, b) => a + b, 0))}`).join(', ');
      root.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 ${width} ${height}" role="img" tabindex="0" aria-label="${UI.esc(`${data.title}. ${summary}. Utilisez les flèches pour parcourir les périodes.`)}">${svg}</svg>`);
      geometry = { x, y, left, right, width, totals };
      highlight(null);
    };

    const highlight = (index) => {
      hovered = index;
      const group = root.querySelector('.hover');
      root.classList.toggle('is-hover', index != null);
      root.querySelectorAll('.col').forEach((c) => c.classList.toggle('is-on', Number(c.dataset.i) === index));
      tip.classList.toggle('is-on', index != null);
      if (group) group.style.display = index == null ? 'none' : '';
      if (index == null) return;
      const px = geometry.x(index);
      if (group) {
        group.querySelector('line').setAttribute('x1', px);
        group.querySelector('line').setAttribute('x2', px);
        group.querySelector('circle').setAttribute('cx', px);
        group.querySelector('circle').setAttribute('cy', geometry.y(series[0].values[index]));
      }
      tip.innerHTML = `<div class="chart-tip-title">${UI.esc(labels[index].full)}</div>${series.map((s) => `<div class="chart-tip-row"><i style="background:${s.color}"></i><b>${format(s.values[index])}</b>${series.length > 1 ? `<span>${UI.esc(s.name.toLowerCase())}</span>` : ''}</div>`).join('')}`;
      const tw = tip.offsetWidth; const th = tip.offsetHeight;
      const tx = px + 14 + tw > geometry.width ? px - tw - 14 : px + 14;
      const ty = Math.max(0, geometry.y(geometry.totals[index]) - th / 2);
      tip.style.transform = `translate(${Math.max(0, tx)}px, ${Math.min(ty, root.clientHeight - th - 26)}px)`;
    };

    root.onpointermove = (e) => {
      if (!geometry) return;
      const px = e.clientX - root.getBoundingClientRect().left;
      let best = 0;
      labels.forEach((_, i) => { if (Math.abs(geometry.x(i) - px) < Math.abs(geometry.x(best) - px)) best = i; });
      if (best !== hovered) highlight(best);
    };
    root.onpointerleave = () => highlight(null);
    root.addEventListener('focusout', () => highlight(null));
    root.addEventListener('keydown', (e) => {
      const move = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!move) return;
      e.preventDefault();
      highlight(Math.min(labels.length - 1, Math.max(0, (hovered ?? (move > 0 ? -1 : labels.length)) + move)));
    });

    let lastWidth = 0;
    const observer = new ResizeObserver(() => {
      if (!root.isConnected) { observer.disconnect(); return; }
      if (root.clientWidth !== lastWidth) { lastWidth = root.clientWidth; draw(); }
    });
    observer.observe(root);
  },

  card(root, data) {
    const total = data.series[0].values.reduce((a, b) => a + b, 0);
    root.classList.add('card');
    root.innerHTML = `
      <div class="card-head">
        <div><h2>${UI.esc(data.title)}</h2><p>${UI.esc(data.subtitle)}</p></div>
        <button type="button" class="icon-btn" aria-pressed="false" aria-label="Afficher en tableau" title="Afficher en tableau">${UI.icon('table-2')}</button>
      </div>
      <div class="card-body">
        <div class="chart-total"><b>${UI.num(total)}</b><span class="muted">${UI.esc(data.totalLabel)}</span></div>
        <div data-plot></div>
        ${data.series.length > 1 ? `<div class="legend" style="margin-top:10px">${data.series.map((s) => `<span><i style="background:${s.color}"></i>${UI.esc(s.name)}</span>`).join('')}</div>` : ''}
      </div>`;
    let plot = root.querySelector('[data-plot]');
    const legend = root.querySelector('.legend');
    const button = root.querySelector('.icon-btn');
  
    const renew = () => { const fresh = document.createElement('div'); plot.replaceWith(fresh); plot = fresh; };
    const showChart = () => { renew(); Charts.time(plot, data); };
    const showTable = () => {
      renew();
      plot.className = 'chart-table';
      plot.innerHTML = `<table class="table"><thead><tr><th scope="col">Période</th>${data.series.map((s) => `<th scope="col" class="right">${UI.esc(s.name)}</th>`).join('')}</tr></thead>
        <tbody>${data.labels.map((l, i) => `<tr><td>${UI.esc(l.full)}</td>${data.series.map((s) => `<td class="right num">${UI.num(s.values[i])}</td>`).join('')}</tr>`).reverse().join('')}</tbody></table>`;
    };
    button.addEventListener('click', () => {
      const table = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', String(table));
      button.innerHTML = UI.icon(table ? 'chart-line' : 'table-2');
      const label = table ? 'Afficher en graphique' : 'Afficher en tableau';
      button.setAttribute('aria-label', label); button.title = label;
      if (legend) legend.hidden = table;
      if (table) showTable(); else showChart();
    });
    showChart();
  },

 
  hbars(items, unit) {
    const max = Math.max(...items.map((i) => i.value), 1);
    return `<ol class="hbars">${items.map((item) => `
      <li>
        <div class="hbar-top"><span class="strong">${UI.esc(item.label)}<small>${UI.esc(item.hint || '')}</small></span><span class="num nowrap">${UI.plural(item.value, ...unit)}</span></div>
        <div class="hbar-track"><span class="hbar-fill" style="width:${(item.value / max) * 100}%"></span></div>
      </li>`).join('')}</ol>`;
  },

  
  split(parts, label) {
    const total = parts.reduce((sum, p) => sum + p.value, 0) || 1;
    const percent = (v) => `${Math.round((v / total) * 100)} %`;
    return `
      <div class="split" role="img" aria-label="${UI.esc(`${label} : ${parts.map((p) => `${p.label} ${percent(p.value)}`).join(', ')}`)}">
        ${parts.filter((p) => p.value > 0).map((p) => `<span style="flex:${p.value};background:${p.color}" title="${UI.esc(`${p.label} : ${UI.num(p.value)} (${percent(p.value)})`)}"></span>`).join('')}
      </div>
      <ul class="split-list">${parts.map((p) => `<li><i style="background:${p.color}"></i>${UI.esc(p.label)}<b class="num">${UI.num(p.value)}</b><em class="num">${percent(p.value)}</em></li>`).join('')}</ul>`;
  },
};
