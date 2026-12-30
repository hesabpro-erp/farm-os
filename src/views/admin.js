import { adminShell, esc, icon, kpi, td, confirmForm, statusChip, pager } from './layout.js';
import { num, num1, money, dayMonth, weekday, monthLabel, pct, arCount } from '../format.js';
import { dv } from '../i18n.js';
import { shown } from '../search.js';
import { pageOf } from '../pager.js';

function chart(lang, t, series, { height = 260 } = {}) {
  const max = Math.max(...series.map((s) => s.value), 1);
  // Three marks only: first, middle and last point of the series, in the same
  // format the tooltip uses. No other bar carries a number or a date.
  const marks = new Set([0, Math.floor(series.length / 2), series.length - 1]);
  return `<div class="chart" style="height:${height}px" role="img" aria-label="${esc(t('dash.chart_legend'))}">
    ${series.map((s, i) => {
      const h = Math.max(6, Math.round((s.value / max) * 100));
      const marked = marks.has(i);
      return `<div class="col"><div class="val">${marked ? esc(money(lang, s.value)) : ''}</div>
        <div class="bar" style="height:${h}%" title="${esc(dayMonth(lang, s.day))} · ${esc(money(lang, s.value))}"></div>
        <div class="col-x">${marked ? esc(dayMonth(lang, s.day)) : ''}</div></div>`;
    }).join('')}
  </div>
  <div class="chart-legend"><span class="sw"></span>${esc(t('dash.chart_legend'))}</div>`;
}

// Options rendered with the current language label but the Arabic value posted.
function enumSelect(t, name, values, { value = '', placeholder = '', required = false } = {}) {
  return `<select name="${name}"${required ? ' required' : ''}>
    ${placeholder ? `<option value="">${esc(placeholder)}</option>` : ''}
    ${values.map((v) => `<option value="${esc(v)}"${String(value) === v ? ' selected' : ''}>${esc(t(`enum.${v}`))}</option>`).join('')}
  </select>`;
}

export function dashboardPage({ t, lang, user, kpis, series, strip, tasks, flash, path }) {
  const content = `
  <div class="kpi-grid">
    ${kpi(t, 'dash.kpi_area', num(lang, kpis.area), 'dash.kpi_area_hint')}
    ${kpi(t, 'dash.kpi_head', num(lang, kpis.head), 'dash.kpi_head_hint')}
    ${kpi(t, 'dash.kpi_tons', `${num1(lang, kpis.tons)}`, 'dash.kpi_tons_hint')}
    ${kpi(t, 'dash.kpi_tasks', num(lang, kpis.openTasks), 'dash.kpi_tasks_hint')}
  </div>

  <div class="card">
    <div class="card-head"><h3>${esc(t('dash.chart_title'))}</h3><span class="muted">${esc(money(lang, series.reduce((a, s) => a + s.value, 0)))} ${esc(t('dash.chart_sum'))}</span></div>
    ${chart(lang, t, series)}
  </div>

  <div class="two-col">
    <div class="card">
      <div class="card-head"><h3>${esc(t('dash.activity'))}</h3><a class="link" href="/app/fields">${esc(t('dash.activity_all'))}</a></div>
      ${strip.map((s) => `<div class="activity-row">
        <img class="thumb-av" src="${esc(s.photo)}" alt="" loading="lazy" />
        <div class="grow"><div class="cell-strong">${esc(dv(lang, s.title))}</div><div class="muted small">${esc(dv(lang, s.sub))}</div></div>
        <span class="muted small">${esc(dv(lang, s.meta))}</span>
      </div>`).join('')}
    </div>
    <div class="card">
      <div class="card-head"><h3>${esc(t('dash.tasks_title'))}</h3><a class="link" href="/app/tasks">${esc(t('dash.tasks_all'))}</a></div>
      ${tasks.map((x) => `<div class="activity-row">
        <span class="cell-icon">${icon('check', 16)}</span>
        <div class="grow"><div class="cell-strong">${esc(dv(lang, x.title))}</div><div class="muted small">${esc(dv(lang, x.plot_name || x.herd_name) || '—')} · ${esc(dv(lang, x.staff_name))}</div></div>
        <div class="row-end">${statusChip(t, lang, x.priority)}<span class="muted small">${esc(weekday(lang, x.due_day))} ${esc(dayMonth(lang, x.due_day))}</span></div>
      </div>`).join('')}
    </div>
  </div>`;
  return adminShell({ t, lang, user, title: t('dash.title'), active: '/app', content, flash, path });
}

