import { adminShell, esc, icon } from './layout.js';
import { money, num, arDayMonth, arWeekday } from '../format.js';

const GREEN = ['منجز', 'مكتمل', 'ممتاز', 'جيد', 'قائم', 'تم العلاج'];
const AMBER = ['حصاد قريب', 'قيد التنفيذ', 'مجدول', 'جاري', 'متوسط', 'تحت المتابعة', 'مفتوح'];
const RED = ['عاجل', 'متوقف', 'مرتفع', 'تحت التحضير'];
const GREY = ['عادي', 'مهم', 'منخفض'];

function chip(status) {
  const cls = GREEN.includes(status) ? '' : AMBER.includes(status) ? 'amber' : RED.includes(status) ? 'red' : 'grey';
  return `<span class="chip ${cls}">${esc(status)}</span>`;
}

function kpi(label, value, hint = '', tone = '') {
  return `<div class="kpi"><div class="l">${esc(label)}</div><div class="v">${esc(value)}</div>${hint ? `<div class="hint ${tone}">${esc(hint)}</div>` : ''}</div>`;
}

function chart(series, { height = 300 } = {}) {
  const max = Math.max(...series.map((s) => s.value), 1);
  return `<div class="chart" style="height:${height}px">
    ${series.map((s) => {
      const h = Math.max(6, Math.round((s.value / max) * 100));
      return `<div class="col"><div class="val">${esc(money(s.value))}</div>
        <div class="bar ${s.alt ? 'bar-alt' : 'bar-main'}" style="height:${h}%" title="${esc(arDayMonth(s.day))} · ${esc(money(s.value))}"></div></div>`;
    }).join('')}
  </div>`;
}

