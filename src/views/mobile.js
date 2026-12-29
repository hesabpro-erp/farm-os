import { doc, esc, icon, logo, langSwitch, statusChip } from './layout.js';
import { money, num, num1, dayMonth } from '../format.js';
import { dv } from '../i18n.js';

function mShell({ t, lang, sub, body, role, path }) {
  const home = role === 'agent' ? '/m/agent' : '/m/client';
  const account = role === 'agent' ? '/m/agent/account' : '/m/client/account';
  const active = path === account ? 'account' : 'home';
  return doc({
    lang, t,
    title: `${sub} · Farm OS`,
    bodyClass: 'm',
    body: `<div class="m-body">
  <header class="m-head">
    ${logo({ t, href: home, size: 30, tone: 'light' })}
    <div class="m-head-actions">
      ${langSwitch({ lang, path })}
    </div>
  </header>
  <div class="m-sub">${esc(sub)}</div>
  <main class="m-stack">${body}</main>
  <nav class="m-tabs">
    <a class="${active === 'home' ? 'active' : ''}" href="${home}">${icon('home', 19)}<span>${esc(t('m.home'))}</span></a>
    <a class="${active === 'account' ? 'active' : ''}" href="${account}">${icon('user', 19)}<span>${esc(t('m.account'))}</span></a>
  </nav>
</div>`,
  });
}

export function fieldApp({ t, lang, staff, mine, totals, flash, path = '/m/agent' }) {
  const body = `
  <div class="m-kpi">
    <div><b>${num(lang, totals.all)}</b><span>${esc(t('m.tasks_all'))}</span></div>
    <div><b>${num(lang, mine.length)}</b><span>${esc(t('m.tasks_mine'))}</span></div>
    <div><b>${num(lang, totals.open)}</b><span>${esc(t('m.tasks_open'))}</span></div>
  </div>
  <div class="m-caption">${esc(dv(lang, staff.name))} — ${esc(dv(lang, staff.area))} · ${esc(dv(lang, staff.role))}</div>
  ${flash ? `<div class="alert alert-ok"><span>${esc(flash)}</span></div>` : ''}
  <div class="m-list-title">${esc(t('m.my_tasks'))}</div>
  ${mine.length ? mine.map((x) => `<div class="m-row">
    <span class="cell-icon">${icon(x.kind === 'ري' ? 'drop' : x.kind === 'تطعيم' ? 'cow' : x.kind === 'حصاد' ? 'basket' : 'leaf', 18)}</span>
    <div class="grow"><div class="cell-strong">${esc(dv(lang, x.title))}</div>
      <div class="muted small">${esc(dv(lang, x.plot_name || x.herd_name) || '—')} · ${esc(t('m.due'))} ${esc(dayMonth(lang, x.due_day))}</div></div>
    <span class="m-pill">${esc(dv(lang, x.kind))}</span>
  </div>`).join('') : `<div class="m-row"><div class="grow muted">${esc(t('common.empty'))}</div></div>`}

  <div class="m-list-title">${esc(t('m.quick'))}</div>
  <div class="m-row"><span class="cell-icon">${icon('drop', 18)}</span><div class="grow">${esc(t('m.irrigate'))}</div><span class="muted small">${esc(dv(lang, mine[0]?.plot_name || ''))}</span></div>
  <div class="m-row"><span class="cell-icon">${icon('cow', 18)}</span><div class="grow">${esc(t('m.vaccine'))}</div><span class="muted small">${esc(t('m.due'))}</span></div>
  <div class="m-row"><span class="cell-icon">${icon('camera', 18)}</span><div class="grow">${esc(t('m.photo'))}</div><span class="muted small">${esc(t('m.quick'))}</span></div>
  <div class="m-row"><span class="cell-icon">${icon('clock', 18)}</span><div class="grow">${esc(t('m.pending'))}</div><span class="muted small">${num(lang, totals.open)}</span></div>

  <div class="m-list-title">${esc(t('m.log_activity'))}</div>
  <form method="post" action="/m/agent/log" class="m-form">
    <label class="field"><span>${esc(t('m.activity_kind'))}</span>
      <select name="kind">
        ${['ري', 'تسميد', 'رش', 'حصاد', 'تطعيم'].map((k) => `<option value="${esc(k)}">${esc(dv(lang, k))}</option>`).join('')}
      </select>
    </label>
    <label class="field"><span>${esc(t('m.note'))}</span><input name="note" placeholder="${esc(t('m.note_ph'))}" /></label>
    <button class="m-btn" type="submit">${esc(t('m.submit'))}</button>
  </form>`;
  return mShell({ t, lang, sub: t('m.agent_title'), body, role: 'agent', path });
}