export function fieldsPage({ t, lang, user, rows, stats, opts, filters, flash, error, openForm = false, path }) {
  const plots = pageOf(rows, filters.page, 40);
  const content = `
  <div class="kpi-grid four">
    ${kpi(t, 'fields.kpi_total', num(lang, stats.total), '')}
    ${kpi(t, 'fields.kpi_active', num(lang, stats.active), 'fields.kpi_active_hint')}
    ${kpi(t, 'fields.kpi_soon', num(lang, stats.soon), 'fields.kpi_soon_hint')}
    ${kpi(t, 'fields.kpi_prep', num(lang, stats.prep), 'fields.kpi_prep_hint')}
  </div>

  <details class="form-card"${openForm ? ' open' : ''}>
    <summary>${icon('plus', 16)}<span>${esc(t('fields.new'))}</span></summary>
    <form class="form-grid" method="post" action="/app/fields">
      <label class="field"><span>${esc(t('fields.name'))}</span><input name="name" required placeholder="P-11" /></label>
      <label class="field"><span>${esc(t('fields.code'))}</span><input name="code" placeholder="P-11" /></label>
      <label class="field"><span>${esc(t('fields.crop'))}</span><input name="crop" required placeholder="Sesame" list="crop-list" />
        <datalist id="crop-list">${opts.crops.map((c) => `<option value="${esc(c)}"></option>`).join('')}</datalist>
      </label>
      <label class="field"><span>${esc(t('fields.area'))}</span><input name="area" type="number" step="0.1" min="0.1" required placeholder="12" /></label>
      <label class="field"><span>${esc(t('fields.soil'))}</span>${enumSelect(t, 'soil', ['طينية', 'رملية'], { value: 'طينية' })}</label>
      <label class="field"><span>${esc(t('fields.irrigation'))}</span>${enumSelect(t, 'irrigation', ['تنقيط', 'محوري', 'غمر', 'رشاش'], { value: 'تنقيط' })}</label>
      <label class="field"><span>${esc(t('fields.planted'))}</span><input name="planted_day" type="date" required value="${esc(filters.today)}" /></label>
      <label class="field"><span>${esc(t('fields.harvest'))}</span><input name="harvest_day" type="date" required value="${esc(filters.in90)}" /></label>
      <label class="field"><span>${esc(t('fields.status'))}</span>${enumSelect(t, 'status', ['قائم', 'حصاد قريب', 'تحت التحضير'], { value: 'قائم' })}</label>
      <label class="field wide"><span>${esc(t('fields.note'))}</span><input name="note" placeholder="" /></label>
      <div class="form-actions"><button class="btn btn-primary" type="submit">${icon('plus', 15)}<span>${esc(t('fields.new'))}</span></button></div>
    </form>
  </details>

  <div class="card">
    <div class="card-head"><h3>${esc(t('fields.filter'))}</h3><span class="muted">${num(lang, plots.rows.length)}${plots.rows.length < plots.total ? ` ${esc(t('common.of'))} ${num(lang, plots.total)}` : ''}</span></div>
    <form class="filter-bar" method="get" action="/app/fields">
      <input name="q" value="${esc(filters.q)}" placeholder="${esc(t('fields.search_ph'))}" />
      <select name="crop"><option value="">${esc(t('fields.all_crops'))}</option>${opts.crops.map((c) => `<option${filters.crop === c ? ' selected' : ''} value="${esc(c)}">${esc(dv(lang, c))}</option>`).join('')}</select>
      <select name="status"><option value="">${esc(t('fields.all_status'))}</option>${opts.statuses.map((s) => `<option${filters.status === s ? ' selected' : ''} value="${esc(s)}">${esc(dv(lang, s))}</option>`).join('')}</select>
      <button class="btn btn-sm" type="submit">${esc(t('common.apply'))}</button>
      <a class="btn btn-sm btn-quiet" href="/app/fields">${esc(t('common.reset'))}</a>
    </form>
  </div>

  ${rows.length ? `<div class="cards-3">
    ${rows.map((p) => `<article class="listing-card">
      <div class="listing-thumb"><img src="${esc(p.photo)}" alt="${esc(dv(lang, p.name))}" loading="lazy" /><span class="chip chip-neutral">${esc(dv(lang, p.crop))}</span></div>
      <div class="listing-body">
        <div class="listing-top"><h3>${esc(dv(lang, p.name))}</h3>${statusChip(t, lang, p.status)}</div>
        <div class="muted small"><bdi>${esc(p.code)}</bdi> · ${num1(lang, p.area)} ${esc(t('land.kpi_area'))} · ${esc(dv(lang, p.soil))} · ${esc(dv(lang, p.irrigation))}</div>
        <div class="listing-foot">
          <span class="muted">${lang === 'en' ? `${num(lang, p.open_tasks)} ${esc(t('fields.open_tasks'))}` : esc(arCount(p.open_tasks, 'مهمة مفتوحة', 'مهمتان مفتوحتان', 'مهام مفتوحة', 'مهمة مفتوحة'))}</span>
          <b>${esc(t('fields.harvest_on'))} ${esc(dayMonth(lang, p.harvest_day))}</b>
        </div>
        <a class="btn btn-sm btn-quiet" href="/app/fields/${p.id}/delete">${esc(t('common.delete'))}</a>
      </div>
    </article>`).join('')}
  </div>${pager({ t, lang, path: '/app/fields', filters, page: plots.page, pages: plots.pages })}` : `<div class="empty-state">${icon('leaf', 26)}<p>${esc(filters.q ? t('common.no_match').replace('{q}', filters.q) : t('fields.empty'))}</p></div>`}`;
  return adminShell({ t, lang, user, title: t('fields.title'), active: '/app/fields', content, flash, error, path });
}

