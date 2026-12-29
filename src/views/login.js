import { doc, esc, globeIcon, icon } from './layout.js';
import { num } from '../format.js';

export function loginPage({ kpis, error = '', next = '' }) {
  const body = `<div class="auth-wrap">
  <section class="auth-side has-photo">
    <div class="side-top"><a class="brand brand-teal" href="/">Farm OS</a><span class="lang-pill">${globeIcon()}<span>EN | عربي</span></span></div>
    <div class="side-mid">
      <h2>مزرعتك تحت السيطرة من موبايلك</h2>
      <p>${num(kpis.area)} فدان، ${num(kpis.head)} رأس ماشية، و${num(kpis.tons)} طن إنتاج الشهر — حقول وري ومواشي وحصاد في نظام واحد.</p>
      <div class="side-stats">
        <div><b>${num(kpis.area)}</b><span>فدان</span></div>
        <div><b>${num(kpis.head)}</b><span>رأس ماشية</span></div>
        <div><b>${num(kpis.tons)} طن</b><span>إنتاج الشهر</span></div>
      </div>
    </div>
  </section>
  <section class="auth-main">
    <form class="auth-card" method="post" action="/login">
      <h1>تسجيل الدخول</h1>
      <p class="muted">ادخل ببيانات حسابك للوصول للوحة التحكم أو لتطبيق الميدان.</p>
      ${error ? `<div class="alert alert-error">${esc(error)}</div>` : ''}
      <input type="hidden" name="next" value="${esc(next)}" />
      <label class="field"><span>البريد الإلكتروني</span><input name="email" type="email" required placeholder="admin@farmos.app" /></label>
      <label class="field"><span>كلمة المرور</span><input name="password" type="password" required placeholder="••••••••" /></label>
      <button class="btn btn-block" type="submit">دخول</button>
      <div class="demo-accounts">
        <div class="small">حسابات التجربة — اضغط للدخول</div>
        <a class="demo-btn" href="/login/demo/admin"><b>admin@farmos.app</b><span>مدير المزرعة — لوحة التحكم</span></a>
        <a class="demo-btn" href="/login/demo/agent"><b>agent@farmos.app</b><span>مشرف ميداني — تطبيق الميدان</span></a>
        <a class="demo-btn" href="/login/demo/client"><b>client@farmos.app</b><span>مالك المزرعة — تطبيق المالك</span></a>
      </div>
      <a class="muted small" href="/">→ رجوع للصفحة الرئيسية</a>
    </form>
  </section>
</div>`;
  return doc({ title: 'تسجيل الدخول · Farm OS', description: 'تسجيل الدخول', body });
}