export function ownerApp({ t, lang, kpis, harvests, fin, crops, flash, path = '/m/client' }) {
  const body = `
  <div class="m-kpi">
    <div><b>${num(lang, kpis.area)}</b><span>${esc(t('m.acres'))}</span></div>
    <div><b>${num(lang, kpis.head)}</b><span>${esc(t('m.head'))}</span></div>
    <div><b>${num1(lang, kpis.tons)}</b><span>${esc(t('m.tons_month'))}</span></div>
  </div>
  ${flash ? `<div class="alert alert-ok"><span>${esc(flash)}</span></div>` : ''}
  <div class="m-list-title">${esc(t('m.finance'))}</div>
  <div class="m-row"><div class="grow">${esc(t('m.season_revenue'))}</div><span class="cell-strong">${esc(money(lang, fin.revenue))}</span></div>
  <div class="m-row"><div class="grow">${esc(t('m.expenses'))}</div><span class="muted small">${esc(money(lang, fin.expense))}</span></div>
  <div class="m-row"><div class="grow">${esc(t('m.net'))}</div><span class="cell-strong">${esc(money(lang, fin.profit))}</span></div>

  <div class="m-list-title">${esc(t('m.cycles'))}</div>
  ${crops.map((c) => `<div class="m-row">
    <img class="thumb-av" src="${esc(c.photo)}" alt="" loading="lazy" />
    <div class="grow"><div class="cell-strong">${esc(dv(lang, c.name))}</div><div class="muted small">${esc(t('fields.harvest_on'))} ${esc(dayMonth(lang, c.expected_day))}</div></div>
    <span class="m-pill">${num(lang, c.progress)}%</span>
  </div>`).join('')}

  <div class="m-list-title">${esc(t('m.last_harvest'))}</div>
  ${harvests.map((h) => `<div class="m-row"><div class="grow">${esc(dv(lang, h.crop))}<div class="muted small"><bdi>${esc(h.ref)}</bdi> · ${esc(dayMonth(lang, h.day))}</div></div><span class="m-pill">${num1(lang, h.tons)} ${esc(t('harvest.tons'))}</span></div>`).join('')}

  <form method="post" action="/m/client/report" class="m-form">
    <button class="m-btn" type="submit">${esc(t('m.request_report'))}</button>
  </form>`;
  return mShell({ t, lang, sub: t('m.owner_title'), body, role: 'client', path });
}

export function accountPage({ t, lang, user, role, extra = {}, flash = '', path }) {
  const rows = [
    [t('admin.tbl_name'), user.name],
    [t('admin.tbl_email'), user.email],
    [t('admin.tbl_role'), t(`admin.role_${user.role}`)],
    [t('admin.tbl_job'), user.job_title],
  ];
  if (extra.area) rows.push([t('m.my_area'), extra.area]);
  if (extra.phone) rows.push([t('land.contact_phone'), extra.phone]);
  const body = `
  <div class="m-list-title">${esc(t('m.account_title'))}</div>
  ${flash ? `<div class="alert alert-ok"><span>${esc(flash)}</span></div>` : ''}
  ${rows.map(([k, v]) => `<div class="m-row"><div class="grow muted">${esc(k)}</div><span class="cell-strong">${esc(dv(lang, v))}</span></div>`).join('')}
  <form method="post" action="/logout" class="m-form">
    <button class="m-btn m-btn-quiet" type="submit">${esc(t('common.logout'))}</button>
  </form>`;
  return mShell({ t, lang, sub: t('m.account_title'), body, role, path });
}
