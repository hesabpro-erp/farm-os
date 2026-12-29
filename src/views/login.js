import { doc, esc, icon, logo, langSwitch } from './layout.js';
import { num, num1 } from '../format.js';

export function loginPage({ t, lang, kpis, error = '', next = '', email = '' }) {
  const body = `<div class="auth-wrap">
  <section class="auth-side">
    <div class="auth-side-top">
      ${logo({ t, href: '/', size: 36, tone: 'light' })}
      ${langSwitch({ lang, path: '/login' })}
    </div>
    <div class="auth-side-mid">
      <h2>${esc(t('login.side_title'))}</h2>
      <p>${esc(t('login.side_sub'))}</p>
      <div class="auth-stats">
        <div><b>${num(lang, kpis.area)}</b><span>${esc(t('land.kpi_area'))}</span></div>
        <div><b>${num(lang, kpis.head)}</b><span>${esc(t('land.kpi_head'))}</span></div>
        <div><b>${num1(lang, kpis.tons)}</b><span>${esc(t('land.kpi_tons'))}</span></div>
      </div>
    </div>
    <div class="auth-side-foot">${icon('shield', 16)}<span>${esc(t('login.secure'))}</span></div>
  </section>
  <section class="auth-main">
    <form class="auth-card" method="post" action="/login">
      <h1>${esc(t('login.title'))}</h1>
      <p class="muted">${esc(t('login.sub'))}</p>
      ${error ? `<div class="alert alert-error"><span>${esc(error)}</span></div>` : ''}
      <input type="hidden" name="next" value="${esc(next)}" />
      <label class="field"><span>${esc(t('login.email'))}</span><input name="email" type="email" required autocomplete="username" value="${esc(email)}" placeholder="admin@farmos.app" /></label>
      <label class="field"><span>${esc(t('login.password'))}</span><input name="password" type="password" required autocomplete="current-password" placeholder="••••••••" /></label>
      <button class="btn btn-primary btn-block" type="submit">${esc(t('login.submit'))}</button>
      <div class="demo-accounts">
        <div class="demo-title">${esc(t('login.demo_title'))}</div>
        <a class="demo-btn" href="/login/demo/admin"><b>admin@farmos.app</b><span>${esc(t('login.demo_admin'))}</span></a>
        <a class="demo-btn" href="/login/demo/agent"><b>agent@farmos.app</b><span>${esc(t('login.demo_agent'))}</span></a>
        <a class="demo-btn" href="/login/demo/client"><b>client@farmos.app</b><span>${esc(t('login.demo_client'))}</span></a>
      </div>
      <a class="back-link" href="/">${esc(t('login.back'))}</a>
    </form>
  </section>
</div>`;
  return doc({ lang, t, title: `${t('login.title')} · Farm OS`, description: t('login.sub'), body, bodyClass: 'auth' });
}