export function dashboardPage({ user, kpis, series, strip, tasks, flash }) {
  const content = `
  <div class="kpi-grid">
    ${kpi('فدان', num(kpis.area), 'مساحة مزروعة')}
    ${kpi('رأس ماشية', num(kpis.head), 'داخل الحظائر')}
    ${kpi('إنتاج الشهر', `${num(kpis.tons)} طن`, 'حصاد الشهر الحالي')}
  </div>

  <div class="card">
    <div class="card-head"><h3>الأداء خلال 14 يوم</h3><span class="muted">${esc(money(series.reduce((a, s) => a + s.value, 0)))} إيراد الفترة</span></div>
    ${chart(series)}
  </div>

  <div class="card">
    <div class="card-head"><h3>آخر النشاط</h3><a class="muted" href="/app/fields">كل الحقول</a></div>
    ${strip.map((s) => `<div class="activity-row">
      <div class="name"><span class="cell-icon"><img class="thumb-av" src="${esc(s.photo)}" alt="" loading="lazy" /></span>${esc(s.title)}</div>
      <div class="qty">${esc(s.sub)}</div>
      <div><a class="chip" href="${esc(s.href)}">عرض</a></div>
    </div>`).join('')}
  </div>

  <div class="card">
    <div class="card-head"><h3>مهام قادمة</h3><a class="muted" href="/app/tasks">كل المهام</a></div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>المهمة</th><th>الحقل</th><th>المشرف</th><th>اليوم</th><th>النوع</th><th>الأولوية</th></tr></thead>
        <tbody>
          ${tasks.map((t) => `<tr>
            <td class="cell-strong">${esc(t.title)}<div class="muted small">${esc(t.ref)}</div></td>
            <td>${esc(t.plot_name || t.herd_name || '—')}</td>
            <td class="cell-muted">${esc(t.staff_name)}</td>
            <td class="cell-muted">${esc(arWeekday(t.due_day))} ${esc(arDayMonth(t.due_day))}</td>
            <td>${esc(t.kind)}</td>
            <td>${chip(t.priority)}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>
  </div>`;
  return adminShell({ user, title: 'لوحة التحكم', active: '/app', content, flash });
}

export function fieldsPage({ user, rows, stats, opts, filters }) {
  const content = `
  <div class="kpi-grid four">
    ${kpi('إجمالي الحقول', num(stats.total), `${num(stats.area)} فدان`)}
    ${kpi('قائم', num(stats.active), 'محصول على الأرض')}
    ${kpi('حصاد قريب', num(stats.soon), 'خلال أسابيع')}
    ${kpi('تحت التحضير', num(stats.prep), 'تجهيز وزراعة')}
  </div>
  <div class="card">
    <div class="card-head"><h3>فلترة الحقول</h3><span class="muted">${esc(num(rows.length))} حقل</span></div>
    <form class="filter-bar" method="get" action="/app/fields">
      <input name="q" value="${esc(filters.q)}" placeholder="اسم الحقل أو المحصول أو الكود" />
      <select name="crop"><option value="">كل المحاصيل</option>${opts.crops.map((c) => `<option${filters.crop === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select>
      <select name="status"><option value="">كل الحالات</option>${opts.statuses.map((s) => `<option${filters.status === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>
      <button class="btn btn-sm" type="submit">تطبيق</button>
    </form>
  </div>
  <div class="cards-3">
    ${rows.map((p) => `<article class="listing-card">
      <div class="listing-thumb"><img src="${esc(p.photo)}" alt="${esc(p.name)}" loading="lazy" /><span class="tag">${esc(p.crop)}</span></div>
      <div class="listing-body">
        <div class="listing-top"><h3>${esc(p.name)}</h3>${chip(p.status)}</div>
        <div class="muted small">${esc(p.code)} · ${num(p.area)} فدان · ${esc(p.soil)} · ${esc(p.irrigation)}</div>
        <div class="listing-foot"><span class="muted">${num(p.open_tasks)} مهمة مفتوحة</span><b>حصاد ${esc(arDayMonth(p.harvest_day))}</b></div>
      </div>
    </article>`).join('')}
  </div>`;
  return adminShell({ user, title: 'الحقول', active: '/app/fields', content });
}

export function cropsPage({ user, rows, stats }) {
  const content = `
  <div class="kpi-grid four">
    ${kpi('دورات المحاصيل', num(stats.total), `${num(stats.running)} جارية`)}
    ${kpi('حصاد قريب', num(stats.soon), 'أقل من شهر')}
    ${kpi('المتوقع', `${num(stats.expected)} طن`, 'لكل الدورات')}
    ${kpi('متوسط التقدم', `${num(Math.round(rows.reduce((a, r) => a + r.progress, 0) / Math.max(rows.length, 1)))}%`, 'على كل الحقول')}
  </div>
  <div class="cards-3">
    ${rows.map((c) => `<article class="listing-card">
      <div class="listing-thumb"><img src="${esc(c.photo)}" alt="${esc(c.name)}" loading="lazy" /><span class="tag">${esc(c.status)}</span></div>
      <div class="listing-body">
        <div class="listing-top"><h3>${esc(c.name)}</h3><span class="chip">${num(c.progress)}%</span></div>
        <div class="muted small">${esc(c.plot_name)} · ${num(c.area)} فدان · ${esc(c.ref)}</div>
        <div class="progress"><i style="width:${num(c.progress)}%"></i></div>
        <div class="listing-foot"><span class="muted">زراعة ${esc(arDayMonth(c.planted_day))}</span><b>حصاد ${esc(arDayMonth(c.expected_day))}</b></div>
      </div>
    </article>`).join('')}
  </div>`;
  return adminShell({ user, title: 'دورات المحاصيل', active: '/app/crops', content });
}

export function tasksPage({ user, rows, stats, opts, filters }) {
  const content = `
  <div class="kpi-grid four">
    ${kpi('إجمالي المهام', num(stats.total), `${num(stats.done)} منجز`)}
    ${kpi('مفتوح', num(stats.open), 'محتاج بدء')}
    ${kpi('قيد التنفيذ', num(stats.doing), 'شغال دلوقتي')}
    ${kpi('عاجل', num(stats.urgent), 'أولوية قصوى')}
  </div>
  <div class="card">
    <div class="card-head"><h3>المهام</h3><span class="muted">${esc(num(rows.length))} مهمة</span></div>
    <form class="filter-bar" method="get" action="/app/tasks">
      <input name="q" value="${esc(filters.q)}" placeholder="عنوان المهمة أو رقمها" />
      <select name="kind"><option value="">كل الأنواع</option>${opts.kinds.map((k) => `<option${filters.kind === k ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select>
      <select name="status"><option value="">كل الحالات</option>${opts.statuses.map((s) => `<option${filters.status === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>
      <button class="btn btn-sm" type="submit">تطبيق</button>
    </form>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>المهمة</th><th>الحقل / الحظيرة</th><th>المشرف</th><th>النوع</th><th>الاستحقاق</th><th>الأولوية</th><th>الحالة</th></tr></thead>
        <tbody>${rows.map((t) => `<tr>
          <td class="cell-strong">${esc(t.title)}<div class="muted small">${esc(t.ref)}</div></td>
          <td>${esc(t.plot_name || t.herd_name || '—')}</td>
          <td><span class="cell-icon"><img class="thumb-av" src="${esc(t.staff_photo)}" alt="" loading="lazy" /></span>${esc(t.staff_name)}</td>
          <td>${esc(t.kind)}</td>
          <td class="cell-muted">${esc(arDayMonth(t.due_day))}</td>
          <td>${chip(t.priority)}</td>
          <td>${chip(t.status)}</td>
        </tr>`).join('')}</tbody>
      </table>
    </div>
  </div>`;
  return adminShell({ user, title: 'المهام', active: '/app/tasks', content });
}

export function inputsPage({ user, rows, stats, opts, filters }) {
  const content = `
  <div class="kpi-grid four">
    ${kpi('أصناف المخزن', num(stats.total), `${num(stats.kinds)} نوع`)}
    ${kpi('قيمة المخزون', money(stats.value), 'بسعر الشراء')}
    ${kpi('تحت حد الطلب', num(stats.low), 'محتاج شراء')}
    ${kpi('أنواع', num(stats.kinds), 'بذور وأسمدة ووقود')}
  </div>
  <div class="card">
    <div class="card-head"><h3>المدخلات</h3><span class="muted">${esc(num(rows.length))} صنف</span></div>
    <form class="filter-bar" method="get" action="/app/inputs">
      <select name="kind"><option value="">كل الأنواع</option>${opts.kinds.map((k) => `<option${filters.kind === k ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select>
      <button class="btn btn-sm" type="submit">تطبيق</button>
    </form>
    <div class="cards-3">
      ${rows.map((i) => `<article class="listing-card">
        <div class="listing-thumb"><img src="${esc(i.photo)}" alt="${esc(i.name)}" loading="lazy" /><span class="tag">${esc(i.kind)}</span></div>
        <div class="listing-body">
          <div class="listing-top"><h3>${esc(i.name)}</h3>${i.low ? chip('عاجل') : chip('جيد')}</div>
          <div class="muted small">${esc(i.code)} · ${num(i.qty)} ${esc(i.unit)} · ${esc(i.supplier)}</div>
          <div class="listing-foot"><span class="muted">حد الطلب ${num(i.reorder_level)} ${esc(i.unit)}</span><b>${esc(money(i.value))}</b></div>
        </div>
      </article>`).join('')}
    </div>
  </div>`;
  return adminShell({ user, title: 'المدخلات', active: '/app/inputs', content });
}

export function irrigationPage({ user, rows, stats }) {
  const content = `
  <div class="kpi-grid four">
    ${kpi('جداول الري', num(stats.total), 'لكل حقل')}
    ${kpi('ساعات أسبوعية', `${num(stats.hours)} س`, 'إجمالي التشغيل')}
    ${kpi('شغال دلوقتي', num(stats.running), 'شبكات مفتوحة')}
    ${kpi('متوقف', num(stats.stopped), 'محتاج فحص')}
  </div>
  <div class="card">
    <div class="card-head"><h3>جدول الري</h3><span class="muted">آخر تشغيل والتشغيل الجاي</span></div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>الحقل</th><th>المصدر</th><th>الطريقة</th><th>ساعات</th><th>آخر تشغيل</th><th>التشغيل الجاي</th><th>الحالة</th></tr></thead>
        <tbody>${rows.map((r) => `<tr>
          <td class="cell-strong">${esc(r.plot_name)}<div class="muted small">${esc(r.plot_code)} · ${esc(r.crop)}</div></td>
          <td>${esc(r.source)}</td>
          <td class="cell-muted">${esc(r.method)}</td>
          <td>${num(r.hours)}</td>
          <td class="cell-muted">${esc(arDayMonth(r.last_run))}</td>
          <td class="cell-muted">${esc(arDayMonth(r.next_run))}</td>
          <td>${chip(r.status)}</td>
        </tr>`).join('')}</tbody>
      </table>
    </div>
  </div>`;
  return adminShell({ user, title: 'الري', active: '/app/irrigation', content });
}

export function pestsPage({ user, rows, stats, opts, filters }) {
  const content = `
  <div class="kpi-grid four">
    ${kpi('بلاغات الآفات', num(stats.total), 'خلال الموسم')}
    ${kpi('إصابة مرتفعة', num(stats.high), 'محتاجة تدخل')}
    ${kpi('تحت المتابعة', num(stats.open), 'مش منتهية')}
    ${kpi('تم العلاج', num(stats.treated), 'اتعالجت')}
  </div>
  <div class="card">
    <div class="card-head"><h3>رصد الآفات</h3><span class="muted">${esc(num(rows.length))} بلاغ</span></div>
    <form class="filter-bar" method="get" action="/app/pests">
      <select name="severity"><option value="">كل الدرجات</option>${opts.severities.map((s) => `<option${filters.severity === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>
      <button class="btn btn-sm" type="submit">تطبيق</button>
    </form>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>البلاغ</th><th>الحقل</th><th>الآفة</th><th>الدرجة</th><th>تاريخ الرصد</th><th>العلاج</th><th>الحالة</th></tr></thead>
        <tbody>${rows.map((p) => `<tr>
          <td class="cell-strong">${esc(p.ref)}</td>
          <td>${esc(p.plot_name)}<div class="muted small">${esc(p.crop)}</div></td>
          <td>${esc(p.pest)}</td>
          <td>${chip(p.severity)}</td>
          <td class="cell-muted">${esc(arDayMonth(p.found_day))}</td>
          <td class="cell-muted">${esc(p.treatment)}</td>
          <td>${chip(p.status)}</td>
        </tr>`).join('')}</tbody>
      </table>
    </div>
  </div>`;
  return adminShell({ user, title: 'الآفات', active: '/app/pests', content });
}

export function livestockPage({ user, rows, stats }) {
  const content = `
  <div class="kpi-grid four">
    ${kpi('رأس ماشية', num(stats.head), 'أبقار وأغنام وماعز')}
    ${kpi('قطعان', num(stats.groups), 'حظائر المزرعة')}
    ${kpi('دواجن', num(stats.poultry), 'في العنابر')}
    ${kpi('محتاج متابعة', num(stats.attention), 'حالة صحية')}
  </div>
  <div class="cards-3">
    ${rows.map((h) => `<article class="listing-card">
      <div class="listing-thumb"><img src="${esc(h.photo)}" alt="${esc(h.name)}" loading="lazy" /><span class="tag">${esc(h.kind)}</span></div>
      <div class="listing-body">
        <div class="listing-top"><h3>${esc(h.name)}</h3>${chip(h.health)}</div>
        <div class="muted small">${esc(h.code)} · ${num(h.head)} رأس · ${esc(h.location)}</div>
        <div class="listing-foot"><span class="muted">تطعيم ${esc(arDayMonth(h.vaccine_due))}</span><b>${esc(h.feed)}</b></div>
      </div>
    </article>`).join('')}
  </div>`;
  return adminShell({ user, title: 'المواشي', active: '/app/livestock', content });
}

export function harvestPage({ user, rows, stats, opts, filters }) {
  const content = `
  <div class="kpi-grid four">
    ${kpi('إنتاج الشهر', `${num(stats.tonsMonth)} طن`, 'الشهر الحالي')}
    ${kpi('إجمالي الموسم', `${num(stats.tonsYear)} طن`, 'كل الحصاد')}
    ${kpi('الإيراد', money(stats.revenue), 'من الحصاد')}
    ${kpi('متوسط السعر', money(stats.avgPrice), 'لكل طن')}
  </div>
  <div class="card">
    <div class="card-head"><h3>سجل الحصاد</h3><span class="muted">${esc(num(rows.length))} عملية</span></div>
    <form class="filter-bar" method="get" action="/app/harvest">
      <select name="crop"><option value="">كل المحاصيل</option>${opts.crops.map((c) => `<option${filters.crop === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select>
      <button class="btn btn-sm" type="submit">تطبيق</button>
    </form>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>العملية</th><th>المحصول</th><th>الحقل</th><th>اليوم</th><th>الأطنان</th><th>سعر الطن</th><th>الإيراد</th><th>الحالة</th></tr></thead>
        <tbody>${rows.map((h) => `<tr>
          <td class="cell-strong">${esc(h.ref)}</td>
          <td>${esc(h.crop)}</td>
          <td class="cell-muted">${esc(h.plot_name)}</td>
          <td class="cell-muted">${esc(arDayMonth(h.day))}</td>
          <td>${num(h.tons)} طن</td>
          <td class="cell-muted">${esc(money(h.price_per_ton))}</td>
          <td>${esc(money(h.revenue))}</td>
          <td>${chip(h.status)}</td>
        </tr>`).join('')}</tbody>
      </table>
    </div>
  </div>`;
  return adminShell({ user, title: 'الحصاد', active: '/app/harvest', content });
}

export function financePage({ user, data }) {
  const content = `
  <div class="kpi-grid four">
    ${kpi('إيراد الموسم', money(data.revenue), 'من الحصاد')}
    ${kpi('مصروفات', money(data.expense), 'كل البنود')}
    ${kpi('صافي', money(data.profit), data.profit >= 0 ? 'ربح' : 'خسارة', data.profit >= 0 ? 'up' : 'down')}
    ${kpi('الشهر الحالي', money(data.monthRevenue - data.monthExpense), `إيراد ${num(data.monthRevenue)} · مصروف ${num(data.monthExpense)}`)}
  </div>
  <div class="card">
    <div class="card-head"><h3>الحركة المالية</h3><span class="muted">${esc(num(data.rows.length))} حركة</span></div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>الحركة</th><th>النوع</th><th>البند</th><th>المبلغ</th><th>اليوم</th><th>ملاحظات</th></tr></thead>
        <tbody>${data.rows.map((f) => `<tr>
          <td class="cell-strong">${esc(f.ref)}</td>
          <td>${chip(f.kind === 'إيراد' ? 'منجز' : 'مصروف')}</td>
          <td>${esc(f.category)}</td>
          <td>${esc(money(f.amount))}</td>
          <td class="cell-muted">${esc(arDayMonth(f.day))}</td>
          <td class="cell-muted">${esc(f.note || '—')}</td>
        </tr>`).join('')}</tbody>
      </table>
    </div>
  </div>`;
  return adminShell({ user, title: 'المالية', active: '/app/finance', content });
}

export function reportsPage({ user, data }) {
  const maxRev = Math.max(...data.monthly.map((m) => Math.max(m.revenue, m.expense)), 1);
  const maxCrop = Math.max(...data.byCrop.map((c) => c.revenue), 1);
  return adminShell({
    user, title: 'التقارير', active: '/app/reports',
    content: `
  <div class="card">
    <div class="card-head"><h3>الإيراد والمصروف شهريًا</h3><span class="muted">آخر ٦ شهور</span></div>
    <div class="chart" style="height:240px">
      ${data.monthly.map((m, i) => `<div class="col"><div class="val">${esc(money(m.revenue))}</div>
        <div class="bar ${i % 2 === 0 ? 'bar-main' : 'bar-alt'}" style="height:${Math.max(8, Math.round((m.revenue / maxRev) * 100))}%"></div></div>`).join('')}
    </div>
  </div>
  <div class="two-col">
    <div class="card">
      <div class="card-head"><h3>الإيراد حسب المحصول</h3></div>
      ${data.byCrop.map((c) => `<div class="stat-line"><span>${esc(c.crop)}</span><span class="muted">${num(c.tons)} طن</span><b>${esc(money(c.revenue))}</b></div>
        <div class="progress"><i style="width:${Math.round((c.revenue / maxCrop) * 100)}%"></i></div>`).join('')}
    </div>
    <div class="card">
      <div class="card-head"><h3>المصروفات حسب البند</h3></div>
      ${data.byCategory.map((c) => `<div class="stat-line"><span>${esc(c.category)}</span><b>${esc(money(c.amount))}</b></div>`).join('')}
    </div>
  </div>
  <div class="card">
    <div class="card-head"><h3>أعلى الحقول إنتاجًا</h3></div>
    <div class="table-wrap"><table class="data">
      <thead><tr><th>الحقل</th><th>الكود</th><th>المحصول</th><th>المساحة</th><th>الأطنان</th></tr></thead>
      <tbody>${data.topPlots.map((p) => `<tr>
        <td class="cell-strong"><span class="cell-icon"><img class="thumb-av" src="${esc(p.photo)}" alt="" loading="lazy" /></span>${esc(p.name)}</td>
        <td class="cell-muted">${esc(p.code)}</td><td>${esc(p.crop)}</td><td>${num(p.area)} فدان</td><td>${num(p.tons)} طن</td>
      </tr>`).join('')}</tbody>
    </table></div>
  </div>`,
  });
}

export function adminPage({ user, accounts, settings, flash, error }) {
  const content = `
  <div class="two-col">
    <div class="card">
      <div class="card-head"><h3>إعدادات المزرعة</h3></div>
      <form class="form-stack" method="post" action="/app/admin">
        <label class="field"><span>اسم النظام</span><input name="brand_name" value="${esc(settings.brand)}" /></label>
        <label class="field"><span>العنوان</span><input name="address" value="${esc(settings.address)}" /></label>
        <label class="field"><span>تليفون الدعم</span><input name="support_phone" value="${esc(settings.phone)}" /></label>
        <label class="field"><span>مساحة المزرعة (فدان)</span><input name="farm_area" value="${esc(settings.area)}" /></label>
        <button class="btn" type="submit">حفظ الإعدادات</button>
      </form>
    </div>
    <div class="card">
      <div class="card-head"><h3>الحسابات</h3><span class="muted">${esc(num(accounts.length))} حساب</span></div>
      <div class="table-wrap"><table class="data">
        <thead><tr><th>الاسم</th><th>البريد</th><th>الدور</th></tr></thead>
        <tbody>${accounts.map((a) => `<tr>
          <td class="cell-strong"><span class="cell-icon"><img class="thumb-av" src="${esc(a.photo)}" alt="" loading="lazy" /></span>${esc(a.name)}</td>
          <td class="cell-muted">${esc(a.email)}</td>
          <td>${chip(a.role === 'admin' ? 'مدير' : a.role === 'agent' ? 'مشرف' : 'مالك')}</td>
        </tr>`).join('')}</tbody>
      </table></div>
    </div>
  </div>`;
  return adminShell({ user, title: 'الإدارة', active: '/app/admin', content, flash, error });
}
