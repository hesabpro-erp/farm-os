# Farm OS — فارم أو إس

Bilingual (Arabic / English) farm management system: marketing site, admin dashboard,
field supervisor phone app and owner phone app. Node 22 + `node:sqlite`, no dependencies.

نظام إدارة مزرعة كامل بالعربي والإنجليزي: موقع تعريفي، لوحة تحكم للإدارة، تطبيق المشرف
الميداني وتطبيق المالك — Node 22 وSQLite، بدون أي حزم خارجية.

## التشغيل / Run

```bash
node server.js            # http://localhost:3000
PORT=3100 node server.js  # any port
```

The SQLite database is created and seeded on first run (`data/farm.db`).
`npm run reset` wipes it and reseeds.

## حسابات الدخول / Demo accounts

| الدور | البريد | كلمة المرور | بعد الدخول |
| --- | --- | --- | --- |
| مدير المزرعة / Farm manager | admin@farmos.app | admin1234 | /app |
| مشرف ميداني / Field supervisor | agent@farmos.app | agent1234 | /m/agent |
| مالك المزرعة / Farm owner | client@farmos.app | client1234 | /m/client |

Quick links: `/login/demo/admin`, `/login/demo/agent`, `/login/demo/client`.
These accounts are seeded exactly as before; new accounts created from
Administration can sign in immediately with the password set there.

## اللغة / Language

- One dictionary module (`src/i18n.js`) with two complete tables behind a single `t()` helper.
  Every visible string — landing, login, dashboard, tables, filters, empty states, toasts,
  validation messages, chart labels and tooltips, phone apps — comes from it.
- The «English / عربي» pill is a real switch (`/lang/en`, `/lang/ar`). It writes a cookie and
  returns to the page you were on, so the choice survives navigation and reload. `?lang=en`
  works too and also persists.
- Numbers, currency (`ج.م` / `EGP`) and dates (`29 ديسمبر 2026` / `29 Dec 2026`) format per
  language; seeded record values (crops, fields, herds, staff, categories) are translated too.
- `<html lang dir>` flips, and the layout mirrors with CSS logical properties: sidebar side,
  icon side, table column order, form order, drawer direction.

## CRUD

| ما يمكن إضافته | المسار | الحذف |
| --- | --- | --- |
| الحقول (السجل الأساسي) | `POST /app/fields` | `POST /app/fields/:id/delete` (cascades crops, tasks, irrigation, pests, harvest) |
| دورات المحاصيل | `POST /app/crops` | `POST /app/crops/:id/delete` |
| المهام | `POST /app/tasks` | `POST /app/tasks/:id/delete` |
| الحسابات والصلاحيات | `POST /app/admin/users` | `POST /app/admin/users/:id/delete` |

Every destructive action opens a confirmation dialog first. Account rules: an admin cannot
delete the account they are signed in with, and the last remaining admin cannot be deleted.
New accounts can sign in immediately with the password set in the form.

## الشاشات / Routes

| المسار | الشاشة |
| --- | --- |
| `/` | الصفحة الرئيسية — hero، مؤشرات، أهم المحاصيل والقطعان، دورات المحاصيل، المواشي، المخزن، الأنظمة، تواصل |
| `/login` | تسجيل الدخول |
| `/app` | لوحة التحكم — مؤشرات + إيراد ١٤ يوم + آخر النشاط + مهام قادمة |
| `/app/fields` | الحقول — ١٠ حقول + إضافة وحذف |
| `/app/crops` | دورات المحاصيل — إضافة وحذف |
| `/app/tasks` | المهام — ٤٦ مهمة + إضافة وحذف + فلترة |
| `/app/inputs` | المدخلات وحد إعادة الطلب |
| `/app/irrigation` | جدول الري |
| `/app/pests` | رصد الآفات |
| `/app/livestock` | القطعان والحظائر |
| `/app/harvest` | سجل الحصاد |
| `/app/finance` | الحركة المالية |
| `/app/reports` | التقارير |
| `/app/admin` | الإدارة — إعدادات المزرعة، فريق المزرعة، الحسابات والصلاحيات |
| `/m/agent` | تطبيق المشرف الميداني (+ `/m/agent/account`) |
| `/m/client` | تطبيق المالك (+ `/m/client/account`) |

## التصميم / Design

- Palette: green `#1b6435` / `#14532d` with an earth accent `#a2540a`; one spacing and type scale.
- One logo lockup (inline SVG mark + wordmark) in the site header, the sidebar, the login card
  and both phone apps. Favicon kept at `public/favicon.svg`.
- Inline SVG icons only, no emoji anywhere, no external requests (fonts and photos are local).
- Responsive: 375 / 768 / 1280 / 1920 verified; wide tables become stacked cards on phones,
  the dashboard sidebar becomes a drawer, the phone apps are built for 390.

## الفحص واللقطات / Audits

```bash
bash scripts/audit.sh        # every route for every role, both languages, plus the write paths
bash scripts/screenshot.sh   # 36 screenshots into docs/screenshots (needs a server on :3100)
```