export function cropsPage({ t, lang, user, rows, stats, plots, flash, error, path }) {
  const content = `
  <div class="kpi-grid four">
    ${kpi(t, 'crops.kpi_total', num(lang, stats.total), '')}
    ${kpi(t, 'crops.kpi_running', num(lang, stats.running), '')}
    ${kpi(t, 'crops.kpi_soon', num(lang, stats.soon), 'crops.kpi_soon_hint')}
    ${kpi(t, 'crops.kpi_expected', `${num1(lang, stats.expected)}`, 'crops.kpi_expected_hint')}
  </div>

  <details class="form-card">
    <summary>${icon('plus', 16)}<span>${esc(t('crops.new'))}</span></summary>
    <form class="form-grid" method="post" action="/app/crops">
      <label class="field"><span>${esc(t('crops.name'))}</span><input name="name" required placeholder="Sesame" /></label>
      <label class="field"><span>${esc(t('crops.plot'))}</span>
        <select name="plot_id" required>${plots.map((p) => `<option value="${p.id}">${esc(dv(lang, p.name))} (${esc(p.code)})</option>`).join('')}</select>
      </label>
      <label class="field"><span>${esc(t('crops.planted'))}</span><input name="planted_day" type="date" required value="${esc(stats.today)}" /></label>
      <label class="field"><span>${esc(t('crops.expected_day'))}</span><input name="expected_day" type="date" required value="${esc(stats.in120)}" /></label>
      <label class="field"><span>${esc(t('crops.area'))}</span><input name="area" type="number" step="0.1" min="0.1" required placeholder="12" /></label>
      <label class="field"><span>${esc(t('crops.expected_tons'))}</span><input name="expected_tons" type="number" step="0.1" min="0" required placeholder="40" /></label>
      <label class="field"><span>${esc(t('crops.progress'))}</span><input name="progress" type="number" min="0" max="100" value="0" /></label>
      <div class="form-actions"><button class="btn btn-primary" type="submit">${icon('plus', 15)}<span>${esc(t('crops.new'))}</span></button></div>
    </form>
  </details>

  ${rows.length ? `<div class="cards-3">
    ${rows.map((c) => `<article class="listing-card">
      <div class="listing-thumb"><img src="${esc(c.photo)}" alt="${esc(dv(lang, c.name))}" loading="lazy" /><span class="chip chip-neutral">${esc(dv(lang, c.status))}</span></div>
      <div class="listing-body">
        <div class="listing-top"><h3>${esc(dv(lang, c.name))}</h3><span class="muted">${pct(lang, c.progress)}</span></div>
        <div class="muted small">${esc(dv(lang, c.plot_name))} · ${num1(lang, c.area)} ${esc(t('land.kpi_area'))} · <bdi>${esc(c.ref)}</bdi></div>
        <div class="progress"><i style="width:${Number(c.progress) || 0}%"></i></div>
        <div class="listing-foot"><span class="muted">${esc(t('crops.planted'))} ${esc(dayMonth(lang, c.planted_day))}</span><b>${esc(t('fields.harvest_on'))} ${esc(dayMonth(lang, c.expected_day))}</b></div>
        <a class="btn btn-sm btn-quiet" href="/app/crops/${c.id}/delete">${esc(t('common.delete'))}</a>
      </div>
    </article>`).join('')}
  </div>` : `<div class="empty-state">${icon('sprout', 26)}<p>${esc(t('crops.empty'))}</p></div>`}`;
  return adminShell({ t, lang, user, title: t('crops.title'), active: '/app/crops', content, flash, error, path });
}

export function tasksPage({ t, lang, user, rows, stats, opts, filters, plots, herds, staff, flash, error, path }) {
  const taskList = pageOf(rows, filters.page, 80);
  const content = `
  <div class="kpi-grid four">
    ${kpi(t, 'tasks.kpi_total', num(lang, stats.total), '')}
    ${kpi(t, 'tasks.kpi_open', num(lang, stats.open), 'tasks.kpi_open_hint')}
    ${kpi(t, 'tasks.kpi_doing', num(lang, stats.doing), 'tasks.kpi_doing_hint')}
    ${kpi(t, 'tasks.kpi_urgent', num(lang, stats.urgent), 'tasks.kpi_urgent_hint')}
  </div>

  <details class="form-card">
    <summary>${icon('plus', 16)}<span>${esc(t('tasks.new'))}</span></summary>
    <form class="form-grid" method="post" action="/app/tasks">
      <label class="field wide"><span>${esc(t('tasks.f_title'))}</span><input name="title" required  /></label>
      <label class="field"><span>${esc(t('tasks.f_place'))}</span>
        <select name="place">
          <option value="">${esc(t('common.none'))}</option>
          ${plots.map((p) => `<option value="plot:${p.id}">${esc(dv(lang, p.name))}</option>`).join('')}
          ${herds.map((h) => `<option value="herd:${h.id}">${esc(dv(lang, h.name))}</option>`).join('')}
        </select>
      </label>
      <label class="field"><span>${esc(t('tasks.f_staff'))}</span>
        <select name="staff_id" required>${staff.map((s) => `<option value="${s.id}">${esc(dv(lang, s.name))}</option>`).join('')}</select>
      </label>
      <label class="field"><span>${esc(t('tasks.f_kind'))}</span>${enumSelect(t, 'kind', ['ري', 'تسميد', 'رش', 'حصاد', 'تطعيم', 'صيانة'], { value: 'ري' })}</label>
      <label class="field"><span>${esc(t('tasks.f_due'))}</span><input name="due_day" type="date" required value="${esc(stats.today)}" /></label>
      <label class="field"><span>${esc(t('tasks.f_priority'))}</span>${enumSelect(t, 'priority', ['عادي', 'مهم', 'عاجل'], { value: 'عادي' })}</label>
      <label class="field"><span>${esc(t('tasks.f_status'))}</span>${enumSelect(t, 'status', ['مفتوح', 'قيد التنفيذ', 'منجز'], { value: 'مفتوح' })}</label>
      <div class="form-actions"><button class="btn btn-primary" type="submit">${icon('plus', 15)}<span>${esc(t('tasks.new'))}</span></button></div>
    </form>
  </details>

  <div class="card">
    <div class="card-head"><h3>${esc(t('tasks.filter'))}</h3><span class="muted">${num(lang, taskList.rows.length)}${taskList.rows.length < taskList.total ? ` ${esc(t('common.of'))} ${num(lang, taskList.total)}` : ''}</span></div>
    <form class="filter-bar" method="get" action="/app/tasks">
      <input name="q" value="${esc(filters.q)}" placeholder="${esc(t('tasks.search_ph'))}" />
      <select name="kind"><option value="">${esc(t('tasks.all_kinds'))}</option>${opts.kinds.map((k) => `<option${filters.kind === k ? ' selected' : ''} value="${esc(k)}">${esc(dv(lang, k))}</option>`).join('')}</select>
      <select name="status"><option value="">${esc(t('tasks.all_status'))}</option>${opts.statuses.map((s) => `<option${filters.status === s ? ' selected' : ''} value="${esc(s)}">${esc(dv(lang, s))}</option>`).join('')}</select>
      <button class="btn btn-sm" type="submit">${esc(t('common.apply'))}</button>
      <a class="btn btn-sm btn-quiet" href="/app/tasks">${esc(t('common.reset'))}</a>
    </form>
    ${taskList.rows.length ? `<div class="table-wrap">
      <table class="data">
        <thead><tr>
          <th>${esc(t('tasks.tbl_ref'))}</th>
          <th>${esc(t('dash.tbl_place'))}</th>
          <th>${esc(t('dash.tbl_staff'))}</th>
          <th>${esc(t('dash.tbl_type'))}</th>
          <th>${esc(t('dash.tbl_day'))}</th>
          <th>${esc(t('dash.tbl_priority'))}</th>
          <th>${esc(t('dash.tbl_status'))}</th>
          <th class="ta-end">${esc(t('common.actions'))}</th>
        </tr></thead>
        <tbody>${rows.map((x) => `<tr>
          ${td(t('tasks.tbl_ref'), `<span class="cell-strong">${esc(dv(lang, x.title))}</span><div class="muted small"><bdi>${esc(x.ref)}</bdi></div>`)}
          ${td(t('dash.tbl_place'), esc(dv(lang, x.plot_name || x.herd_name) || '—'))}
          ${td(t('dash.tbl_staff'), esc(dv(lang, x.staff_name)))}
          ${td(t('dash.tbl_type'), esc(dv(lang, x.kind)))}
          ${td(t('dash.tbl_day'), esc(dayMonth(lang, x.due_day)), 'muted')}
          ${td(t('dash.tbl_priority'), statusChip(t, lang, x.priority))}
          ${td(t('dash.tbl_status'), statusChip(t, lang, x.status))}
          ${td(t('common.actions'), `<a class="btn btn-sm btn-quiet" href="/app/tasks/${x.id}/delete">${esc(t('common.delete'))}</a>`, 'ta-end')}
        </tr>`).join('')}</tbody>
      </table>
    </div>${pager({ t, lang, path: '/app/tasks', filters, page: taskList.page, pages: taskList.pages })}` : `<div class="empty-state">${icon('sprout', 26)}<p>${esc(filters.q ? t('common.no_match').replace('{q}', filters.q) : t('tasks.empty'))}</p></div>`}
  </div>`;
  return adminShell({ t, lang, user, title: t('tasks.title'), active: '/app/tasks', content, flash, error, path });
}

