import { doc, publicNav, publicFooter, esc, icon, logo } from './layout.js';
import { num, num1, money, dayMonth, pct } from '../format.js';
import { dv } from '../i18n.js';

function revenueChart(lang, t, series) {
  const max = Math.max(...series.map((s) => s.value), 1);
  const first = series[0];
  const mid = series[Math.floor(series.length / 2)];
  const last = series[series.length - 1];
  return `<div class="mini-chart" role="img" aria-label="${esc(t('land.chart_note'))}">
    ${series.map((s) => {
      const h = Math.max(12, Math.round((s.value / max) * 100));
      return `<span style="height:${h}%" title="${esc(dayMonth(lang, s.day))} · ${esc(money(lang, s.value))}"></span>`;
    }).join('')}
  </div>
  <div class="mini-axis"><span>${esc(dayMonth(lang, first.day))}</span><span>${esc(dayMonth(lang, mid.day))}</span><span>${esc(dayMonth(lang, last.day))}</span></div>
  <div class="mini-legend"><span class="sw"></span>${esc(t('land.chart_legend'))}</div>`;
}

export function landingPage({ t, lang, kpis, series, strip, crops, inputs, settings }) {
  const body = `${publicNav({ t, lang, path: '/' })}
<main>
  <section class="hero">
    <div class="hero-grid">
      <div class="hero-copy">
        <span class="eyebrow">${icon('sprout', 15)}${esc(t('land.eyebrow'))}</span>
        <h1>${esc(t('land.h1'))}</h1>
        <p class="lead">${esc(t('land.lead'))}</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="/login">${esc(t('land.cta_login'))}</a>
          <a class="btn btn-outline" href="#crops">${esc(t('land.cta_tour'))}</a>
        </div>
        <div class="hero-stats">
          <div><b>${num(lang, kpis.area)}</b><span>${esc(t('land.kpi_area'))}</span><i>${esc(t('land.kpi_area_scope').replace('{n}', num(lang, kpis.plots)))}</i></div>
          <div><b>${num(lang, kpis.head)}</b><span>${esc(t('land.kpi_head'))}</span><i>${esc(t('land.kpi_head_scope').replace('{n}', num(lang, kpis.herds)))}</i></div>
          <div><b>${num1(lang, kpis.tons)}</b><span>${esc(t('land.kpi_tons'))}</span></div>
        </div>
        <p class="hero-note">${esc(t('land.feddan_note'))}</p>
      </div>
      <div class="hero-panel">
        <div class="panel-head">
          <span>${esc(t('land.chart_note'))}</span>
          <b>${esc(money(lang, series.reduce((a, s) => a + s.value, 0)))}</b>
        </div>
        ${revenueChart(lang, t, series)}
        <div class="panel-foot">
          ${strip.slice(0, 2).map((s) => `<div class="panel-row"><img src="${esc(s.photo)}" alt="" loading="lazy" /><span>${esc(dv(lang, s.title))}</span><i>${esc(dv(lang, s.meta))}</i></div>`).join('')}
        </div>
      </div>
    </div>
  </section>

  <section class="section" id="crops">
    <div class="section-head">
      <h2>${esc(t('land.strip_title'))}</h2>
      <p>${esc(t('land.strip_sub'))}</p>
    </div>
    <div class="strip-cards">
      ${strip.map((s) => `<article class="tile">
        <div class="tile-thumb"><img src="${esc(s.photo)}" alt="${esc(dv(lang, s.title))}" loading="lazy" /></div>
        <div class="tile-body">
          <h3>${esc(dv(lang, s.title))}</h3>
          <p>${esc(dv(lang, s.sub))}</p>
          <span class="tile-meta">${esc(dv(lang, s.meta))}</span>
        </div>
      </article>`).join('')}
    </div>
  </section>

  <section class="section alt">
    <div class="section-head">
      <h2>${esc(t('land.cycles_title'))}</h2>
      <p>${esc(t('land.cycles_sub'))}</p>
    </div>
    <div class="cycle-grid">
      ${crops.map((c) => `<article class="cycle">
        <div class="cycle-thumb"><img src="${esc(c.photo)}" alt="${esc(dv(lang, c.name))}" loading="lazy" /><span class="chip chip-neutral">${esc(dv(lang, c.status))}</span></div>
        <div class="cycle-body">
          <div class="cycle-top"><h3>${esc(dv(lang, c.name))}</h3><span class="muted">${pct(lang, c.progress)}</span></div>
          <p class="muted">${esc(dv(lang, c.plot_name))} · ${esc(dayMonth(lang, c.expected_day))}</p>
          <div class="progress"><i style="width:${Number(c.progress) || 0}%"></i></div>
        </div>
      </article>`).join('')}
    </div>
  </section>

  <section class="section" id="livestock">
    <div class="section-head">
      <h2>${esc(t('land.features_title'))}</h2>
      <p>${esc(t('land.features_sub'))}</p>
    </div>
    <div class="feature-grid">
      <div class="feature">${icon('cow', 22)}<h4>${esc(t('land.f_herds'))}</h4><p>${esc(t('land.f_herds_p'))}</p></div>
      <div class="feature">${icon('drop', 22)}<h4>${esc(t('land.f_irrigation'))}</h4><p>${esc(t('land.f_irrigation_p'))}</p></div>
      <div class="feature">${icon('bug', 22)}<h4>${esc(t('land.f_pests'))}</h4><p>${esc(t('land.f_pests_p'))}</p></div>
      <div class="feature">${icon('wallet', 22)}<h4>${esc(t('land.f_finance'))}</h4><p>${esc(t('land.f_finance_p'))}</p></div>
    </div>
  </section>

  <section class="section alt" id="store">
    <div class="section-head">
      <h2>${esc(t('land.store_title'))}</h2>
      <p>${esc(t('land.store_sub'))}</p>
    </div>
    <div class="store-card">
      <div class="table-wrap">
        <table class="data compact">
          <thead><tr>
            <th>${esc(t('inputs.tbl_item'))}</th>
            <th>${esc(t('inputs.tbl_kind'))}</th>
            <th>${esc(t('inputs.tbl_qty'))}</th>
            <th>${esc(t('inputs.tbl_value'))}</th>
            <th>${esc(t('inputs.tbl_supplier'))}</th>
          </tr></thead>
          <tbody>
            ${inputs.map((i) => `<tr>
              <td data-label="${esc(t('inputs.tbl_item'))}" class="cell-strong">${esc(dv(lang, i.name))}</td>
              <td data-label="${esc(t('inputs.tbl_kind'))}">${esc(dv(lang, i.kind))}</td>
              <td data-label="${esc(t('inputs.tbl_qty'))}">${num(lang, i.qty)} ${esc(dv(lang, i.unit))}</td>
              <td data-label="${esc(t('inputs.tbl_value'))}">${esc(money(lang, i.value))}</td>
              <td data-label="${esc(t('inputs.tbl_supplier'))}" class="muted">${esc(dv(lang, i.supplier))}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
      <div class="store-cta">
        <p>${esc(t('land.store_sub'))}</p>
        <a class="btn btn-earth" href="/login">${esc(t('land.store_cta'))}</a>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="section-head">
      <h2>${esc(t('land.ops_title'))}</h2>
      <p>${esc(t('land.ops_sub'))}</p>
    </div>
    <div class="ops-grid">
      <div class="op">${icon('chart', 22)}<h4>${esc(t('land.op_admin'))}</h4><p>${esc(t('land.op_admin_p'))}</p></div>
      <div class="op">${icon('drop', 22)}<h4>${esc(t('land.op_field'))}</h4><p>${esc(t('land.op_field_p'))}</p></div>
      <div class="op">${icon('wallet', 22)}<h4>${esc(t('land.op_owner'))}</h4><p>${esc(t('land.op_owner_p'))}</p></div>
    </div>
    <div class="cta-band">
      <div>
        <h2>${esc(t('land.band_title'))}</h2>
        <p>${esc(t('land.band_sub'))}</p>
      </div>
      <a class="btn btn-earth" href="/login">${esc(t('land.cta_contact'))}</a>
    </div>
  </section>

  <section class="section contact-band">
    <div>
      <h2>${esc(t('land.contact_title'))}</h2>
      <p>${esc(t('land.contact_sub'))}</p>
    </div>
    <div class="contact-list">
      <div>${icon('phone', 18)}<span><b>${esc(t('land.contact_phone'))}</b>${esc(settings.phone)}</span></div>
      <div>${icon('pin', 18)}<span><b>${esc(t('land.contact_address'))}</b>${esc(dv(lang, settings.address))}</span></div>
    </div>
  </section>
</main>
${publicFooter({ t, lang })}`;
  return doc({
    lang, t,
    title: `Farm OS — ${t('land.h1')}`,
    description: t('land.lead'),
    body,
  });
}
