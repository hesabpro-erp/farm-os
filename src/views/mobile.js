import { doc, esc, icon, globeIcon } from './layout.js';
import { money, num, arDayMonth } from '../format.js';

function mShell({ sub, body, role }) {
  return doc({
    title: `${sub} · Farm OS`,
    bodyClass: 'm',
    body: `<div class="m-body">
  <header class="m-head">
    <div class="m-title">Farm OS</div>
    <div class="m-note">${esc(sub)} · ${globeIcon()} EN | عربي</div>
  </header>
  <main class="m-stack">${body}</main>
  <nav class="m-tabs">
    <a class="active" href="${role === 'agent' ? '/m/agent' : '/m/client'}">${icon('home', 20)}<span>الرئيسية</span></a>
    <a href="/logout">${icon('user', 20)}<span>حسابي</span></a>
  </nav>
</div>`,
  });
}

export function fieldApp({ staff, mine, totals, flash }) {
  const body = `
  <div class="m-kpi">
    <div><b>${num(totals.all)}</b><span>مهمة بالمزرعة</span></div>
    <div><b>${num(mine.length)}</b><span>مهامك المفتوحة</span></div>
    <div><b>${num(totals.open)}</b><span>غير منجزة بالمزرعة</span></div>
  </div>
  <div class="muted small" style="padding:0 4px 6px">مهام ${esc(staff.name)} — ${esc(staff.area)} · ${esc(staff.role)}</div>
  ${flash ? `<div class="alert alert-ok">${esc(flash)}</div>` : ''}
  <div class="m-list-title">مهام النهاردة</div>
  ${mine.map((t) => `<div class="m-row">
    <span class="cell-icon">${icon(t.kind === 'ري' ? 'drop' : t.kind === 'تطعيم' ? 'cow' : t.kind === 'حصاد' ? 'basket' : 'leaf', 18)}</span>
    <div class="grow"><div class="cell-strong">${esc(t.title)}</div>
      <div class="muted small">${esc(t.plot_name || t.herd_name || '—')} · ${esc(arDayMonth(t.due_day))}</div></div>
    <span class="m-pill">${esc(t.kind)}</span>
  </div>`).join('')}

  <div class="m-list-title">سجّل نشاط</div>
  <div class="m-row"><span class="cell-icon">${icon('drop', 18)}</span><div class="grow">ري الحقل</div><span class="muted small">${esc(mine[0]?.plot_name || '—')}</span></div>
  <div class="m-row"><span class="cell-icon">${icon('cow', 18)}</span><div class="grow">تطعيم القطيع</div><span class="muted small">قريب</span></div>
  <div class="m-row"><span class="cell-icon">${icon('camera', 18)}</span><div class="grow">صورة من الحقل</div><span class="muted small">مطلوب</span></div>
  <div class="m-row"><span class="cell-icon">${icon('clock', 18)}</span><div class="grow">انتظار المراجعة</div><span class="muted small">${num(totals.open)}</span></div>

  <form method="post" action="/m/agent/log" class="m-form">
    <label class="field"><span>نوع النشاط</span>
      <select name="kind"><option>ري</option><option>تسميد</option><option>رش</option><option>حصاد</option><option>تطعيم</option></select>
    </label>
    <label class="field"><span>ملاحظة</span><input name="note" placeholder="ري الحقل ٤ ساعات" /></label>
    <button class="m-btn" type="submit">سجل نشاط</button>
  </form>`;
  return mShell({ sub: 'المشرف الميداني', body, role: 'agent' });
}

export function ownerApp({ kpis, harvests, fin, crops, flash }) {
  const body = `
  <div class="m-kpi">
    <div><b>${num(kpis.area)}</b><span>فدان</span></div>
    <div><b>${num(kpis.head)}</b><span>رأس ماشية</span></div>
    <div><b>${num(kpis.tons)} طن</b><span>إنتاج الشهر</span></div>
  </div>
  ${flash ? `<div class="alert alert-ok">${esc(flash)}</div>` : ''}
  <div class="m-list-title">المالية</div>
  <div class="m-row"><div class="grow">إيراد الموسم</div><span class="cell-strong">${esc(money(fin.revenue))}</span></div>
  <div class="m-row"><div class="grow">مصروفات</div><span class="muted small">${esc(money(fin.expense))}</span></div>
  <div class="m-row"><div class="grow">صافي</div><span class="cell-strong">${esc(money(fin.profit))}</span></div>

  <div class="m-list-title">دورات المحاصيل</div>
  ${crops.map((c) => `<div class="m-row">
    <img class="thumb-av" src="${esc(c.photo)}" alt="" loading="lazy" />
    <div class="grow"><div class="cell-strong">${esc(c.name)}</div><div class="muted small">حصاد ${esc(arDayMonth(c.expected_day))}</div></div>
    <span class="m-pill">${num(c.progress)}%</span>
  </div>`).join('')}

  <div class="m-list-title">آخر الحصاد</div>
  ${harvests.map((h) => `<div class="m-row"><div class="grow">${esc(h.crop)}<div class="muted small">${esc(h.ref)} · ${esc(arDayMonth(h.day))}</div></div><span class="m-pill">${num(h.tons)} طن</span></div>`).join('')}

  <form method="post" action="/m/client/report" class="m-form">
    <button class="m-btn" type="submit">طلب تقرير الحصاد</button>
  </form>`;
  return mShell({ sub: 'مالك المزرعة', body, role: 'client' });
}