export function inputsPage({ t, lang, user, rows, stats, opts, filters, path }) {
  const content = `
  <div class="kpi-grid four">
    ${kpi(t, 'inputs.kpi_total', num(lang, stats.total), '')}
    ${kpi(t, 'inputs.kpi_value', money(lang, stats.value), 'inputs.kpi_value_hint')}
    ${kpi(t, 'inputs.kpi_low', num(lang, stats.low), 'inputs.kpi_low_hint')}
    ${kpi(t, 'inputs.kpi_kinds', num(lang, stats.kinds), 'inputs.kpi_kinds_hint')}
  </div>
  <div class="card">
    <div class="card-head"><h3>${esc(t('inputs.filter'))}</h3><span class="muted">${num(lang, rows.length)}</span></div>
    <form class="filter-bar" method="get" action="/app/inputs">
      <select name="kind"><option value="">${esc(t('inputs.all_kinds'))}</option>${opts.kinds.map((k) => `<option${filters.kind === k ? ' selected' : ''} value="${esc(k)}">${esc(dv(lang, k))}</option>`).join('')}</select>
      <button class="btn btn-sm" type="submit">${esc(t('common.apply'))}</button>
      <a class="btn btn-sm btn-quiet" href="/app/inputs">${esc(t('common.reset'))}</a>
    </form>
    <div class="table-wrap">
      <table class="data">
        <thead><tr>
          <th>${esc(t('inputs.tbl_item'))}</th>
          <th>${esc(t('inputs.tbl_kind'))}</th>
          <th>${esc(t('inputs.tbl_qty'))}</th>
          <th>${esc(t('inputs.tbl_cost'))}</th>
          <th>${esc(t('inputs.tbl_value'))}</th>
          <th>${esc(t('inputs.tbl_reorder'))}</th>
          <th>${esc(t('inputs.tbl_supplier'))}</th>
          <th>${esc(t('dash.tbl_status'))}</th>
          <th class="ta-end">${esc(t('common.actions'))}</th>
        </tr></thead>
        <tbody>${rows.map((i) => `<tr>
          ${td(t('inputs.tbl_item'), `<span class="cell-strong">${esc(dv(lang, i.name))}</span><div class="muted small"><bdi>${esc(i.code)}</bdi></div>`)}
          ${td(t('inputs.tbl_kind'), esc(dv(lang, i.kind)))}
          ${td(t('inputs.tbl_qty'), `${num(lang, i.qty)} ${esc(dv(lang, i.unit))}`)}
          ${td(t('inputs.tbl_cost'), esc(money(lang, i.unit_cost)), 'muted')}
          ${td(t('inputs.tbl_value'), esc(money(lang, i.value)))}
          ${td(t('inputs.tbl_reorder'), `${num(lang, i.reorder_level)} ${esc(dv(lang, i.unit))}`, 'muted')}
          ${td(t('inputs.tbl_supplier'), esc(dv(lang, i.supplier)), 'muted')}
          ${td(t('dash.tbl_status'), i.low ? `<span class="chip chip-bad">${esc(t('inputs.low'))}</span>` : `<span class="chip chip-ok">${esc(t('inputs.ok'))}</span>`)}
          ${td(t('common.actions'), `<a class="btn btn-sm btn-quiet" href="/app/inputs/${i.id}/delete">${esc(t('common.delete'))}</a>`, 'ta-end')}
        </tr>`).join('')}</tbody>
      </table>
    </div>
  </div>`;
  return adminShell({ t, lang, user, title: t('inputs.title'), active: '/app/inputs', content, path });
}

