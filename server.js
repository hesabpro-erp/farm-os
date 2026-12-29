import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { one, all, run, isSeeded, getSetting, setSetting } from './src/db.js';
import { seedDatabase } from './src/seed.js';
import { verifyPassword, signSession, readSession } from './src/auth.js';
import * as q from './src/queries.js';
import { landingPage } from './src/views/landing.js';
import { loginPage } from './src/views/login.js';
import * as admin from './src/views/admin.js';
import { fieldApp, ownerApp } from './src/views/mobile.js';
import { todayIso, isoDate, arDayMonth, num } from './src/format.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 3000);

if (!isSeeded()) {
  seedDatabase();
  console.log('seeded demo database');
}

const MIME = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

function currentUser(req) {
  const session = readSession(parseCookies(req.headers.cookie || '').fm_session);
  if (!session) return null;
  return one('SELECT * FROM users WHERE id = ?', session.uid) || null;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => {
      raw += c;
      if (raw.length > 1e6) req.destroy();
    });
    req.on('end', () => resolve(new URLSearchParams(raw)));
    req.on('error', reject);
  });
}

const redirect = (res, location, headers = {}) => {
  res.writeHead(302, { Location: location, ...headers });
  res.end();
};

const sendHtml = (res, html, status = 200) => {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
};

