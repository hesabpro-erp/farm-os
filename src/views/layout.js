import { getSetting } from '../db.js';

export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function doc({ title, description = '', body, bodyClass = '', head = '' }) {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<link rel="preload" href="/fonts/Tajawal-700.woff2" as="font" type="font/woff2" crossorigin />
<link rel="stylesheet" href="/styles.css" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
${head}
</head>
<body class="${esc(bodyClass)}">
${body}
</body>
</html>`;
}

const ICONS = {
  home: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z"/>',
  leaf: '<path d="M5 19c0-8 6-13 14-13 0 8-5 14-13 14H5z"/><path d="M5 19c2-4 5-6 9-8"/>',
  sprout: '<path d="M12 21v-7"/><path d="M12 14c0-4-3-6-7-6 0 4 3 6 7 6z"/><path d="M12 14c0-4 3-6 7-6 0 4-3 6-7 6z"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  box: '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  bug: '<circle cx="12" cy="13" r="5"/><path d="M12 8V5M8 6l1.5 2M16 6l-1.5 2M6 13H3M21 13h-3M7 18l-2 2M17 18l2 2"/>',
  cow: '<path d="M6 8c0-2 2-3 4-3h4c2 0 4 1 4 3v4a6 6 0 0 1-12 0z"/><path d="M6 8C4 8 3 9 3 11M18 8c2 0 3 1 3 3"/><circle cx="9.5" cy="11" r=".6"/><circle cx="14.5" cy="11" r=".6"/>',
  basket: '<path d="M4 9h16l-1.6 9.2A2 2 0 0 1 16.4 20H7.6a2 2 0 0 1-2-1.8z"/><path d="M8 9l2-5M16 9l-2-5"/><path d="M9 13v3M15 13v3"/>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18"/><circle cx="17" cy="14.5" r="1.2"/>',
  chart: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 16v-4M12.5 16V8M17 16v-6"/>',
  shield: '<path d="M12 3l7 3v6c0 4.2-2.9 7.6-7 9-4.1-1.4-7-4.8-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
  bell: '<path d="M18 8a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7"/><path d="M10.5 20a2 2 0 0 0 3 0"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  pin: '<path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>',
  camera: '<rect x="3" y="7" width="18" height="13" rx="3"/><circle cx="12" cy="13.5" r="3.4"/><path d="M9 7l1.4-2h3.2L15 7"/>',
  tractor: '<circle cx="7" cy="17" r="4"/><circle cx="18" cy="18" r="3"/><path d="M7 13V7h5l2 4h4v3"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4 12H2M22 12h-2M5.6 5.6L4.2 4.2M19.8 19.8l-1.4-1.4M18.4 5.6l1.4-1.4M4.2 19.8l1.4-1.4"/>',
};

export function icon(name, size = 22) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

export function globeIcon() {
  return `<svg class="globe" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18"/></svg>`;
}

export function publicNav({ active = '' } = {}) {
  const links = [
    ['/', 'الرئيسية'],
    ['/#crops', 'المحاصيل'],
    ['/#livestock', 'المواشي'],
    ['/#store', 'المخزن'],
    ['/#pricing', 'الأسعار'],
  ];
  return `<header class="nav">
  <div class="nav-inner">
    <a class="brand" href="/">Farm OS</a>
    <nav class="nav-links">
      ${links.map(([href, label]) => `<a href="${href}"${active === label ? ' style="color:#a2540a;font-weight:700"' : ''}>${label}</a>`).join('\n      ')}
    </nav>
    <div class="nav-actions">
      <span class="lang-pill">${globeIcon()}<span>EN | عربي</span></span>
      <a class="btn btn-cta" href="/login">ابدأ مجانًا</a>
    </div>
  </div>
</header>`;
}

export function publicFooter() {
  const brand = getSetting('brand_name', 'Farm OS');
  return `<footer class="footer">
  <div class="footer-inner">
    <div>
      <div class="brand" style="margin:0 0 8px;font-size:20px">Farm OS</div>
      <p style="color:#5f6b60;font-size:13.5px;max-width:300px">نظام إدارة مزرعة: حقول ودورات محاصيل، مهام، مدخلات، ري، آفات، مواشي، حصاد ومالية — على الكمبيوتر والموبايل.</p>
    </div>
    <div>
      <h4>المنصة</h4>
      <ul><li><a href="/#crops">المحاصيل</a></li><li><a href="/#livestock">المواشي</a></li><li><a href="/#pricing">الأسعار</a></li><li><a href="/login">تسجيل الدخول</a></li></ul>
    </div>
    <div>
      <h4>المزرعة</h4>
      <ul><li>${esc(brand)}</li><li>${esc(getSetting('address', 'أسيوط'))}</li><li>${esc(getSetting('support_phone', '0100 662 4417'))}</li></ul>
    </div>
    <div>
      <h4>الدعم</h4>
      <ul><li>دليل الاستخدام</li><li>الأسئلة الشائعة</li><li>سياسة الإلغاء</li></ul>
    </div>
  </div>
  <div class="note">${esc(getSetting('footer_note', 'بيانات تجريبية للعرض.'))} · © 2026 Farm OS</div>
</footer>`;
}

const NAV = [
  ['/app', 'الرئيسية', 'home'],
  ['/app/fields', 'الحقول', 'leaf'],
  ['/app/crops', 'دورات المحاصيل', 'sprout'],
  ['/app/tasks', 'المهام', 'check'],
  ['/app/inputs', 'المدخلات', 'box'],
  ['/app/irrigation', 'الري', 'drop'],
  ['/app/pests', 'الآفات', 'bug'],
  ['/app/livestock', 'المواشي', 'cow'],
  ['/app/harvest', 'الحصاد', 'basket'],
  ['/app/finance', 'المالية', 'wallet'],
  ['/app/reports', 'التقارير', 'chart'],
  ['/app/admin', 'الإدارة', 'shield'],
];

export function adminShell({ user, title, active, content, flash = '', error = '' }) {
  const shell = `<div class="shell">
  <aside class="sidebar">
    <div class="side-brand">Farm OS</div>
    <nav class="side-nav">
      ${NAV.map(([href, label, ico]) => `<a href="${href}"${href === active ? ' class="active"' : ''}><span class="ico">${icon(ico, 16)}</span><span class="lbl">${label}</span></a>`).join('\n      ')}
    </nav>
    <div class="side-foot">
      <div class="who">${esc(user.name)}</div>
      <div>${esc(user.job_title)}</div>
      <form method="post" action="/logout" style="margin-top:8px">
        <button class="btn btn-sm btn-outline" type="submit" style="width:100%">تسجيل الخروج</button>
      </form>
    </div>
  </aside>
  <div class="main">
    <header class="topbar">
      <h1>${esc(title)}</h1>
      <button class="icon-btn" type="button" title="التنبيهات">${icon('bell', 18)}<span class="dot">5</span></button>
      <span class="lang-pill">${globeIcon()}<span>عربي | EN</span></span>
      <span class="user-chip"><span class="avatar">${icon('user', 15)}</span>${esc(user.job_title)}</span>
    </header>
    <div class="content">
      ${flash ? `<div class="alert alert-ok">${esc(flash)}</div>` : ''}
      ${error ? `<div class="alert alert-error">${esc(error)}</div>` : ''}
      ${content}
    </div>
  </div>
</div>`;
  return doc({ title: `${title} · Farm OS`, description: title, body: shell });
}