export function irrigationPage({ t, lang, user, rows, stats, path }) {
  const content = `
  <div class="kpi-grid four">
    ${kpi(t, 'irrigation.kpi_total', num(lang, stats.total), 'irrigation.kpi_total_hint')}
    ${kpi(t, 'irrigation.kpi_hours', num1(lang, stats.hours), 'irrigation.kpi_hours_hint')}
    ${kpi(t, 'irrigation.kpi_running', num(lang, stats.running), 'irrigation.kpi_running_hint')}
    ${kpi(t, 'irrigation.kpi_stopped', num(lang, stats.stopped), 'irrigation.kpi_stopped_hint')}
  </div>
  <div class="card">
    <div class="card-head"><h3>${esc(t('irrigation.title'))}</h3><span class="muted">${esc(t('irrigation.tbl_next'))}</span></div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr>
          <th>${esc(t('irrigation.tbl_plot'))}</th>
          <th>${esc(t('irrigation.tbl_source'))}</th>
          <th>${esc(t('irrigation.tbl_method'))}</th>
          <th>${esc(t('irrigation.tbl_hours'))}</th>
          <th>${esc(t('irrigation.tbl_last'))}</th>
          <th>${esc(t('irrigation.tbl_next'))}</th>
          <th>${esc(t('irrigation.tbl_status'))}</th>
          <th class="ta-end">${esc(t('common.actions'))}</th>
        </tr></thead>
        <tbody>${rows.map((r) => `<tr>
          ${td(t('irrigation.tbl_plot'), `<span class="cell-strong">${esc(dv(lang, r.plot_name))}</span><div class="muted small">${esc(dv(lang, r.plot_code))} · ${esc(dv(lang, r.crop))}</div>`)}
          ${td(t('irrigation.tbl_source'), esc(dv(lang, r.source)))}
          ${td(t('irrigation.tbl_method'), esc(dv(lang, r.method)), 'muted')}
          ${td(t('irrigation.tbl_hours'), num1(lang, r.hours))}
          ${td(t('irrigation.tbl_last'), esc(dayMonth(lang, r.last_run)), 'muted')}
          ${td(t('irrigation.tbl_next'), esc(dayMonth(lang, r.next_run)), 'muted')}
          ${td(t('irrigation.tbl_status'), statusChip(t, lang, r.status))}
          ${td(t('common.actions'), `<a class="btn btn-sm btn-quiet" href="/app/irrigation/${r.id}/delete">${esc(t('common.delete'))}</a>`, 'ta-end')}
        </tr>`).join('')}</tbody>
      </table>
    </div>
  </div>`;
  return adminShell({ t, lang, user, title: t('irrigation.title'), active: '/app/irrigation', content, path });
}

export function pestsPage({ t, lang, user, rows, stats, opts, filters, path }) {
  const pestList = pageOf(rows, filters.page, 40);
  const content = `
  <div class="kpi-grid four">
    ${kpi(t, 'pests.kpi_total', num(lang, stats.total), 'pests.kpi_total_hint')}
    ${kpi(t, 'pests.kpi_high', num(lang, stats.high), 'pests.kpi_high_hint')}
    ${kpi(t, 'pests.kpi_open', num(lang, stats.open), 'pests.kpi_open_hint')}
    ${kpi(t, 'pests.kpi_treated', num(lang, stats.treated), 'pests.kpi_treated_hint')}
  </div>
  <div class="card">
    <div class="card-head"><h3>${esc(t('pests.filter'))}</h3><span class="muted">${num(lang, pestList.rows.length)}${pestList.rows.length < pestList.total ? ` ${esc(t('common.of'))} ${num(lang, pestList.total)}` : ''}</span></div>
    <form class="filter-bar" method="get" action="/app/pests">
      <select name="severity"><option value="">${esc(t('pests.all_sev'))}</option>${opts.severities.map((s) => `<option${filters.severity === s ? ' selected' : ''} value="${esc(s)}">${esc(dv(lang, s))}</option>`).join('')}</select>
      <button class="btn btn-sm" type="submit">${esc(t('common.apply'))}</button>
      <a class="btn btn-sm btn-quiet" href="/app/pests">${esc(t('common.reset'))}</a>
    </form>
    <div class="table-wrap">
      <table class="data">
        <thead><tr>
          <th>${esc(t('pests.tbl_ref'))}</th>
          <th>${esc(t('pests.tbl_plot'))}</th>
          <th>${esc(t('pests.tbl_pest'))}</th>
          <th>${esc(t('pests.tbl_sev'))}</th>
          <th>${esc(t('pests.tbl_found'))}</th>
          <th>${esc(t('pests.tbl_treatment'))}</th>
          <th>${esc(t('pests.tbl_status'))}</th>
          <th class="ta-end">${esc(t('common.actions'))}</th>
        </tr></thead>
        <tbody>${pestList.rows.map((p) => `<tr>
          ${td(t('pests.tbl_ref'), `<span class="cell-strong"><bdi>${esc(p.ref)}</bdi></span>`)}
          ${td(t('pests.tbl_plot'), `${esc(dv(lang, p.plot_name))}<div class="muted small">${esc(dv(lang, p.crop))}</div>`)}
          ${td(t('pests.tbl_pest'), esc(dv(lang, p.pest)))}
          ${td(t('pests.tbl_sev'), statusChip(t, lang, p.severity))}
          ${td(t('pests.tbl_found'), esc(dayMonth(lang, p.found_day)), 'muted')}
          ${td(t('pests.tbl_treatment'), esc(dv(lang, p.treatment)), 'muted')}
          ${td(t('pests.tbl_status'), statusChip(t, lang, p.status))}
          ${td(t('common.actions'), `<a class="btn btn-sm btn-quiet" href="/app/pests/${p.id}/delete">${esc(t('common.delete'))}</a>`, 'ta-end')}
        </tr>`).join('')}</tbody>
      </table>
    </div>
    ${pager({ t, lang, path: '/app/pests', filters, page: pestList.page, pages: pestList.pages })}
  </div>`;
  return adminShell({ t, lang, user, title: t('pests.title'), active: '/app/pests', content, path });
}