function serveStatic(req, res, pathname) {
  const file = path.join(PUBLIC_DIR, pathname.replace(/^\/+/, ''));
  if (!file.startsWith(PUBLIC_DIR) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return false;
  const body = fs.readFileSync(file);
  res.writeHead(200, {
    'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
    'Cache-Control': path.extname(file) === '.woff2' ? 'public, max-age=31536000, immutable' : 'public, max-age=60',
    'Content-Length': body.length,
  });
  res.end(body);
  return true;
}

function homeFor(user) {
  if (!user) return '/login';
  if (user.role === 'agent') return '/m/agent';
  if (user.role === 'client') return '/m/client';
  return '/app';
}

function setSession(user) {
  const token = signSession({ uid: user.id, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 });
  return `fm_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 7}`;
}

function settings() {
  return {
    brand_name: getSetting('brand_name', 'Aqar Manager'),
    support_phone: getSetting('support_phone', '0100 774 2211'),
    collection_target: getSetting('collection_target', '95'),
  };
}

function landingPayload() {
  return {
    kpis: q.kpis(),
    series: q.dailySeries(14),
    featured: q.featuredListings(4),
    rentals: q.listings({ purpose: 'إيجار', limit: 4 }),
    sales: q.listings({ purpose: 'بيع', limit: 4 }),
  };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(url.pathname);
  const msg = url.searchParams.get('msg') || '';
  const err = url.searchParams.get('err') || '';

  if (pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, plots: one('SELECT count(*) AS n FROM plots').n, tasks: one("SELECT count(*) AS n FROM tasks WHERE status <> 'منجز'").n }));
    return;
  }

  if (serveStatic(req, res, pathname)) return;

  const user = currentUser(req);
  const flash = msg;

  try {
    if (pathname === '/' && req.method === 'GET') {
      const strip = [];
      const pl = q.plots().slice(0, 2);
      const hd = q.herds().filter((h) => h.kind !== 'دواجن').slice(0, 2);
      if (pl[0]) strip.push({ title: pl[0].crop, sub: `حصاد ${arDayMonth(pl[0].harvest_day)}`, meta: `${num(pl[0].area)} فدان`, photo: pl[0].photo, href: '/app/fields' });
      if (pl[1]) strip.push({ title: pl[1].crop, sub: 'ري اليوم', meta: `${num(pl[1].area)} فدان`, photo: pl[1].photo, href: '/app/irrigation' });
      if (hd[0]) strip.push({ title: hd[0].kind, sub: `تطعيم ${arDayMonth(hd[0].vaccine_due)}`, meta: `${num(hd[0].head)} رأس`, photo: hd[0].photo, href: '/app/livestock' });
      if (hd[1]) strip.push({ title: hd[1].kind, sub: `${num(hd[1].head)} رأس`, meta: hd[1].health, photo: hd[1].photo, href: '/app/livestock' });
      const plans = [
        { name: 'مزرعة صغيرة', price: 1200, items: ['حتى ٥٠ فدان', 'حقول ومهام وري', 'مشرف ميداني واحد', 'تقارير شهرية'] },
        { name: 'مزرعة متوسطة', price: 2900, items: ['حتى ٢٠٠ فدان', 'مواشي ومخزن ومالية', '٥ مستخدمين', 'تقارير أسبوعية'] },
        { name: 'مزرعة كبيرة', price: 5400, items: ['حقول غير محدودة', 'فروع متعددة', 'مستخدمين غير محدود', 'تقارير مخصصة'] },
      ];
      sendHtml(res, landingPage({ kpis: q.kpis(), series: q.dailySeries(14), strip, crops: q.crops().slice(0, 4), plans }));
      return;
    }

    if (pathname === '/login' && req.method === 'GET') {
      if (user) return redirect(res, homeFor(user));
      sendHtml(res, loginPage({ kpis: q.kpis(), next: url.searchParams.get('next') || '' }));
      return;
    }
    if (pathname === '/login' && req.method === 'POST') {
      const b = await readBody(req);
      const email = String(b.get('email') || '').trim().toLowerCase();
      const found = one('SELECT * FROM users WHERE lower(email) = ?', email);
      if (!found || !verifyPassword(String(b.get('password') || ''), found.password_hash)) {
        sendHtml(res, loginPage({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة', kpis: q.kpis() }), 401);
        return;
      }
      redirect(res, b.get('next') || homeFor(found), { 'Set-Cookie': setSession(found) });
      return;
    }
    if (pathname.startsWith('/login/demo/') && req.method === 'GET') {
      const target = one('SELECT * FROM users WHERE role = ?', pathname.split('/').pop());
      if (!target) return redirect(res, '/login');
      redirect(res, homeFor(target), { 'Set-Cookie': setSession(target) });
      return;
    }
    if (pathname === '/logout') {
      redirect(res, '/', { 'Set-Cookie': 'fm_session=; Path=/; HttpOnly; Max-Age=0' });
      return;
    }

    if (pathname.startsWith('/app')) {
      if (!user) return redirect(res, `/login?next=${encodeURIComponent(pathname)}`);
      if (user.role !== 'admin') return redirect(res, homeFor(user));

      if (pathname === '/app') {
        const strip = [];
        const pl = q.plots();
        const hd = q.herds().filter((h) => h.kind !== 'دواجن');
        strip.push({ title: 'قمح', sub: `حصاد ${arDayMonth(pl[0].harvest_day)}`, photo: pl[0].photo, href: '/app/fields' });
        strip.push({ title: 'طماطم', sub: 'ري اليوم', photo: pl[1].photo, href: '/app/irrigation' });
        strip.push({ title: 'الأبقار', sub: `تطعيم ${arDayMonth(hd[0].vaccine_due)}`, photo: hd[0].photo, href: '/app/livestock' });
        strip.push({ title: 'الأغنام', sub: `${num(hd[1].head)} رأس`, photo: hd[1].photo, href: '/app/livestock' });
        sendHtml(res, admin.dashboardPage({ user, kpis: q.kpis(), series: q.dailySeries(14), strip, tasks: q.tasks({}).filter((t) => t.status !== 'منجز').slice(0, 6), flash }));
        return;
      }
      if (pathname === '/app/fields') {
        const filters = { q: url.searchParams.get('q') || '', crop: url.searchParams.get('crop') || '', status: url.searchParams.get('status') || '' };
        sendHtml(res, admin.fieldsPage({ user, rows: q.plots(filters), stats: q.plotStats(), opts: q.filterOptions(), filters }));
        return;
      }
      if (pathname === '/app/crops') { sendHtml(res, admin.cropsPage({ user, rows: q.crops(), stats: q.cropStats() })); return; }
      if (pathname === '/app/tasks') {
        const filters = { q: url.searchParams.get('q') || '', kind: url.searchParams.get('kind') || '', status: url.searchParams.get('status') || '' };
        const opts = { kinds: q.filterOptions().kinds, statuses: ['مفتوح', 'قيد التنفيذ', 'منجز'] };
        sendHtml(res, admin.tasksPage({ user, rows: q.tasks(filters), stats: q.taskStats(), opts, filters }));
        return;
      }
      if (pathname === '/app/inputs') {
        const filters = { kind: url.searchParams.get('kind') || '' };
        const opts = { kinds: all('SELECT DISTINCT kind AS v FROM inputs ORDER BY v').map((r) => r.v) };
        sendHtml(res, admin.inputsPage({ user, rows: q.inputs(filters), stats: q.inputStats(), opts, filters }));
        return;
      }
      if (pathname === '/app/irrigation') { sendHtml(res, admin.irrigationPage({ user, rows: q.irrigation(), stats: q.irrigationStats() })); return; }
      if (pathname === '/app/pests') {
        const filters = { severity: url.searchParams.get('severity') || '' };
        sendHtml(res, admin.pestsPage({ user, rows: q.pests(filters), stats: q.pestStats(), opts: { severities: ['منخفض', 'متوسط', 'مرتفع'] }, filters }));
        return;
      }
      if (pathname === '/app/livestock') { sendHtml(res, admin.livestockPage({ user, rows: q.herds(), stats: q.herdStats() })); return; }
      if (pathname === '/app/harvest') {
        const filters = { crop: url.searchParams.get('crop') || '' };
        const opts = { crops: all('SELECT DISTINCT crop AS v FROM harvest ORDER BY v').map((r) => r.v) };
        sendHtml(res, admin.harvestPage({ user, rows: q.harvest(filters), stats: q.harvestStats(), opts, filters }));
        return;
      }
      if (pathname === '/app/finance') { sendHtml(res, admin.financePage({ user, data: q.finance() })); return; }
      if (pathname === '/app/reports') { sendHtml(res, admin.reportsPage({ user, data: q.reportData() })); return; }
      if (pathname === '/app/admin' && req.method === 'GET') {
        sendHtml(res, admin.adminPage({ user, accounts: all('SELECT * FROM users ORDER BY id'), settings: q.brandSettings(), flash, error: err }));
        return;
      }
      if (pathname === '/app/admin' && req.method === 'POST') {
        const b = await readBody(req);
        for (const key of ['brand_name', 'address', 'support_phone', 'farm_area']) if (b.has(key)) setSetting(key, String(b.get(key) || ''));
        redirect(res, '/app/admin?msg=' + encodeURIComponent('تم حفظ الإعدادات'));
        return;
      }
      sendHtml(res, '<p>الصفحة غير موجودة</p>', 404);
      return;
    }

    if (pathname.startsWith('/m/agent')) {
      if (!user) return redirect(res, '/login?next=/m/agent');
      if (user.role !== 'agent') return redirect(res, homeFor(user));
      if (pathname === '/m/agent/log' && req.method === 'POST') {
        const b = await readBody(req);
        const n = one('SELECT coalesce(max(id),0) AS m FROM tasks').m;
        run('INSERT INTO tasks (ref, title, plot_id, herd_id, staff_id, kind, due_day, priority, status, note) VALUES (?,?,?,?,?,?,?,?,?,?)',
          `TK-${4100 + n + 1}`, String(b.get('note') || 'نشاط من الميدان').slice(0, 80), 1, null, user.staff_id || 1,
          String(b.get('kind') || 'ري'), todayIso(0), 'عادي', 'قيد التنفيذ', 'من تطبيق المشرف');
        redirect(res, '/m/agent?msg=' + encodeURIComponent('تم تسجيل النشاط'));
        return;
      }
      sendHtml(res, fieldApp({ ...q.fieldPayload(user.staff_id || 1), flash }));
      return;
    }

    if (pathname.startsWith('/m/client')) {
      if (!user) return redirect(res, '/login?next=/m/client');
      if (user.role !== 'client') return redirect(res, homeFor(user));
      if (pathname === '/m/client/report' && req.method === 'POST') {
        redirect(res, '/m/client?msg=' + encodeURIComponent('تم إرسال طلب تقرير الحصاد للإدارة'));
        return;
      }
      sendHtml(res, ownerApp({ ...q.ownerPayload(), flash }));
      return;
    }

    sendHtml(res, '<p>الصفحة غير موجودة</p>', 404);
  } catch (e) {
    console.error(e);
    sendHtml(res, '<p>حدث خطأ غير متوقع</p>', 500);
  }
});

server.listen(PORT, () => console.log(`Farm OS on http://localhost:${PORT}`));