export function livestockPage({ t, lang, user, rows, stats, path }) {
  const content = `
  <div class="kpi-grid four">
    ${kpi(t, 'livestock.kpi_head', num(lang, stats.head), 'livestock.kpi_head_hint')}
    ${kpi(t, 'livestock.kpi_groups', num(lang, stats.groups), 'livestock.kpi_groups_hint')}
    ${kpi(t, 'livestock.kpi_poultry', num(lang, stats.poultry), 'livestock.kpi_poultry_hint')}
    ${kpi(t, 'livestock.kpi_attention', num(lang, stats.attention), 'livestock.kpi_attention_hint')}
  </div>
  <div class="cards-3">
    ${rows.map((h) => `<article class="listing-card">
      <div class="listing-thumb"><img src="${esc(h.photo)}" alt="${esc(dv(lang, h.name))}" loading="lazy" /><span class="chip chip-neutral">${esc(dv(lang, h.kind))}</span></div>
      <div class="listing-body">
        <div class="listing-top"><h3>${esc(dv(lang, h.name))}</h3>${statusChip(t, lang, h.health)}</div>
        <div class="muted small"><bdi>${esc(h.code)}</bdi> · ${num(lang, h.head)} ${esc(t('livestock.head'))} · ${esc(dv(lang, h.location))}</div>
        <div class="listing-foot"><span class="muted">${esc(t('livestock.vaccine'))} ${esc(dayMonth(lang, h.vaccine_due))}</span><b>${esc(dv(lang, h.feed))}</b></div>
        <a class="btn btn-sm btn-quiet" href="/app/livestock/${h.id}/delete">${esc(t('common.delete'))}</a>
      </div>
    </article>`).join('')}
  </div>`;
  return adminShell({ t, lang, user, title: t('livestock.title'), active: '/app/livestock', content, path });
}

export function harvestPage({ t, lang, user, rows, stats, opts, filters, path }) {
  const harvestList = pageOf(rows, filters.page, 40);
  const content = `
  <div class="kpi-grid four">
    ${kpi(t, 'harvest.kpi_month', `${num1(lang, stats.tonsMonth)}`, 'harvest.kpi_month_hint')}
    ${kpi(t, 'harvest.kpi_season', `${num1(lang, stats.tonsYear)}`, 'harvest.kpi_season_hint')}
    ${kpi(t, 'harvest.kpi_revenue', money(lang, stats.revenue), 'harvest.kpi_revenue_hint')}
    ${kpi(t, 'harvest.kpi_price', money(lang, stats.avgPrice), 'harvest.kpi_price_hint')}
  </div>
  <div class="card">
    <div class="card-head"><h3>${esc(t('harvest.filter'))}</h3><span class="muted">${num(lang, harvestList.rows.length)}${harvestList.rows.length < harvestList.total ? ` ${esc(t('common.of'))} ${num(lang, harvestList.total)}` : ''}</span></div>
    <form class="filter-bar" method="get" action="/app/harvest">
      <select name="crop"><option value="">${esc(t('harvest.all_crops'))}</option>${opts.crops.map((c) => `<option${filters.crop === c ? ' selected' : ''} value="${esc(c)}">${esc(dv(lang, c))}</option>`).join('')}</select>
      <button class="btn btn-sm" type="submit">${esc(t('common.apply'))}</button>
      <a class="btn btn-sm btn-quiet" href="/app/harvest">${esc(t('common.reset'))}</a>
    </form>
    <div class="table-wrap">
      <table class="data">
        <thead><tr>
          <th>${esc(t('harvest.tbl_ref'))}</th>
          <th>${esc(t('harvest.tbl_crop'))}</th>
          <th>${esc(t('harvest.tbl_plot'))}</th>
          <th>${esc(t('harvest.tbl_day'))}</th>
          <th>${esc(t('harvest.tbl_tons'))}</th>
          <th>${esc(t('harvest.tbl_price'))}</th>
          <th>${esc(t('harvest.tbl_revenue'))}</th>
          <th>${esc(t('harvest.tbl_status'))}</th>
          <th class="ta-end">${esc(t('common.actions'))}</th>
        </tr></thead>
        <tbody>${harvestList.rows.map((h) => `<tr>
          ${td(t('harvest.tbl_ref'), `<span class="cell-strong"><bdi>${esc(h.ref)}</bdi></span>`)}
          ${td(t('harvest.tbl_crop'), esc(dv(lang, h.crop)))}
          ${td(t('harvest.tbl_plot'), esc(dv(lang, h.plot_name)), 'muted')}
          ${td(t('harvest.tbl_day'), esc(dayMonth(lang, h.day)), 'muted')}
          ${td(t('harvest.tbl_tons'), `${num1(lang, h.tons)}`)}
          ${td(t('harvest.tbl_price'), esc(money(lang, h.price_per_ton)), 'muted')}
          ${td(t('harvest.tbl_revenue'), esc(money(lang, h.revenue)))}
          ${td(t('harvest.tbl_status'), statusChip(t, lang, h.status))}
          ${td(t('common.actions'), `<a class="btn btn-sm btn-quiet" href="/app/harvest/${h.id}/delete">${esc(t('common.delete'))}</a>`, 'ta-end')}
        </tr>`).join('')}</tbody>
      </table>
    </div>
    ${pager({ t, lang, path: '/app/harvest', filters, page: harvestList.page, pages: harvestList.pages })}
  </div>`;
  return adminShell({ t, lang, user, title: t('harvest.title'), active: '/app/harvest', content, path });
}

export function financePage({ t, lang, user, data, filters = {}, path }) {
  const ledger = pageOf(data.rows, filters.page, 40);
  const content = `
  <div class="kpi-grid four">
    ${kpi(t, 'finance.kpi_revenue', money(lang, data.revenue), 'finance.kpi_revenue_hint')}
    ${kpi(t, 'finance.kpi_expense', money(lang, data.expense), 'finance.kpi_expense_hint')}
    ${kpi(t, 'finance.kpi_profit', money(lang, data.profit), data.profit >= 0 ? 'finance.kpi_profit_hint' : 'finance.kpi_loss_hint', data.profit >= 0 ? 'up' : 'down')}
    ${kpi(t, 'finance.kpi_month', money(lang, data.monthRevenue - data.monthExpense), 'finance.kpi_month_hint')}
  </div>
  <div class="card">
    <div class="card-head"><h3>${esc(t('finance.title'))}</h3><span class="muted">${num(lang, ledger.rows.length)}${ledger.rows.length < ledger.total ? ` ${esc(t('common.of'))} ${num(lang, ledger.total)}` : ''}</span></div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr>
          <th>${esc(t('finance.tbl_ref'))}</th>
          <th>${esc(t('finance.tbl_kind'))}</th>
          <th>${esc(t('finance.tbl_cat'))}</th>
          <th>${esc(t('finance.tbl_amount'))}</th>
          <th>${esc(t('finance.tbl_day'))}</th>
          <th>${esc(t('finance.tbl_note'))}</th>
          <th class="ta-end">${esc(t('common.actions'))}</th>
        </tr></thead>
        <tbody>${ledger.rows.map((f) => `<tr>
          ${td(t('finance.tbl_ref'), `<span class="cell-strong"><bdi>${esc(f.ref)}</bdi></span>`)}
          ${td(t('finance.tbl_kind'), statusChip(t, lang, f.kind))}
          ${td(t('finance.tbl_cat'), esc(dv(lang, f.category)))}
          ${td(t('finance.tbl_amount'), esc(money(lang, f.amount)))}
          ${td(t('finance.tbl_day'), esc(dayMonth(lang, f.day)), 'muted')}
          ${td(t('finance.tbl_note'), esc(dv(lang, f.note || '—')), 'muted')}
          ${td(t('common.actions'), `<a class="btn btn-sm btn-quiet" href="/app/finance/${f.id}/delete">${esc(t('common.delete'))}</a>`, 'ta-end')}
        </tr>`).join('')}</tbody>
      </table>
    </div>
    ${pager({ t, lang, path: '/app/finance', filters, page: ledger.page, pages: ledger.pages })}
  </div>`;
  return adminShell({ t, lang, user, title: t('finance.title'), active: '/app/finance', content, path });
}

export function reportsPage({ t, lang, user, data, path }) {
  const maxRev = Math.max(...data.monthly.map((m) => Math.max(m.revenue, m.expense)), 1);
  const maxCrop = Math.max(...data.byCrop.map((c) => c.revenue), 1);
  const content = `
  <div class="card">
    <div class="card-head"><h3>${esc(t('reports.monthly'))}</h3><span class="muted">${esc(t('reports.monthly_note'))}</span></div>
    <div class="chart months" style="height:230px" role="img">
      ${data.monthly.map((m) => `<div class="col">
        <div class="val">${esc(money(lang, m.revenue))}</div>
        <div class="bar-pair">
          <div class="bar alt" style="height:${Math.max(6, Math.round((m.revenue / maxRev) * 100))}%" title="${esc(t('reports.revenue'))}: ${esc(money(lang, m.revenue))}"></div>
          <div class="bar" style="height:${Math.max(6, Math.round((m.expense / maxRev) * 100))}%" title="${esc(t('reports.expense'))}: ${esc(money(lang, m.expense))}"></div>
        </div>
        <div class="col-x">${esc(monthLabel(lang, m.month))}</div></div>`).join('')}
    </div>
    <div class="legend"><span><i class="dot rev"></i>${esc(t('reports.revenue'))}</span><span><i class="dot exp"></i>${esc(t('reports.expense'))}</span></div>
  </div>
  <div class="two-col">
    <div class="card">
      <div class="card-head"><h3>${esc(t('reports.by_crop'))}</h3></div>
      ${data.byCrop.map((c) => `<div class="stat-line"><span>${esc(dv(lang, c.crop))}</span><span class="muted">${num1(lang, c.tons)} ${esc(t('harvest.tons'))}</span><b>${esc(money(lang, c.revenue))}</b></div>
        <div class="progress"><i style="width:${Math.round((c.revenue / maxCrop) * 100)}%"></i></div>`).join('')}
    </div>
    <div class="card">
      <div class="card-head"><h3>${esc(t('reports.by_cat'))}</h3></div>
      ${data.byCategory.map((c) => `<div class="stat-line"><span>${esc(dv(lang, c.category))}</span><b>${esc(money(lang, c.amount))}</b></div>`).join('')}
    </div>
  </div>
  <div class="card">
    <div class="card-head"><h3>${esc(t('reports.top_plots'))}</h3></div>
    <div class="table-wrap"><table class="data">
      <thead><tr>
        <th>${esc(t('reports.tbl_plot'))}</th>
        <th>${esc(t('reports.tbl_code'))}</th>
        <th>${esc(t('reports.tbl_crop'))}</th>
        <th>${esc(t('reports.tbl_area'))}</th>
        <th>${esc(t('reports.tbl_tons'))}</th>
      </tr></thead>
      <tbody>${data.topPlots.map((p) => `<tr>
        ${td(t('reports.tbl_plot'), `<img class="thumb-av" src="${esc(p.photo)}" alt="" loading="lazy" /><span class="cell-strong">${esc(dv(lang, p.name))}</span>`)}
        ${td(t('reports.tbl_code'), esc(p.code), 'muted')}
        ${td(t('reports.tbl_crop'), esc(dv(lang, p.crop)))}
        ${td(t('reports.tbl_area'), `${num1(lang, p.area)}`)}
        ${td(t('reports.tbl_tons'), `${num1(lang, p.tons)}`)}
      </tr>`).join('')}</tbody>
    </table></div>
  </div>`;
  return adminShell({ t, lang, user, title: t('reports.title'), active: '/app/reports', content, path });
}

export function adminPage({ t, lang, user, accounts, staff, settings, flash, error, path }) {
  const roleLabel = (role) => t(`admin.role_${role}`);
  const content = `
  <div class="two-col">
    <div class="card">
      <div class="card-head"><h3>${esc(t('admin.settings'))}</h3></div>
      <form class="form-stack" method="post" action="/app/admin">
        <label class="field"><span>${esc(t('admin.brand'))}</span><input name="brand_name" value="${esc(settings.brand)}" /></label>
        <label class="field"><span>${esc(t('admin.address'))}</span><input name="address" value="${esc(settings.address)}" /></label>
        <label class="field"><span>${esc(t('admin.phone'))}</span><input name="support_phone" value="${esc(settings.phone)}" /></label>
        <label class="field"><span>${esc(t('admin.area'))}</span><input name="farm_area" value="${esc(settings.area)}" /></label>
        <button class="btn btn-primary" type="submit">${esc(t('common.save'))}</button>
      </form>
    </div>
    <div class="card">
      <div class="card-head"><h3>${esc(t('admin.staff'))}</h3><span class="muted">${num(lang, staff.length)} · ${esc(t('admin.staff_hint'))}</span></div>
      <div class="table-wrap"><table class="data">
        <thead><tr>
          <th>${esc(t('admin.tbl_name'))}</th>
          <th>${esc(t('admin.tbl_job'))}</th>
          <th>${esc(t('m.my_area'))}</th>
        </tr></thead>
        <tbody>${staff.map((s) => `<tr>
          ${td(t('admin.tbl_name'), `<img class="thumb-av" src="${esc(s.photo)}" alt="" loading="lazy" /><span class="cell-strong">${esc(dv(lang, s.name))}</span>`)}
          ${td(t('admin.tbl_job'), esc(dv(lang, s.role)))}
          ${td(t('m.my_area'), esc(dv(lang, s.area)), 'muted')}
        </tr>`).join('')}</tbody>
      </table></div>
    </div>
  </div>

  <details class="form-card"${error ? ' open' : ''}>
    <summary>${icon('plus', 16)}<span>${esc(t('admin.add'))}</span></summary>
    <form class="form-grid" method="post" action="/app/admin/users">
      <label class="field"><span>${esc(t('admin.name'))}</span><input name="name" required  /></label>
      <label class="field"><span>${esc(t('admin.email'))}</span><input name="email" type="email" required placeholder="name@farmos.app" /></label>
      <label class="field"><span>${esc(t('admin.password'))}</span><input name="password" type="password" required minlength="8" placeholder="${esc(t('admin.password_hint'))}" /></label>
      <label class="field"><span>${esc(t('admin.role'))}</span>
        <select name="role">
          <option value="admin">${esc(t('admin.role_admin'))}</option>
          <option value="agent">${esc(t('admin.role_agent'))}</option>
          <option value="client">${esc(t('admin.role_client'))}</option>
        </select>
      </label>
      <label class="field"><span>${esc(t('admin.job'))}</span><input name="job_title"  /></label>
      <div class="form-actions"><button class="btn btn-primary" type="submit">${icon('plus', 15)}<span>${esc(t('admin.add'))}</span></button></div>
    </form>
  </details>

  <div class="card">
    <div class="card-head"><h3>${esc(t('admin.accounts'))}</h3><span class="muted">${lang === 'en' ? `${num(lang, accounts.length)} ${esc(t('admin.accounts_hint'))}` : esc(arCount(accounts.length, 'حساب', 'حسابان', 'حسابات', 'حساب'))}</span></div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr>
          <th>${esc(t('admin.tbl_name'))}</th>
          <th>${esc(t('admin.tbl_email'))}</th>
          <th>${esc(t('admin.tbl_role'))}</th>
          <th>${esc(t('admin.tbl_job'))}</th>
          <th class="ta-end">${esc(t('admin.tbl_actions'))}</th>
        </tr></thead>
        <tbody>${accounts.map((a) => `<tr>
          ${td(t('admin.tbl_name'), `<span class="cell-strong">${esc(dv(lang, a.name))}</span>${a.id === user.id ? `<span class="chip chip-neutral">${esc(t('common.you'))}</span>` : ''}`)}
          ${td(t('admin.tbl_email'), esc(a.email), 'muted')}
          ${td(t('admin.tbl_role'), `<span class="chip chip-neutral">${esc(roleLabel(a.role))}</span>`)}
          ${td(t('admin.tbl_job'), esc(dv(lang, a.job_title)), 'muted')}
          ${td(t('common.actions'), a.id === user.id ? '<span class="muted small">—</span>' : `<a class="btn btn-sm btn-quiet" href="/app/admin/users/${a.id}/delete">${esc(t('common.delete'))}</a>`, 'ta-end')}
        </tr>`).join('')}</tbody>
      </table>
    </div>
  </div>`;
  return adminShell({ t, lang, user, title: t('admin.title'), active: '/app/admin', content, flash, error, path });
}
